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

## Sentence generation and independent subjects

The new [clause reader](../../dist/translator/permissions.js) separates
the person granting permission from the person acting. In *Müəllim bizim
çöldə oynamağımıza icazə vermədi*, the teacher did not let **us** play
outside. The dative belongs on the possessed action. A listener in the
dative can instead introduce an infinitive, as in *Mənə getməyə icazə
ver*. An ambiguous ending like *getməyinə* needs a disambiguating owner
before this reader will choose a person.

[Shared action construction](../../dist/translator/requests.js) inflects
singular and plural objects, including consonant changes, and binds a
recipient only to verbs that can take one. Requests, wishes, reports,
modal verbs, coordinated actions and completed events reuse the same
inventory. For past and future obligations, time and person go on
*olmaq* in *imzalamalı olduq* and *imzalamalı olacağıq*.

### Feature checks

Run `python3 scripts/translation-training/generation_checks.py OLD NEW`
with two local HTTP origins. At revision `e3ebd3091` and the new build,
Chromium translated the same 30 pairs both ways through the app. These
examples were **written for the feature**. The scores describe these
constructions only. They do not measure a general lead over another
translator. Several old translations are valid alternatives.

| Source | Old chrF++ | New chrF++ | Paired change, 95% interval | Better / worse / tied |
| --- | ---: | ---: | --- | --- |
| English | 59.007 | 95.353 | +36.346 [28.25, 43.61] | 24 / 0 / 6 |
| Azerbaijani | 81.302 | 93.710 | +12.408 [6.41, 19.03] | 13 / 1 / 16 |

The lower score was *Allow me to finish the work* against *Let me finish
the work*. The earlier version used *Let me finish the job*. Both convey
the request. The [regression suite](../../tests/translation-permission-clauses.cjs)
also checks ambiguity, conflicting endings and 336 combinations of
speakers, listeners, objects, tense and negation. Round trips verify
consistency only.

A separate check compared which **complete rules** fired via
`readMessage` before and after, without scoring the general neural path.
In each direction one reading changed among 139 distinct
[Azerbaijani-TueCL](https://github.com/UniversalDependencies/UD_Azerbaijani-TueCL)
grammar pairs. No readings changed on 356
[AZ-Eval](https://github.com/nihatgaribli/AZ-Eval) question pairs, the
first 200 speech test pairs ordered by SHA-256 of English text, or 997
development passages. AZ-Eval includes templated questions. The grammar
collection includes related variants. Neither measures spontaneous speech. Browser checks on the one affected
pair changed *The sea cannot sleep* to *Deniz can't sleep*. In reverse,
*Dəniz yata bilmir* became *Deniz yata bilməz*. The latter keeps the name,
but the general inability reading can differ from being unable to sleep
right now. The published reference uses *bilmir*.

The 48 fixed browser outputs in each direction were byte-for-byte
unchanged. The engine scored 52.29 into English and 43.97 into Azerbaijani.
Archived Google outputs scored 57.20 and 45.00 on those same inputs.

### Training the generator

In a **private research directory**, run the preparation instructions
above. Keep all checkpoints, texts and per-row outputs out of the site.
PyTorch 2.7.1 CPU and SentencePiece are also required for this section.
The [network](packed_network.py) reads the exact pinned pack layout. It
uses floating-point views of the fixed matrices for differentiation.
The [trainer](fit_generator.py) adjusts biases and normalization vectors
in the last two encoder layers and four recurrent decoder layers. It uses
teacher forcing with the complete 32,000-token output vocabulary. Neither
the original packs nor browser storage are modified.

```sh
T=scripts/translation-training
export OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1
python3 -B "$T/draft_news.py" "$LAB" "$NEWS"
for lang in az en
do
  python3 -B "$T/fit_generator.py" "$LAB" "$lang" --drafts "$LAB"
  python3 -B "$T/compare_generator.py" "$LAB" "$SITE_COPY" "$lang" 159
done
```

Use the private AG and BBC directory described above for `NEWS`. Use a
copy of the previous preview's dist directory outside the repository
for `SITE_COPY`. Drafts already generated by the earlier news experiment
can be reused. A different CPU kernel can produce a different draft.
Review the data again before accepting any new hash. Omit `--drafts` to
fit only subtitles and catalogs. Checkpoint numbers count batches.

The first run used 3,232 speech pairs, 1,658 catalog sentences and 4,006
news examples into English. Into Azerbaijani it used 3,232, 1,660 and
4,342 respectively. Only the news source side was synthetic. Exclusion
keys cover either side of the comparison sample, development prose and
Tatoeba as well as the speech and catalog validation sets. Neither new
external evaluation collection overlapped these fit inputs by normalized
sentence. As before, the 964 reserved pairs were not opened.

[The local browser comparison](compare_generator.py) quantizes the
midpoint update per vector to signed bytes and applies 60% to the
worker's copy after integrity checks. It uses the existing width-eight
decoder and ranking. The speech sample is the first 100 development rows
by SHA-256 of English text. Prose uses every twelfth development row
starting at zero-based row 80. These are development screens.

| Source | Sample | Current | Adapted | Change |
| --- | --- | ---: | ---: | ---: |
| Azerbaijani | 100 spoken | 42.618 | 42.422 | −0.196 |
| Azerbaijani | 77 prose | 47.160 | 46.654 | −0.506 |
| English | 100 spoken | 40.677 | 40.727 | +0.050 |
| English | 77 prose | 42.049 | 42.025 | −0.024 |

Lower next-token loss did not yield reliable gains in complete browser
translations. Keep these updates outside the app.

### Additional speech sources

[The source list](generation_sources.json) pins the two evaluation
collections and three additional sources to exact revisions and digests.
[The preparation script](speech_sources.py) matches previously uncovered
Azerbaijani TED captions against English talk transcripts. It first
excludes contiguous stretches already well covered by the original TED
files. English model drafts serve as search queries. For each match
require lexical evidence and neighboring matches consistent with the
same talk and order. Among 167 candidates, 152 pairs passed the additional
length and separation filters. These are automatic alignments of
published text, without individual human verification.

The Azerbaijani presidential speech CSV is `KaitlynVa`'s archive of
president.az material. See the [publisher's reuse terms](https://president.az/en/pages/view/site_info/about).
Of 1,792 sampled Azerbaijani sentences, 1,780 passed source back-translation
checks. The English is synthetic. Use this material only to generate
Azerbaijani, with the original Azerbaijani as the target. Political
speeches are a formal register. Keep them separate from everyday language.
No raw texts or tuned weights from this experiment are published.

```sh
export OMP_NUM_THREADS=1 MKL_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
for stage in draft align backtranslate az en
do
  python3 -B "$T/speech_sources.py" "$LAB" "$stage"
done
```

The final two commands start fresh from the original pack, using a
learning rate of 0.0005. This keeps the additional data experiment
separate from the broader run at 0.0008. Documents can share speakers or
subjects even when strings differ. Preserve the original split and
confirm improvements on independent speakers before releasing weights.

### Completed checkpoints

We checked the last update of each run separately on the next 128
development captions in the same hash order. This diagnostic uses one
greedy path with full-strength updates, without browser postprocessing.
It measures a different engine configuration from the product.

| Source | Original | Broad training | Additional speech |
| --- | ---: | ---: | ---: |
| Azerbaijani | 47.848 | 47.295 | 47.841 |
| English | 42.786 | 42.806 | 43.065 |

Run the following commands with the same private directories to reproduce
the diagnostic and test the most promising update in Chromium.

```sh
for lang in en az
do
  python3 -B "$T/compare_generator.py" "$LAB" "$SITE_COPY" "$lang" 316 --greedy
done
python3 -B "$T/compare_generator.py" "$LAB" "$SITE_COPY" az 6 --speech --greedy
python3 -B "$T/compare_generator.py" "$LAB" "$SITE_COPY" en 59 --speech --greedy
python3 -B "$T/compare_generator.py" "$LAB" "$SITE_COPY" en 59 --speech
```

The +0.279 into Azerbaijani had a paired 95% interval of −0.74 to +1.26.
At full strength in the browser the separate speech update changed 69 of
the original 100 spoken translations and scored 40.310 against 40.677.
On 77 prose rows it scored 41.789 against 42.049. Keep this update
outside the app too. Test on independently translated conversations and
compare candidate coverage by speaker and tense before another release.

## Conversational sentence generation

The baseline is `d0faf0dc3`. This update changes sentence construction,
spelling and the choice among existing on-device translations. The model
weights and bilingual example memory are unchanged. The keyboard data comes
from the app's conjugator via `scripts/keyboard_inflections.cjs --speech`.
Rebuild with the normal asset and offline scripts.

- The same spoken ending can signal a companion or a source. For instance
  *sənnən danışmaq* takes *səninlə*, while *sənnən soruşmaq* takes *səndən*.
  Other ambiguity checks protect actual nouns and adjectives.
- Permission, suggestions and unfinished actions compose with time,
  object and person. A past state such as *başım qarışıq idi* belongs to
  its owner. Reminders check who spoke and who was addressed separately.
  The reader preserves contextual alignment for incomplete selections.
- For simple short turns, check explicit question, person, negation, time
  and modality cues among eligible candidates before preferring model
  order. More complex possessive chains keep the previous coverage scorer.

### Browser comparison

| Azerbaijani into English | Pairs | Before | After | Change | Paired 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tatoeba conversation sample | 561 | 73.325 | 76.544 | +3.219 | +2.03 to +4.46 |
| Simulated texting subset | 128 | 69.850 | 76.947 | +7.097 | +3.70 to +10.68 |
| TED development captions | 310 | 46.435 | 46.366 | −0.069 | −0.29 to +0.16 |

These are corpus chrF++ scores with one English reference and 2,000 paired
bootstrap resamples. Of 255 changed clean outputs, 185 scored higher and
70 lower. For simulated typing the counts were 61 higher and 19 lower.
Reference similarity penalizes some valid paraphrases. There are also real
losses, including omitted modifiers and weaker emphasis. The two Tatoeba rows overlap.
Never pool them or report them as the general comparison against Google.

The TED check used the entire pinned `speech-dev.jsonl` from
`fit_generator.py`, in file order, with the same browser translator and
metric. Fourteen outputs scored higher, thirteen lower. No demonstrated
gain on these longer captions. An additional 43 authored examples used
during development rose from 55.743 to 71.844. Treat those as diagnostic
only, since they directly informed changes to the grammar.

The Tatoeba development file had exact memory coverage, so we excluded it. From
the pinned Tatoeba test file choose Azerbaijani lines of at least three
space-separated words with an English question mark or I, you or we. Remove
matches in either direction of the baseline transfer memory and deduplicate
both sides. Keep the first 280 of the resulting 841 in source order for
development. The remaining 561 are alphabetically skewed and earlier project
experiments have already used parts of this corpus. The 128 synthetic variants
apply informal endings and keyboard substitutions to a subset of those 561.
Neither set is a blind sample of everyday Azerbaijani speech.

To repeat, serve the baseline dist and candidate dist on separate loopback
ports. Set `BASE_DIST` to the baseline dist folder. Use the pinned
`tatoeba-test` file in the external directory described above. Both browser
runs receive only the Azerbaijani sources.

```sh
python3 -B scripts/translation-training/short_turns.py "$LAB" "$BASE_DIST" \
  http://127.0.0.1:5381 http://127.0.0.1:5383
node tests/translation-spoken-plans.cjs
node scripts/translation-training/check_browser.cjs http://127.0.0.1:5383
```

Also checked 42 complete-looking lines from
[the public Azerbaijani subtitle file](https://github.com/YunisMammadov/Tammy_Azerbaijan-subtitle/tree/be868936a677880c677e9fdb29866f5fb48e47a5)
for qualitative errors. The SHA-256 of `Tammy_Azerbaycan_2setir.srt` was
`de39583f72b7c1f8526d6091f32a350cec9562e7a4f7e9a7b8ef47df352a5384`.
There was no paired English reference in the check. Keep the source text
outside the repository. The fixed general test returned the same outputs
on all 48 rows per direction, 52.292 into English and 43.968 into
Azerbaijani. The separate 964 confirmation pairs per direction remain unused.
