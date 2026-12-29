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

`--pilot smoke` selects the first 12 IDs from a reproducible permutation,
`--pilot small` the first 48. Both directions use the same IDs. See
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

## What to try next

Prioritize a modern checkpoint with explicit Azerbaijani coverage and a
verified license. Evaluate it first on the same 12 examples per direction
and on separate meaning checks for time, negation and participant roles.
If it improves one direction, assess that direction independently.
Measure quality before spending time on browser conversion or compression.
For training, seek new, independently translated conversational pairs
with original Azerbaijani sources. Split by speaker or document before
any fitting. Compare clean and nonstandard spellings separately. Keep
all reference translations, user chats and benchmark examples out of
training.
