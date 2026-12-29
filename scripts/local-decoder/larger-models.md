# Testing a larger translator locally

There is no 32 MB ceiling for model selection. A candidate must be free
to run. Keep research weights outside the site and Vercel. Check the
license, provenance, integrity, storage, startup, working memory and
latency on a phone before offering any new pack. An offline model inside
another app is not itself a web distribution license.

Google's [ML Kit Translate 8.0.0 for iOS](https://dl.google.com/dl/cpdc/2beeb631ff9efd40/MLKitTranslate-8.0.0.tar.gz)
lists 59 languages in `MLKTranslateLanguage.h`. Azerbaijani is absent.
Google Translate's own app downloads are separate from the iOS developer
kit. Safari cannot read another app's downloaded language data.

## How to compare a new model

Run from the repository root. Keep the two original browser captures from
`translation_screen.py` locally. Each must include all 997 FLORES
development passages in their original order. The validator checks both
languages against the existing digests. The model receives source text
only. The scoring process uses corpus chrF++ and 2,000 paired resamples.
The primary test, its saved baseline and the reserved split are separate.

For a CTranslate2 int8 M2M100 directory with the matching
`sentencepiece.bpe.model`, `shared_vocabulary.json`, `model.bin` and `config.json`,
install the optional CPU packages `ctranslate2` and `sentencepiece` alongside
NumPy and SacreBLEU. Use a verified local copy.

```sh
python3 -B scripts/translation_models.py az /tmp/dev-az.jsonl --m2m100 /tmp/model --pilot smoke
python3 -B scripts/translation_models.py en /tmp/dev-en.jsonl --m2m100 /tmp/model --pilot smoke
```

Other architectures can use `--predictions /tmp/answers.jsonl` in place
of `--m2m100 /tmp/model`. Each row needs `split` set to `dev`, `lang` set to
the source code, `i` set to the zero-based passage index, `source_hash`
set to the lowercase SHA-256 hex digest of the original UTF-8 input and
`output` set to the translation. Do not normalize the input before
hashing it. Keep the reference and the existing translation out of the
model process. Missing rows, repeats, wrong languages and misaligned
inputs fail the run.

`--pilot smoke` selects the first 12 IDs from a reproducible permutation.
`--pilot followup` selects the next 36. `--pilot small` combines both
groups for 48 total. Both directions use the same IDs. See
`sample_ids` in [the comparison tool](../translation_models.py). Omit
`--pilot` for all 997. Use the short checks to reject failed conversions
or clear losses. Require the full comparison, a separate conversational
check and a phone trial before considering a replacement.

## Results on development prose

The baseline is the saved SÖZ browser run used in the
[alternative translation analysis](../spoken-translation.md#how-much-could-choosing-a-different-complete-translation-help).
The other rows are archived translations from
[Mozilla's evaluation directory](https://github.com/mozilla/firefox-translations-models/tree/e7957fc407441a5e3e35bbcbf9d60d9b35764618/evaluation).
For each direction use its `flores-dev.SYSTEM.TARGET` file. These are
historical runs. No current provider or external translation API was queried.

| System | AZ → EN, 997 | EN → AZ, 997 |
| --- | ---: | ---: |
| SÖZ, recorded browser baseline | 49.699 | 43.380 |
| Google, archived | 55.382 | 44.362 |
| NLLB, archived | 46.519 | 39.319 |
| Argos, archived | 34.996 | 26.163 |
| OPUS-MT, archived | 28.528 | 24.073 |

Archived Google led by 5.683 points into English and 0.982 into
Azerbaijani. The English gap persisted across all four input length
groups, ranging from 5.20 to 6.18 points. The shortest quarter of
English inputs had the largest gap into Azerbaijani at 1.67 points.
These scores measure overlap with one reference. They cannot establish
how native speakers would rank an alternative phrasing or a chat message.

## Local model screening

This run evaluated a community copy of
[M2M100 418M](https://github.com/sivaprakash26/M2M100_418/tree/9b69c6a7f94a7fa799efceea1412da6952e726bb)
with a [matching vocabulary and SentencePiece model](https://github.com/zain-mirza-1060/m2m100-translation-api/tree/c91b3970a10a4e28197e95905cfeff4b1b58acc9/models/m2m100_418M).
The environment blocked direct access to Hugging Face. The mirror is
appropriate for an exploratory comparison only. The archive hash checks
file integrity, not official provenance or redistribution rights.

- The source weights were 1,935,796,948 bytes, SHA-256
  `d907ea45e4e4b9db163382a6674f6218b3c59566fe06d77f4055c208b4e87ed1`.
  Only tensor data was imported. Each of 512 tensor names, shapes and
  strides was checked against the M2M100 architecture before a local
  Safetensors export. Never run a model repository's code or load a
  downloaded pickle into the application.
- The int8 CTranslate2 4.9.5 folder used 495,887,939 bytes for both
  directions including tokenizer, vocabulary and configuration. The
  supplied SentencePiece model had SHA-256
  `d8f7c76ed2a5e0822be39f0a4f95a55eb19c78f4593ce609e2edbc2aea4d380a`.
  The conversion used the model's 128,004 vocabulary IDs, its 100
  ordered language IDs and eight padding entries. The conversion had
  to preserve those IDs explicitly because Transformers 4.49.0 omitted
  language tags from the additional special tokens list.
- Both runs used three beams. They received the same source strings.
  Both start the decoder with the target language tag after EOS. Remove
  that forced tag before scoring. On the first 12 passages in each
  direction, the compressed model lost on 23 of 24 by sentence chrF++.
  We stopped that test after the first paired batch. This small screen
  is enough to reject this configuration for release. It is insufficient
  to rank every version of this model.

| Source | SÖZ | Int8 | Int8 delta, paired 95% interval | Full precision | Full precision delta, paired 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Azerbaijani | 49.560 | 22.742 | −26.818 [−35.57, −15.75] | 20.342 | −29.219 [−36.98, −19.27] |
| English | 41.517 | 19.078 | −22.439 [−28.93, −16.87] | 17.165 | −24.352 [−30.06, −18.99] |

The second run used PyTorch 2.7.1 and the original float weights with
Transformers 4.49.0. It also lost on 23 of 24. Its tokenizer treated
the forced language tag as text, so the comparison removed that one
leading token and verified the expected direction on every output.

An independent control asked for *I saw my friend on the bus yesterday.*
The existing ranked decoder returned *Dünən dostumu avtobusda gördüm.*
The compressed and full precision candidates both said *Bu gün*.
In the reverse control, both candidates dropped *dünən* entirely.
The existing decoder kept *yesterday*.

## Context from news

The second experiment enriched the existing neural model with a local
index of examples. The [news sources](../spoken-translation.md#development-experiments-excluded-from-the-preview)
supplied original target sentences. The frozen reverse model generated
draft sources. We rejected duplicate text, number mismatches and
low-confidence drafts, skipped article IDs congruent to 5 modulo 8 and
excluded matches from development and Tatoeba. No private messages,
Google output or evaluation references were used for training.

Of 4,608 candidate sentences per direction, 4,350 Azerbaijani and 4,006
English targets passed the filters. The index used the first 4,096 and
all 4,006 respectively. The keys are the 384 activations before the last
decoder feed-forward layer under teacher forcing. Project each centered
key onto the top 96 principal components and normalize. Bucket by the
first ten signs. At inference search buckets within two sign changes
and use 16 nearest neighbors, weighting votes by cosine similarity with
temperature 0.035. Add at most 0.18 probability mass to the existing
shortlist, scaling down for weak matches. Preserve EOS and renormalize.
The trial used a local copy of the WebAssembly decoder. Relative error
for the first key on separate controls against the training implementation
was below 0.0004 in each direction.

The pilot includes the eligible single-call rows from development IDs
0–149. Each baseline had to match the option displayed in the original
browser capture. These findings describe the decoder experiment only.
The site did not receive new weights, downloads, services or save keys.

| Source | Examples scored | Index size | Changed | SÖZ | With retrieval | Delta, paired 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Azerbaijani | 122 | 45.47 MB | 61 | 50.937 | 50.863 | −0.074 [−0.39, +0.22] |
| English | 121 | 36.31 MB | 39 | 43.893 | 43.927 | +0.034 [−0.26, +0.36] |

The index produced 19 selected English outputs and 15 Azerbaijani outputs
outside the original choices. By sentence chrF++, changes improved 30
and hurt 31 into English, improved 16 and hurt 23 into Azerbaijani.
Neither direction showed a reliable gain. Keep the index out of the app.

## Four-billion-parameter model pilot

Two more open-weight checkpoints ran on a local CPU through
[llama.cpp b13797](https://github.com/ggml-org/llama.cpp/releases/tag/b13797).
The official Ubuntu x64 archive SHA-256 was
`789a27bb1df40d63e9b0b4e5ea56d458c6489186f825db7c244d6aaf3ecd31c3`.
No text went to a hosted inference service. These results describe the
specific community quantizations and prompts below. They do not measure
the original full-precision models or a provider's current service.

- [TranslateGemma 4B](https://hub.docker.com/r/ai/translategemma)
  used the public MLX 4-bit copy at revision
  `5788ec08c047f3f2e17808101b8d9566ac930d58`. The source tensor file is
  2,183,295,977 bytes. Follow the Gemma terms. The local text-only
  [conversion](convert_translategemma.py) validates the model and tokenizer,
  reads the 444 language tensors directly, checks the mapping of packed
  weights and handles the RMSNorm offset. It omits vision weights.
  The converted GGUF has SHA-256
  `85384f262c3500a839c0765fa8aa41f205e12df5700b8c6542b5b54e71d5e7b5`.
  The language tags are `az` and `en` from the distributed template.
- [Qwen3.5 4B](https://hub.docker.com/r/ai/qwen3.5) used the Unsloth
  Q4_K_M text GGUF at revision `e87f176479d0855a907a41277aca2f8ee7a09523`.
  The file is 2,740,937,888 bytes, SHA-256
  `00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4`.
  The prompt asks for the translation only and closes the thinking block.

Use verified local copies under their upstream terms. Do not add these
weights to the site. The conversion used Python 3.12, gguf 0.19.0,
sentencepiece 0.2.3 and NumPy 2.3.5. In addition to the dependencies
above, put the llama.cpp binaries and shared libraries on the system
path. Use a fresh private working directory outside the checkout. Put
both baseline captures there as `trial-az` and `trial-en`.

```sh
python3 -B scripts/local-decoder/convert_translategemma.py "$MLX_DIR" "$LAB/tg.gguf"
llama-server -m "$LAB/tg.gguf" --host 127.0.0.1 --port 18391 -ngl 0 \
  -t 4 -tb 4 -np 6 -c 3072 -b 1024 -ub 256 --no-warmup --no-webui \
  --no-slots --cache-ram 128 --fit off
```

In another terminal, run the control before the matched development pilot.

```sh
model=translategemma
port=18391
python3 -B scripts/local-decoder/llama_pilot.py "$LAB" "$model" "$port" --pilot control
python3 -B scripts/local-decoder/llama_pilot.py "$LAB" "$model" "$port" --pilot smoke
for lang in az en; do
  python3 -B scripts/translation_models.py "$lang" "$LAB/trial-$lang" \
    --predictions "$LAB/$model-smoke-$lang.jsonl" --pilot smoke
done
```

For Qwen use the verified GGUF directly with the same server command,
port 18392, the additional `--kv-unified` flag, one CPU thread for each thread setting and `model=qwen35`.
The [pilot driver](llama_pilot.py) sends only the source sentence and
language prompt to loopback. It rejects redirects, empty results and
generation cutoffs. It checkpoints completed rows by language, index
and source digest. Use a new folder when changing model or settings.
Generation is greedy with a 175-token maximum and seed 23.
The two servers shared CPU resources, so wall times are unsuitable for
comparing latency. No iPhone trial was performed.

On the separate bus example, both models kept *yesterday* into English.
Into Azerbaijani, TranslateGemma kept *dünən* but shifted “I saw my
friend” toward “I met up with my friend.” Qwen substituted *günəlik*
(daily) for “yesterday.” A single timing check is not a quality score.

### Matched results on the 12-passage pilot

The two new models completed all 48 requested translations. The conversion
was repeated independently from the pinned weights and produced the same
2,432,842,784 bytes. All metrics below use the same source indices and
references from the original development captures. The archived Google
values come from the corresponding rows of Mozilla's historical files.

| System | AZ → EN | EN → AZ |
| --- | ---: | ---: |
| Sözlər browser baseline | 49.560 | 41.517 |
| Google, archived | 56.048 | 43.333 |
| TranslateGemma 4B, local conversion | 43.153 | 29.742 |
| Qwen3.5 4B, Q4_K_M | 48.710 | 36.138 |
| Three-system agreement | 50.640 | 38.384 |

The exploratory agreement rule chooses one complete answer. For each of
the three predictions, add the pairwise chrF++ similarities to each other
prediction in both orders. Pick the largest sum, breaking ties in favor
of the app, then Qwen. Only the scoring step sees a reference.

```sh
for lang in az en; do
  python3 -B scripts/translation_models.py "$lang" "$LAB/trial-$lang" --pilot smoke \
    --agreement "$LAB/qwen35-smoke-$lang.jsonl" "$LAB/translategemma-smoke-$lang.jsonl"
done
```

Into English, agreement changed eight answers and improved five. Its gain
of 1.08 has a paired 95% interval of −2.61 to +4.78. Into Azerbaijani,
all six changes scored worse, a loss of 3.13 with an interval of −5.35 to
−1.10. The standalone models each lost in both directions. No 4B engine
or combined strategy is ready for the app. These pilots do not change
the fixed scores and cannot establish a lead over Google.

### Follow-up on 36 separate passages into English

We kept the selection rule, prompts, decoding limits and model files
unchanged. The new sources were the remaining 36 in the 48-passage
development pilot. For this run we resumed the larger batch from the
first 12 outputs, verified all 48 source digests per model and separated
the new 36 before scoring. To run only those 36, use the following with
each server separately, with `model` and `path` set to the corresponding
name and GGUF. Batch scheduling may change numerical rounding.

```sh
llama-server -m "$path" --host 127.0.0.1 --port 18391 -ngl 0 \
  -t 4 -tb 4 -np 12 -c 6144 -b 2048 -ub 1024 --kv-unified --no-warmup \
  --no-webui --no-slots --cache-ram 256 --fit off
# In a separate terminal, once for each model
python3 -B scripts/local-decoder/llama_pilot.py "$LAB" "$model" 18391 \
  --pilot followup --lang az --slots 12
python3 -B scripts/translation_models.py az "$LAB/trial-az" \
  --pilot followup --predictions "$LAB/$model-followup-az.jsonl"
# Only after both runs
python3 -B scripts/translation_models.py az "$LAB/trial-az" --pilot followup \
  --agreement "$LAB/qwen35-followup-az.jsonl" "$LAB/translategemma-followup-az.jsonl"
```

Both models completed all 36 new inputs. The comparisons below use
exactly those inputs and exclude the first 12. Higher scores indicate
greater overlap with one reference.

| System | AZ → EN | Change vs SÖZ | Paired 95% interval |
| --- | ---: | ---: | ---: |
| SÖZ browser | 49.886 | — | — |
| Google, archived | 55.053 | +5.167 | +2.42 to +8.12 |
| TranslateGemma 4B, local conversion | 44.896 | −4.990 | −8.06 to −1.99 |
| Qwen3.5 4B, Q4_K_M | 48.156 | −1.730 | −3.60 to +0.21 |
| Three-system agreement | 48.915 | −0.971 | −2.29 to +0.39 |

Agreement changed 23 translations, of which eight scored higher and
15 lower. Its exploratory gain did not repeat. The English-to-Azerbaijani
pilot already lost 3.13 points, so there was no follow-up in that
direction. Neither model nor the agreement rule warrants replacement
of the current engine.

## What to try next

Prioritize original Azerbaijani interviews with independently translated
English editions. Track the speaker, original language and translation
credits. Reserve complete interviews and speakers before training.
Use the rest to adapt a stronger bilingual generator for complete
sentences, with explicit checks of agency, negation and omissions.
Require gains on the 997 development passages and independent speech
before a new fixed comparison. The [spelling model and alignment trials](../translation-training/README.md)
show why semantic coverage, typing errors and clean translation must be
measured separately. Keep user chats and evaluation text out of training.
