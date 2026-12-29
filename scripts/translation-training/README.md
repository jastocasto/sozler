# Training the Azerbaijani keyboard reader and testing bilingual word choices

These are local research tools for Sözlər. The app needs no Python environment,
account or paid translation service. Keep the original catalogs, news, subtitles,
model files, experiment outputs and temporary browser copy outside the repository.

## Evidence and separation

[The source manifest](sources.json) pins every input to a Git revision and
SHA-256 digest. The catalog portion includes 23 projects. It joins Android
resources by key and reads gettext source and translated strings together.
Entries marked obsolete, fuzzy, plural, empty or untranslatable are excluded.
The filter checks character sets, punctuation, numbers, lengths, markup and
format placeholders. Credit in a gettext header identifies the file's
translator. It does not establish who checked each individual line.

The [talks](https://github.com/CXIAAAAA/Low-Resource-Ted-Talk/tree/0afb0a528bc04d7c6b2849b761337c6dd373fbdb/concat_data)
are a tokenized copy of the multilingual TED corpus described by
[Qi et al.](https://aclanthology.org/N18-2084/). Preserve its original
train, development and test files. Require equal row counts and paired
sentence boundaries, remove stage directions and fragments, and recombine
punctuation. Translated captions may paraphrase or omit content. A spot check
found typos and fragments of English in the Azerbaijani. Treat this as
noisy parallel speech, without assuming native-speaker review or original
Azerbaijani speech. The XML files also lack individual translation credits.

| Source | Train | Development | Test |
| --- | ---: | ---: | ---: |
| Credited gettext catalogs | 7,526 | 408 | 302 |
| Community Android translations | 1,945 | 73 | 1,252 |
| Talk subtitles | 3,232 | 310 | 514 |
| **Total** | **12,703** | **791** | **2,068** |

Hold out whole catalog projects. The evaluation splits take priority.
Reject a pair if either side repeats a normalized earlier side or overlaps
the known evaluation texts. These include the original 48 fixed pairs,
997 development passages in each direction and the two Tatoeba files.
The 964 reserved pairs per direction remain unopened. There is no claim
about overlap with undisclosed model pretraining or the unopened partition.

For spelling only, include existing frequency counts and aggregate keyboard
support, plus lowercase words attested at least three times in two
[Azerbaijani news partitions](https://github.com/NijatZeynalov/Federated-Learning-for-News-Categorization/tree/ece3d7aa368b3f9c112e403e65f9cddd72436f23/data).
Skip zero-based article indices congruent to 5 modulo 8 in each file.
The tools do not read private messages. Public access to a source does not
confer permission to redistribute the source or model. Retain upstream
attribution and check terms before distributing anything trained on it.

## Reproduce locally

Run from the root of the checkout. The test used Python 3.12, polib 1.2.0,
NumPy 2.3.5, SciPy 1.17.0, SacreBLEU 2.6.0, Node and the existing Playwright
development environment. Use a new, private directory in `$LAB`.

Place these inputs in that directory.

- `trial-az` and `trial-en` are the 997-line development captures with
  decoder choices. Generate each with
  `python3 -B scripts/translation_screen.py az "$LAB/trial-az" --capture "$MOZ_EVAL" --origin http://127.0.0.1:5115 --candidate-gaps`
  and the corresponding command for English. Use the existing
  [browser baseline and evaluation revision](../local-decoder/larger-models.md).
- `start.jsonl` is the original combined fixed sample from
  `evaluate_translation.cjs --google-sample` for both directions. Only source
  and reference keys enter the exclusion list. No comparison output is fitted.
- `tatoeba-dev` and `tatoeba-test` are the unmodified
  [development](https://github.com/Helsinki-NLP/Tatoeba-Challenge/blob/bd05f087e91e359a88594bd6d6c99a079e0ac621/data/dev/aze-eng/dev.txt)
  and [test](https://github.com/Helsinki-NLP/Tatoeba-Challenge/blob/bd05f087e91e359a88594bd6d6c99a079e0ac621/data/test/aze-eng/test.txt)
  files. Their digests are checked.

```sh
T=scripts/translation-training
python3 -B "$T/prepare.py" "$LAB" --download
python3 -B "$T/fit_links.py" "$LAB" --score
PYTHONHASHSEED=0 python3 -B "$T/fit_links.py" "$LAB" --anchors --score
python3 -B "$T/fit_spelling.py" "$LAB"
python3 -B "$T/probe.py" "$LAB" catalog-dev speech-dev dialogue prose switches news --baseline "$CONTROL"
python3 -B "$T/probe.py" "$LAB" catalog-test speech-test --baseline "$CONTROL"
python3 -B tests/translation-training.py
```

Omit `--download` to rebuild from the verified local source cache.
Both fits check the final training digests. `--catalog-only` omits talks.
The spelling fit writes `accent-weights.js` in the private folder.
Compare it with `dist/translator/accent-weights.js` before considering
any update. Use `$CONTROL` for a pristine copy of `dist` at `e9a094390`.
The candidate defaults to the current checkout's `dist`. To compare
another local build, pass its path via `--candidate`.
For a matched check in Chromium, serve only the control and candidate
directories on loopback ports 5115 and 5116. Pass
`--origins http://127.0.0.1:5115 http://127.0.0.1:5116` after the probe
group. This measures **only inputs where spelling changed**. It cannot
be compared with a full benchmark. Different typing variants of a sentence
are correlated, so do not treat them as independent evidence of a score gain.

## What the models learned

The word-choice trial uses eight iterations of bidirectional word alignment,
then retains 1,339 supported prefix associations. It tries to reward an
alternative covering more source words. Only unchanged single-call winners
are eligible. All 997 development rows stay in the denominator each way.
Numbers and comparable length alone did not protect meaning. Reject the
ranker. No translator weights were updated in the app by this experiment.

| Direction | Current | Reranked | Paired 95% interval for change |
| --- | ---: | ---: | ---: |
| Azerbaijani → English | 49.699 | 49.637 | −0.13 to +0.01 |
| English → Azerbaijani | 43.380 | 43.340 | −0.12 to +0.04 |

### Checking the training pairs against the dictionary

This collection reuses some sources from earlier work, including the
[TED training files](../spoken-translation.md#training-the-attention-layers).
The 12,703 count refers to the current fit. It does not measure net new
sentences across the project's history. Do not treat earlier internal
subdivisions of those training files as unseen tests of this model.

For a reproducible spot check, take the first 12 training pairs per
source kind sorted by SHA-256 of UTF-8 `train-audit-v1:` followed by the
Azerbaijani text. One catalog translation confused locking a screen with
dimming it. One caption changed a statement about where people get news
into a claim about harm to humanity. Even a credited source can contain
meaning changes.

The optional [dictionary check](anchors.py) uses the headwords pinned
at `91dca7255`. Find distinct Azerbaijani roots with matching English
glosses. Require one such match for each six words or fraction thereof
on the longer side and exclude semicolon lists. Match each word at most
once. As a control, rotate the English side by one within each source
kind and count the mismatches that still pass. The trainer sees only
original pairs.

| Training group | Available | Kept | Passing after shifting |
| --- | ---: | ---: | ---: |
| Credited software | 7,526 | 5,644 | 1,770 |
| Community software | 1,945 | 1,200 | 268 |
| Talks | 3,232 | 1,088 | 24 |

Adjacent software strings often share words. A match cannot verify that
each detail is correct, and paraphrases can fail this test. The 7,932
retained pairs produced 1,042 associations. On the same 997 development
passages the filtered model scored 49.649 into English (−0.050, paired
95% interval −0.12 to +0.02) and 43.398 into Azerbaijani (+0.018, −0.05
to +0.09). Keep both word selection experiments outside the product.
The separate keyboard model uses only the Azerbaijani side of the full
set and does not learn these translation links.

### Restoring typing variants

The spelling fit learns a binary decision at 238,390 ambiguous letter
positions from adjacent character sequences and surrounding vowels.
It retains 118,331 quantized coefficients. The experimental reader tries
these only after the normal spelling rules leave a lowercase candidate
unresolved, in a context with Azerbaijani letters. It leaves known words,
names, English words and previously protected expressions to the current
reader. It abstains when even one letter is too uncertain.

Each row below counts word edits against the original Azerbaijani after
simulating keyboard changes. Lower is better. The prose test assigns one
variant per passage. The others use three variants per original sentence.

| Group | Typing variants | Previous edits | New edits | Clean inputs changed |
| --- | ---: | ---: | ---: | ---: |
| Catalog development | 720 | 207 | 167 | 0 / 240 |
| Talk development | 720 | 437 | 393 | 0 / 240 |
| Tatoeba short dialogue | 480 | 151 | 151 | 0 / 160 |
| Development prose | 120 | 100 | 89 | 0 / 120 |
| Unseen catalog projects | 720 | 215 | 195 | 0 / 240 |
| Unseen talk captions | 720 | 518 | 428 | 0 / 240 |

On unseen talk captions the breakdown was 174 → 152 for plain letters,
185 → 144 for chat spelling with *w* and *ch*, and 159 → 132 for mixed
keyboards. None of the 86 constructed checks involving language switches,
proper names, URLs and literal spans changed. This checks for regressions.
It cannot prove that the existing translations of borrowed words are correct.


For an additional clean-input check, the first eligible sentence from
each excluded news article was deduplicated and sorted by SHA-256. All
1,200 sampled sentences produced the same spelling suggestions as before.
On the unchanged 48-passage fixed sample each way, both versions produced
byte-identical output for all 96 translations. The fixed scores stayed at
52.29 into English and 43.97 into Azerbaijani. The +1 targets remain
53.02 and 44.97 respectively.

For an independent end-to-end check, the `confirmation` group uses the
next 80 talk captions after the first 240. Each appears only once.
Rotate keyboard conditions by row before calling both translators. No
selection is made on whether the spelling changes.


For the 84 noisy talk inputs where the spelling reader changed its answer,
the English output score rose from 43.877 to 46.531. Fifty translations
scored higher, twelve lower and 22 were unchanged. This is a targeted
comparison. The original keyboard variants can share the same source
sentence. Do not substitute this figure for a full-sample gain.

In Chromium the 80 independent noisy inputs scored 41.758 before and
42.020 after, a gain of 0.262 chrF++. Four improved, one declined and
75 stayed the same. The paired 95% interval of −0.04 to +0.63 includes
zero. The direct improvement in spelling is clearer than the effect on
translation quality. This does not support a claim of a one-point gain.

The review implementation loads the letter model only for unresolved
Azerbaijani words. If unavailable it keeps the previous reader's output.
The extra JavaScript is about 1.43 MB uncompressed. The existing offline
download includes it. The raw bitext and the two 4B checkpoints are
excluded.

To verify the shipped reader, run `node tests/translation-accents.cjs`.
A separate example for manual review is *Dunen duwunduklerimi size dedim.*
The candidate restored *Dünən düşündüklərimi sizə dedim.* In Chromium
it produced “I told you what I thought yesterday.” The previous version
produced “Yesterday, I told you what I was talking about.”

## Sentence context and English keyboard mistakes

The second review uses the preceding app at `91dca7255` as its control.
Both builds have the original word-level accent reader. The new model
estimates a marked or unmarked letter using words on **both** sides.
It trains on the Azerbaijani sides of the same 12,703 pairs and two
news partitions. Article indices congruent to 5 modulo 8 are skipped.
News sentences are deduplicated after normalization and checked against
the same exclusions as the parallel data, plus catalog and speech
development and test text. The training stream repeats talks four
times and catalogs twice. It contains 27,172,246 characters with
9,490,216 supervised positions per pass. These are training exposures,
including repeats.

`fit_context.py` uses an embedding of width 16, two bidirectional LSTM
layers with 48 hidden units in each direction, a binary output and
two passes with different block boundaries. It folds the first projection
into a lookup table and exports signed 8-bit matrices with separate scales.
`check_context.py` compares the uncompressed checkpoint and JavaScript
decisions on the first 90 development captions. This checks the conversion.
Final translation quality is measured separately in Chromium.

The app keeps explicit marks, skips protected names and literals, and
looks for a neighboring keyboard correction before considering new ones.
It requires stronger evidence for unseen endings. Short ambiguous words
have additional grammatical checks. A local worker receives normalized
runs with no need for a remote prediction API. If it fails, translation
continues with the preceding spelling pass.

`fit_english.py` counts words in the English side of training and eligible
news sentences. Use the training CSV from
[AG News](https://github.com/mhjabreel/CharCnn_Keras/tree/master/data/ag_news_csv)
as `ag.csv` and the
[BBC News CSV](https://github.com/suraj-deshmukh/BBC-Dataset-News-Classification/tree/e337a35e552c65d996343f80e6403afad9367b3c)
as `bbc.csv` in a private folder. The script checks both digests. Use
Debian hunspell-en-us 1:2020.12.07-4 for the SCOWL dictionary. The
English reader stores 18,922 frequency-bucketed spellings and 4,225
extra veto spellings. It tries adjacent keys, letter transpositions,
omitted letters and accidental doubles only after the original reader.
A close contest leaves the word as typed. Capitalized words, established
English forms, URLs and identifiers are protected.

### Reproduction

Use the inputs above and PyTorch 2.7.1 CPU. The exports are written to
a fresh directory outside the repository. Run the conversion check
against a candidate containing that export. Backend and hardware changes
may affect floating point training.

```sh
T=scripts/translation-training
mkdir -p "$OUTPUT"
python3 -B "$T/fit_english.py" "$LAB" "$NEWS" "$OUTPUT"
python3 -B "$T/fit_context.py" "$LAB" "$OUTPUT"
python3 -B "$T/check_context.py" "$LAB" "$OUTPUT"
node tests/translation-keyboard-context.cjs
node "$T/check_browser.cjs" http://127.0.0.1:5116
```

Use a clean copy of the preceding app in `$CONTROL` on port 5115 and
the candidate on port 5116. The browser test checks simultaneous inputs,
a 3,000-character message, interrupted downloads, external requests and
agreement between selected text, batch translation and the two editors.

```sh
for test in 'en qwerty' 'en rotating' 'az rotating'
do
  set -- $test
  python3 -B "$T/keyboard_benchmark.py" "$LAB" "$1" both "$2" \
    http://127.0.0.1:5115 http://127.0.0.1:5116 --dist "$CONTROL" dist
done
```

### Comparing the two builds

Use 160 talk captions after the previous 320, sorted by the same hash,
and 240 Tatoeba dialogue lines sorted by Azerbaijani hash after excluding
repeated sides and development sides. Tatoeba is an evaluation source
here, with possible overlap with earlier investigations and unknown
base-model pretraining. Trained keyboard weights exclude these texts.
Both English conditions reuse the same 400 sources. One changes an
interior letter to a neighbor on the same QWERTY row. The other rotates
the three previous simulations of swaps, omissions and mixed slips.
Azerbaijani rotates missing marks, chat letters such as w and ch, and
mixed keyboard input. Retain rows with no eligible change. The pooled
score is corpus chrF++ across all 400, with paired 95% bootstrap intervals
for the change. Character edit counts compare the spelling line with
the original clean source. The scores compare **translations** against
the reference in the other language.

| Condition | Changed inputs | Source edits before → after | Translation before → after | Change and interval |
| --- | ---: | ---: | ---: | ---: |
| English adjacent key → Azerbaijani | 316 | 323 → 50 | 47.232 → 50.083 | +2.852 [1.87, 3.86] |
| English rotating → Azerbaijani | 308 | 58 → 30 | 50.394 → 50.728 | +0.334 [0.03, 0.67] |
| Azerbaijani rotating → English | 395 | 198 → 145 | 52.917 → 53.142 | +0.224 [0.01, 0.48] |

Deltas use unrounded scores. English adjacent-key changes improved 127
sentence scores and reduced 63. Other English mistakes improved 12 and
reduced four. The smaller gain into English came from only 23 changed
translations. Eleven improved and twelve declined. Assess spelling and
meaning separately. Matching one reference is an imperfect measure of
whether a translation preserves the intended meaning.

| Condition | 160 captions | 240 dialogue lines |
| --- | ---: | ---: |
| English adjacent key → Azerbaijani | 39.019 → 40.765 | 60.750 → 65.463 |
| English rotating → Azerbaijani | 41.141 → 41.271 | 65.668 → 66.345 |
| Azerbaijani rotating → English | 43.251 → 43.398 | 69.936 → 70.303 |

The float and compressed models agreed on 2,024 of 2,024 development
decisions, with 99.012% correct against the original marks. This is a
**letter** measure. Clean-input comparisons found no new edits across
1,200 Azerbaijani and 2,400 English news inputs. The latter are the first
eligible 6–30 word opening sentences from excluded AG News articles.
The protected-span probe changed one of 86 messages. It keeps *voobwe*
as typed while providing an internal reading. The known 48 clean FLORES
pairs in both directions produced all 96 preceding outputs unchanged.
Scores remain 52.29 into English and 43.97 into Azerbaijani, compared
with 57.20 and 45.00 for the archived Google sample. No new Google
comparison was made on noisy text. The reserved split stays unopened.

### Mixed conversation

`mixed-speech.js` recognizes a limited vocabulary of Russian expressions
written in Latin characters, including phonetic keyboard variants. A dative
pronoun in *Sənə vsyo ravno* means “It doesn't matter to you.” In *Biz
vsyo ravno gedəcəyik* the phrase modifies the action, “We'll go anyway.”
`chat-states.js` builds both sides of short answers about location, readiness,
knowledge and prices. The reader, batch translator and full-page editor
can reuse the same complete response.

Run `python3 -B "$T/mixed_speech_probe.py" 5115 5116` for the 24 authored
development examples. Scores rose from 51.704 to 80.708 with 19 improved
and three lower sentence scores. These cases informed the implementation
and have one possible English rendering each. They are useful for catching
regressions and provide no independent estimate of conversational quality.
For example, *o* leaves gender unspecified, and an English reference can
choose a different pronoun. A new evaluation should sample independently
translated everyday speech and messages before adjusting the rules again.
