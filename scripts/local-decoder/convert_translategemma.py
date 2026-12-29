"""Convert only the pinned MLX TranslateGemma 4B text weights to local GGUF."""

import argparse
import hashlib
import json
import sys
from pathlib import Path

import gguf
import numpy as np
import sentencepiece as sp

if not __debug__ or sys.byteorder != "little":
    raise RuntimeError("Use Python without -O on a little endian host")
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("source", type=Path)
parser.add_argument("dest", type=Path)
args = parser.parse_args()
root = args.source
for f, digest in [
    (
        "model.safetensors",
        "113acb0c29997a3015af84bec2c8f967cb7b15f8959d1c26b9628b921e324c40",
    ),
    (
        "tokenizer.model",
        "1299c11d7cf632ef3b4e11937501358ada021bbdf7c47638d13c0ee982f2e79c",
    ),
]:
    with (root / f).open("rb") as handle:
        if hashlib.file_digest(handle, "sha256").hexdigest() != digest:
            raise ValueError(f)
if args.dest.exists() or args.dest.resolve().is_relative_to(
    Path(__file__).resolve().parents[2]
):
    raise ValueError("Choose a new path outside this checkout")

file = root / "model.safetensors"
with open(file, "rb") as f:
    n = int.from_bytes(f.read(8), "little")
    assert n < 10**7
    weights = json.loads(f.read(n))


def read(name):
    v = weights[name]
    a, b = v["data_offsets"]
    assert v["dtype"] in ("U32", "BF16") and 0 <= a < b <= file.stat().st_size - 8 - n
    u32 = v["dtype"] == "U32"
    raw = np.memmap(
        file,
        mode="r",
        offset=8 + n + a,
        dtype=np.uint32 if u32 else np.uint16,
        shape=tuple(v["shape"]),
    )
    assert raw.nbytes == b - a
    if u32:
        return raw
    return (raw.astype(np.uint32) << 16).view(np.float32)


t = sp.SentencePieceProcessor(model_file=str(root / "tokenizer.model"))
tokens = []
scores = []
types = []
for k in range(len(t)):
    tokens.append(t.id_to_piece(k))
    scores.append(t.get_score(k))
    types.append(
        3
        if t.is_control(k) or k in (105, 106)
        else 2
        if t.is_unknown(k)
        else 5
        if t.is_unused(k)
        else 6
        if t.is_byte(k)
        else 1
    )
assert len(t) == 262144 and tokens[105:107] == ["<start_of_turn>", "<end_of_turn>"]
w = gguf.GGUFWriter(args.dest, "gemma3")
w.add_name("TranslateGemma 4B local language weights")
w.add_context_length(131072)
w.add_embedding_length(2560)
w.add_block_count(34)
w.add_feed_forward_length(10240)
w.add_head_count(8)
w.add_head_count_kv(4)
w.add_key_length(256)
w.add_value_length(256)
w.add_rope_freq_base(1000000.0)
w.add_rope_scaling_type(gguf.RopeScalingType.LINEAR)
w.add_rope_scaling_factor(8.0)
w.add_layer_norm_rms_eps(1e-6)
w.add_sliding_window(1024)
w.add_tokenizer_model("llama")
w.add_token_list(tokens)
w.add_token_scores(scores)
w.add_token_types(types)
w.add_add_space_prefix(False)
w.add_bos_token_id(2)
w.add_pad_token_id(0)
w.add_eos_token_id(1)
w.add_eot_token_id(106)
w.add_unk_token_id(3)
w.add_add_bos_token(True)
w.add_add_eos_token(False)
names = gguf.get_tensor_name_map(gguf.MODEL_ARCH.GEMMA3, 34)
count = 0
for k in weights:
    if not k.startswith("language_model.model.") or not k.endswith(".weight"):
        continue
    name = names.get_name(k.removeprefix("language_model."), try_suffixes=(".weight",))
    assert name is not None, k
    a = read(k)
    count += 1
    if len(a.shape) == 1:
        assert k.endswith("norm.weight")
        if count < 18:
            print(name, float(a.mean()), float(a.std()), flush=True)
        # Gemma RMSNorm stores a delta from 1, llama.cpp consumes the multiplier.
        w.add_tensor(name, a + 1.0)
        continue
    assert a.dtype == np.uint32
    scales = read(k[:-6] + "scales")
    biases = read(k[:-6] + "biases")
    if name == "token_embd.weight":
        a = a[: len(t)]
        scales = scales[: len(t)]
        biases = biases[: len(t)]
    assert a.shape[0] == len(scales) and a.shape[1] == 8 * scales.shape[1]
    rows, cols = a.shape
    out = np.empty((rows, cols // 4, 20), dtype=np.uint8)
    for z in range(0, rows, 2048):
        idx = slice(z, z + 2048)
        # One affine MLX group of 64 becomes two GGML Q4_1 blocks of 32.
        part = out[idx]
        meta = part[:, :, :4].view(np.float16)
        meta[:, :, 0] = np.repeat(scales[idx], 2, axis=1)
        meta[:, :, 1] = np.repeat(biases[idx], 2, axis=1)
        raw = a[idx].view(np.uint8).reshape(len(part), -1, 16)
        x, y = raw[:, :, :8], raw[:, :, 8:]
        part[:, :, 4::2] = (x & 15) | (y << 4)
        part[:, :, 5::2] = (x >> 4) | (y & 240)
    # Check two physical rows, across every block and each input position.
    sample = out[:: max(rows // 2, 1)].reshape(-1, 20)
    back = np.concatenate([sample[:, 4:] & 15, sample[:, 4:] >> 4], axis=1)
    orig = (
        a[:: max(rows // 2, 1)].reshape(-1, 1) >> np.arange(0, 32, 4, dtype=np.uint32)
    ) & 15
    assert np.array_equal(orig.reshape(-1), back.reshape(-1))
    assert np.isfinite(sample[:, :4].view(np.float16)).all()
    w.add_tensor(name, out.reshape(rows, -1), raw_dtype=gguf.GGMLQuantizationType.Q4_1)
assert count == 34 * 13 + 2, count
print("writing", count, flush=True)
w.write_header_to_file()
w.write_kv_data_to_file()
w.write_tensors_to_file()
w.close()
