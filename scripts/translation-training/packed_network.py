"""Training view of the two versioned Mozilla packs used by local-decoder.

Offsets follow weights.h. Dequantize the constant matrices for training.
The learned vectors and normalization scales live in a private bytearray.
Browser inference still uses the fixed-point WASM kernels.
"""

import hashlib
import json
import math
from pathlib import Path

import sentencepiece as sp
import torch
import torch.nn.functional as F

project = Path(__file__).resolve().parents[2]
root = project / "dist"
D = 384
V = 32000
H = 8
layers = [
    list(map(int, line.strip("{},;").split(",")))
    for line in (project / "scripts/local-decoder/weights.h").read_text().splitlines()
    if line.startswith("{")
]
attr = "wq bq wk bk wv bv wo bo na nb w1 b1 w2 b2 fa fb w wf bf ra rb".split()
PACKS = {
    "az": "21d16602a6b21738d2f750e918bc369b01d83e3d11d4ad1f9ce0a9c99599f50c",
    "en": "fcf1f5f36dd586db7078e938252f17ecb90ae6f2d1b28952fc3878738f81336a",
}


def pad(xs, value=0):
    n = max(map(len, xs))
    return torch.tensor(
        [x + [value] * (n - len(x)) for x in xs], dtype=torch.long
    ), torch.arange(n) < torch.tensor(list(map(len, xs)))[:, None]


class Net:
    def __init__(self, lang):
        self.lang = lang
        spec = next(
            m
            for m in json.load(open(root / "translator/models.json"))
            if m["from"] == lang
        )["files"]

        def checked(k):
            r = spec[k]
            raw = (root / r["name"]).read_bytes()
            if hashlib.sha256(raw).hexdigest() != r["expectedSha256Hash"]:
                raise ValueError(k)
            if k == "model" and r["expectedSha256Hash"] != PACKS[lang]:
                raise ValueError("Unknown tensor layout")
            return raw

        self.sp = sp.SentencePieceProcessor(model_proto=checked("vocab"))
        self.raw = raw = bytearray(checked("model"))

        def fl(i, n):
            return torch.frombuffer(raw, dtype=torch.float32, count=n, offset=i)

        def mat(i, k, n):
            return torch.frombuffer(
                raw, dtype=torch.int8, count=k * n, offset=i
            ).float().reshape(n, k) / fl(i + k * n, 1)

        self.e8 = (
            torch.frombuffer(raw, dtype=torch.int8, count=D * V, offset=16384)
            .reshape(V, D)
            .T
        )
        self.scale = fl(16384 + D * V, 1)
        self.emb = mat(16384, D, V)
        self.bias = fl(12304896, V)
        base = torch.arange(192, dtype=torch.double)[:, None] * 1.0e-4 ** (
            torch.arange(192, dtype=torch.double) / 191.0
        )
        self.pos = torch.cat([base.sin(), base.cos()], 1).float()
        self.fields = {}
        self.layer = []
        for i, ls in enumerate(layers):
            d = {}
            for name, offset in zip(attr, ls):
                if name.startswith("w"):
                    d[name] = mat(
                        offset, 1536 if name == "w2" else D, 1536 if name == "w1" else D
                    )
                else:
                    d[name] = fl(offset, 1536 if name == "b1" else D)
                    self.fields[(i, name)] = d[name]
            self.layer.append(d)

    def kv(self, x, c):
        B, L, _ = x.shape
        return [
            F.linear(x, c["w" + a], c["b" + a]).reshape(B, L, H, 48).transpose(1, 2)
            for a in ("k", "v")
        ]

    def norm(self, x, c, stage):
        return F.layer_norm(x, (D,), c[stage + "a"], c[stage + "b"], 1e-6)

    def att(self, x, c, K, V, mask):
        B, L, _ = x.shape
        q = F.linear(x, c["wq"], c["bq"]).reshape(B, L, H, 48).transpose(1, 2)
        a = F.scaled_dot_product_attention(q, K, V, attn_mask=mask)
        x = self.norm(
            x + F.linear(a.transpose(1, 2).reshape(B, L, D), c["wo"], c["bo"]), c, "n"
        )
        y = F.relu(F.linear(x, c["w1"], c["b1"]))
        return self.norm(x + F.linear(y, c["w2"], c["b2"]), c, "f")

    def encode(self, z, mask):
        x = self.emb[z] * math.sqrt(D) + self.pos[: z.shape[1]]
        mask = mask[:, None, None, :]
        for c in self.layer[:6]:
            x = self.att(x, c, *self.kv(x, c), mask)
        return [(c, *self.kv(x, c), mask) for c in self.layer[6:]]

    def decode(self, params, y, offset=0, cache=None):
        x = self.emb[y] * math.sqrt(D)
        if not offset:
            x[:, 0] = 0
        x = x + self.pos[offset : offset + y.shape[1]]
        for i, (c, K, V, mask) in enumerate(params):
            gate = F.linear(x, c["wf"], c["bf"]).sigmoid()
            v = F.linear(x, c["w"])
            if cache is not None:
                r = torch.lerp(v, cache[i], gate)
                cache[i] = r
            else:
                r = torch.zeros_like(x[:, 0])
                states = []
                for g, w in zip(gate.unbind(1), v.unbind(1)):
                    r = torch.lerp(w, r, g)
                    states.append(r)
                r = torch.stack(states, 1)
            x = self.norm(x + F.relu(r), c, "r")
            x = self.att(x, c, K, V, mask)
        return x

    def logits(self, x):
        return F.linear(x, self.emb, self.bias)

    def ids(self, lines):
        return [r + [0] for r in self.sp.encode(lines, num_threads=1)]

    def teacher(self, xs, ys):
        # Predict each next subword using only the target prefix, including EOS.
        src, sm = pad(xs)
        tgt, tm = pad(ys)
        y = F.pad(tgt[:, :-1], (1, 0))
        return self.decode(self.encode(src, sm), y)[tm], tgt[tm]

    def draft_logits(self, h):
        # Greedy back-translation only. Never use this path for reporting scores.
        scale = h.abs().amax(-1, keepdim=True) / 127
        c = torch._int_mm(torch.round(h / scale).to(torch.int8).contiguous(), self.e8)
        return c * (scale / self.scale) + self.bias

    @torch.inference_mode()
    def greedy(self, xs):
        src, sm = pad(xs)
        params = self.encode(src, sm)
        n = len(xs)
        cache = [torch.zeros((n, 1, D))] * 4
        prev = src[:, :1]
        score = torch.zeros(n)
        finished = torch.zeros(n, dtype=torch.bool)
        outputs = []
        for t in range(min(100, src.shape[1] * 2 + 8)):
            logits = self.draft_logits(self.decode(params, prev, t, cache)[:, 0])
            logits[:, 1] = -1e6
            conf, ids = logits.log_softmax(-1).max(-1)
            score.add_(conf.masked_fill(finished, 0))
            outputs.append(ids)
            finished |= ids.eq(0)
            if finished.all():
                break
            prev = ids[:, None]
        rows = torch.stack(outputs, dim=1).tolist()
        for row, value in zip(rows, score.tolist()):
            if 0 not in row:
                yield None
                continue
            out = row[: row.index(0)]
            yield self.sp.decode(out), -value / (1 + len(out))
