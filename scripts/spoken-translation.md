# English–Azerbaijani translation

Tərcümə translates in the browser using Mozilla's English–Azerbaijani Bergamot models. The browser downloads a same-origin pack the first time it needs each direction, verifies each file's size and SHA-256 digest, and stores it on the device. English to Azerbaijani uses 35.6 MB and Azerbaijani to English uses 37.2 MB. To reopen the site offline, save the app in settings and use each desired language direction while online. Browser storage eviction can require a new download.

The page keeps the user's text on the device. Reviewed translations, Azerbaijani keyboard restoration, spelling suggestions, Latin-script Russian expressions and contextual grammar work alongside the sentence model. Each paragraph keeps its own result and the original line breaks. If a pack is unavailable, the dictionary and grammar supply a fallback. Unresolved source text appears between ⟦ and ⟧.

The optional `POST /api/translate` endpoint serves the bundled grammar and translation memory to API clients. It accepts JSON such as `{"source":"az","text":"Biz uje evdəyik."}` and returns `method: "rules"`, the translation, completeness, unresolved spans, spelling suggestion and character count. Responses use `private, no-store`.

Both entry points accept up to 3,000 Unicode graphemes, including spaces and paragraph breaks. An oversized paste stays in the browser field for editing. The endpoint returns HTTP 413.

To regenerate the lexical tables and offline asset versions, run `python scripts/version_assets.py` followed by `python scripts/build_offline.py`. The build uses the site's English definitions and bilingual examples to protect attested spellings. The pinned Tatoeba development pairs supply translation memory. See the attributions in `dist/translator/NOTICE.txt`.

## Plans and requests

The event reader pairs independently inflected actions and conditions, including the case of the person receiving a call or message. It recognizes a whole construction before using a dictionary answer. Reviewed examples take priority. A sentence with an unfamiliar main action still goes to the on-device pack. If a first translation loses a recognized opening condition, the browser can translate just the main action and restore the condition. No translation pack, saved-word keys or study formats changed.

Use the same browser runner with these separate checks.

| Check | Result | Scope |
| --- | --- | --- |
| `--plans` | 9/24 before, 24/24 after | Development cases for meaning, order, negation, timing and participants |
| `--plans-transfer` | 18/20 | Additional combinations written after implementation and kept separate |
| Existing default checks | 38/38 | Covers key details such as links, idiom senses and time expressions |

The additional set missed the requested wording for returning and talking after dinner, and for going on a walk by the sea. The checks look for specific elements. They can miss an acceptable paraphrase or pass a sentence with errors elsewhere.

The spelling audit flagged changes in 6 of 1,994 FLORES development passages, down from 56 in the previous version. It counts changed passages, including valid corrections. It does not measure accuracy. Separate chat tests cover alternate keyboards and genuine typos.

The broader check compares each system to the same human reference. The fixed sample contains 48 FLORES test passages per direction. Google translations are the archive distributed with Mozilla's evaluation data. Higher chrF++ means greater character and word overlap. This sample cannot establish a general ranking.

| Direction | Before (154bce18b) | With event and spelling changes | Archived Google |
| --- | ---: | ---: | ---: |
| Azerbaijani → English | 51.87 | 51.93 | 57.20 |
| English → Azerbaijani | 43.17 | 43.17 | 45.00 |

Only one of the 96 translations changed in this comparison. The focused gains were in conversational phrasing. No new neural weights were fitted.

Run against a local HTTP server serving `dist/` with Playwright and Chromium. The evaluation folder is from Mozilla's Firefox translation models. Keep all source passages and reference text outside the application.

```sh
node scripts/evaluate_translation.cjs "$URL" "$CHROMIUM" --plans
node scripts/evaluate_translation.cjs "$URL" "$CHROMIUM" --plans-transfer
node scripts/evaluate_translation.cjs "$URL" "$CHROMIUM" "$EVAL" --spelling-audit > changes.jsonl
node scripts/evaluate_translation.cjs "$URL" "$CHROMIUM" "$EVAL" --google-sample > sample.jsonl
python3 scripts/score_translation.py sample.jsonl
```

## December 3 evaluation

| Measure | Grammar and dictionary | Current browser translator |
| --- | ---: | ---: |
| Focused sentence meaning checks passed | 21/38 | 38/38 |
| FLORES development passages returning a complete result, English → Azerbaijani | 1/48 | 48/48 |
| FLORES development passages returning a complete result, Azerbaijani → English | 0/48 | 48/48 |

A focused check looks for specified elements of meaning. A complete result indicates that the engine returned text for the whole passage. Translation fidelity is measured separately against human references. On a separate FLORES test sample of 48 passages per direction, the site's chrF++ was **43.17 into Azerbaijani** and **52.04 into English**. Mozilla's archived Google outputs scored **45.00** and **57.20**, respectively. These scores measure overlap with the reference wording.

Mobile-sized Chromium tests covered the two editing fields, a cold offline reopen after saving the app and both packs, a first download interrupted and retried, spelling suggestions and the input limit. Both directions preserved every timestamp or year in two 3,000-character stress passages. Run `node tests/translation-pack-recovery.cjs` for worker and fallback regressions and `node tests/translation-offline.cjs` for spelling, grammar, and API checks.

Serve `dist` locally to run `node scripts/evaluate_translation.cjs LOCAL_URL CHROMIUM_PATH`. Add `FLORES_EVALUATION_DIR --coverage-sample` for development coverage or `FLORES_EVALUATION_DIR --google-sample` for the comparison. Pass the comparison's JSONL output to `scripts/score_translation.py` with SacreBLEU installed.

## Historical neural-engine experiments

The corpus and scores below describe the earlier Mozilla engine and its offline data preparation.

## Sources for this fit

| Input | Use |
|---|---|
| Nijat Zeynalov’s [47-book corpus](https://github.com/NijatZeynalov/Norvig-s-Spell-Checker-Algorithm-for-Azerbaijani-Language/blob/9b9037163379745764f8f12413487f309c12d65b/data/book_sentences_200k.txt) | Frequencies of printed verb forms. The source groups text from novels, reference books and four other fields. Some lines contain word fragments, so a full form must also pass the dictionary conjugator. |
| Peter M. Stahl’s [Leipzig web sample](https://github.com/pemistahl/lingua/blob/8aa23cd523c9e13464159e7f35571c1169c9ec94/src/accuracyReport/resources/language-testdata/sentences/az.txt) and Mozilla Common Voice’s [Azerbaijani Wikipedia sentences](https://github.com/common-voice/common-voice/blob/2e5d326e8e34e2365b80d6ff216d7788f5e448b4/server/data/az/wiki.az.txt) | Written forms and sentence punctuation. Together with the books, the trainer counted 2,156,125 written tokens. The Leipzig sample is training input for this project. |
| Söhbətgah 1 and 2, transcripts supplied by the site owner | The first 60 and 42 minutes respectively yielded 11,517 tokens. Dialogue provides evidence that speakers actually use the shortened endings. The training output contains no transcript passages. |
| Tatoeba contributors and Helsinki-NLP’s [Azerbaijani–English development split](https://github.com/Helsinki-NLP/Tatoeba-Challenge/blob/bd05f087e91e359a88594bd6d6c99a079e0ac621/data/dev/aze-eng/dev.txt) | Azerbaijani punctuation labels. English references are excluded from fitting. See the [publisher’s license and attribution notes](https://github.com/Helsinki-NLP/Tatoeba-Challenge/tree/bd05f087e91e359a88594bd6d6c99a079e0ac621#license). |
| Amerikanın Səsi, [video interview with Rasim Musabəyov](https://www.amerikaninsesi.org/a/rasim-musabeyov/3279453.html) | Usage evidence for the editorial rule treating *arxa plana keçmək* as losing prominence with abstract subjects. |

The first punctuation fit used 2,021 distinct utterances with question cues, including 312 questions. The December interview fit is documented below. The first two fits used a fixed 90% decision threshold. The current fit selects its threshold using grouped validation. Existing punctuation and recognizable embedded questions bypass this step. Source punctuation is a weak label, especially in automatic captions.

## Reproduce the first fit

For the historical fit, use the trainer at commit `34db3c37`. Download the pinned text files above as UTF-8. With the two original timestamped transcript exports, run from the repository root:

```sh
node scripts/train_spoken_forms.cjs \
  --written book_sentences_200k.txt --written az-web.txt --written wiki.az.txt \
  --captions 'sohbetgah1.txt@60' --captions 'sohbetgah2.txt@42' \
  --parallel tatoeba-dev.txt
python3 scripts/version_assets.py
python3 scripts/build_offline.py
```

Each caption cutoff is in minutes and excludes the cue starting at the cutoff. A written form needs two observations, a dictionary verb with the corresponding person and tense, and evidence for its contraction family. An alias that is itself a dictionary headword is excluded to protect words such as *gəlirsiz* (“without income”).

## Evaluation

Use the [separate Tatoeba test file](https://github.com/Helsinki-NLP/Tatoeba-Challenge/blob/bd05f087e91e359a88594bd6d6c99a079e0ac621/data/test/aze-eng/test.txt). The comparison excludes duplicate Azerbaijani source sentences and matches against the development file. The test runner uses the real browser engine twice, disabling the learned parameters on the first run. Four short lines from İTV and the Fərhad Pərvizi interview exercise recordings excluded from this fit. Earlier Sozler rules used material from these shows.

```sh
node scripts/evaluate_spoken_forms.cjs http://localhost:3000 tatoeba-test.txt tatoeba-dev.txt /usr/bin/chromium > comparison.jsonl
```

Scores below use SacreBLEU corpus chrF++ (word order 2, default character order 6). The metric measures overlap with one English reference. Azerbaijani pronouns often leave gender unspecified, and fluent English alternatives can receive different scores.

| Set | Sentences | Previous layers | Plus learned parameters |
|---|---:|---:|---:|
| Original Tatoeba conversational spellings | 25 | 70.26 | 73.22 |
| Tatoeba sentences with simulated contractions | 41 | 75.99 | 77.54 |
| Tatoeba questions with final punctuation removed | 50 | 57.85 | 58.30 |
| Tatoeba statements with final punctuation removed | 50 | 65.81 | 65.81 |
| Broadcast excerpts | 4 | 54.17 | 51.40 |
| Combined | 170 | 66.31 | 67.08 |

In the broadcast sample the interpreter still missed a programme title. The clause-level comparison and the broader bilingual meaning checks measure different things. Use a fresh recording and independent bilingual review before making claims about spontaneous speech generally.

## December 2 interview update

The [January Azerbaijani interview](https://president.az/az/articles/view/71213/print) and [official English edition](https://president.az/en/articles/view/71213/print) contain 51 corresponding speaker turns. Both editions are published by the Office of the President of the Republic of Azerbaijan under [CC BY 4.0](https://president.az/en/pages/view/site_info/about). The publisher credits no individual translation reviewer.

The trainer uses speakers to align editions because paragraph breaks change within answers. It measures 44 longer turns and 18 distinct Tatoeba development examples in both directions. Their lower-tail length ratios prompt another reading when an output for multiple sentences or semicolon-separated clauses is unusually short. Recovery translates those units individually, checks them, and only then joins them. It also learns three recurring bilingual openings. An opening can repair a doubled title when the input contains it once.

For the punctuation fit, 2,171,807 written tokens and the earlier 11,517 caption tokens yielded 2,158 examples with cues, including 353 questions. The Mozilla translation weights are the same. Training and evaluation ran locally.

The January and February print editions, with speaker labels and attribution, are archived in the project workspace under `sozler-evaluations/interviews`. With those text files and the inputs for the first fit above, the interview update can be reproduced at commit `eae22249` as follows.

```sh
python3 scripts/train_translation_coverage.py \
  ../sozler-evaluations/interviews/2026-01-05-az.txt \
  ../sozler-evaluations/interviews/2026-01-05-en.txt \
  tatoeba-dev.txt dist/translator/coverage.js --spoken-text january-az.txt
node scripts/train_spoken_forms.cjs \
  --written book_sentences_200k.txt --written az-web.txt --written wiki.az.txt \
  --written january-az.txt --captions 'sohbetgah1.txt@60' --captions 'sohbetgah2.txt@42' \
  --parallel tatoeba-dev.txt
python3 scripts/version_assets.py
python3 scripts/build_offline.py
```

### Browser evaluation

The comparison used the same local Bergamot packs before and after fitting, with 91 inputs in each direction. The bilingual February interview was excluded from fitting and used for diagnosing a duplicated form of address. It shares an interviewee with January. English-to-Azerbaijani chrF++ on the eight February turns moved from 62.72 to 62.73. Azerbaijani-to-English stayed at 68.24. All other comparison outputs were identical. The checks used the following sources.

| Source | Pairs | Selection |
|---|---:|---|
| [Munich TV interview](https://president.az/en/articles/view/71601/print) | 8 | Each question and answer as a complete turn, without the speaker label |
| [FLORES test files distributed by Mozilla](https://github.com/mozilla/firefox-translations-models/tree/e7957fc407441a5e3e35bbcbf9d60d9b35764618/evaluation/az-en) | 48 | First 48 paired rows sorted by SHA-256 of the Azerbaijani text. chrF++ was 44.96 into English and 41.46 into Azerbaijani. |
| [Unicode UDHR XML](https://github.com/unicode-org/udhr/tree/e6a1b6f8cb048fba115d6b81bab47875a4eca0d8/data/udhr) | 30 | All articles, aligned by number and excluding the preamble. The Azerbaijani edition traces to OHCHR. |
| [Pro Git Azerbaijani](https://github.com/progit2-aze/progit2/tree/9f5e87d19b622e05fd9f7cc215bcd39c79d5995b) and [English](https://github.com/progit/progit2/tree/a013e3230a1207cfa5ae94d28ba7d2021063c337) | 3 | Corresponding explanatory paragraphs from “About Version Control”, private evaluation |
| [Chai Khana](https://chaikhana.media/az/stories/1496/whispers-of-the-past-secrets-of-azerbaijani-families) and [Anar, translated by Vafa Talyshly](https://www.azeri.org/Azeri/az_latin/latin_lit/az_literature/short_stories/Anar/anar_telephone/anar_telephone_text/anar_telephone_eng.pdf) | 1 each | Brief personal study checks. Neither work is included in training or distributed with the app. |

In a separate browser fault test, the worker's first answer was deliberately replaced with only the first reference sentence, including its final period. On 12 long interview or declaration inputs, the updated engine recovered the independently translated final sentence in all 12. The previous engine recovered none. This measures response to a forced omission and does not estimate its frequency in normal use.

With punctuation stripped from distinct Tatoeba test utterances and development duplicates excluded, detected questions rose from 13 to 24 of 317. False positives rose from zero to one among 2,307 statements. All 33 existing browser meaning checks passed.

## Spoken question recognition

The updated question classifier uses inflected forms such as *haradadır* and *neçəyədir*, alternatives with *yoxsa*, and explicit question particles. It distinguishes *neçə* in a question from the quantifier *bir neçə*. The trainer includes 96 original question and statement examples alongside the previously listed corpora. The Mozilla neural weights are unchanged.

To reproduce this fit, run the January training commands above at this revision. The trainer loads [the contrast examples](content/translation/question-contrasts.txt) automatically. Of 929 distinct examples with recognized cues, 434 end in a question mark. The decision threshold uses five validation folds grouped by the final three words to keep common question templates together. The cutoff targets 95% precision on eligible out-of-fold corpus examples. The original examples are excluded from the cutoff calculation.

For everyday time questions with scheduling verbs, Interpret can supply the understood *saat* in *neçədə*. It also translates first-person plural proposals such as *sabah neçədə görüşək* in both directions with their intended mood. Price questions use *neçəyə*. Statements with *bir neçə* retain the meaning “several.”

### Evaluation

The baseline for this comparison is `eae22249`. Each Tatoeba test input contained one utterance ending in a period or question mark. The evaluator removed its terminal punctuation and excluded normalized duplicates from the supplied training texts. It ran both versions of the same local browser engine on a fixed, hash-selected sample of 100 questions and 100 statements, and on any additional inputs whose preprocessing changed. References and test labels were excluded from training and threshold selection.

```sh
node scripts/evaluate_question_recovery.cjs http://localhost:3000 eae22249 \
  tatoeba-test.txt tatoeba-dev.txt az-web.txt wiki.az.txt book_sentences_200k.txt \
  january-az.txt scripts/content/translation/question-contrasts.txt \
  sohbetgah1.txt sohbetgah2.txt > question-results.jsonl
```

The comparison measures punctuation recovery in written text as a proxy for undelimited speech. The balanced translation sample measures English reference overlap with SacreBLEU chrF++ (word order 2). The lexical comparison removes Unicode punctuation from hypotheses and references before scoring. Short inputs that depend on intonation can remain ambiguous even for a reader.

| Measure | Previous | Updated |
|---|---:|---:|
| Questions marked, out of 308 | 23 | 62 |
| Statements incorrectly marked, out of 2,175 | 1 | 1 |
| English chrF++ on 200 balanced items | 65.98 | 66.42 |
| English chrF++ with punctuation removed | 70.39 | 70.61 |

The phone-sized Interpret page passed checks for scheduling, pricing, and an indefinite statement, including editing from the English side. All 38 engine meaning checks passed. The remaining 246 missed question marks describe this detector only. The neural engine can still produce English questions without an input question mark.

## Conversational meaning in both directions

Interpret uses the conjugation wheel's verb forms to distinguish present advice from retrospective regret. *Gərək qiyməti əvvəlcədən soruşaydım* now yields “I should have asked the price in advance.” The same engine handles surprise with *sən demə*, relief with *yaxşı ki*, near misses, and the difference between a prohibition and an optional action. These changes run on the device with the existing translation packs.

| Checks | Previous release `64a6f0b2` | Updated |
|---|---:|---:|
| Meaning checks used during development, 16 per direction | 20/32 | 32/32 |
| Fresh sentences exercising the same constructions after implementation, 6 per direction | 2/12 | 12/12 |

The checks look for specific pieces of meaning. A sentence that conveys surprise can pass that check while still mistranslating a family relationship. The 12 fresh examples were written for this project and received no independent human rating.

The general comparison uses distinct English and Azerbaijani translations of the same 1,012 FLORES passages in both directions. Google hypotheses come from Mozilla's archived files. SacreBLEU corpus chrF++ with word order 2 measures overlap with the reference translation. A 48-passage reproducible sample in each direction produced identical Sozler outputs before and after the update. LocalDoc documents terminology errors in some Azerbaijani FLORES references. [Mozilla evaluation files](https://github.com/mozilla/firefox-translations-models/tree/e7957fc407441a5e3e35bbcbf9d60d9b35764618/evaluation) · [LocalDoc benchmark notes](https://huggingface.co/datasets/LocalDoc/en_az_translate_benchmark)

| Full FLORES test | Passages | Sozler chrF++ | Archived Google chrF++ |
|---|---:|---:|---:|
| Azerbaijani → English | 1,012 | 49.85 | 55.78 |
| English → Azerbaijani | 1,012 | 43.49 | 45.01 |

That release translated *sığın* as “shelter” in a list of large animals. The English reference names a moose. A live DeepL comparison was unavailable from the background test environment.

Run the evaluator against a local server with the chosen revision's `dist/`. Pass a Mozilla checkout's `evaluation/` directory for the Google comparison. Each JSONL record includes the direction, hypothesis and reference. The general comparison also includes Google's translation and the original row ID.

```sh
node scripts/evaluate_translation.cjs "$LOCAL_URL" /usr/bin/chromium --modal
node scripts/evaluate_translation.cjs "$LOCAL_URL" /usr/bin/chromium --transfer
node scripts/evaluate_translation.cjs "$LOCAL_URL" /usr/bin/chromium "$MOZILLA_EVALUATION_DIR" --google-all > comparison.jsonl
python scripts/score_translation.py comparison.jsonl
```

The scoring script uses SacreBLEU 2.6.0. Use `--google-sample` for the shorter comparison, or append `az` or `en` to evaluate one source language.

## Word meanings in context

Interpret reads nearby words to distinguish *sığın* in an animal list from the verb in *daxmaya sığın*. Other examples include *qaz* near wings or pipes, *çay* near a riverbank or a teacup, and English *crane* in a flock or on a construction site. Highlighting a word in the reader uses the surrounding sentence and returns the selected part. The correction runs on the device with the existing translation packs.

The [39 focused checks](content/translation/sense-checks.tsv) include inflected forms, conflicting clues and sentences where the previous reading was correct. Release `4d699cca` passed 14 of 39. The updated engine passed 39. These checks measure the specified meanings and were used during development.

We also inspected 23 Tatoeba sentence pairs in both directions. Six of the 46 translations changed the relevant word to match the reference, including “Is this river shallow?” and the bird sense of “cranes.” We used some of these examples to refine the context rules. A sentence such as *Çay təhlükəlidir* still gives little evidence for choosing between tea and a river. [Tatoeba sentence pairs](https://github.com/Helsinki-NLP/Tatoeba-Challenge/blob/bd05f087e91e359a88594bd6d6c99a079e0ac621/data/test/aze-eng/test.txt)

```sh
node scripts/evaluate_translation.cjs "$LOCAL_URL" /usr/bin/chromium --senses
```

## Past habits and getting used to an activity

*Əvvəllər burada işləyirdim* describes a former habit. *Evdən işləməyə öyrəşmişəm* describes something familiar now. *Evdən işləməyə öyrəşirəm* describes the adjustment in progress. Interpret uses the same inflection rules as the conjugation wheel to preserve these distinctions across persons, negation and questions. It translates the activity and its complements with the existing bilingual model. The usual translation handles unsupported constructions, including sentences with multiple subordinate clauses.

For a supported activity, the Azerbaijani alternatives can show the matching form of *alışmaq* alongside *öyrəşmək*. English alternatives can show “accustomed to” for the same reading. Purpose clauses such as “the knife is used to cut bread” keep their ordinary reading.

The previous release (`9c38101c`) passed 16 of 49 focused checks. This release passed all 49. The checks cover these meanings and include cases used to refine the implementation. They accept either familiar or polite second-person forms where English “you” allows both. The English and Azerbaijani inputs are in [habit-checks.tsv](content/translation/habit-checks.tsv) and [habit-transfer.tsv](content/translation/habit-transfer.tsv).

```sh
node scripts/evaluate_translation.cjs "$LOCAL_URL" /usr/bin/chromium --habits
node scripts/evaluate_translation.cjs "$LOCAL_URL" /usr/bin/chromium --habit-transfer
```

## Immediate events and waiting for an event

In *Mən qayıdana qədər burada gözlə*, the speaker returns and the listener waits. In *Evə çatan kimi mənə zəng et*, the listener makes the call upon arriving home. Interpret checks the connective and the participants in the whole translation. For supported everyday events it can also translate the main clause separately and rebuild the time clause using the conjugation wheel. The reader can see alternatives such as *çatar-çatmaz* and *qayıdana kimi* in Interpret. Comparisons with *kimi*, clock deadlines and “as soon as possible” use the existing translation path.

Run both sets against the same local browser and language packs to compare revisions. The 38 checks cover immediacy, waiting, changes of subject, negation and several non-temporal uses. They check particular meanings and include examples used during development.

```sh
node scripts/evaluate_translation.cjs "$LOCAL_URL" /usr/bin/chromium --time
node scripts/evaluate_translation.cjs "$LOCAL_URL" /usr/bin/chromium --time-transfer
```

## Azerbaijani texting in Tərcümə

The on-device spelling model uses frequencies and neighboring words from the usage-source manifest. For new word endings it checks the same noun tables and verb profiles used by the study tools. The private chat input contributes capped counts for dictionary words and licensed inflections seen in at least two conversations. The two WhatsApp exports and the paginated Telegram conversation each count as one source. The app ships aggregate data and authored rules.

Run `python scripts/build_keyboard_readings.py DIRECTORY [DIRECTORY ...]` with the usage-source files to reproduce both keyboard assets from the stored aggregates. To recompute those aggregates, pass each original ZIP with its own `--whatsapp` and the full set of HTML files for one conversation after a single `--telegram`. Version the assets and rebuild the offline package as for other translator changes.

Run `node scripts/evaluate_keyboard_readings.cjs FILE [FILE ...]` on held-out Azerbaijani texts. The evaluator applies reproducible mixed keyboard spellings to words in context, compares exact-spelling and contextual recovery, and measures edits to the original input separately. It uses source tokens as references, so expanding colloquial *orda* to *orada* also counts as an edit. The check measures source spelling. The browser translation checks exercise the English output independently.

## Routes, times and amounts

Tərcümə now checks the role of a location before translating a complete travel sentence. In *Gəncədən Bakıya*, the first place is the origin and the second is the destination. The spelling suggestion uses the same analysis for *Genceden Bakiya*. The conjugation engine supplies person, tense and negation. Unrecognized clauses go through the ordinary translator. The location checks cover the browser engine, the fallback API, book selections, mixed keyboard input and 364 directional checks across 14 cities.

An explicit AM or PM is read with the clock lesson's time parser. A move from one time to another is distinguished from the duration of an event. Numeric currency repairs require both the same amount and an explicit manat marker in the Azerbaijani input. Mixed currencies, protected addresses and quoted code are excluded.

To rebuild the place list, use Unicode [CLDR JSON 47.0.0](https://github.com/unicode-org/cldr-json/tree/47.0.0/cldr-json). For each language code in `az` and `en`, save `cldr-localenames-full/main/LANG/territories.json` as `territories-LANG.json` and `cldr-dates-full/main/LANG/timeZoneNames.json` as `cities-LANG.json` in the same local directory. Then run `python3 scripts/build_translation_places.py DIRECTORY`. The CLDR data is distributed under the Unicode license in `dist/translator/UNICODE-LICENSE.txt`. The generated file contains 373 pairs before filtering ambiguous labels and combining them with the app's local names.

### What changed in the comparison

The app continues to use Firefox translation models 2.1 locally. We compared the raw decoder on the first 120 FLORES development passages and another 120 with zero-based indices at least 120 and congruent to 2 modulo 7. Widening the search from three to six candidates increased chrF++ from 50.35 to 50.53 into English and from 43.15 to 43.24 into Azerbaijani. Combined elapsed decoding time went from roughly 147 seconds to 215 seconds on this host. These timings vary with load. Given the cost and small gains we kept the original width of three.

The fixed sample is 48 FLORES test passages per direction. Scores compare both translations with the same human reference. The archived Google output is distributed in Mozilla's evaluation directory. The intervals below resample whole aligned passages in pairs 2,000 times and report Sözlər minus archived Google. Repeated use of the sample limits what it can establish.

| Direction | Before (11fb86b52) | Wider search experiment | Current | Archived Google | 95% interval for difference |
| --- | ---: | ---: | ---: | ---: | ---: |
| Azerbaijani → English | 51.93 | 51.85 | 51.93 | 57.20 | −8.48 to −2.27 |
| English → Azerbaijani | 43.17 | 43.15 | 43.18 | 45.00 | −3.30 to −0.30 |

The fixed sample still favors archived Google. The focused checks remain at 24/24 for plans, 18/20 for the additional plans and 38/38 for the general meaning checks. There was no training on test sentences, human test references or Google outputs.

Run the fixed sample with the existing local browser setup. The scorer can require all expected IDs in both directions before it will produce scores.

```sh
node scripts/evaluate_translation.cjs "$URL" "$CHROMIUM" "$EVAL" --google-sample > sample.jsonl
python3 scripts/score_translation.py --require-set sample --interval sample.jsonl
```

Reserve the other 964 test passages per direction for confirmation. After a candidate leads in both directions, freeze the version, keep the exact sample from that version and run the remaining items once. Score them separately, then combine the two disjoint files to report all 1,012 passages per direction. Keep passages and outputs outside the application.

```sh
node scripts/evaluate_translation.cjs "$URL" "$CHROMIUM" "$EVAL" --google-holdout > confirmation.jsonl
python3 scripts/score_translation.py --require-set holdout --interval confirmation.jsonl
python3 scripts/score_translation.py --require-set all --interval sample.jsonl confirmation.jsonl
```

## What a person remembers and whether an action is optional

Tərcümə, Kainat and the reader share constructions for a remembered event. In
*Sənə nə dediyimi xatırlayırsan?*, the ending of *dediyimi* identifies the speaker.
The ending of *xatırlayırsan* identifies the listener. The same event takes a different
case in *Sənə nə dediyim yadındadır?* The reader can also recognize
*yadımdan çıxıb* and *yadımdan çıxmayıb*. Ambiguous short forms such as
*nə dediyini* may require an explicit owner to identify the speaker.

| English | One natural Azerbaijani reading |
| --- | --- |
| You don't have to come today. | Bu gün gəlməyə məcbur deyilsən. |
| You shouldn't come today. | Bu gün gəlməməlisən. |
| You must not come today. | Bu gün qətiyyən gəlməməlisən. |

The bare negative form in *-mamalı / -məməli* can express either a recommendation
or a requirement. For a clear prohibition, the English-to-Azerbaijani direction can
supply emphasis with *qətiyyən*. In open sentences the repair checks for an
attested infinitive and excludes inferences such as “You must not have seen me.”
Run `node tests/recall-readings.cjs` and `node tests/obligation-readings.cjs`
to check the browser fallback, translation endpoint and cross-feature behavior.

## Testing frequency adjustments on the local model

The January interview experiment uses the two official editions listed above.
For each of the 44 matched turns we counted target-language SentencePiece tokens
in the published translation and the raw local translation. For Azerbaijani input
we decoded 1,164 sentences. For English input we decoded 1,192. The translation
into English used the piece for “the” 1,159 times against 1,002 in the official
edition. Into Azerbaijani, *bir* occurred 306 times against 209. These differences
can reflect style, including how editors divide or condense a speaker's words.

The first trial adjusted the output biases of frequent function words and the
comma, with less weight for differences concentrated in a few turns. The second
trial kept only “the”, “of”, *bir*, *və* and *üçün*, with a stronger adjustment.
We evaluated each change using the untouched human reference on FLORES dev.
The pilot used the same 240 indices as the beam comparison above. The next
180 indices per direction satisfy i ≥ 120, i mod 7 ≠ 2 and i mod 3 = 1. Both
sets are separate from the FLORES test comparison.

| Direction | Pilot baseline | First trial | Narrow trial | Separate baseline | Separate narrow |
| --- | ---: | ---: | ---: | ---: | ---: |
| Azerbaijani → English | 50.353 | 50.284 | 50.411 | 50.600 | 50.445 |
| English → Azerbaijani | 43.148 | 43.167 | 43.161 | 43.366 | 43.301 |

The narrow change lost ground in both directions on the separate passages.
The app keeps its original model weights. The raw decoder scores in this table
exclude keyboard, grammar and other processing in the app.

### Reproduction

Install SentencePiece for Python and Playwright for Node. Serve the built dist
directory on localhost. Keep scratch files outside dist. Use the existing
Mozilla evaluation directory for the two dev runs only.

~~~sh
work=.cache/translation-audit
editions=../sozler-evaluations/interviews
python3 scripts/audit_translation_bias.py "$editions" "$work"
for lang in az en; do
  node scripts/probe_translation_pack.cjs "$URL" "$CHROMIUM" "$work" "$lang" interview base > "$work/train-$lang"
done
python3 scripts/audit_translation_bias.py "$editions" "$work" --fit
for lang in az en; do
  for split in pilot confirm; do
    for variant in base weights narrow; do
      if [ "$split" = confirm ] && [ "$variant" = weights ]; then continue; fi
      node scripts/probe_translation_pack.cjs "$URL" "$CHROMIUM" "$work" "$lang" "$split" "$variant" "$EVAL" > "$work/$lang-$split-$variant.jsonl"
    done
  done
done
~~~

Compute corpus chrF++ with SacreBLEU, word order 2, using the output and
reference fields for each run. The raw runner verifies each model digest before
adjusting a private memory buffer in a disposable browser. It never writes
the model back or loads the site's saved study data.

## Place names and reported events

The translator checks the grammatical role of a place in longer sentences.
A missing location can trigger one repeat translation using a familiar location
in the same case. The reader never sees the temporary place. The translator
keeps the first answer if the second one loses a recognized place, changes
figures or negation, or fails the direction checks. Names within quotations,
ambiguous names and titles are deliberately restricted. A named place alone
does not establish that the rest of a sentence is accurate.

In *Sərnişinlərə uçuşun təxirə salındığı bildirildi*, the passengers heard the
news and the flight was delayed. If the engine drops the flight, a second
reading makes this distinction explicit with *Sərnişinlərə bildirildi ki,
uçuş təxirə salınıb*. This path requires a recognized subject, a supported
event, and a verified third-person form. Other types of reported speech still
rely on the underlying model.

The place check uses 16 places and four new contexts per language, with
independently specified inflections. Each English result must retain every
expected place. Each Azerbaijani result must contain the expected case forms.
This check allows listed spelling variants but may miss valid paraphrases.

| Check | Before (64872f4c6) | After |
| --- | ---: | ---: |
| Place retention into English | 61/64 | 63/64 |
| Place and case retention into Azerbaijani | 56/64 | 63/64 |

Run against the locally served app with the original language packs.

~~~sh
node tests/translation-locations.cjs
node tests/translation-reports.cjs
node scripts/evaluate_translation_places.cjs "$URL" "$CHROMIUM" > places.jsonl
~~~

| Fixed FLORES sample | Before | After | Archived Google | Paired 95% difference |
| --- | ---: | ---: | ---: | ---: |
| Azerbaijani → English | 51.93 | 52.02 | 57.20 | −8.43 to −2.20 |
| English → Azerbaijani | 43.18 | 43.18 | 45.00 | −3.30 to −0.30 |

Scores are corpus chrF++ over 48 passages each way. Both directions remain
below the archived comparison. No test texts, human test references or
competitor outputs were used for training. The separate confirmation set
remains reserved.

On the **development** pilot described above, changing the decoder width
from three to six yielded a different string in just 42 of 240 inputs into
English and 28 of 240 into Azerbaijani. As a diagnostic only, selecting the
higher sentence-level chrF++ of the two using the development reference and
breaking ties in favor of width three gave corpus scores of 50.66 and 43.31.
Those are retrospective scores, unavailable in the app. The two settings
offer little diversity. There is no reference-based selection at runtime.

## Frequency, actions and people

*Həftəaşırı* and *iki həftədən bir* describe alternate weeks. *Həftədə
iki dəfə* describes two events in one week. In a past weather description
such as *Hər iki gün yağış yağdı*, *hər iki gün* refers to both days.
An explicit range such as *bir gündən bir həftəyə qədər* does not indicate
a schedule.

The translator reads direct instructions and reported instructions separately.
For an open sentence, it first tries the original. If that loses a recognized
interval, it can retry with a simple frequency, then replace a single matching
time expression. If the retry loses the marker, repeats it, changes digits or
has a conflicting time expression, the first translation stays in place.
The app also handles contrasts between two schedules in different word orders.
These rules cannot guarantee a correct translation of an unfamiliar instruction.

The 32 checks below are development examples. Each one checks for the
intended expression of time together with a key part of the event. They do
not assess all other words in the sentence. The test accepts both capital
and lowercase Azerbaijani dotted I. The same checks run against both builds.

| Schedule checks | Before (564a39efe) | After |
| --- | ---: | ---: |
| Azerbaijani → English | 6/16 | 16/16 |
| English → Azerbaijani | 4/16 | 16/16 |

~~~sh
node tests/translation-intervals.cjs
node scripts/evaluate_translation_intervals.cjs "$URL" "$CHROMIUM" > timing.jsonl
~~~

Other changes distinguish a nationality from a country in a predicate
and money paid for rent from a property offered for rent. The form for
inability in expressions like *hər beş uşaqdan ikisi üzə bilmir* comes
from the verb conjugator used by the study screens.

### Mixed speech experiment

The [Azerbaijani TED captions](https://github.com/ajinkyakulkarni14/TED-Multilingual-Parallel-Corpus/blob/53a9087f62daa95840fc81f42d47dec18702e1f3/Monolingual_data/Azerbaijani.txt)
and [original English talks](https://github.com/cristiandlahoz/data-extraction-TED-Talks-transcripts-for-NLP/blob/3665805debdfc271d1f10b00a268363f87f06697/ted_talks_en.csv)
are separate archives. The local model produced retrieval keys for
9,571 caption sentences. The aligner looked for ordered matches within
the original talks and checked length, figures, negation, punctuation
and Azerbaijani vocabulary. It kept 1,472 pairs across 62 talks.
These are automatic alignments. The training pairs used the published
text on each side. Model-generated retrieval keys were excluded.

The experiment mixed these pairs with the January interview, held
out entire talks and groups of interview turns, removed cross-split
repetitions and capped each side at 96 subword pieces. This left 2,011
pairs to fit and 374 to check. One pass adjusted 18,432 normalization
parameters per direction in a local copy. A lower next-token loss on
the held-out speech does not guarantee better generated translations.
The following scores measure complete passages in a disposable copy of
the raw browser decoder on separate FLORES **development** inputs.

| From | Set | Original | Adapted | Paired 95% interval for change |
| --- | --- | ---: | ---: | ---: |
| Azerbaijani | Pilot, 240 | 50.353 | 50.644 | −0.205 to +0.793 |
| English | Pilot, 240 | 43.148 | 43.580 | −0.016 to +0.929 |
| Azerbaijani | Confirmation, 180 | 50.600 | 50.462 | −0.656 to +0.409 |
| English | Confirmation, 180 | 43.366 | 43.214 | −0.671 to +0.359 |

Both initial gains disappeared on the disjoint development sample.
The app retains the original neural parameters. No captions, generated
drafts or experimental weights ship with it. No FLORES inputs,
references or comparator translations entered training.

### Browser validation

In an additional 20 independently written sentences, a manual check
found the intended schedule in all 20. Several results still missed a
different detail. For example, the English verbs for walking and driving
sometimes became plain movement, and a museum display became a screen.
This was a check of timing only. The additional examples stayed separate
from training.

The fixed comparison uses the original language packs and the app's
processing. The score did not change in either direction. The full
separate comparison remains reserved until both sample targets are met.

| Fixed sample of 48 per direction | Sözlər chrF++ | Archived Google | Paired 95% difference |
| --- | ---: | ---: | ---: |
| Azerbaijani → English | 52.02 | 57.20 | −8.43 to −2.20 |
| English → Azerbaijani | 43.18 | 45.00 | −3.30 to −0.30 |

## Travel, passengers and connected actions

The travel reader shares city names and inflection with the location reader.
It checks the whole route, including departure and arrival, before using
a composed translation. In *Avtobusu qaçırdığım üçün məni evə maşınla apardılar*,
the **-ım** in *qaçırdığım* identifies the person who missed the bus,
while *apardılar* supplies the people who drove. The sentence means
“They drove me home because I missed the bus.” Dropping either ending
can switch the actors. In *evdən çıxıb dayanacağa piyada getdim*, both
actions share the subject of *getdim*.

In longer prose, a separate pass can restore a missing mode of travel
when it recognizes the same destination next to a movement verb. It
leaves quotations, links, competing modes and ambiguous destinations alone.
The browser, selected text, typed spelling suggestions and rule API use the
same journey reader. The original neural packs are unchanged.

~~~sh
node tests/translation-journeys.cjs
node scripts/evaluate_translation_journeys.cjs "$URL" "$CHROMIUM" > journeys.jsonl
~~~

| Authored travel checks | Before (d68472764) | After |
| --- | ---: | ---: |
| Azerbaijani → English | 9/24 | 24/24 |
| English → Azerbaijani | 2/24 | 24/24 |

The browser checks selected details such as travel mode, negation,
destination and passenger. They allow some paraphrases and may reject
others. They are development examples, not a general score. The unit
suite also tests 432 combinations of directions, places and travel modes.

A manual review of 24 further sentences written after the change found
errors outside the main checks. For example, an icy road became an
“ice-cold” road, one question lost “also” and a bicycle trip shifted
from past to present. These examples stayed out of the implementation.

### Broader comparison

On the development pilot and confirmation indices defined above, the
original local decoder outscored each of four available archived alternatives
in Mozilla's evaluation directory. Values are corpus chrF++ against the
same human reference. The archived outputs were used for scoring only.

| Source and set | Original local | Bergamot tiny | NLLB | OPUS-MT | Argos |
| --- | ---: | ---: | ---: | ---: | ---: |
| Azerbaijani, pilot | 50.353 | 48.576 | 47.622 | 27.581 | 34.727 |
| Azerbaijani, confirmation | 50.600 | 48.855 | 47.068 | 29.118 | 35.443 |
| English, pilot | 43.148 | 42.279 | 39.647 | 23.432 | 25.523 |
| English, confirmation | 43.366 | 42.804 | 39.597 | 25.335 | 26.435 |

A second experiment ranked the original decoder's answer against the
mixed speech candidate above. When outputs differed, the original model
in the other direction scored the source given each candidate. The
lower total negative log likelihood won, with ties going to the original.
Only the source and the two local candidates entered selection. The human
reference was used for scoring afterwards. Google played no role in
selection. This was an offline experiment with the reconstructed model.

| Source and set | Original | Reverse selection | Paired 95% change |
| --- | ---: | ---: | ---: |
| Azerbaijani, pilot | 50.353 | 50.594 | +0.020 to +0.478 |
| Azerbaijani, confirmation | 50.600 | 50.636 | −0.326 to +0.385 |
| English, pilot | 43.148 | 43.616 | +0.225 to +0.753 |
| English, confirmation | 43.366 | 43.248 | −0.378 to +0.123 |

The initial gains did not hold up on both disjoint confirmation sets.
The site does not download the candidate or run an extra decoder.
As a separate diagnostic, lowercasing and stripping punctuation from all
three texts left the gap intact on these 420 development passages per
direction. Both shorter and longer passages showed a deficit.

After the journey changes, the unchanged fixed 48-per-direction sample
again measured 52.02 against 57.20 into English and 43.18 against 45.00
into Azerbaijani. The separate test confirmation remains reserved.

## Score lines, missed activities, shifts and calendar dates

The dictionary and translator now check the object and the verb together.
For example, *iki qol buraxdıq* says that we conceded two goals, whereas
*iki qol vurduq* says that we scored them. *Məşqi buraxdıq* says we missed
practice. A score and a margin are different quantities, so the rule for
“lost by three points” does not apply to “lost three points”. Both clauses
must be understood before the coordinated reading can take over. The same
search can bring up a relevant sense for *qol*, *buraxmaq*, *xal* or
*növbə* in the dictionary. Existing personal definitions keep priority.

The primary and secondary meanings are linked to the 2006 explanatory
and school bilingual dictionaries in the ranked audit and sense files.
For the sports use of *buraxmaq*, the two reports on lines
[641](https://github.com/NijatZeynalov/Federated-Learning-for-News-Categorization/blob/ece3d7aa368b3f9c112e403e65f9cddd72436f23/data/client_1.csv#L641)
and [3328](https://github.com/NijatZeynalov/Federated-Learning-for-News-Categorization/blob/ece3d7aa368b3f9c112e403e65f9cddd72436f23/data/client_1.csv#L3328)
illustrate how a team concedes a goal. The entries use original teaching
examples. The four primary comparisons are tied to their exact wording.

Calendar expressions use the date lesson's month and number endings.
The translator checks the month length, and leap years when supplied,
before giving the decoder a numeric version of a day written in words.
This helps it keep the day and the month in sentences with other verbs.

On 40 authored development checks the previous browser build passed
2/20 from Azerbaijani and 12/20 from English. The revised build passed
20/20 each way. These checks cover selected meanings, names and dates in
the examples used to develop the rules. They do not measure performance
on unfamiliar prose. Reproduce the checks with a local server serving dist.

~~~sh
node scripts/evaluate_translation_outcomes.cjs "$URL" "$CHROMIUM"
node tests/translation-outcomes.cjs
node tests/context-search.cjs
~~~

### Back-translation experiment

As an independent experiment, the reverse language pack drafted a source
for 1,664 published sentences per language. Originals were sampled at most
once per article, using the same Azerbaijani news archive and a
[collection of English BBC articles](https://github.com/suraj-deshmukh/BBC-Dataset-News-Classification/tree/e337a35e552c65d996343f80e6403afad9367b3c).
Filtering checked numbers, length, script, punctuation and repetition.
The 1,502 English targets and 1,529 Azerbaijani targets that remained
were each mixed with the same 360 training pairs from the spoken
material above. The 374 held-out speech pairs were kept separate.
All generated text was on the input side. No benchmark inputs, references
or competing translations were used to fit either candidate.

The experiment updated 18,432 normalization parameters per direction
for one pass, using AdamW at 0.00036 with a squared distance penalty
of 0.01 from the initial parameters. As above, a disposable browser
ran each raw decoder on the two development sets. Intervals use 2,000
paired resamples of the same passages, seed 89237354.

| From | Development set | Original chrF++ | Candidate | Paired 95% change |
| --- | --- | ---: | ---: | ---: |
| Azerbaijani | 240 | 50.353 | 50.262 | −0.482 to +0.316 |
| Azerbaijani | 180 | 50.600 | 50.135 | −1.062 to +0.109 |
| Azerbaijani | Combined 420 | 50.455 | 50.209 | −0.600 to +0.103 |
| English | 240 | 43.148 | 43.488 | −0.052 to +0.743 |
| English | 180 | 43.366 | 43.424 | −0.438 to +0.586 |
| English | Combined 420 | 43.237 | 43.462 | −0.070 to +0.522 |

The Azerbaijani → English candidate fell behind on both sets.
The gain in the opposite direction was small enough to be consistent
with chance. Neither candidate, source collection nor generated text is
included in the site. It still uses the original language packs.

A separate trial chose among the unchanged pack, the earlier speech
candidate and the news candidate by agreement alone. It selected the
translation with the highest sum of pairwise sentence chrF++ in both
directions, breaking ties in favor of the original. References entered
only after selection. The pilot improved from 50.353 to 50.553 into
English and from 43.148 to 43.658 into Azerbaijani. Both confirmation
scores slipped, from 50.600 to 50.566 and from 43.366 to 43.292.
The app therefore runs a single unmodified pack in each direction.

An additional set of 32 development sentences exposed missing details
in longer contexts. In a single unambiguous goal statement, the translator
can now correct a reversed scoring verb while retaining the surrounding
wording and inflection. With a recognized result followed by *çünki*
or “because”, the reason can still be translated freely. These changes
do not cover all longer sentences. For example, a night shift can still
lose the night-time detail, and a message about teammates being concerned
can reverse who is worried about whom. These were qualitative checks.

The app passed 24/24 planning checks, 18/20 additional planning checks
and 38/38 core meaning checks. The two additional planning misses remain.
The fixed sample of 48 per direction was unchanged at 52.02 vs 57.20
for Azerbaijani → English and 43.18 vs 45.00 for English → Azerbaijani.
The comparator is the archived Google output. The full, separate test
remains reserved until both sample thresholds are met.

## Who worries about whom

In *Sən mənə görə narahatsan?* the speaker wants to know whether the
listener is worried about them. In *Sən məni narahat edirsən* the
speaker is the one being bothered. The reader checks the postposition,
object case and verb before choosing the English subject. The same
distinction separates *itdən qorxmaq* from *iti qorxutmaq*.

The contrast is documented under *narahat*, *nigaran* and *concern* in
the school Azerbaijani–English and English–Azerbaijani dictionary.
The explanatory dictionary of Azerbaijani, volume III, covers *qorxmaq*
on page 181, *qorxutmaq* on page 183, *narahat* on page 457, *nigaran*
on page 489 and *növbə* on page 503. The generated examples are our own.

A work shift, a queue and a turn have separate readings. *Növbəm bitən
kimi* can introduce a longer statement. Its time clause can translate
separately from an unfamiliar main clause. In complete readings the
noun declension and verb generators supply the case and personal endings.
Kainat uses the same readings to choose the entry and sense. Unrecognized
arguments, additional clauses and ambiguous uses still need the general
translator. Azerbaijani *o* leaves gender open.

The browser check in `scripts/evaluate_translation_roles.cjs` uses 32
authored sentences per direction. The previous revision passed 19/32
into English and 22/32 into Azerbaijani. The first grammar pass missed
the queue in a sentence with a duration and a day. These are development
checks of selected facts. They do not score overall fluency. The second
round used an additional 32 qualitative examples. One failure involved
a night shift and an inability to come to practice. Another reversed the
participants after adding “really” before “worried”.

`node tests/translation-roles.cjs` checks 49 examples through the
translation engine and endpoint, 224 combinations of subjects and objects
in both directions, typing variants, selections in the reader, paragraphs
and sentences that must bypass the rules. `node tests/context-search.cjs`
checks the Kainat links and a synthetic saved vocabulary snapshot.

### Adjusting the strength of the decoder history

This offline trial used the previous speech and news material with
3,513 training pairs into English and 3,540 into Azerbaijani. The
374 held-out speech pairs were kept separate. Each of 24 scalar values
adjusted all 384 gains and biases together in a normalization layer.
The model occasionally saw an unknown token in place of one earlier
target token. The source and target labels stayed intact. This tests
whether reducing reliance on the preceding output improves faithfulness.

The fit used one pass, seed 143, Adam at 0.0032, a squared distance
penalty of 0.21, a maximum change of 9.5% per layer and a 9% chance of
masking each non-final token in the decoder history. We scaled logits by
0.8 and downweighted very high token losses. The fit loaded no FLORES
text, references, comparator output or personal data. The raw local
decoder used its usual beam width of three for scoring. The intervals
below use the same 2,000 paired resamples as the previous trial.

| From | Development set | Raw local chrF++ | Candidate | Paired 95% change |
| --- | --- | ---: | ---: | ---: |
| Azerbaijani | Pilot 240 | 50.353 | 50.368 | −0.350 to +0.388 |
| Azerbaijani | Confirmation 180 | 50.600 | 50.309 | −0.789 to +0.199 |
| Azerbaijani | Combined 420 | 50.455 | 50.343 | −0.416 to +0.206 |
| English | Pilot 240 | 43.148 | 43.389 | −0.050 to +0.561 |
| English | Confirmation 180 | 43.366 | 43.522 | −0.233 to +0.571 |
| English | Combined 420 | 43.237 | 43.444 | −0.034 to +0.445 |
| English | Remaining 577 | 42.725 | 42.914 | −0.046 to +0.410 |
| English | All 997 | 42.942 | 43.139 | +0.038 to +0.359 |

The remaining 577 English inputs are the complement of the pilot
and confirmation indices in FLORES dev. All three point estimates for
English input are positive. Each individual interval still includes zero.
The combined interval only reflects passage sampling. Trying multiple
models on the development data can inflate the apparent benefit.

A separate experiment favored the second translation only when it
matched more of the source nouns and adjectives in the local dictionary,
including case and possession variants. The selector used neither the
reference nor any competitor text. On the first 420 passages into
English it chose the alternative 22 times and changed 50.455 to 50.526.
Into Azerbaijani it chose the alternative 13 times and lowered 43.237
to 43.181. The app skips this additional decoding pass.

### Longer passages and short replies

Applying the English to Azerbaijani calibration to every input took
the supplementary planning check from 18/20 to 19/20 but lost a
previously correct core meaning, from 38/38 to 37/38. We rejected
that configuration. The next trial used the same long-passage
boundary as the app's completeness check, at least 14 sequences of
letters or digits. The raw decoder on the 885 longer development
inputs went from 43.062 to 43.262. For 112 shorter ones it went from
41.181 to 41.331, with a wide paired interval of −0.466 to +0.759.

| English source | Original | Adjust every passage | Adjust only longer passages | 95% change for longer-only policy |
| --- | ---: | ---: | ---: | ---: |
| FLORES development, 997 | 42.942 | 43.139 | 43.129 | +0.032 to +0.346 |
| Independent speech, 374 | 54.387 | 54.191 | 54.297 | −0.400 to +0.207 |

The speech check was less favorable than the prose check. One of 375
reserved pairs exceeded the fit's 96-token limit and was excluded by
the same filter as in the training script. Neither these held-out pairs
nor the general development passages were used to fit the adjustments.
The longer-only trial preserved 24/24 planning, 18/20 supplementary
planning and 38/38 core checks. These checks measure selected facts
and cannot guarantee that other speech always retains its meaning.

### Decision and browser results

The longer-passage trial also fell from 43.18 to 43.06 on the fixed
English-to-Azerbaijani sample. Together with the speech results this
argues against switching profiles on a phone. Neither experimental
adjustment is enabled. The browser keeps the original free packs.

With the new grammar readings, the browser passed 32/32 role and
schedule checks each way, up from a combined 41/64. It retained
24/24 planning checks, 18/20 supplementary planning checks and 38/38
core meaning checks. To repeat the new development check, serve
`dist/` locally and run the following commands.

~~~sh
node tests/translation-roles.cjs
node scripts/evaluate_translation_roles.cjs http://127.0.0.1:4173 /usr/bin/chromium
~~~

| Fixed sample, 48 each way | Sözlər chrF++ | Archived Google | Paired 95% difference |
| --- | ---: | ---: | ---: |
| Azerbaijani to English | 52.02 | 57.20 | −8.43 to −2.20 |
| English to Azerbaijani | 43.18 | 45.00 | −3.30 to −0.30 |

The improvements in these particular sentences did not move the fixed
comparison. The general translator still trails the archived comparator
in both directions. The separate test remains reserved.

## Permission, failed actions and saved work

A person can be permitted to do something and still be unable to do it.
The new shared reading uses the person in the dative, the action in
the dative infinitive and the finite form of *icazə vermək* to tell
who let whom act. *İcazə verilmədi* describes a refusal. *Mümkün olmadı*
describes failure without assigning blame. For example, *sənədi açmaq
mümkün olmadı* keeps the document in the English answer, even before
a separate request to retry. *İcazə versən, …* can introduce a polite
request.

In software, *dəyişikliklər yadda saxlanıldı* means that changes were
saved. A human memory or a rescue needs different wording. The translator
uses the existing digital sense of *yadda saxlamaq* in Kainat and the
noun and verb inflections from the site's grammar tables. It recognizes
specific digital objects, including their possessive forms. An unrecognized
object or a longer unparsed clause still goes to the existing translator.

For independent examples of this usage, see the MediaWiki localizations
in [Azerbaijani](https://github.com/wikimedia/mediawiki/blob/master/languages/i18n/az.json)
and [English](https://github.com/wikimedia/mediawiki/blob/master/languages/i18n/en.json).
The Git blobs used here were 0ca06a5c1983725f1ce0b340050078b5a99a65a6
and 80dc203a01d4172ad69ad0ce348de4138963aa51. These localizations
include paraphrases and different grammatical styles. Use them as
evidence of terminology and usage, with the appropriate context.

The browser passed 32/32 targeted examples each way, up from 26/32
into English and 24/32 into Azerbaijani on d20e3fd06. These are authored
development prompts with checks for particular meaning and wording.
They can miss valid paraphrases and cannot establish overall quality.
Unit tests check another 269 round trips and negative controls, including
unrelated uses of “saved” and “let me know”.

~~~sh
node tests/translation-permissions.cjs
node tests/context-search.cjs
node scripts/evaluate_translation_permissions.cjs http://127.0.0.1:4173 /usr/bin/chromium
~~~

### Source attention experiment

Could preserving the source more strongly help beyond individual examples?
In a local experiment, each of the four decoder layers learned two bounded
scales per cross-attention head, one for queries and one for values.
All 64 scales started at one. The training pass included int8 rounding of
the weights and the corresponding floating point bias change. Gains were
limited to 18% in either direction. Adam used a learning rate of 0.006,
seed 143 and a squared penalty of 0.008 on the sum of squared changes.
The loss gave greater weight to less frequent target pieces and downweighted
very high-loss observations. Training used a shortlist including the
batch targets, 1,792 frequent pieces and 1,152 random draws.

The training set combined the independent interview and speech sources
above with news containing synthetic sources and human targets, and
696 longer MediaWiki localization pairs. Removing duplicate pairs and
limiting either side to 96 pieces left 4,209 training cases into English
and 4,236 into Azerbaijani. We kept the same 374 speech pairs apart.
No benchmark sources, human evaluation references, Google output or
personal data were used in this fit.

| Source | Raw phone model, 420 dev passages | Attention trial | Paired 95% change |
| --- | ---: | ---: | ---: |
| Azerbaijani | 50.455 | 50.319 | −0.431 to +0.144 |
| English | 43.237 | 43.370 | −0.163 to +0.453 |

Both intervals include zero. Despite improved likelihood with the correct
prefix supplied, neither adjustment earned a place in the app.

### Can the decoder choose a better sentence?

A second experiment kept as many as eight alternatives from a floating
point reconstruction of the local model with the full vocabulary. We
included the browser's original output and discarded duplicate strings.
Each candidate received forward and reverse probabilities from the
unchanged models. The reverse probability measures how well the candidate
predicts the original sentence. For agreement we averaged the overlap
of character sequences of lengths one through four with the other
candidates. No selection method had access to the reference or a
competitor's output.

| Method | AZ→EN pilot | AZ→EN confirmation | EN→AZ pilot | EN→AZ confirmation |
| --- | ---: | ---: | ---: | ---: |
| Original raw browser | 50.353 | 50.600 | 43.148 | 43.366 |
| Forward probability per token | 50.600 | 50.895 | 43.447 | 43.465 |
| Reverse probability per token | 50.565 | 50.476 | 43.419 | 43.568 |
| Agreement | 50.660 | 50.705 | 43.574 | 43.626 |
| Sum of forward and reverse log probabilities per token | 50.596 | 50.497 | 43.432 | 43.550 |
| Mean log probability plus agreement | 50.655 | 50.508 | 43.461 | 43.443 |
| Previous method with a length bonus | 50.674 | 50.558 | 43.515 | 43.430 |

The pilot contains 240 passages each way and the confirmation set
contains 180 different ones. They use the same indices as the earlier
experiments. These are development scores. The modest changes do not
justify a second pack, parallel decodes or a server. The app continues
to use a single local model in the selected direction.

### Browser comparison after adding the readings

All 29 regression suites and 49 phone-size interface checks passed.
The meaning checks stayed at 24/24 for plans, 18/20 for the additional
plans and 38/38 for core meaning. The fixed sample did not change.

| Fixed sample, 48 per direction | Sözlər chrF++ | Archived Google | Paired 95% difference |
| --- | ---: | ---: | ---: |
| Azerbaijani to English | 52.02 | 57.20 | −8.43 to −2.20 |
| English to Azerbaijani | 43.18 | 45.00 | −3.30 to −0.30 |

The one-point milestones are 53.02 and 44.18, respectively. The
separate test is reserved for a future candidate that clears both
archived comparison thresholds on the fixed sample.

## Keeping the day, time and meal in a translation

The date lesson distinguishes seven weekdays. The decoder can confuse
them, especially *cümə axşamı* (Thursday), *cümə günü axşam* (Friday
evening) and *çərşənbə axşamı* (Tuesday). The translator uses the same
weekday names as Saat və tarix and checks the day and any explicitly
stated part of the day together. A bare *bazar* can also be a market.
If an expression is ambiguous or there is more than one candidate day,
the check leaves it to the original model.

We also check whether a meal is breakfast, lunch (*nahar*) or dinner
(*şam yeməyi* or *axşam yeməyi*). A change of noun can require a new
case ending. For example *nahardan sonra* and *axşam yeməyindən sonra*
both mean “after” a meal. The latter refers to dinner. This distinction
is useful when making plans, with exceptions for regional uses of dinner
and expressions such as “school dinner”.

The 104 authored prompts use seven days in four contexts and three meals
in eight contexts, in each direction. They check selected details of a
response. These development checks do not measure general fluency. We
strengthened them to check the action when asking who prepared a meal,
plural weekday expressions and the difference between evening and a
weekday containing *axşamı*. Reapplying the same checks to the saved
baseline responses from 156d148c gave 40/52 into English and 36/52 into
Azerbaijani. The new browser results were 52/52 in each direction.

~~~sh
node tests/translation-schedule.cjs
node scripts/evaluate_translation_schedule.cjs http://127.0.0.1:4173 /usr/bin/chromium
~~~

### Can training improve the choice between alternatives?

We tested two approaches. Both used 1,536 independent training pairs in
each direction. These included 864 speech and interview pairs, 576 news
pairs with synthetic sources and human targets, and 96 localization pairs.
The original model produced up to five alternatives per pair. A sibling
penalty of 0.42 encouraged different word choices. The 11,738 distinct
candidate strings across these lists received sentence chrF++ scores
against the training translations. Only the training examples supplied
learning targets. Tests, Google outputs and personal data stayed outside
the fit.

1. We updated the decoder's normalization parameters using the difference
   in preferences between stronger and weaker candidates. This improved
   four additional choices out of 264 reserved comparisons. In the browser
   the direction from Azerbaijani lost 0.104 on the first 420 development
   passages. English as the source gained 0.133. Both paired intervals
   included zero.
2. We trained a separate scorer to choose between alternatives. It uses
   character and word overlap, consistency of numbers and capitalization,
   links in the local lexical tables, language frequencies and agreement
   among the candidates. The 108 features were centered within each group.
   We set aside every eighth group with index 5 modulo 8. The predictors
   were standardized ridge regression with penalty 1,150 and 140 small
   regression trees with at most 9 leaves each. We averaged the two scores
   and froze the selection rule before the 577-passage and speech checks.

For the second experiment we used the unmodified model with eight
full-vocabulary alternatives plus the browser output, discarding duplicates.
An evaluation script read the chosen indices after selection. We compared
them with the original **raw** browser model, before any contextual rules.
Intervals use 2,000 paired bootstrap draws with seed 20261226.

| Direction | Source | Raw baseline | Scorer | Change with 95% interval |
| --- | --- | ---: | ---: | --- |
| AZ→EN | First 420 development passages | 50.455 | 50.767 | +0.312 [+0.009, +0.598] |
| AZ→EN | Other 577 passages | 49.067 | 49.102 | +0.035 [−0.213, +0.294] |
| AZ→EN | All 997 development passages | 49.658 | 49.811 | +0.153 [−0.034, +0.340] |
| AZ→EN | Separate 374 speech examples | 58.694 | 59.479 | +0.785 [+0.332, +1.247] |
| EN→AZ | First 420 development passages | 43.237 | 43.770 | +0.532 [+0.235, +0.827] |
| EN→AZ | Other 577 passages | 42.725 | 42.932 | +0.208 [−0.053, +0.476] |
| EN→AZ | All 997 development passages | 42.942 | 43.287 | +0.346 [+0.147, +0.546] |
| EN→AZ | Separate 374 speech examples | 54.387 | 54.842 | +0.455 [+0.013, +0.888] |

A smaller scorer uses just 75 features, no monolingual counts, a single
language pack and a single ridge model. It chooses among the eight
alternatives without the original browser answer. In a reconstruction
it gained 0.095 and 0.337 on all 997 passages and 0.729 and 0.342 on speech,
respectively, into English and Azerbaijani. In JavaScript the lightweight
selector made the same choices as its Python implementation on 375
reserved training groups. In the experimental WebAssembly decoder the
tokenization matched SentencePiece on 510 checks. These checks establish
portability only. They are separate from any score of the app against
Google.

### Earlier actions in a time clause

In *Sən gələndə mən artıq evə getmişdim*, the speaker had already gone
home when the listener arrived. The first verb marks the reference time.
The second verb supplies a different subject and an earlier action. The
same construction works with *hələ ... -məmişdi* for an action that had
not happened yet. The translation uses the shared verb tables for *-anda*
and the past perfect, and the English principal parts for past tense and
participles. It generates the reference clause separately from the action
clause. An unrecognized argument, a question or an extra modifier falls
through to the existing translator.

The schedule runner also checks 48 combinations per direction, six time
clauses with four earlier actions in affirmative and negative form.
These check for explicit grammatical details such as *artıq* and *hələ*.
They can reject reasonable paraphrases that leave the timing implicit.

| Focused checks | Baseline AZ→EN | Updated AZ→EN | Baseline EN→AZ | Updated EN→AZ |
| --- | ---: | ---: | ---: | ---: |
| Days and meals | 40/52 | 52/52 | 36/52 | 52/52 |
| Event order | 15/48 | 48/48 | 7/48 | 48/48 |
| Total | 55/100 | 100/100 | 43/100 | 100/100 |

The event-order baseline was recorded with the day and meal changes
already in place. The same checks were applied to saved responses from
each stage. These scores describe individual facts in constructed examples.
They cannot be substituted for the fixed comparison.

### Measuring gains against a previous Sözlər version

Use the exact same ID, source text, human reference and archived comparison
in each run. The optional gain check requires a complete named split in
both directions. It compares unrounded corpus scores and returns a failure
status if either direction misses the requested increase. It preserves
the original paired interval against Google and can report a separate
paired interval relative to the earlier version.

~~~sh
python3 tests/translation-score.py
python3 scripts/score_translation.py --require-set sample --interval \
  --baseline previous.jsonl --require-gain 1 candidate.jsonl
~~~

### Browser integration and safeguards

An isolated browser trial tried both directions with the same approach.
The lightweight selector used one active pack and a small WebAssembly
decoder to generate up to eight candidates. It selected a different path
on 47 out of 99 inference calls on the fixed comparison. On the 48 passages
each way it went from 52.02 to 51.53 into English and from 43.18 to 43.89
into Azerbaijani. The paired 95% intervals on those gains were
[−1.39, +0.44] and [+0.05, +1.46] respectively. This is a small reused
sample. The separate test remains reserved.

The 997-passage comparison gave a positive paired interval only for
English input, from +0.142 to +0.526 for the lightweight scorer. This
is the direction enabled in the preview. The Azerbaijani source path
continues to use the original decoder. Both share the time corrections.

For a separate experiment we also scored the training alternatives with
both models, including how well each candidate predicted each piece of
the original. The combined model had 180 features. On the 420-passage
development set this gave +0.312 into English and +0.354 into Azerbaijani.
These do not justify having to run two packs on the phone.

The preview adds about 23 KB to the offline site for the one-pack decoder,
ranking weights and worker integration. Its WebAssembly memory is about
36.25 MiB. Browser resources, download buffers and vocabulary storage add
to this. Only the exact verified English-source Mozilla pack is eligible.
HTML selections, longer inputs and unsupported cases still use Bergamot.
The optional worker is terminated before changing engines. A simulated
missing WebAssembly file fell back to the original worker and reused
the cached language pack. Tests used headless Chromium and phone-size
emulation. Speed and memory on a physical iPhone have not been established.

~~~sh
node tests/translation-ranking.cjs
node scripts/check_ranked_worker.cjs http://127.0.0.1:4173 /usr/bin/chromium
~~~

### Fixed comparison on the integrated browser build

The preview build uses the standard path for multi-sentence paragraphs
and markup, so its results differ from the broader experimental trial.
We compared with the original saved 156d148c run, matching the input,
human reference and Google output for every ID before computing changes.

| Direction, 48 each | Previous | Preview | Gain | Paired 95% gain | Changed outputs | Archived Google |
| --- | ---: | ---: | ---: | --- | ---: | ---: |
| AZ→EN | 52.02 | 52.02 | 0.00 | 0.00 to 0.00 | 0 | 57.20 |
| EN→AZ | 43.18 | 43.81 | +0.63 | +0.01 to +1.38 | 26 | 45.00 |

The one-point check failed in both directions. The remaining gains to
the original 53.02 and 44.18 milestones are 1.00 and 0.37 points. The
same build passed 31 regression suites, 49 phone-size UI checks, the
200 schedule checks, 24/24 plans, 19/20 additional plans and 38/38
core meaning checks. The previous additional-plan result was 18/20.
No general advantage over Google has been established.

## Preserving limits and ranking short paragraphs

The browser now recognizes a maximum before an explicit numeric quantity in
Azerbaijani. For example, *ən çoxu iki dəqiqə* gives someone **at most**
two minutes to answer. The earlier translator sometimes reversed this into
a minimum. The model receives an unambiguous expression with *maksimum*.
When checking a translated limit, both directions require an unambiguous
match between the numbers and units. The number names are shared with the
clock lesson. The checks skip quotations, links, competing quantities and
incompatible units. An additional rule covers a dropped manat unit on an
explicit payment. A train departing *bir azdan* departs **in** a little
while. In a future arrival or departure, “shortly” means soon.

Of 66 authored development checks per direction, the previous build
passed 49 into English and 64 into Azerbaijani. This build passed all 66
in each direction. These check the stated bound, amount and unit or a
timing expression. They do not grade the whole sentence.

~~~sh
node tests/translation-measurements.cjs
node scripts/evaluate_translation_bounds.cjs http://127.0.0.1:4173 /usr/bin/chromium
~~~

The English worker can now rank each sentence in a short paragraph.
The limit is four sentences, 480 characters per input and 640 in a batch.
Uncertain breaks, such as those after an initial or a title, leave the
passage together for the standard decoder. The original spacing is used
to put the answers back together. If a piece appears cut off, retry the
whole passage in the standard decoder. The application's overall input
limit is unchanged.

### Azerbaijani source experiments

We also tried two changes to how the decoder generates English. Neither
is enabled in this build. The proxy used five paths, source-length batches
of 12 and a common vocabulary shortlist for each batch. Each shortlist
included the first 2,048 tokens, all source tokens and their direct lexical
links. These raw model checks exclude contextual repairs.

* For words with several possible segmentations we let the decoder
  attend to two independent readings of the source. We used the second
  segmentation of a multi-piece word if it was within 3.75 log units
  of the best one. On 997 development passages, the original browser
  scored 49.658, the five-path control 49.720 and the combined version
  49.679. The new version lost 0.041 against its matched control with
  a paired 95% interval of −0.158 to +0.079.
* We trained a rank-48 adjustment to the final hidden state and a
  vocabulary bias on 4,209 independent pairs with 93,342 target pieces.
  At each step the target and 31 competing tokens supplied the loss.
  We used the 374 speech development pairs to select a checkpoint by
  validation loss. On 420 development passages, the score fell from
  50.695 in the control to 50.216 with the adjustment, a change of
  −0.479 with 95% interval −0.846 to −0.112. The speech check went from
  58.821 to 58.324. Lower training loss did not lead to better translations.

### Fixed browser comparison

All samples, references, Google outputs and scoring settings were held
constant. The gains below use the original 156d148c baseline. They are
computed before rounding the two displayed scores.

| Direction, 48 each | Baseline | 9a8a2bfe | Current | Gain from baseline | Paired 95% gain | Google |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| AZ→EN | 52.02 | 52.02 | 52.02 | 0.000 | 0.00 to 0.00 | 57.20 |
| EN→AZ | 43.18 | 43.81 | 43.97 | +0.785 | +0.10 to +1.57 | 45.00 |

One English input changed from 9a8a2bfe. Its effect on the corpus was
+0.155, with a paired interval of 0.00 to +0.48. This small repeated
comparison does not establish general improvement. Both directions
remain short of the one-point milestone. The separate test stays reserved.

### Independent check on longer technical passages

We compared English input on the same 55 two-sentence passages in
9a8a2bfe and the revised browser. The sources were the
[English edition](https://github.com/progit/progit2/tree/a013e3230a1207cfa5ae94d28ba7d2021063c337)
and [Azerbaijani edition](https://github.com/progit2-aze/progit2/tree/9f5e87d19b622e05fd9f7cc215bcd39c79d5995b)
of *Pro Git* by Scott Chacon, Ben Straub and contributors, CC BY-NC-SA
3.0. This local noncommercial evaluation distributed no book text and
supplied no training material.

The 84 shared section paths yielded 2,307 automatically aligned line
pairs. We filtered for matching numerals and punctuation, relative length,
dictionary coverage in both directions and consistent paragraph order.
We used consecutive pairs with a score of at least 0.80 per line and
at least six words in each sentence. We chose one passage per eligible
section in the numbered chapters by the hash of its path and line number.
Alignment was automatic, so some pairs may not correspond exactly.

Both versions returned complete results for 55/55. There were 53 changed
outputs. Corpus chrF++ rose from 66.097 to 67.024. The paired gain of
0.928 had a 95% interval from −0.016 to +1.802 over 2,000 draws. This
result is specific to technical prose. It does not measure the comparison
with Google.

The revised app also passed the 31 selected regression suites, 200 schedule
checks and 49 phone-sized UI checks. The results on plans, additional plans
and core meanings remained 24/24, 19/20 and 38/38 respectively.

## Who knows what and when someone gets lost

In *Səni gözlədiyimizi bilirdin?*, the ending of *gözlədiyimizi* identifies
the people waiting. The ending of *bilirdin* identifies the person who
knew. The English question is “Did you know we were waiting for you?”
The app checks those endings separately. An explicit genitive can resolve
an ambiguous ending such as *olduğunu*. Without enough information, the
specialized rule leaves the clause to the general translator.

The same local engine distinguishes getting lost from losing a match or
an object. It checks the form of *azmaq*, the person, and the way or
location. For example, *Şəhərdə az qala yolumuzu azırdıq* means
“We almost got lost in the city.” The marker *az qala* is important
because the speakers avoided getting lost. Search links the two
constructions to *bilmək* and *azmaq* in Kainat.

### Authored development checks

These are strict checks of word choice, subject endings and grammatical
forms on variations of the patterns under development. Other valid
paraphrases can fail. They are separate from the fixed comparison.
Both versions used the same prompts and final scoring rules, including
contractions in English.

| Direction | Pattern | 06443e235 | Revised |
| --- | --- | ---: | ---: |
| AZ→EN | Knowing, asking and negating | 54/80 | 80/80 |
| EN→AZ | Knowing, asking and negating | 35/80 | 80/80 |
| AZ→EN | Losing one's way | 0/24 | 24/24 |
| EN→AZ | Losing one's way | 0/24 | 24/24 |

~~~sh
node scripts/evaluate_translation_people.cjs "$URL" "$CHROMIUM"
node tests/translation-people.cjs
~~~

### Experiments on the decoder for English output

We tested whether a weak or incomplete translation might rely too much
on the preceding English words. The five-path control and intervals
follow the procedure described under “Azerbaijani source experiments.”
These changes used no fitted parameters. The input for each trial was
limited to the source and tokens the model itself generated.

* A second decoder saw the same prefix with only the end marker in
  place of the source. We added 0.12 times the difference of the two
  hidden states to the original decoder output and restored its norm.
* The other two trials used the state after the third recurrent block,
  before that layer attended to the source. We matched its norm to
  the final state, applied the coefficient below, and restored the
  final norm before projecting to the vocabulary.

| Method | First 420 dev | All 997 dev | 374 speech |
| --- | ---: | ---: | ---: |
| Raw browser | 50.455 | 49.658 | 58.694 |
| Five paths | 50.695 | 49.720 | 58.821 |
| Prefix only contrast | 50.154 | — | 58.343 |
| Earlier state × −0.12 | 50.306 | — | 58.592 |
| Earlier state × +0.08 | 50.802 | 49.837 | 58.728 |

On all 997 development passages, the last trial gained 0.179 over the
raw browser with a paired 95% interval of −0.026 to +0.383. Its gain
over the matched control was 0.117 with an interval of −0.043 to +0.267.
On speech it lost 0.093 against the control. The preview keeps the
existing model and decoder.

### Recovering from an interruption

The English-source ranker used to stay disabled until the page reloaded
after one worker failure. A comparison while other tests were active
scored 43.58 into Azerbaijani. Six translations differed from the
previous preview. An isolated rerun restored all 48 outputs and 43.97.
The timing difference alone cannot identify which exception occurred.

A test with controlled worker replies reproduced the persistent fallback.
The revised engine falls back for the current request when no candidate
is available. After a worker failure, it uses the standard decoder and
retries ranking on the first eligible request after 30 seconds. Repeated
failures double that delay up to five minutes. Success resets it. The
retry state lives in memory, with no background jobs or saved text.

~~~sh
node tests/translation-ranking-recovery.cjs
node tests/translation-ranking.cjs
node tests/translation-pack-recovery.cjs
~~~

### More candidate translations for English output

For each of the same 420 development inputs, we sampled 12 new paths
with temperature 0.82 over the leading 12 tokens at each step. The control
used the eight previously generated paths and the original browser answer.
It picked the candidate with the highest expected overlap against this
list, with duplicates removed. We compared this with scoring against the
12 samples, allowing repeated samples to retain their weight. In one
trial we also let the selector return one of the samples. Only local
predictions supplied the votes. Human translations went to scoring after
selection.

We counted matching character sequences of lengths one to six and word
sequences of lengths one to two. Each match count was clipped to the
multiplicity in the other translation before averaging. Recall used the
mean number of sequences across the voting group. We used F2 of mean
precision and recall, seed 247 for the samples and 2,000 paired bootstrap
draws for the intervals.

| Selection | chrF++ | Paired 95% change from raw browser |
| --- | ---: | --- |
| Raw browser | 50.455 | — |
| Agreement within the original candidates | 50.645 | −0.091 to +0.462 |
| Sampled votes on the original candidates | 50.601 | −0.179 to +0.465 |
| Sampled votes on the expanded candidates | 50.638 | −0.160 to +0.521 |

The expensive sampling step provided no clear benefit. None of the
sampled paths, voting methods or extra processing ships in the app.

### Fixed comparison after recovery changes

The final isolated run reproduced all 96 translations from 06443e235.
The original benchmark, scoring script and thresholds were unchanged.
The 95% intervals are paired gains versus 156d148c before rounding.

| Direction | 156d148c | Revised | Gain | Paired 95% | Archived Google |
| --- | ---: | ---: | ---: | --- | ---: |
| AZ→EN | 52.02 | 52.02 | 0.000 | 0.00 to 0.00 | 57.20 |
| EN→AZ | 43.18 | 43.97 | +0.785 | +0.10 to +1.57 | 45.00 |

Both one-point checks still fail. The reserved comparison remains unused.
Across the regression run and reruns, all 33 selected suites passed. The
plan checks remained at 24/24 and 19/20, and core meanings at 38/38.
The conversational checks use authored examples and cannot predict a
gain on unrelated prose.

## How someone did something and what they learned to do

The previous preview rendered *Düyməni basmaqla qapını aça bilirəm* as
“I can open the door with the button.” The new reading keeps the action
of pressing the button. The same grammar works in reverse and with a
negative method or a negative result. The conjugator appends *-maqla /
-məklə* after the existing rows to preserve saved row numbers. Kainat
can look up the method verb from a recognized phrase. For additional
combinations, the clause parser checks the arguments of each verb and
the person of the main verb. It also handles the accusative infinitive
in *üzməyi öyrəndim* and *bunu etməməyi öyrəndim*. The expression
*-maqla yanaşı* has a different meaning and stays out of this rule.

The spelling checker protects exact dictionary forms in a run with at
least two words written with Azerbaijani characters. A fully typed
*gerb* (emblem) should not become *qərb* (west) solely from frequency.
The checker also recognizes titles and explicit names such as *Emi xanım*.
Casual shortenings such as *burda* still expand to *burada*.

~~~sh
node tests/translation-means.cjs
node scripts/evaluate_translation_means.cjs http://127.0.0.1:4173 /usr/bin/chromium
~~~

| Author-written grammar checks | 6251c9412 | Updated |
| --- | ---: | ---: |
| AZ→EN | 23/64 | 64/64 |
| EN→AZ | 0/64 | 64/64 |

The 64 checks per direction combine eight situations with four subjects
in both statements and questions. These are strict construction checks.
For instance, they require *aça bilirəm* and do not accept *aça bilərəm*,
which can also be natural. They measure control of a particular form.
They are not a blind estimate of overall translation quality.

### Training the attention layers

We used only the [TED training files](https://github.com/CXIAAAAA/Low-Resource-Ted-Talk/tree/0afb0a528bc04d7c6b2849b761337c6dd373fbdb/concat_data)
for the English and Azerbaijani pair. Of 6,414 sentence pairs, 1,474
from 47 talks passed talk identification, duplicate, script, punctuation,
length and alignment filters. A match required unique five-word sequences
covering at least 48% of the English five-word windows, with no competing
talk ID. We reserved every talk with ID modulo seven equal to one and
excluded repetitions of older material on either side. We filtered new
pairs by a mean target negative log likelihood below 4.3 in the original
model. The fit used no FLORES inputs, references or Google outputs.

| Source | Added talk pairs | Earlier speech | Earlier news | Total |
| --- | ---: | ---: | ---: | ---: |
| AZ | 1,225 | 2,011 | 1,502 | 4,738 |
| EN | 752 | 2,011 | 1,528 | 4,291 |

The experiment adjusted the query and value projections in encoder
self-attention layers 4–6 and decoder cross-attention layers 1–4. We
used rank 16, 172,032 trainable parameters per direction, int8 rounding
in the forward pass, seed 413 and one shuffled pass with AdamW at 0.00155.
We constrained the updates with a KL penalty of 0.4 against the frozen
model and a squared norm penalty of 0.016. The final candidate used an
exponential moving average with 5% weight on the current update.

On 374 reserved speech pairs, the token loss dropped from 2.090 to 1.876
for English output and from 2.722 to 2.405 for Azerbaijani output. That
improvement did not carry over reliably to complete sentences. We tested
the modified weights in disposable browser sessions against the original
unranked decoder. These numbers exclude the app's context rules and the
English-source ranking pass. Intervals use 2,000 paired bootstrap draws.

| Direction | 240 pilot, base → fit | 180 confirmation, base → fit | 420 combined, base → fit | 95% change |
| --- | ---: | ---: | ---: | ---: |
| AZ→EN | 50.353 → 50.231 | 50.600 → 50.684 | 50.455 → 50.419 | −0.338 to +0.240 |
| EN→AZ | 43.148 → 43.198 | 43.366 → 43.474 | 43.237 → 43.311 | −0.256 to +0.409 |

Neither interval excludes zero. Both experimental weight sets stay out
of the preview. The app uses the existing language packs and runs locally.

### Browser routing and regression checks

The browser could bypass a new grammatical reading when a language pack
was present. An initial mobile run timed out on the fifth sentence. The
engine now tries a fully parsed method or learned action before the
general model. The same check runs for batches and complete selections.
Other inputs continue to the usual model and fallback paths. Tests also
simulate an available worker and verify that a supported clause needs no
language-pack request.

The mobile rerun passed the 18 two-way inputs, including *Siz yazmağı
öyrəndiniz?* → “Did you learn to write?” A second set passed all 49.
These were headless Chromium checks at 390 × 844. Physical iPhone
tests remain unverified. We checked the same question in batch and selection mode. All 44
selected regression suites passed across the run and reruns. The browser
checks retained 208/208 for people, 132/132 for bounds and 200/200 for
schedules. The other checks stayed at 24/24 for plans, 19/20 for
additional plans and 38/38 for core meanings. The save and vocabulary
sources matched 156d148c byte for byte.

### Fixed sample after the method and learning changes

All 96 outputs matched preview 6251c9412. The table compares this build
with the earlier one-point baseline 156d148c. The scoring script, sample
IDs and comparator outputs are unchanged. Gains use unrounded chrF++.

| Direction | 156d148c | Current | Gain | One-point target | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ→EN | 52.02 | 52.02 | 0.000 | 53.02 | 57.20 |
| EN→AZ | 43.18 | 43.97 | +0.785 | 44.18 | 45.00 |

The one-point check still fails in each direction. No result on this
sample justifies a general claim against Google. The separate comparison
remains reserved.

## Candidate selection and factual details

We tested up to eight complete translations in each direction in a
disposable local build. The preview retains the previous neural packs,
the standard AZ→EN decoder and the previous 75-feature EN→AZ scorer. Both verified packs have the same 252 tensor names, shapes
and offsets. Each direction uses its own vocabulary, lexical table, neural
weights and ranking coefficients. The phone loads one direction at a time.
The standard decoder handles unsupported packs, marked-up selections,
long chunks and worker errors.

We reused the independent speech, news and localization training groups
described under “Can training improve the choice between alternatives?”
The experimental scorer added 58 signals to the previous 75. These measure decoder
probability, source coverage at different vocabulary frequencies, name
and number agreement, word and punctuation counts, and consensus among
the alternatives. For consensus each candidate votes once in one pass.
In a second pass its weight is proportional to exp(0.45 × log probability).
The scorer estimates precision and recall for character sequences of
length 2, 4 and 6 and one- and two-token sequences.

Training used ridge regression on within-sentence differences in sentence
chrF++. We weighted each group by min(2, reference length / 90)^0.75.
The Azerbaijani-source fit used 1,337 groups with penalty 1,100. The English
source fit used 1,291 groups with penalty 4,500. We kept the original split
by group index. The browser scorer reproduced all 375 reserved decisions
on 1,475 alternatives. This checks implementation agreement. The experimental coefficients stayed local. No user messages or comparison texts enter
training.

In the preview, a separate check on existing English-source candidates
prefers an available translation retaining the
explicit numbers, times and roles it recognizes. If no candidate satisfies
those checks, it keeps the original choice. For instance, *mayor*
can be *mer* or *bələdiyyə sədri*, while *baş nazir* means *prime minister*.

### Independent development comparisons

These are decoder comparisons on saved candidates, before app grammar
and spelling rules. The previous method was the raw browser decoder for
Azerbaijani input and the 75-feature selector for English input. Intervals
use 2,000 paired bootstrap resamples with seed 307. The fixed Google
comparison is scored separately.

| Direction | Material | Previous | Experimental | Change with 95% interval |
| --- | --- | ---: | ---: | --- |
| AZ→EN | 997 general | 49.658 | 49.820 | +0.162 [−0.044, +0.367] |
| AZ→EN | 374 speech | 58.694 | 59.483 | +0.789 [+0.303, +1.274] |
| EN→AZ | 997 general | 43.279 | 43.364 | +0.085 [−0.012, +0.179] |
| EN→AZ | 374 speech | 54.729 | 54.737 | +0.008 [−0.275, +0.310] |

We also tested translation probabilities learned from word prefixes on
16,800 freshly aligned news sentences. We estimated both directions with
five iterations of IBM Model 1, including a null alignment. Adding 24
features from 6,501 retained links lost 0.083 and 0.016 on the general
set against the corresponding new selectors before the detail checks.
The site excludes that table.

### Two events with separate times

In *Dünən aldığım kitabı bu gün qaytardım*, *dünən* tells us when I
bought the book. *Bu gün* tells us when I returned it. The app now uses
the study conjugator's possessed participles and past tense and the
noun declension engine to keep each time and actor attached to the right
event. A single ambiguous date still goes to the normal translator.
Reported journeys also distinguish the activity in *dərsdən sonra*
from the destination in *məşqə*. Grouped counts such as *7 min 500*
can appear as *7,500* in English.

The authored suite in scripts/evaluate_translation_relative.cjs
combines six object and verb pairs, four subjects and two owner choices
in each direction. On the previous browser build (465d98445), 35/48
English outputs and 48/48 Azerbaijani outputs included both time markers,
allowing equivalent numeric spellings. Both directions now retain 48/48.
The updated build also passed all 96 stricter phrasing checks. These
controlled checks do not measure general fluency or count toward FLORES.

### Larger news experiment

The same BBC and Azerbaijani news collections used in the earlier
back-translation experiment supplied new human target sentences. The
reverse pack drafted the sources locally. Filtering covered the scripts,
length ratio, digit sequence, final punctuation, repetition and duplicate
material. We collected 11,161 English and 15,665 Azerbaijani targets,
then used the first 10,240 per language as candidates for ten training
groups. Each group also drew up to 300 speech pairs and 145 earlier news
pairs before deduplication and token limits. The ten groups contained
14,422 training pairs for English output and 14,427 for Azerbaijani
output after filtering. Data came from sources independent of FLORES,
Google predictions and learner storage.

The fit used 278,016 trainable parameters per direction, seed 2027.
Rank-12 updates covered 23 matrices in encoder layer six and the decoder.
We adjusted 28 normalization tensors and rounded the matrix updates to
the original int8 grid during training. AdamW rates were 0.00165 for
the matrix factors and 0.0013 for the normalization parameters. We
downweighted low-confidence synthetic alignments, added a KL penalty
against the frozen model and used an exponential moving average of
updates with 0.06 weight on the current step.

The five-path development proxy used the experimental selector on the
same 420 passages for each checkpoint. Values are separate from the
browser and the fixed Google comparison.

| Direction | Unmodified | After two groups | After five groups | Five-group gain, 95% interval |
| --- | ---: | ---: | ---: | --- |
| AZ→EN | 50.708 | 50.589 | 50.634 | −0.074 [−0.416, +0.283] |
| EN→AZ | 43.640 | 43.796 | 43.865 | +0.225 [−0.122, +0.565] |

Independent trials changing decoder confidence (logit multipliers
1.22 and 0.82) or diversifying paths (sibling penalty 0.42) found no
consistent improvement. The preview excludes experimental neural
weights and search settings.

### Fixed comparison and rollback

The one-point target for this run starts at 465d98445. The 133-feature
experiment scored lower in both directions on the unchanged sample. We
removed the experimental ranking coefficients and two-way decoder changes.
The preview keeps the independent factual checks on existing EN→AZ
alternatives, as well as the grammar, quantity and schedule changes.
No evaluation text was used to construct a rule or fit any weights.

| Direction | Start | Experiment | Preview | Change from start | Target | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| AZ→EN | 52.02 | 51.73 | 52.02 | 0.000 | 53.02 | 57.20 |
| EN→AZ | 43.97 | 43.57 | 43.97 | 0.000 | 44.97 | 45.00 |

All 96 preview outputs matched the starting build. The older comparison
with 156d148c remains +0.000 and +0.785 respectively. Neither direction
met the one-point gate. The full separate test comparison stays reserved.

The final build passed 38 core meaning checks and both focused groups
(24 and 20). The browser also passed 96 event-order, 128 method,
208 participant, 132 quantity and 200 schedule checks. All 56 checks
at a phone viewport passed. The checks exercise specific constructions
and cannot substitute for the independent comparison.

## Real events, possible events and whether something is worth doing

In *Yorulsam da, məşqə getdim*, the speaker went to practice. In
*Yorulsam belə, məşqə gedəcəyəm*, getting tired is a possibility.
The translator now inflects each clause independently, including
negation, different speakers and the obligation in *getməli oldum*.
The destination uses the same vocabulary as the journey rules. In
English the condition can come first or last. A partial match or a
conflicting pronoun leaves the sentence to the existing translator.

For *oxumağa dəyər*, the infinitive takes the dative. The thing read
still takes its own case, as in *bu kitabı oxumağa dəyər*. Compare
*bu filmə baxmağa dəyməz*, with two datives. The translator checks the
whole construction before interpreting *dəyməz* as “not worth” or
suggesting a spelling correction. This protects the standalone polite
reply *Dəyməz!* and prices. The same checks apply to selections and
separate sentences in a paragraph.

The authored browser exercise in scripts/evaluate_translation_concessions.cjs
combines four actors, two choices of second actor, four destinations
and two readings. With the same checks applied to both sets of outputs,
29d7466db passed 23/64 in each direction. The preview passes 64/64
in each. These examples check specific clauses. They do not measure
general translation quality. The unit tests also exercise unrelated
replies, ambiguous inputs, spelling and negative questions.

### Independent material and model experiments

The parallel sources for this experiment were published editions of
[Pro Git in Azerbaijani](https://github.com/progit2-aze/progit2/tree/9f5e87d19b622e05fd9f7cc215bcd39c79d5995b)
and [English](https://github.com/progit/progit2/tree/a013e3230a1207cfa5ae94d28ba7d2021063c337),
[Kitabxana stories and translations](https://github.com/azadbilik/kitabxana/tree/7d1f720d0e3d127be6e2d72d898cdeb760051ca1),
and [Azerbaijani React documentation](https://github.com/reactjs/az.react.dev/tree/0050fc4243660f7e1b07e1bbe9c580dca2a71855)
with [English documentation](https://github.com/reactjs/react.dev/tree/3d9862bce9612a3aefb110d6e1f623e907e8bce2).
The two editions of a document can differ. The alignment is automatic
and individual pairs have not all been verified by a translator.

After cleaning, the aligner considered 5,076 Azerbaijani and 5,744
English sentences. Draft translations in both directions helped to
identify corresponding passages. They never served as target text.
We compared character sequences of length 2–4 by TF-IDF cosine
similarity. Dynamic programming allowed a skipped sentence or a match
of one sentence to one or two in the other language. After consistency
checks there were 1,875 matches in 79 documents. A minimum score of
0.46 retained 1,499 Git, 213 fiction and 35 React pairs.

For each direction we trained a temporary copy of the local pack.
Each step combined separate gradients from the new material, earlier
speech and interviews, and a separate TED training group. We excluded
the speech holdout. The 31 updates used 3,283 pairs for English output
and 3,284 for Azerbaijani output, with seed 3055 and the same 278,016
trainable parameters as the news experiment. Each parameter's average
gradient was weighted by 0.04 + 0.96 × mean(sign(gradient))² across the
three groups. A second trial kept only shifts that agreed in sign with
the older news fit, taking the smaller absolute shift.

The results below use the five-path development decoder, first path
for English output and ranked output for Azerbaijani. Neither the fixed
sample nor the separate test set was used for training or alignment.

| Direction | Development set | Original | Mixed | Same-sign shifts | Same-sign change, paired 95% interval |
| --- | --- | ---: | ---: | ---: | ---: |
| AZ→EN | General, 420 | 50.695 | 50.286 | 50.623 | −0.073 [−0.310, +0.178] |
| AZ→EN | Speech, 374 | 58.821 | 58.306 | 58.900 | +0.079 [−0.258, +0.409] |
| EN→AZ | General, 420 | 43.629 | 43.567 | 43.774 | +0.145 [−0.070, +0.353] |
| EN→AZ | Speech, 374 | 54.472 | 54.024 | 54.315 | −0.156 [−0.501, +0.209] |

Changes were computed before rounding, with 2,000 paired resamples
and seed 307. All four same-sign intervals include zero. Neither fit
improved both development sets in a direction, so the browser keeps
the original packs. The preview passed 22 translation suites, all
38 core and 44 focused meaning checks and 56 phone viewport checks.
All 1,272 entries in the service worker's hash table matched the build.

### Fixed browser comparison against 29d7466db

| Direction | Passages | Previous | Preview | Changed outputs | Gain | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| AZ→EN | 48 | 52.02 | 52.02 | 0 | 0.000 | 57.20 |
| EN→AZ | 48 | 43.97 | 43.97 | 0 | 0.000 | 45.00 |

Neither direction met the one-point target. The separate full test
comparison remains reserved.

For diagnosis only, we asked how often a five-path decoder had generated
an alternative with higher sentence chrF++ on independent development
material. This comparison looked at the reference *after* generation.
No reference-based choices are available to the app or used in training.
Of 420 general passages, 293 into English and 241 into Azerbaijani
had a better-scoring alternative. Just 59 and 42 gained at least five
sentence points. Selecting by reference would yield corpus scores of
52.533 and 44.968 on that development set. These are hypothetical
scores. On the same material the actual selections score 50.695 and
43.629. Even ideal sentence-level selection would leave limited room
for improvement from these five paths alone.

## How many people acted and who did it

*İkimiz də məşqə getdik* means “Both of us went to practice.”
*Heç birimiz getmədik* means “None of us went.” The negative on the
Azerbaijani verb is required here. A second negative in English would
change the meaning. Compare *hər birimiz gecikdik* with *bizdən biri
gecikdi*. The latter refers to one person from the group and takes a
singular verb.

The translator now checks the whole subject, the case of the complement,
person, polarity and time together. It uses the study conjugator for
agreement and the existing destination inventory for travel. It recognizes
counts from two through ten, groups of us, you and them, and forms such
as “only one of us.” It leaves unsupported readings to the general translator.
In particular, “not all” need not mean “none.” The spelling pass only
proposes keyboard replacements when the whole corrected clause fits.

The browser exercise in scripts/evaluate_translation_groups.cjs combines
three sets of participants, four group readings and four actions in both
directions. Rechecking the prior outputs with the same paraphrase rules
as the new build gave these results.

| Source | 3b83c0059 | Preview |
| --- | ---: | ---: |
| Azerbaijani | 36/48 | 48/48 |
| English | 44/48 | 48/48 |

These authored examples test the constructions above. They cannot estimate
general translation accuracy. Unit tests also cover paragraphs, isolated
selections, conflicting tenses, extra words, informal typing and the
difference between *dünən* and *dünən axşam*.

### Confidence in the decoder's choices

We combined the independent speech, interview, news and localization
groups from the earlier ranking experiment with new groups from the
published Git, fiction and React pairs above and the separate TED training
material. We excluded reserved speech examples. Each direction used
an independently fitted selector. We set aside groups with row index
modulo eight equal to five within each input file and omitted singletons.

| Direction | Additional inputs | Fit groups | Fit candidates | Reserved groups |
| --- | ---: | ---: | ---: | ---: |
| AZ→EN | 3,070 | 4,003 | 17,074 | 571 |
| EN→AZ | 2,997 | 3,804 | 13,859 | 542 |

The 75 existing signals were joined by 20 summaries of the decoder's
prediction at each position, including the stop token. We measured log
probability, probability, distance from the highest logit, margin between
the top two logits, and the chosen logit. For each we used the sum, mean,
minimum and sum of squares. We used centered candidate features and
sentence chrF++ differences within each group. The ridge penalty after
standardization was 0.85 times the number of groups, divided by 0.8²
on the additional columns. A second fit reproduced both sets of
coefficients to within 4e-14. Extra attention and hidden state predictors
were also tried during development. No evaluation texts, Google
translations or learner records were training data.

Here the selector chooses among up to eight cached paths per input.
The English-output baseline is the raw browser translation. For Azerbaijani
output we applied the previous selector to the same cached paths. The
intervals use 1,500 paired resamples with seed 3488. These development
comparisons exclude the application's other processing.

| Direction | Development material | Baseline | Trial | Gain with 95% interval |
| --- | --- | ---: | ---: | ---: |
| AZ→EN | First 420 general | 50.455 | 50.757 | +0.302 [−0.001, +0.598] |
| AZ→EN | Other 577 general | 49.067 | 49.103 | +0.037 [−0.235, +0.300] |
| AZ→EN | Speech, 374 | 58.694 | 59.768 | +1.074 [+0.576, +1.588] |
| EN→AZ | First 420 general | 43.728 | 43.727 | −0.001 [−0.221, +0.210] |
| EN→AZ | Other 577 general | 42.948 | 43.085 | +0.137 [−0.051, +0.318] |
| EN→AZ | Speech, 374 | 54.729 | 54.780 | +0.051 [−0.229, +0.347] |

### Fixed browser comparison against 3b83c0059

The experimental browser selector had to bypass Azerbaijani sentences
with idiom or name substitutions to preserve the existing meaning checks.
Even with that protection the fixed comparison declined in both
directions. We excluded both new selectors from the preview. It retains
the group grammar changes and the original local language packs.

| Direction | Previous | Experimental selector | Preview | Preview gain | One-point target | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| AZ→EN | 52.02 | 51.95 | 52.02 | 0.000 | 53.02 | 57.20 |
| EN→AZ | 43.97 | 43.56 | 43.97 | 0.000 | 44.97 | 45.00 |

All 96 fixed outputs matched the previous preview. The browser passed
38 core meaning checks, both focused checks (24 and 20) and 56 mobile
viewport checks. The chat, offline, worker and recovery tests passed.
The separate full comparison remains reserved.

## Abbreviations, names and sentence recovery

The same local abbreviation table drives the Kainat list, bilingual
search, reading selections and translation. A form such as *VÖEN-inizi*
can carry case and possession on the abbreviation itself. With *FİN
kodunuzu*, the ending belongs to the following noun. The recognizer checks
the complete expression and preserves identifier strings, including leading
zeroes. For general prose the model receives a grammatical expansion for
a limited set of terms, such as *BDU-da* → *Bakı Dövlət Universitetində*.
Ordinary words that overlap abbreviations keep their lowercase readings.
See [the maintenance notes](../docs/acronyms.md).

The name table uses interlanguage links and geographic or biographical
metadata from the December 2026 Azerbaijani Wikipedia dump. The generator
checks the hashes of five files. The runtime can correct a copied spelling,
or try two substitutions for a missing name and require agreement on the
rest of the sentence. It can still miss names with multiple conventional
spellings. The authored name prompts are qualitative checks.

For short Azerbaijani inputs with the pinned pack the local decoder can
choose among eight candidates by their agreement, subject to checks for
numbers and final punctuation. Longer inputs and unsupported packs still
use the standard worker. This extra work costs time. On 112 development
inputs the observed median rose from about 144 to 544 ms on the test
machine. These timings do not estimate phone performance.

### Fixed sample against abed784be

The baseline and preview used the existing 48 inputs in each direction.
The comparison with Google uses archived translations. All 96 preview
outputs were identical before and after bringing in the current live lessons
and dictionary. No held-out remainder, archived answers or learner data
were used for training or tuning.

| Source → target | Baseline chrF++ | Preview | Change | Paired 95% interval for change | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.08 | +0.06 | −0.72 to +0.86 | 57.20 |
| EN → AZ | 43.97 | 43.97 | 0.00 | 0.00 to 0.00 | 45.00 |

The change in English output is inconclusive. The one-point target in
each direction remains open. The focused abbreviation checks went from
6/23 to 23/23 for AZ input and 11/17 to 17/17 for EN input. Those examples
were written to check specific behaviors and should be reported separately
from the general sample.

## Prices, names, days and quantities

In *Taksiyə 7 manat verdim*, the dative names the expense. In *Sənə
7 manat verdim*, it names the recipient. The translator can use the
payment reading for a recognized expense. The second sentence remains
with the general translator. In *Sənə hələ 8 manat borcum var*, the
dative names the creditor and the possessive ending on *borcum* identifies
the debtor. The amount parser accepts decimal manat prices and combined
manat and qəpik amounts. It performs no exchange rate conversion.

When selecting a sentence from the local model's alternatives, keep
single digits, repeated quantities and the association of a value with
its unit. Reading *5 min* depends on the language. In Azerbaijani the
multiplier means thousand. In English the abbreviation can mean minutes.
Clock comparisons allow equivalent 12- and 24-hour forms. The day check
uses the time lesson's weekday names. *Cümə axşamı* counts as one Thursday.
A bare *bazar* may be a market. If no alternative matches, these checks
do not supply a missing value. They also cannot detect a swap of two
identically measured quantities between people.

For conventional personal spellings, a recognized given name and a
matching surname must stay together on both sides of the translation.
*Michael Jordan* can become *Maykl Cordan* without turning an isolated
*Jordan* into a surname. The caller can keep a case ending intact while
regenerating it on the new stem, as in *Turnerin* → *Törnerin*.

### Focused checks against e5779fcb6

The checks below use authored prompts, including examples used to develop
the rules. Each checks a specific fact or wording in the English or
Azerbaijani output. In each direction 9/17 passed in the previous preview
and 17/17 in the new build. These results describe the covered
constructions only.

~~~sh
node tests/translation-quantities.cjs
node tests/translation-names.cjs
node scripts/evaluate_translation_payments.cjs "$URL" "$CHROMIUM"
~~~

### Development and rejected experiment

We tried a preference model for frequent words, pairs of adjacent words
and endings of length 2–4. It required at least 18 training groups with
variation per feature. Training used the earlier independent groups and
their original reserved split. The English output model used 4,003 groups
and the Azerbaijani output model used 3,804. Centered ridge regression
predicted sentence chrF++ differences, also using the existing score
and reciprocal candidate rank. No comparison outputs, evaluation prompts
or personal messages entered training.

For English output, penalty 200 improved the two general development
subsets by 0.101 and 0.114 and the speech subset by 0.152. In the fixed
browser sample the trial scored 51.99, down 0.092 against 52.08.
For Azerbaijani output all four penalties lost on the second general
development subset. The release excludes both experimental models.

Here are comparisons using the same saved sets of up to eight model
outputs per development passage. Only selection and spelling are applied
in this diagnostic. It excludes the app's payment and duration grammar.
Intervals for the change use 1,500 paired bootstrap draws, seed 843.

| Source → target | Set | Previous | Updated | Change | 95% interval |
| --- | --- | ---: | ---: | ---: | ---: |
| AZ → EN | 997 general | 49.679 | 49.687 | +0.008 | −0.001 to +0.026 |
| EN → AZ | 997 general | 43.270 | 43.282 | +0.012 | −0.007 to +0.032 |
| AZ → EN | 374 speech | 59.047 | 59.052 | +0.006 | 0.000 to +0.018 |
| EN → AZ | 374 speech | 54.729 | 54.729 | 0.000 | 0.000 to 0.000 |

### How much can selection alone change?

On the same 997 development inputs we compared distinct alphabetic words
of five letters or more per passage, ignoring case. Among the English
reference words absent from the selected output, only 329 of 4,418
appeared in *any* of the available alternatives. For Azerbaijani the count
was 418 of 8,100. An absent reference word can be a valid paraphrase or
a different inflection. These are figures for word coverage, not counts
of mistranslations. Even retrospectively taking the candidate with the
highest sentence chrF++ for each reference yielded corpus scores of
52.36 and 45.34 on development material. This diagnostic uses references,
so its choices cannot be made by the app. No selections from it were saved
or used to train the decoder. Improving the sentences produced in the first
place is a more promising next experiment than further selection alone.

### Fixed browser comparison against e5779fcb6

The final version returned the previous output on all 96 passages in
the unchanged sample. The previous preview and the current preview use the
same model weights. The numbers for Google are archived. No comparison
materials were used to fit the models, and the remaining test passages
stay reserved.

| Source → target | Passages | Before | After | Change | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 48 | 52.08 | 52.08 | 0.00 | 57.20 |
| EN → AZ | 48 | 43.97 | 43.97 | 0.00 | 45.00 |

Against abed784be the gains remain +0.06 and 0.00 respectively.
Neither direction meets the one-point goal. The browser also passed the
38 core meaning checks and the 40 separate abbreviation checks.

## Direct speech, clock readings and banknotes

A quoted sentence now gets the same translation as a standalone sentence
when the complete attribution can be parsed. The speaker and listener are
kept separate. For example, `I told Leyla` takes the dative `Leylaya`,
while `I asked Leyla` takes the ablative `Leyladan`. The parser accepts
an attribution before or after the quotation, restores the speaker first
and keeps the quotation's terminal punctuation. It leaves incomplete,
nested and interrupted dialogue to the ordinary translation path.
It does not infer a gender for Azerbaijani `o`. It uses singular English
`they` when the speaker's gender is unspecified.

The clock parser handles both formats shown in Saat və tarix. Expressions
with `işləyib` and `yarısıdır` use the upcoming hour, including at noon
and midnight. A request for change can now name a banknote. In this context
a 50-manat bill is money and `break` means `xırdalamaq`. The amount reader
keeps decimal amounts separate from banknote denominations.

The checks in `tests/translation-dialogue.cjs` cover every minute of a
12-hour cycle in words and digits, inflected recipients, invalid inputs,
preserved line separators, multi-item translation and book selections.
Run `node scripts/evaluate_translation_dialogue.cjs "$URL" "$CHROMIUM"`
against a local build for the 46 browser checks. They check selected
facts and forms in authored examples. These counts cannot stand in
for a score on unseen text.

| Direction and examples | 1a2541563 | Updated |
| --- | ---: | ---: |
| AZ → EN attributed speech | 12/14 | 14/14 |
| EN → AZ attributed speech | 9/14 | 14/14 |
| AZ → EN clock and cash | 1/9 | 9/9 |
| EN → AZ clock and cash | 2/9 | 9/9 |

### Decoder experiment

The experiment froze the two existing models. Each of the 32 decoder
attention heads learned five adjustments to attention strength, the
end-of-source weight, output scale, cumulative attention to earlier
tokens and attention at the previous step. This gives 160 parameters
per direction. History follows the parent of each hypothesis. It is
computed from the original attention distribution, with accumulated
attention capped at one.

One pass over 2,614 AZ-source and 2,482 EN-source aligned pairs used
batches of 24, seed 1751, Adam at 0.009 and a moving average over updates
with a final decay of 11/12. Training used talks, speech and prose.
The loss combined prediction of the human text with a penalty for moving
away from the original distribution on the top 64 tokens plus the target.
No case-folded input stripped of punctuation and spaces overlapped the
997 general or 374 speech development inputs in either direction.

The comparisons used the same five-path research decoder and the same
JavaScript ranking logic in each condition. These are development
measurements. The browser uses a different decoder implementation.
Paired intervals use 1,500 bootstrap draws with seed 417.

| Direction | Development set | Unchanged model | Adjusted model | Change | 95% interval |
| --- | --- | ---: | ---: | ---: | ---: |
| AZ → EN | 997 general | 49.699 | 49.777 | +0.078 | −0.059 to +0.213 |
| EN → AZ | 997 general | 43.208 | 43.238 | +0.030 | −0.084 to +0.152 |
| AZ → EN | 374 speech | 58.891 | 58.745 | −0.146 | −0.438 to +0.138 |
| EN → AZ | 374 speech | 54.472 | 54.443 | −0.029 | −0.324 to +0.254 |

The adjustment stays out of the browser. Both speech estimates fell and
all four intervals include zero. A follow-up count helps explain how
small the net effect was. On the general set, the adjustment recovered
66 English reference word occurrences of five letters or more and
lost 64 others. In the opposite direction the counts were 83 and 66.
On speech they were 14 and 19 into English, 21 and 25 into Azerbaijani.
These are case-insensitive multiset overlaps within passages. Different
inflections and correct paraphrases can count as misses.

### Fixed browser comparison against 1a2541563

The unchanged scoring script verified the same source, human reference
and archived Google output for each of the 96 passages. The browser
returned the same output as the previous preview on every passage.
The remaining independent passages stayed reserved.

| Direction | Previous preview | Updated preview | Gain from abed784be | Archived Google |
| --- | ---: | ---: | ---: | ---: |
| AZ → EN | 52.08 | 52.08 | +0.06 | 57.20 |
| EN → AZ | 43.97 | 43.97 | 0.00 | 45.00 |

Neither direction has reached the one-point target.

## Durations that continue into the present

*İki ildir ki, burada işləyirəm* tells us the job is still current.
*I worked here for two years* makes a different claim. In the new
reading the duration, person, verb and complement must all match a
complete clause. The verb conjugator supplies the finite forms. A
starting point can be a weekday, month or year. The calendar supplies
Azerbaijani names and the ending for a year in digits. A duration
can be counted in seconds through years. A future deadline, an
unrecognized extra phrase or a mismatch between a subject and its
verb stays with the rest of the translator.

For example, *Səhərdən bəri səni gözləyirəm* becomes *I have been waiting
for you since this morning*. *Bir həftədir ki, səndən xəbər almıram*
becomes *I haven't heard from you in a week*. The object changes case
with the verb. *Görüşmürük* can express not seeing each other. Without
evidence for gender, a third-person singular subject can be rendered
with English *they*. Conversational *neçə ildi* retains its short
ending in the spelling suggestion. The duration reading is also
available to reader selections, offline rules and individual sentences
within a paragraph. The explicit spelling *şəhərdən* (from the city)
blocks the *səhərdən* (since morning) reading. A plain keyboard
*seherden* can still be ambiguous.

For ongoing studies and employment, the rule draws the university
names from Kainat's abbreviations. *İki ildir BDU-da oxuyuram* becomes
*I have been studying at Baku State University for two years*. The
long form in Azerbaijani takes a different suffix sequence, as in
*Bakı Dövlət Universitetində*.

### Local browser checks

These checks use examples written for this change. They include example
sentences used during development. They check specific elements of the
output and can reject another valid translation.

| Direction | 8710baa93 | Updated |
| --- | ---: | ---: |
| AZ → EN | 16/18 | 18/18 |
| EN → AZ | 13/18 | 18/18 |

The separate code tests include all seven weekdays, 490 combinations
of a count and a period in both directions, and clauses that should
pass through to the general translator.

~~~sh
node tests/translation-duration.cjs
node scripts/evaluate_translation_duration.cjs "$URL" "$CHROMIUM"
~~~

### Training from competing translations

We compared two outputs for each of 2,135 AZ-source and 1,745 EN-source
training inputs from earlier talk, speech and prose groups. Each pair
used the alternatives with the highest and lowest sentence chrF++ against
the human target. The minimum difference was two points. We excluded
highly unequal lengths, pairs with the same token sequence and pairs
whose better output scored below 26. The original split stayed in place.
Neither the comparison data nor private messages entered training.

The update adjusted the scales and biases of layer normalization in
the last two encoder layers and all four decoder layers. Each direction
had 12,288 trainable values. A smooth L1 loss targeted a change in the
log probability gap of min(1.7, score difference / 12). A KL penalty of
weight eight on the top 32 tokens plus the observed token limited drift.
The experiment used one pass, batches of 16, AdamW at 0.00275, gradient
clipping at four, seed 2101 and an average over updates with final decay
15/16. On separate reserved training groups, the probability gap moved
in the desired direction in 163/305 and 130/238 pairs respectively.

The more useful test generates fresh translations. The five-path
research decoder used the same settings and JavaScript selector in
both conditions. The general subset contains 420 of the 997 development
examples. The speech set contains 374. Intervals use 1,500 paired
bootstrap draws with seed 417.

| Direction | Development set | Unchanged | Trial | Change | 95% interval |
| --- | --- | ---: | ---: | ---: | ---: |
| AZ → EN | 420 general | 50.673 | 50.724 | +0.051 | −0.214 to +0.308 |
| EN → AZ | 420 general | 43.592 | 43.680 | +0.088 | −0.077 to +0.276 |
| AZ → EN | 374 speech | 58.891 | 58.635 | −0.256 | −0.602 to +0.089 |
| EN → AZ | 374 speech | 54.472 | 54.593 | +0.121 | −0.220 to +0.491 |

The EN → AZ estimate on the remaining 577 general examples was
+0.105 with interval −0.073 to +0.288. Across all 997, 447 outputs
changed. The result went from 43.208 to 43.305, a gain of 0.097
with interval −0.030 to +0.213. All four main intervals include
zero and translation from Azerbaijani speech deteriorated. This
preview excludes the experimental weights.

### How much better could selection be?

A diagnostic used up to eight saved translations per development
passage. The browser selector and spelling correction ran on the
same alternatives as the diagnostic. For the last column alone we
picked the alternative closest to the human reference by **sentence**
chrF++, then measured the resulting corpus. This last column requires
access to the answer and is unavailable to the product. It shows
how much the choice among candidates can affect this metric. It
does not imply a translation is accurate.

| Direction | Development set | First choice | Current selection | With access to the reference |
| --- | --- | ---: | ---: | ---: |
| AZ → EN | 997 general | 49.666 | 49.687 | 52.363 |
| EN → AZ | 997 general | 43.100 | 43.282 | 45.361 |
| AZ → EN | 374 speech | 58.951 | 59.053 | 63.175 |
| EN → AZ | 374 speech | 54.495 | 54.729 | 58.399 |

In an independent check on these development groups, we tried
preferring translations that kept explicit negatives, quoted spans
and avoided repeated four-word runs. The change was below 0.01
in absolute value on all four sets. Some valid translations use a
different way of negating a claim.

We also tried giving more weight to dictionary translations of
nouns and adjectives, with a lower weight for words with many
meanings. At a coefficient of 0.5 the general change was +0.035
into Azerbaijani and −0.032 into English. On speech it was +0.097
and +0.025. Increasing the coefficient to 1.5 hurt both general
scores. These comparisons reused the same development sentences.
Using the app's exact noun declensions and English plurals instead
gave +0.027 on general English input and +0.080 on speech. Only
six speech outputs changed. Closer agreement with a dictionary
can also change a nationality or the sense of a word in context.
The preview excludes these experimental selection rules.

### Fixed browser comparison against 8710baa93

The unchanged scorer verified the input, reference and archived
Google translation for each of 48 passages per direction. All 96
outputs matched the previous preview. The remaining test passages
stayed reserved.

| Direction | Goal baseline abed784be | 8710baa93 | Updated | Gain from goal baseline | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.08 | 52.08 | +0.06 | 57.20 |
| EN → AZ | 43.97 | 43.97 | 43.97 | 0.00 | 45.00 |

Neither direction has reached the one-point target.

## Reasons, purposes and retaining meaning in English

Azerbaijani marks the actor of a reason on the participle. The actor can
change before the main verb. The translator now reads both verbs, personal
endings, objects and negation together. It treats an infinitive before
*üçün* as a purpose and a possessed participle as a reason. It also reads
finite clauses joined by *çünki* and *ona görə də*. When the form
*gəldiyinə görə* leaves the actor ambiguous, an explicit subject or a
conventional reply such as *sağ ol* can resolve it. Otherwise this rule
defers to the general translator. Shared destination and verb tables supply
places, ability, necessity and the forms used by the offline fallback.

In the previous preview, *Səni gözlətdiyim üçün üzr istəyirəm* became
“I'm sorry for waiting for you.” It now reads “I'm sorry I kept you
waiting.” The contrast with *gözlədiyim* holds in both directions.
In a second example typed without Azerbaijani characters, *məşqə*
(previously interpreted as school) now gives “to practice.”

### Training a selector for English output

During training only, we asked which disputed words, word pairs and
three- and five-character sequences also appeared in the human target.
We numbered repeated occurrences separately. A second mention in a
candidate needs a second mention in the target. Features describe
agreement, position, spelling, nearby context and prior model scores.
On the device, the selector sees the input and complete candidates from
the same request. It cannot insert a word or combine two sentences.
Eligibility checks protect quantities, days and punctuation.

Training reused groups of two to five translations of talks, speech,
prose and software strings, including reverse-drafted sources. The
previous reserved flags and group order stayed fixed. The training
inputs and targets had zero normalized exact matches against the
development inputs. No independent comparison passages, saved vocabulary
or personal messages were used to train the selector.

| Output language | Training groups | Reserved groups | Disputed fragments |
| --- | ---: | ---: | ---: |
| English | 4,003 | 571 | 409,528 |
| Azerbaijani | 3,804 | 542 | 332,012 |

We used 64 small trees, weighting character examples at 0.35 and word
examples at 1. The second stage fits centered sentence chrF++ differences
using predictions from the opposite half of training. We tried ridge
penalties of 60, 500 and 2,000. The strongest penalty made fewer changes
and improved both development sets in each direction. The mean changes
in sentence chrF++ on the separate reserved groups were −0.014 into
English and +0.294 into Azerbaijani, with standard errors of 0.175 and
0.166. This check gives little evidence for a general improvement.

The following diagnostic replays saved alternatives with JavaScript
and spelling correction. Intervals use 1,500 paired bootstrap draws
with seed 417. These development sets have been used for multiple trials.

| Direction | Set | Changed | Corpus chrF++ change | 95% interval |
| --- | --- | ---: | ---: | ---: |
| AZ → EN | 997 general | 413 | +0.121 | −0.009 to +0.241 |
| AZ → EN | 374 speech | 159 | +0.358 | +0.048 to +0.697 |
| EN → AZ | 997 general | 290 | +0.035 | −0.073 to +0.145 |
| EN → AZ | 374 speech | 125 | +0.120 | −0.188 to +0.409 |

In a two-way browser trial, English output rose from 52.08 to 52.17
while Azerbaijani output fell from 43.97 to 43.81. The preview keeps
the previous selector for Azerbaijani output. The scorer for English
uses 27,890 bytes of numeric data including the module wrapper.

With the original local AZ-source training groups and aligned baseline
scores, this command reproduced the JavaScript weights byte for byte
using NumPy 2.5.5 and scikit-learn 1.8.0. The script describes both input
formats. Only parameters are deployed.

~~~sh
OMP_NUM_THREADS=1 MKL_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 \
python3 scripts/train_translation_retention.py "$groups" "$baselines" /tmp/retention.js
cmp /tmp/retention.js dist/translator/retention-weights.js
~~~

### Regression checks

The first trial changed a question about a jacket's price to a question
about size. When a complete candidate keeps an explicit price question,
the worker now requires a price reading. For familiar items the offline
grammar also reads singular, plural and genitive forms in questions such
as *Bu köynəyin qiyməti nə qədərdir?* The same morphology module supplies
word lookup. A count (*neçə*), a time (*neçədə*) and a price (*neçəyə*)
have different meanings.

On the 40 authored probes in `scripts/evaluate_translation_reasons.cjs`,
the previous browser build passed 16/20 from Azerbaijani and 17/20
from English. The new readings passed 20/20 in each direction. Tests
also cover 480 combinations of destinations, actors and predicates,
typed forms, partial readings and ambiguity. The general meaning suite
passed 38/38 after the price change, restoring its earlier result.
Replaying the final English selector reproduced all 1,371 English
outputs from the development trial above. The checks for prices,
reasons and purposes are separate from the fixed reference comparison.

### Fixed browser comparison against bba540868

The unchanged scorer verified the 48 original IDs, inputs, references
and archived Google outputs per direction against both earlier runs.
No additional comparison passages were opened. With repeated use for
release decisions this sample can favor the chosen changes. The
separate confirmation set remains reserved.

| Direction | Start abed784be | Previous bba540868 | This build | Gain from start | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.08 | 52.17 | +0.155 | 57.20 |
| EN → AZ | 43.97 | 43.97 | 43.97 | 0.000 | 45.00 |

Gains use unrounded scores. Relative to the previous preview, 10
AZ-source passages scored higher by sentence chrF++, eight lower,
and 30 stayed the same. The corpus change was +0.095, with a paired
95% interval of −0.27 to +0.54. Relative to the goal baseline, 15
scored higher, 16 lower and 17 the same, with a corpus gain interval
of −0.61 to +0.93. All English-source comparison outputs were unchanged.
Neither direction reached the one-point target.

All 234 browser prompts covering dialogue, durations, payments,
abbreviations, reasons and the general examples passed. The worker
probe now checks both pinned packs. It verifies that each can fall
back to the standard worker without downloading the pack a second
time. The offline package, prior progress and private save checks passed.

## Wishes, obligations and hypothetical outcomes

Azerbaijani can mark a hypothetical event on the verb without a separate
subject pronoun. The on-device reader now checks the whole construction,
including the person on **each** verb. It shares verbs, recipients and
travel destinations with the purpose and reason reader. A complete
match keeps a choice distinct from an inability, and an unnecessary
action distinct from one the speaker regrets.

| Input | Reading |
| --- | --- |
| Məni gözlətməməli idin. | You shouldn't have kept me waiting. |
| Gözləməyə məcbur deyildik. | We didn't have to wait. |
| Yağış yağmasaydı, məşqə gedərdik. | If it hadn't rained, we would have gone to practice. |
| Kaş ki, sən də burada olaydın! | I wish you were here too! |
| If we had known, we wouldn't have gone to the airport. | Bilsəydik, hava limanına getməzdik. |

Context can license more than one reading. For example, *-malı idi*
can describe a past requirement or an action someone should have taken.
The reader favors advice here. Without an explicit time, it favors
present advice for *sənin yerində olsaydım* and a past outcome for a
completed event such as *mənə desəydin*. A conflicting subject,
unrecognized complement or extra clause leaves the general translator
in control. Keyboard folding applies to lookup. The suggested spelling
is rebuilt from matched words and endings.

On the 56 authored browser checks, 90cff8cce passed 21/28 from
Azerbaijani and 27/28 from English. This build passed 28/28 in each
direction. Before comparing the builds we broadened the new probes to
accept valid alternatives, including *İmkanım olsaydı* and *telefonu
götürərdim*. These are development checks. They do not contribute to
the fixed comparison. The unit suite also checks 640 round trips over
40 travel destinations, sentence boundaries, spelling, reader
selections, negative verbs and changes of actor.

Separately, a weather or road condition followed by a comma and
*so* can now retain *ona görə də*, the connector used in the course.
An explicitly grouped amount such as *12 500,25* can be displayed as
*12,500.25* in English when all digits agree. Ambiguous amounts,
conflicting decimals, phone numbers and protected spans are excluded.

### Choosing among complete Azerbaijani translations

We counted 4,376,660 pieces from 253,794 deduplicated Azerbaijani
news sentences and book excerpts. For competing translations we
estimated how common the pieces and sequences of two, three or four
pieces were. As in the earlier selection trials, only the training
partition supplied targets to fit a centered ridge model, with penalty
4,200. The 542 reserved groups stayed outside fitting. No personal
messages, learner data or comparison references went into the fit.

| Minimum count | First 420 | Remaining 577 | Speech, 374 |
| --- | ---: | ---: | ---: |
| Previous corpus chrF++ | 43.694 | 42.956 | 54.729 |
| Change at 2 | +0.125 | −0.120 | +0.027 |
| Change at 10 | +0.040 | −0.139 | +0.093 |

The table replays saved alternatives on development material only.
Both versions lost ground on the second group. Neither is in the app.

### Calibrating the next word or ending

We collected next-piece probabilities with the on-device weights,
giving the model each preceding piece of the target during this
offline experiment. We used the existing speech, talk and prose
training partitions plus news with human targets and locally drafted
source sentences. We excluded the reserved groups and every news
row at index 5 modulo 8. Comparing both sides after removing spacing,
punctuation and case, we found zero exact matches with the 997
general and 374 speech development examples in each direction.

| Direction | Pairs | Positions after the confidence filter | Target in top 12 | Fitted offsets retained |
| --- | ---: | ---: | ---: | ---: |
| EN → AZ | 10,881 | 228,762 | 224,091 | 5,512 |
| AZ → EN | 11,009 | 296,695 | 291,973 | 9,081 |

The fit used a shortlist of the first 4,096 pieces plus target pieces
in the batch. We excluded positions whose target was more than eight
natural log units below total probability. For the remaining top-12
choices, we fitted regularized offsets for each piece and for its
combination with the preceding piece. The offsets were capped at
±0.48 and rounded to multiples of 1/512. The comparison generates
translations from the source alone using five competing paths, with
the same JavaScript selection code in each arm. This is a development
experiment, separate from the browser's eight-path evaluation.

| Direction | 420 passages, previous | With offsets | Changed | Change in chrF++ | Paired 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| EN → AZ | 43.592 | 43.577 | 148 | −0.015 | −0.202 to +0.191 |
| AZ → EN | 50.808 | 50.647 | 192 | −0.162 | −0.408 to +0.067 |

Changes use unrounded scores. Paired intervals use 1,500 draws with
seed 417. The first candidate alone improved by 0.026 into Azerbaijani
and 0.043 into English. After the current selection step, both scores
fell. Qualitative checks also found dropped articles before river
names. We excluded both adjustments. No experimental weights, news
articles or book excerpts are bundled with the app.

### Fixed browser comparison against 90cff8cce

The 48 passages per direction used the same IDs, inputs, references
and archived Google outputs as both previous runs. The separate
confirmation set was left unopened. All 96 browser outputs were
unchanged from the previous preview.

| Direction | Goal start abed784be | Previous 90cff8cce | This build | Gain from start | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.17 | 52.17 | +0.155 | 57.20 |
| EN → AZ | 43.97 | 43.97 | 43.97 | 0.000 | 45.00 |

Gains use unrounded scores. The AZ → EN change from the start has
a paired 95% interval of −0.61 to +0.93. Fifteen passages scored
higher by sentence chrF++, 16 lower and 17 the same. All 48 EN → AZ
outputs were unchanged from the start. Neither direction reached +1.0.

All 290 focused browser prompts passed. Both language packs passed
the fallback and cache checks. The 41 suites passed after rerunning
the path and method suites on the rebuilt files. The path check
exposed the connector mismatch above. One API request failed
while assets were being rebuilt and passed on the finished build.
The offline download, update, personal save and study tests passed.

## Places, people and multiword routes

The Azerbaijani input step protected the names of people by temporarily
substituting common names familiar to the language pack. The same step
could turn a city or a country into a person. In a sentence about
meeting in central Athens, the old build produced “the center of Annan.”
The input step now checks the complete declined name and cues such as
geographic modifiers, rivers, cities, holidays and storms. A form of
address, a surname or a phone call still supports the personal reading
of names such as İsrail. Repeated references to one person share a single
placeholder, leaving room for another name.

The route grammar now recognizes 529 place entries, up from 445.
Regional spellings include selected [Unicode CLDR 47 subdivisions](https://github.com/unicode-org/cldr/tree/release-47/common/subdivisions)
in Azerbaijani and English, with the existing Unicode license. A route
can have more than one word on either side. It must have an unambiguous
split, matching cases and complete coverage of the source. For example,
“Şimali Karolinadan Qərbi Virciniyaya getdik” means “We went from North
Carolina to West Virginia.” Men ştatı keeps the state of Maine distinct
from mən typed as men. Both Qüds and Yerusəlim translate as Jerusalem.

### Development checks against fe2702ab3

The same new prompts ran locally in Chromium with requests to other
origins blocked. They check referents and key parts of the meaning.
The English set includes the US state of Georgia and the country.
These checks exercise the change directly. They cannot estimate its
benefit on unrelated text.

| Focused browser prompts | Previous | Updated |
| --- | ---: | ---: |
| AZ → EN | 14/24 | 24/24 |
| EN → AZ | 23/24 | 24/24 |

Run `node scripts/evaluate_translation_geography.cjs <local-origin> <chromium-path>`.
The separate `node tests/translation-geography.cjs` check puts every
indexed place in both grammatical roles across 529 routes in each
direction. It also exercises keyboard spelling, partial routes,
personal names, case agreement and unsupported inputs.

During development, a newly recognized region exposed a sentence break
between *St.* and the rest of a place name. The same issue affects
initials such as *M. Ə. Rəsulzadə*. The segmenter now gets a copy of
the text with just the relevant periods masked. The translator gets
the original characters. Checks cover addresses, titles, line breaks
and multi-period abbreviations. A model-added quote around a place
can also split its Azerbaijani ending. A repair requires a matching
source preposition, a known name and a fully inflected destination,
origin or location. Quoted input is excluded.

The English motion check found two cases where the translation dropped
the mode. When a single trip clearly indicates movement to a known
destination, the translation can now recover both direction and mode,
including *evə tək piyada getdi*. The checks include a second person
or clause, a mismatched destination, negation and the past forms
*cycled* and *biked*.

### Development replay

This separate experiment replays cached candidate translations on 997
general and 374 spoken passages per direction. It runs the current
translation pipeline with the same initial candidate lists in each
version and uses the local decoder for new plain-text requests. This is
an approximation. The harness reuses the original candidate for HTML
and oversized retries. The end-to-end comparison below runs in Chromium
with the actual offline packs.

| Direction | Material | Previous chrF++ | Updated chrF++ | Change | Changed translations |
| --- | --- | ---: | ---: | ---: | ---: |
| AZ → EN | General | 49.7532 | 49.7988 | +0.0456 | 14 |
| AZ → EN | Speech | 59.0458 | 59.1648 | +0.1190 | 5 |
| EN → AZ | General | 43.3643 | 43.3821 | +0.0178 | 3 |
| EN → AZ | Speech | 54.6840 | 54.6840 | 0 | 0 |

Of 22 changed translations, 16 scored higher by sentence chrF++, five
lower and one the same. One lower score restored the missing location
Florida but shortened “governor” to “Gov.” The measure is sensitive to
wording. A higher score did not guarantee correctness either. One
translation kept the full name of a naval fleet but called a Japanese
prefecture a state. Another sentence now uses Mecca correctly but still
uses the wrong sense of uçmaq for a building collapsing. Applying the
last two repairs for place endings and travel modes to these replayed
outputs made no further changes.

### Fixed browser comparison against fe2702ab3

The original 48 passages in each direction, reference translations,
archived Google translations and evaluation scripts remain unchanged.
The separate confirmation set stayed unopened. No benchmark passages
were used to fit the changes.

| Direction | Goal start abed784be | Previous fe2702ab3 | Updated | Change from goal start | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.17 | 52.29 | +0.272 | 57.20 |
| EN → AZ | 43.97 | 43.97 | 43.97 | 0.000 | 45.00 |

The change relative to the previous preview was +0.117 chrF++ into
English. Only one of 48 outputs changed and it scored higher. The
paired 95% interval from the goal start runs from −0.46 to +1.09.
Sixteen passages improved, 15 declined and 17 were unchanged compared
with that start. All English-to-Azerbaijani outputs in the final run
were unchanged from the start. Neither direction reached the one-point
goal.

An intermediate run with other jobs active produced 43.76 into
Azerbaijani. Five translations differed from the previous preview.
Worker fallback requests occurred during this period on the shared
test server. The shared log cannot attribute the score change to any
individual request. The finished build returned to 43.97.
A second run of the finished build on an isolated server produced
byte-identical output files, including all 96 answers. The isolated
server recorded one request for the fallback worker, so loading that
worker alone does not explain the earlier variation.

The development checks passed for geography (48/48), travel (48/48),
places and cases (128/128), acronyms (40/40) and core meanings (38/38).
The 42 regression suites, the new boundary tests and the worker checks
passed, including offline updates, private save and vocabulary study.
The offline package uses the same 1,300 files and grew by 9,561 bytes.

## Everyday events, possession and age ranges

The same verb can describe different events depending on its subject
or complement. A bridge can collapse and a bird can fly. The difference
between *işıq kəsildi* and *imtahandan kəsildim* depends on both grammar
and meaning. The shared reader now checks the complete predicate,
participant and object before returning an answer. If anything remains
unexplained, it passes the sentence on. In a longer sentence an adjacent
structural subject can disambiguate *uçmaq* for the local pack. A path
such as *damdan* or *binanın üstündən* does not trigger this change.

The examples in the existing verb case data distinguish flying to a place
from a wall collapsing (explanatory dictionary, volume 4, pp. 394–395),
and a power cut from failing an exam (volume 2, p. 692). The BivalTyp
examples for *çatmaq* distinguish the owner's resources being sufficient
from reaching a destination. These readings inform the short glosses in the
translator. The code uses the site's existing conjugator and noun declension
tables. The owner in *Suyumuz qurtardı* supplies the English subject in
“We ran out of water.” Some readings change the subject in English, while
others keep a possessive such as “my shoulder.” An explicit *döndü* is
excluded from the device-freezing reading.

A separate check for age bands requires the subject and owner to agree.
An age can be approximate, in a range, or exact. In weather forecasts
the app disambiguates phrases such as “temperatures in the 90s” before
on-device translation. It uses approximate ranges for low, mid and high
and leaves the temperature scale unspecified if the speaker did.
A date such as “in the 1990s” remains a decade.

### Development checks against 5e143e30e

The 64 new prompts check meaning cues on purpose-built examples, including
questions, negatives, unrelated uses of flying and multi-clause sentences.
They identify specific improvements and do not measure general accuracy.
The English-source checks use Azerbaijani lowercasing for capital İ. On
the same stored output this corrected one missed match in the previous
build and three in this build. The independent scorer did not change.

| Focused checks | Before | After |
| --- | ---: | ---: |
| AZ → EN | 8/32 | 32/32 |
| EN → AZ | 15/32 | 32/32 |

Run `node scripts/evaluate_translation_states.cjs <local-origin> <chromium-path>`
and `node tests/translation-states.cjs`. The latter checks 448 combinations
and 22 shared cases across the translator, API and Kainat. It also tests
sentence boundaries, keyboard variants, reader selections and unrelated
uses of the same words. Of 44 additional prompts about ages, weather and
years, 14 outputs changed. One sentence still repeated *isti* after the
temperature reading improved.

Applying only the new full-input reader and the structure and weather
rewrites to separate saved development inputs found one match per
direction among 997 general and 374 spoken passages. This is an activation
count, not a score for those passages or a full pipeline replay. A trial
of deleting *bir* after selected adjectives decreased chrF++ on the
affected sentences in all three development groups. A trial extending
conventional name spellings also had inconsistent results. Neither change
is included. No network translation service or model weight change is
part of this update.

A longer development passage with a name and an incomplete quotation
exposed a regression. The weather reading was correct, but the translation
dropped “said.” We now check for an explicit reporting verb after the
same two-part name before a single quote in both languages. The app can
restore that verb if the target joins the speaker directly to the quote.
Different names, a negative attribution, interrupted dialogue and a
reporting verb after the quote are excluded.

The browser recheck kept the speaker and reporting verb, removed the
repeated adjective and retained the range. The other long passage now
describes a hotel collapsing. These examples are from development
material and are excluded from the independent comparison below.

All 44 regression suites passed. The browser checks also passed on
abbreviations (40/40), geography (48/48), core meaning (38/38) and
worker cache reuse in both directions. Offline packaging adds one
file and 23,183 bytes. The registered hashes for the two models, two
vocabularies and two lexical tables matched all six corresponding
version 2.1 entries in the [Firefox translation manifest](https://github.com/mozilla-firefox/firefox/blob/main/services/settings/dumps/main/translations-models.json)
at the time of comparison.

### Fixed browser comparison against 5e143e30e

The original scorer checked the same 48 inputs, references and archived
Google outputs in each direction. The reserved comparison data stayed
outside development. All 96 answers in this build matched the previous
preview exactly. The one-point objective remains open in both directions.

| Direction | Goal baseline abed784be | 5e143e30e | Updated | Gain since baseline | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.29 | 52.29 | +0.272 | 57.20 |
| EN → AZ | 43.97 | 43.97 | 43.97 | 0.000 | 45.00 |

Changes use unrounded chrF++ scores. Against the original goal baseline,
16 English translations scored higher by sentence chrF++, 15 lower and
17 the same. The paired 95% interval for the corpus gain is −0.46 to
+1.09. The Azerbaijani translations are unchanged.

## Commands, ordinary nouns and reminders

A sentence starting with an Azerbaijani word ending in *-ma* or *-mə*
could acquire a spurious English “don't” after decoding. The same ending
appears on nouns such as *dondurma* and *araşdırma*. Restoring a dropped
negative now requires a separate opening clause, a negative imperative
reading and a matching English verb phrase. Ambiguous noun glosses and
existing negatives stay intact.

The reminder reader shares noun declensions and verb forms with Kainat.
It distinguishes the item in *açarlarımı unutdum* from the action in
*açarları götürməyi unutdum*. The embedded Azerbaijani verb determines
which case to use for its object. Compare *məktubu göndərməyi* with *məktuba
cavab verməyi*. It handles short reminders, recalled actions, questions,
forgotten items, selected time expressions and recipients. It leaves
unmatched complements to the regular translator. Hyphenated forms of
VÖEN, FİN and ƏDV preserve case and possession. The shared reading
table also interprets *sözümü kəsmə* as “don't interrupt me” and
*xətrimə dəymə* as “don't hurt my feelings”.

A separate pass removes adjacent copies of complete phrases and a
limited set of doubled function words in prose. It skips quotations,
addresses, proper names and repeated source wording. On 997 general
and 374 spoken development passages per direction, this pass alone
changed three cached English answers and two Azerbaijani ones. The
English sentence scores rose by 0.07 to 0.90 and the Azerbaijani ones
fell by 0.15 and 1.19. The two latter answers repeated the attribution
and the object of a preposition respectively. In both cases the source
only expressed the phrase once, so we retained the cleaner readings.
These are isolated replays, separate from the full browser evaluation.

### Focused checks against d0a3d9ddc

The 70 authored prompts were translated in a local browser before
editing. Meaning and register checks were written after inspecting
the first outputs, then applied to both runs. These counts measure
the selected cues only. They cannot establish general fluency.

| Direction | Before | After |
| --- | ---: | ---: |
| AZ → EN | 19/38 | 38/38 |
| EN → AZ | 27/32 | 32/32 |

Run `node scripts/evaluate_translation_commands.cjs <local-origin> <chromium-path>`
and `node tests/translation-commands.cjs`. The latter includes 144
combinations of actions and predicates in both directions, checks
of Kainat search, API, reader selections, spelling and negative
controls, plus 84 two-way checks for intentions. The offline bundle grew by 15,354 bytes with no added files.

A follow-up with 24 additional prompts caught a literal reading of
*xətrinə dəymək istəmirdim* as “I didn't want to break the line”.
For recognized verb expressions followed by *istəmək*, the translator
now looks up the entire infinitive with its object and inflects only
the outer verb. The reverse reading checks the speaker, tense,
negation and question, including “didn't mean to” with expressions
for interruptions and hurt feelings. These follow-ups are development
material and are excluded from the fixed comparison. On rerunning all
24 inputs, the only text change was the intended correction to “I
didn’t want to hurt your feelings.”

### Adjusting residual updates during decoding

We froze each Mozilla pack and fitted four scalars for each of the
24 residual updates in the encoder and decoder. Each scale depends
on a constant, relative energy, cosine similarity and its absolute
value. The change to the update is capped at 18% in either direction.
Training used the existing public talk, speech and prose partitions.
We excluded reserved pairs and their normalized source and target
repetitions, then checked that neither side duplicated the development
inputs in either language after stripping punctuation, spaces and case.
This left 2,482 training pairs into Azerbaijani and 2,614 into English.
No private chats, personal data, benchmark answers or Google outputs
were used for training.

One pass used batches of 32 ordered by length and shuffled with seed
3657. We used Adam with learning rate 0.004, a confidence-weighted
target loss, a penalty for divergence from the original distribution
on its 48 leading pieces plus the gold piece, and squared shrinkage.
Both arms of the comparison used five decoding paths and the same
JavaScript selection functions. This research decoder differs from
the browser's eight-path decoder. Paired 95% intervals use 1,500
resamples with seed 417. The general group combines the pilot and
confirmation splits. Speech is evaluated separately.

| Direction | Development passages | Original | Adjusted | Gain | Paired 95% interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| EN → AZ | 420 general | 43.592 | 43.673 | +0.081 | −0.091 to +0.261 |
| EN → AZ | 374 speech | 54.472 | 54.352 | −0.119 | −0.392 to +0.147 |
| AZ → EN | 420 general | 50.808 | 50.657 | −0.152 | −0.359 to +0.062 |
| AZ → EN | 374 speech | 59.142 | 59.126 | −0.016 | −0.256 to +0.208 |

Changes use unrounded scores. Across both groups the adjustment changed
232 English and 253 Azerbaijani translations. Neither fit improved
both groups. The preview retains the existing model weights and decoder.

### Fixed browser comparison against d0a3d9ddc

All 49 distinct automated suites passed across the main run and the
targeted follow-up. The final browser rerun passed the 70 focused checks
and all 38 general meaning checks. Additional browser checks on the
first build passed on 40 abbreviation inputs, 64 event readings and
worker fallback and cache reuse in both directions.

The original browser scorer used the unchanged 48 sample passages
in each direction. The reserved split was not used. All 96 outputs
matched d0a3d9ddc exactly. The one-point target remains open.

| Direction | Starting abed784be | Previous | Preview | Gain since start | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.29 | 52.29 | +0.272 | 57.20 |
| EN → AZ | 43.97 | 43.97 | 43.97 | 0.000 | 45.00 |

The paired 95% interval for the gain since abed784be into English
was −0.46 to +1.09. Sixteen sentence scores rose, 15 fell and 17
were unchanged. All Azerbaijani outputs were unchanged. The gains
from the focused checks do not carry over to this comparison.

## How plans differ from journeys and promises

The new reading in `dist/plan-readings.js` shares the object, case and
dictionary sense with Kainat and uses the study conjugator. A past plan
such as *Məktubu sabah göndərəcəkdim* retains both “I was going to send”
and “tomorrow”. The action may still be in the future. A recognized
*amma* clause can explain why it did not happen. An unrecognized clause
leaves the entire input to the regular translator.

* *Gələcəyəm* means “I will come”, *qayıdacağam* means “I will come back”
  and *gələcəkdim* means “I was going to come”. Bare *gələcək* can be a
  noun and stays ambiguous.
* “I was going to work when you called” describes a journey. With no
  overlapping event, “I was going to work” can also describe a plan.
  The rule makes no choice in that case.
* With a Latin keyboard, *deyəcəkdin* and *dəyəcəkdin* can both become
  *deyecekdin*. Preserve a supplied spelling and otherwise require a
  single reading compatible with the object.
* The weekday correction also handles an unsupported “evening” or “night”
  after Tuesday and Thursday. A second time expression or a clock time
  can supply independent evidence for the time of day.

The 64 prompts in `scripts/evaluate_translation_plans.cjs` were written
before implementation. Checks on the saved previous answers and the new
browser output test particular distinctions. They allow some equivalent
answers and do not measure general quality.

| Focused browser checks | efc0f3761 | Preview |
| --- | ---: | ---: |
| AZ → EN | 19/32 | 32/32 |
| EN → AZ | 26/32 | 32/32 |

### Choosing among completed translations

We compared the default selection with choosing the candidate that had
the highest sentence chrF++ against the human reference on separate
development material. For each source we took the same saved list of up
to eight candidates in decoder order, chose the first maximum for each
list length, then scored the resulting corpus. This is a diagnostic.
It requires the reference at selection time and cannot run in the app.

Run `python3 scripts/local-decoder/choices.py az development.jsonl` or
use `en` for English source input. Each row needs `split` set to `dev`,
`source`, `reference` and `candidates` in decoder order. The Node selector
only receives the source and candidate list. Scoring stays in Python.

| Source and development material | Current selector | First | Best of two | Best of four | Best of eight |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ, 997 general | 49.804 | 49.662 | 50.710 | 51.726 | 52.360 |
| EN, 997 general | 43.269 | 43.079 | 44.083 | 44.928 | 45.341 |
| AZ, 374 speech | 59.411 | 58.951 | 60.751 | 61.999 | 63.175 |
| EN, 374 speech | 54.729 | 54.494 | 56.221 | 57.607 | 58.399 |

A blanket preference for brevity hurt both directions. Subtracting
0.0272 per nonspace character from English scores and 0.0394 from
Azerbaijani scores reduced general chrF++ by 0.025 and 0.062 and
speech chrF++ by 0.055 and 0.095, respectively.

### More varied continuations in the decoder

The separate five-path research decoder ran a second experiment. From
the third step onward, subtract 0.225 per higher-scoring expansion ending
with the same token and an additional 0.675 when both previous tokens
also match. Use this only to choose which five paths survive. Keep the
original probabilities and JavaScript selector for completed paths.
Paired intervals use 1,500 resamples with seed 417. The first 420
general passages and the further 577 English-source passages belong
to the development set.

| Direction | Material | Unchanged | Trial | Change | 95% interval |
| --- | --- | ---: | ---: | ---: | ---: |
| AZ → EN | 420 general | 50.808 | 50.739 | −0.069 | −0.253 to +0.117 |
| AZ → EN | 374 speech | 59.142 | 59.214 | +0.071 | −0.101 to +0.250 |
| EN → AZ | 420 general | 43.592 | 43.650 | +0.059 | −0.091 to +0.219 |
| EN → AZ | 577 further general | 42.925 | 42.929 | +0.004 | −0.100 to +0.117 |
| EN → AZ | 997 general combined | 43.208 | 43.235 | +0.027 | −0.068 to +0.124 |
| EN → AZ | 374 speech | 54.472 | 54.615 | +0.143 | −0.135 to +0.414 |

Neither experiment changed the shipped selector, model weights or
language packs. All diagnostics here use development texts only.

### Browser validation and fixed comparison

All 49 automated suites passed, including the scorer tests, private
saving, study progress, offline updates and contextual search. The
new suite checks 552 grammatical combinations plus 18 examples
through the engine, API and Kainat. It checks additional future forms,
ambiguous inputs, keyboard spelling and book selections separately.

The first schedule run passed 100/100 English and 99/100 Azerbaijani
inputs. A past question about preparing breakfast became a future
question. For complete, recognized questions, the original verb and
date now determine the answer even when the translation pack changes
the meaning. A separate future question stays untouched. The rerun on
the final build passed 100/100 in each direction.

The browser checks during development passed 38 general meaning
checks and 70 command, 64 event and 40 acronym examples. Both
directions passed the worker and fallback cache tests. The final
schedule correction changed neither the packs nor the saved data
format. The package grew by about 16 KB.

The unchanged scorer verified the same 48 sample passages in each
direction and their archived Google results. No reserved comparison
passages were used. The outputs for all 96 passages matched efc0f3761.
The goal of a one-point gain in each direction remains open.

| Direction | Start abed784be | efc0f3761 | Preview | Gain since start | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.29 | 52.29 | +0.272 | 57.20 |
| EN → AZ | 43.97 | 43.97 | 43.97 | 0.000 | 45.00 |

Relative to the start, 16 English sentence scores increased, 15 fell
and 17 stayed the same. The 95% paired gain interval was −0.46 to
+1.09. All Azerbaijani scores remained unchanged.

## Match reports, dates and long paragraphs

29 December 2026 · Private review on `codex/translation-quality`, based on
`8f85c8fbb`. The model files, input limit, personal data format and
independent evaluation scripts remain unchanged.

### What readers can try

- *Hesabı bərabərləşdirdik!* means “We tied the game!” In this construction
  *hesab* is the score. *Oyun heç-heçə bitdi* describes the final draw.
- *We were behind by three points* gives *Üç xal geridə idik*. *How many
  points did we lose by?* gives *Neçə xal fərqi ilə uduzduq?* Winning
  points, winning by a margin and winning with a given score carry
  different facts. The grammar preserves the score as written, including
  when the speaker reports a loss with the winner’s score first.
- Try multiple sentences containing a score or a count after a full stop.
  The shared boundary detector marks the break in a temporary copy for
  the sentence segmenter. It keeps offsets in the original text. The
  fallback accepts known constructions without downloading either pack.
- The decoder checks explicit day/month pairs together, including when
  two dates change order. It can only pick from the available translations.
  A candidate cannot qualify on the right numbers alone with the wrong
  months. Standalone English *may* and *march* do not supply dates.
- The pack now groups independent sentences within its existing limits
  of 640 characters and 12 units per ranked call. A long or ambiguously
  split item still gets standard segmentation. Exact repeated inputs
  share work within one request, including retry checks. The app returns
  each occurrence in order and releases the results when the request ends.

The 36 authored sports checks exercise scores, spelling, tenses and
participant roles in a local browser. The prompts were fixed before
implementation. The final checks accept “two points back” and capital
Azerbaijani İ in *İki*. The earlier saved answers were checked again
with those same criteria. For the full engine the AZ → EN result went
from 12/18 to 18/18 and EN → AZ went from 10/18 to 18/18. Some cases
already work with the regular pack. These checks measure selected
facts in these examples and do not estimate general translation quality.

### Development experiments excluded from the preview

Only development material supplied model selection evidence. We used
the first 360 FLORES development inputs in each language for exploration
and a separate 637 for follow-up checks. These are all development data.
The browser comparison below uses the existing test sample separately.

- We estimated target-language unigram, bigram and trigram frequencies
  on 151,090 English and 261,793 Azerbaijani news sentences. Sources were
  [BBC](https://github.com/suraj-deshmukh/BBC-Dataset-News-Classification/tree/e337a35e552c65d996343f80e6403afad9367b3c),
  [AG News](https://github.com/mhjabreel/CharCnn_Keras/tree/master/data/ag_news_csv)
  and [two Azerbaijani news partitions](https://github.com/NijatZeynalov/Federated-Learning-for-News-Categorization/tree/ece3d7aa368b3f9c112e403e65f9cddd72436f23).
  Selecting solely by average smoothed trigram probability reduced
  pilot chrF++ by 0.435 into English and 0.132 into Azerbaijani. No
  news text, additional pack, coefficients or provider entered the app.
- A separate decoder experiment added a bonus of up to 0.65 to logits
  for specific pieces linked to source pieces in the pack’s lexical
  table. The bonus decreased as more source pieces linked to the same
  target. On follow-up single-call rows, English fell from 50.630 to
  50.429 (188 items) and Azerbaijani from 43.274 to 43.134 (209 items).
  These were snapshots of eligible development rows during collection.
  Selecting for more noun and adjective dictionary matches also failed
  to give a consistent improvement.
- A third experiment preferred a close candidate with more distinct
  content. It capped the bonus at two five-letter units for Azerbaijani
  and checked overlap, normalized model scores, numbers, polarity and
  copied names. This experiment was removed after it reduced the
  English → Azerbaijani fixed score to 43.77 (−0.195 from the prior
  build, paired 95% interval −0.78 to +0.36). The baseline sample,
  references, evaluator and split stayed fixed. No individual fixed
  test examples were inspected or used to write rules.

### How much choice is actually available

`scripts/local-decoder/choices.py` now reports how many distinct decoded
strings each group offered. A new test checks that the selector receives
no reference text and that groups outside the development split are
rejected. The original browser scorer remains separate.

Across all 997 development inputs per direction, keep a row only if the
browser made one ranked call and the exact selected candidate was the
final displayed answer. This excludes rewrites, multi-part translations
and rule-only answers. The table describes this subset. Filtering and
deduplication can both reduce the available choices.

| Direction | Groups | Mean distinct | All eight distinct | Another choice had higher reference overlap | Current chrF++ | Best with access to reference |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 812 | 6.118 | 263 | 691 | 49.618 | 52.318 |
| EN → AZ | 820 | 4.755 | 91 | 576 | 43.435 | 45.463 |

The last column requires seeing each reference. It measures potential
headroom, not attainable performance. In the discarded confidence trial,
the raw score list and the filtered choices sometimes differed in length.
An offline replay restricted to unambiguous one-to-one rows into
Azerbaijani rose by 0.225 on 28 early groups and fell by 0.055 on 63
follow-up groups. Future experiments should record a candidate and its
score together before deduplication. The browser trial already paired
each surviving candidate with its own score.

### Distinct decoding paths

A separate trial kept competing paths with different decoded prefixes.
At each step, in descending cumulative log probability, keep the first
path for each prefix, considering finished and unfinished paths
separately. Keep all paths containing undecodable partial characters.
Stop at eight plus the number of live parents, remove end markers for
the next step and carry forward the first eight remaining paths. The
underlying weights and the final choice function are unchanged.

On the first 360 development inputs, 296 eligible AZ → EN groups gained
0.014 points with a paired 95% interval of −0.07 to +0.08. For EN → AZ,
303 eligible groups gained 0.150 and the other 517 groups from the
remaining development inputs gained 0.100. Across all 820 EN → AZ groups
the mean number of distinct options rose from 4.75 to 5.99. Overlap
rose from 43.435 to 43.553 (+0.118, paired 95% interval +0.04 to +0.21).
A short timing check using eight synthetic sentences twice per variant
took about 6% longer under shared CPU load.

The English-source browser trial on the fixed sample scored 43.94, a
change of −0.030 over nine changed outputs with a paired 95% interval
of −0.32 to +0.21. This is inconclusive. Given the extra work on a
phone and no improvement on the fixed comparison, the preview keeps
the original decoder. Next, evaluate whether alternative paths recover
missing facts in a separate set of real conversational translations.
The fixed comparison was used only in aggregate, never as a source
of new translation rules.

### Fixed comparison for the review build

We reproduced the original baseline and the previous build in Chromium
with the local packs. Mozilla comparison files were pinned to
`e7957fc407441a5e3e35bbcbf9d60d9b35764618`. The hash-selected sample
contains 48 passages per direction. The remaining 964 passages per
direction were left out. The scorer checked all IDs, input and reference
text and the archived comparison for equality before calculating the
change. No Google service was called.

| Direction | Start abed784be | 8f85c8fbb | Review | Gain since start | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.29 | 52.29 | +0.272 | 57.20 |
| EN → AZ | 43.97 | 43.97 | 43.97 | 0.000 | 45.00 |

All 96 review outputs were identical to the preceding build. The paired
95% interval for the cumulative change into English is −0.46 to +1.09.
The gain into Azerbaijani is exactly zero. The original
`--require-set sample --baseline ... --require-gain 1` gate still fails
in both directions. Keep this goal open. Broader comparisons require
additional independent bilingual evaluation.

The local release package `d2ca3b63fa80836c` adds 11,675 bytes to the
offline download. The translator's six language resources matched their
manifest byte lengths and hashes. Mobile Chromium checks at 360 and
390 pixels covered both input directions, paragraph layout, folded
Azerbaijani and unchanged input. The match examples used neither
network translation nor model downloads. Both directions passed forced
worker fallback and pack reuse. The browser meaning checks passed
38/38 and the command checks passed 70/70. Of 55 Node suites run during
development, the offline installation check initially failed while the
package was being rebuilt. It passed twice on the completed build,
including the final run of 15 focused suites. The remaining suites
passed, including backup, personal save, word edits and study recovery.
No physical iPhone or private user record was used.

## Requests, reported instructions and loans

A person can make a request, receive it or be the subject of a third
action. In *Onlar məndən sənə zəng etməyimi xahiş etdilər*, **they**
asked **me** to call **you**. *Məndən* identifies who was asked, the
ending of *etməyimi* agrees with that person, and *sənə* identifies who
gets the call. The translator checks all three roles. This also separates
*I asked you not to go* from *I did not ask you to go*.

A second use of the same case information is the difference between
*Aysel Murada 50 manat borc verdi* and *Aysel Muraddan 50 manat borc
aldı*. Aysel lent Murad 50 manats in the first sentence and borrowed
that amount from Murad in the second. Giving money without *borc*, owing
money and paying someone back need separate readings.

The shared participant lookup uses the local dictionary of names and
declension rules. A name must be capitalized and the generated form
must match. It avoids guessing gender or spelling from
a fragment. The translator defaults to singular *sən* for plain English
*you*. It understands *siz* and recognizes polite forms such as
*deyə bilərsiniz*. With no clear gender for *o*, English can use
singular *they*. The examples cover common actions, destinations,
times, sums in manats, questions, negation and informal keyboard
spellings. The ordinary translator handles unrecognized combinations,
other currencies, quotations and longer clauses.

### What changed in the browser

We wrote focused cases for each construction, then ran the same final
checks against the frozen preview at `46074b2b3` and the review build
on localhost. The checks accept several natural variants. They inspect
specific elements of meaning and include development examples. A
passing count cannot establish fluency or general translation quality.

| Source and check | Previous preview | Review |
| --- | ---: | ---: |
| Azerbaijani requests and instructions | 16/20 | 20/20 |
| English requests and instructions | 13/20 | 20/20 |
| Azerbaijani loans and repayments | 8/15 | 15/15 |
| English loans and repayments | 15/15 | 15/15 |

The previous result for *Dünən sizə 120 manat borc verdik* reversed
the transaction. The new result is *We lent you 120 manats yesterday.*
The automated tests also check 1,584 combinations of speaker, listener,
action, tense and negation, plus 432 combinations of financial roles
and amounts. These are round trips generated from the grammar. They
check internal consistency separately from the browser comparison.

~~~sh
node scripts/evaluate_translation_requests.cjs "$LOCAL_URL" "$CHROMIUM" --check
node tests/translation-requests.cjs
~~~

### Decoder experiments excluded from this build

Three experiments used only development data for evaluation. They
kept the on-device models and choice functions fixed. Each group
contains one decoder call whose selected result matched the final
translation on the previous build. The counts reflect that filter.
Scores are corpus chrF++ changes with paired 95% intervals.

| Trial | AZ → EN | EN → AZ |
| --- | ---: | ---: |
| Merge equal decoded prefixes, first 140 inputs | −0.202 [−0.48, +0.06] on 115 | +0.005 [−0.16, +0.18] on 112 |
| Discount source-independent predictions, first 140 inputs | −0.121 [−0.63, +0.40] on 115 | +0.133 [−0.23, +0.54] on 112 |
| Select distinct complete outputs before truncation, first 200 inputs | −0.219 [−0.42, −0.06] on 165 | −0.162 [−0.41, +0.08] on 157 |

The first trial merged probability mass by decoded prefix and retained
the highest-scoring path's state. Finished paths stayed separate from
unfinished ones, and incomplete characters stayed unmerged. We compared
paths within three log units of the sixteenth path. The second trial ran
a second decoder with only the source end token and the same target
history. For each of the nine leading pieces, the adjustment subtracted
0.14 times its source-free logit difference from the leading piece,
clipped to ±4. End markers were exempt. On the next 280 English inputs
the 226 eligible groups lost 0.004 [−0.35, +0.33]. The extra computation
and memory had no consistent benefit. The third trial collected the
first eight distinct valid texts across all completed paths before
selection. All three trials stayed outside the app. None was tried
against the fixed test sample.

### Independent checks for this review

The fixed comparison reran against the built site on localhost in
Chromium. The sample IDs, scorer, references and archived Google
translations are the same as for `abed784be`. All 96 outputs matched
`46074b2b3` exactly. The 964 reserved passages per direction remain
unused. The benchmark gain gate failed in both directions.

| Direction | Start | Previous preview | Review | Change from start, paired 95% interval | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.29 | 52.29 | +0.272 [−0.46, +1.09] | 57.20 |
| EN → AZ | 43.97 | 43.97 | 43.97 | 0.000 [0.00, 0.00] | 45.00 |

For an additional conversational check we used the
[Tatoeba Challenge](https://github.com/Helsinki-NLP/Tatoeba-Challenge/tree/bd05f087e91e359a88594bd6d6c99a079e0ac621/data)
Azerbaijani–English pairs from Tatoeba contributors. In file order,
exclude pairs if either side occurs in the development data or an
earlier retained pair. Compare case-folded alphanumeric text in NFC.
Among 2,430 remaining test pairs, 27 included the whole words ask,
asked, asking, tell, told, telling or xahiş. None contained lend, lent
or a word beginning with borrow or borc. All 54 translations completed
on both builds. The scores were identical at 74.142 into English and
55.992 into Azerbaijani. This small selection checks for regressions.
It supplies no evidence of broader gains or of lending coverage.
No test text was used for fitting or to design rules.

### Release checks

The offline package `c281c65f68a24654` adds 18,719 bytes to the
previous preview. We checked the asset hashes, all six local language
resources, both fallback directions, cache reuse, two editing directions
and preservation of original text in mobile Chromium at 360 and 390 px.
The supported prompts needed no pack downloads or outside services.
Separate mixed paragraphs preserved the recognized sentences around a
model-translated sentence in both directions. No physical iPhone was
tested.

All 52 selected Node suites reported PASS. The outer shell returned a
nonzero status after printing the finish time. We checked every individual
result and log and reran the request, amount and private-save suites
successfully. Four Python checks passed. Earlier browser suites passed
38/38 general, 70/70 command, 36/36 sports and 34/34 payment checks.
The dictionary release check found all 92,649 headwords and their
positions intact with 252,371 connections. No saved user data was read
or modified.

## Connected statements and measurements

### Reading two clauses together

The same short sentence can translate correctly alone and lose its
participants when followed by a contrast. In an authored example the
previous build translated *Dünən sənə 87 manat borc verdim* as if the
speaker had borrowed the money. With the repayment clause included,
the new reading gives “I lent you 87 manats yesterday, but you paid
me back 14 manats today.”

The translator first tries the entire construction. When it can account
for two complete statements, it keeps both readings in order across
*və*, *amma*, *lakin*, *çünki* and *ona görə də*. English past verbs can
share a pronoun in constructions like “we were ahead but lost by one
point.” The second predicate retains its own tense and negation. Proper
names and place forms keep their capitals. The rule also covers recognized
keyboard spellings, paragraphs, selected text in the reader and batches.
For multiple conjunctions, questions, quotations, an unknown clause or
ambiguous infinitives inside a request, the ordinary translator still
gets the whole sentence.

### Numbers and units

The preparation pass expands unambiguous speed abbreviations before
the model can mistake them for clock times. It preserves miles and
kilometres separately. Explicit temperature scales get a compact form,
with Azerbaijani case endings preserved. No temperature is converted.
The comparison pass distinguishes negative values, speed, distance,
mass, volume, seconds and centuries. It compares equivalent metric
scales as strings without rounding. A missing sentence may be restored
only after checking its quantities as well as its surrounding sentences.

A development experiment with a bonus for matching digits exposed a
failure in that strategy. Several apparent omissions were centuries
written as Roman numerals. Switching to digits improved overlap while
losing a qualifier in one passage. That search change was discarded.
Both *XIX əsr* and *19-cu əsr* can express the nineteenth century.

Another experiment added two to each letter-bearing source piece's
segmentation score, preserving the decoded text. On single-call
development rows where the original translation matched the selected
candidate, this changed the segmentation on 94 Azerbaijani and 124
English inputs. On those subsets only, corpus chrF++ went from 51.376
to 51.461 into English and from 44.192 to 44.044 into Azerbaijani.
We kept the original tokenizer. These experiments changed no pack
weights and used no evaluation text for training.

An initial unit check changed the pool of translations voting for the
English answer. If none met the stricter test the selector could reset
to the first option. A development replay showed this could hurt
unrelated wording. That version also lost 0.109 on the 48-item English
output comparison and was discarded. The revised selector keeps the
original numeric vote and applies the more specific checks when there
is a complete candidate that meets them. A unit test covers the case
where all alternatives miss the unit.

### Focused checks

Use the same script with each locally served site. Run the command
without the final flag to record an older build's failures.

```sh
node scripts/evaluate_translation_clauses.cjs "$LOCAL_URL" /usr/bin/chromium --check
node tests/translation-linked.cjs
node tests/translation-measure-units.cjs
```

The checks were written during development. After inspecting the
earlier build's answers we broadened accepted phrases to allow valid
variants including *siz*, *geri ödəmək* and equivalent sports wording.
Both builds are assessed with the same final checks. This measures the
specified facts and phrases, without grading the entire sentence for
fluency. The tests include a direct imperative that requires the model.
The other 29 connected examples also work in the rule-only test.
The generated checks combine seven statements in both orders across
four connectives in both directions, for 336 cases.

The counts below apply to these authored checks only.

| Meaning checked | From | Previous build at b25b37a8d | Review |
| --- | --- | ---: | ---: |
| Two connected statements | Azerbaijani | 7/15 | 15/15 |
| Two connected statements | English | 10/15 | 15/15 |
| Temperature and speed | Azerbaijani | 9/12 | 12/12 |
| Temperature and speed | English | 8/12 | 12/12 |

In the previous build, “I am traveling at 74 mph” produced a clock
time. In mobile Chromium the new answer is *Saatda 74 mil sürətlə
səyahət edirəm*. The number in *74 mil* describes miles in
an hour. The app still uses the local language pack for this sentence.
The shorter connected readings above can run before a pack has been
downloaded. No remote generation service or paid API was added.

### Development replay and limitations

We replayed the selector on 1,038 Azerbaijani-source calls and
1,049 English-source calls from the separate 997-passage-per-direction
development recording. The revised selector alone changed zero and
one choices respectively. Screening the recording for changed unit
preparation, measurement restoration, linked readings or selection
identified four passages for a fresh before-and-after browser run.
This targeted screen cannot establish the score of a full rerun.

All four changed in the browser. In three English-source passages
chrF++ increased by 15.67, 8.71 and 1.85 points. The fourth passage
lost 3.17 points into English. That answer correctly kept a Fahrenheit
measurement and dropped a repeated location, but the reported speech
remained awkward and the quotation was incomplete. These passages were
used in development. They are separate from the comparison below.

### Fixed comparison against b25b37a8d

The unchanged browser evaluator and scoring scripts checked all 48
sample passages per direction, aligned with the original references
and archived Google translations. All 96 outputs matched the previous
review. The 964 reserved passages per direction were
not used. The one-point gate failed in both directions.

| Direction | Original abed784be | Previous review | This review | Gain since start and paired 95% interval | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.29 | 52.29 | +0.272 [−0.46, +1.09] | 57.20 |
| EN → AZ | 43.97 | 43.97 | 43.97 | 0.000 [0.00, 0.00] | 45.00 |

Repeated use of the small sample limits claims about general language
quality. No Google requests, paid endpoints or changes to model weights
were involved.

### Additional public comparison and release checks

Using the same pinned Tatoeba Challenge data and deduplication described
in the previous report, we selected 38 additional pairs by topic. Four
matched a measurement or century term. The other 34 had at least seven
English words and contained both an English conjunction (and, but,
because, so) and an Azerbaijani conjunction (və, amma, lakin, çünki,
ona görə də). All 76 translations completed and matched the previous
build. Corpus chrF++ remained 75.190 into English and 68.623 into
Azerbaijani. These public sentences cover the broader topics, with no
evidence of a gain on them. The older 27-pair check is scored separately
because selections may overlap. Those 27 pairs remained at 74.142 into
English and 55.992 into Azerbaijani, also with no changed answers.

The offline package `4428bf23157268dd` adds 10,432 bytes with the same
1,310 files. All six language pack checksums, import versions and
offline hashes were verified. Both worker directions reused the cached
pack when the ranked decoder was deliberately blocked. The shared UI
kept the typed text, displayed both language directions and had no
horizontal overflow in 360 px light and 390 px dark Chromium. A mobile
test initially timed out under simultaneous test runs. Both widths passed
after allowing more startup time. An additional 390 px check covered
measurements and case endings using the actual local packs. Physical
iPhone Safari remains untested.

All 54 selected Node suites and four Python checks passed. The broader
browser checks passed on general meanings (38/38), commands (70/70),
loans and requests (70/70), and sports results (36/36). The dictionary
audit found the same 92,649 entries and positions, with 252,371
connections. No progress records, storage keys, save formats or
production settings changed.

## Speakers, reported plans and questions

29 December 2026 · Private review on `codex/translation-quality`, starting
from `cfe8a4fd4`. The user’s text stays on the device. The browser, book
selection and local rule path share the same complete readings.

### What changed for readers

- *Sənə dedim ki, gəl.* gives “I told you to come.” With *gələcəyəm*
  the speaker promises to come. With *gələcəksən* the listener will
  come. The imperative still goes through the request grammar first.
- *Mən demədim ki, sən gələcəksən* denies saying it. *Dedim ki, sən
  gəlməyəcəksən* reports a negative statement. The two verbs carry
  their own negation, time and person.
- *Leyla mənə Muradın sabah gələcəyini dedi* gives “Leyla told me
  that Murad would come tomorrow.” The genitive ending on *Muradın*
  identifies who is coming. A bare *gələcəyini* can refer to either
  second or third person. The new rule leaves that ambiguity to the
  general translator. A form such as *gələcəyimi* can also mean “my
  future” in a different context. Prefer a time word such as *sabah*
  in a teaching example to make the intended meaning clear.
- *Do you know if they will come?* gives *Onların gəlib-gəlməyəcəklərini
  bilirsənmi?* A positive and negative pair in this construction signals
  uncertainty. Use plain *sən* for English “you” by default. Accept *siz*
  in the other direction. Use singular “they” for an Azerbaijani pronoun
  with no gender cue.
- The reader also handles contracted first-person futures such as
  *gələcəm* and *zəng eliyəcəm* inside supported reports. It checks the
  action and full inflection before suggesting the standard spelling.
  The grammar shares the action and case tables used for requests.
  *Leyla mene Muradin sabah geleceyini dedi* works without Azerbaijani
  keyboard keys. To restore *Muradın*, keep the exact name and check
  the generated genitive ending. *Leylanın* can come from both Leyla
  and Leylan in this dictionary. Leave the choice to the general
  translator when two verified stems compete.
- Consecutive attributed quotations can keep their own speakers in one
  paragraph. Every turn must have a complete quotation and a recognized
  tag. A title, an interrupted quotation or an unmatched mark leaves the
  paragraph intact for ordinary translation. Missing words remain flagged.
  A separate spoken “Thanks!” gives *Çox sağ ol!* The dictionary keeps
  the noun *çoxsağol*.

### Focused checks for reports

The local Chromium exercise blocks external origins and API requests.
These are 48 authored examples, with checks for particular phrases.
Before implementing the rules we expanded accepted variants for
contractions, alternative past forms, pronouns and spelling. Both builds
ran the same final checks. A grammatical alternative may still miss one.

| Direction | cfe8a4fd4 | Review |
| --- | ---: | ---: |
| AZ → EN | 19/24 | 24/24 |
| EN → AZ | 20/24 | 24/24 |

The unit test also checks 392 combinations of two subjects, two
negations and two ways of reporting the event, plus invalid agreement,
ambiguous ownership, quoted dialogue, keyboard forms, a partial failure
and review overrides. A routing check found no direct triggers for the
new report and quotation rules among 997 general development inputs in
either direction. The focused counts only measure coverage of these
constructions.

~~~sh
node tests/translation-indirect.cjs
node scripts/evaluate_translation_reports.cjs "$LOCAL_URL" "$CHROMIUM" --check
~~~

### Supplementary public checks

These checks run separately from the primary comparison. No probe
sentences are bundled, used to fit weights or used to write rules.

1. Use the [Tatoeba Challenge](https://github.com/Helsinki-NLP/Tatoeba-Challenge/tree/bd05f087e91e359a88594bd6d6c99a079e0ac621/data)
   files described under reported instructions. After the same exclusions,
   select 105 pairs containing a form of say, know or think in English
   or a word beginning with *deyir* or *dedi*. This is a broad topical
   filter. Some rows have no reported clause.
2. [Mozilla Firefox localizations](https://github.com/mozilla-l10n/firefox-l10n/tree/aed5f494a51d0a864914e72d4150422e0b46336a)
   supply a separate check on software messages in Azerbaijani and British
   English. Match the file, message and attribute in 19 pairs of Fluent
   files. Exclude markup, unmatched numbers, implausible length ratios,
   repeated sides and overlaps with Tatoeba and FLORES development.
   Of 757 eligible pairs, take the first 64 by SHA-256 of the message
   identifier and file path. These are project translations. The review
   status of each string and its presence in any Mozilla pretraining
   data are unknown.

The selector rejects a different set or order. Generate a file outside
the site for each check. Use the same file on each build. To reproduce
the speech check, leave the two extra flags out of the probes command.
For Firefox, pass the localization checkout and Mozilla evaluation
directory as shown. The development exclusions read only flores-dev.

~~~sh
probes() {
  python3 -B scripts/translation_probes.py "$TATOEBA_DEV" "$TATOEBA_TEST" \
    --firefox "$FIREFOX_L10N" --flores "$FLORES_DIR" "$@"
}
probes > "$SCRATCH/probe.json"
node scripts/evaluate_translation_reports.cjs "$BEFORE" "$CHROMIUM" --probe "$SCRATCH/probe.json" > "$SCRATCH/old.jsonl"
node scripts/evaluate_translation_reports.cjs "$AFTER" "$CHROMIUM" --probe "$SCRATCH/probe.json" > "$SCRATCH/new.jsonl"
probes --compare "$SCRATCH/old.jsonl" "$SCRATCH/new.jsonl"
~~~

| Supplementary group | Direction | Pairs | cfe8a4fd4 | Review | Changed answers | Paired 95% change |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Tatoeba | AZ → EN | 105 | 71.916 | 71.517 | 2 | −1.06 to 0.00 |
| Tatoeba | EN → AZ | 105 | 56.190 | 57.016 | 2 | 0.00 to +2.20 |
| Firefox | AZ → EN | 64 | 55.709 | 55.709 | 0 | 0.00 to 0.00 |
| Firefox | EN → AZ | 64 | 51.218 | 51.218 | 0 | 0.00 to 0.00 |

The decrease into English is a regression on the public speech check.
Across the two changed English outputs, marker counts for attribution,
negation and future modals still matched the references. That check
cannot establish whether the wording and tense were correct. One pair
of old and new answers became equivalent after normalizing contractions,
case, punctuation, gendered pronouns, forms of “be” and optional “that”.
Both intervals include zero. Keep the English direction under review
with fresh examples of reference across clauses.

### What the model experiments showed

The development trials used rows with one recorded candidate group
whose original selection equalled the final answer. Both changes stayed
outside the preview.

One experiment aligned complete translations at identical words that
occur once in each option, in the same order. Between anchors, substitute
a more popular stretch only when at least half the group agrees. On 812
AZ → EN groups, chrF++ fell by 0.452. On 820 EN → AZ groups it fell by
0.291. Stricter voting, longer anchors and extra weight for the leading
option failed to produce a gain. Independent agreement on two stretches
does not guarantee they make a coherent sentence together.

The other trial added a multiple of the next-token entropy in nats,
capped at three nats, to each path's cumulative log probability before
pruning. It used the standard eight paths and left sentence selection
alone. Scores below are changes in corpus chrF++ with paired 95% intervals.

| Trial | AZ → EN | EN → AZ |
| --- | ---: | ---: |
| First 200 inputs, eligible groups | 165 | 157 |
| Factor +0.27 | −0.240 [−0.57, +0.09] | −0.050 [−0.25, +0.15] |
| Factor −0.22 | −0.165 [−0.51, +0.18] | +0.100 [−0.06, +0.26] |

On the next 280 English inputs, 228 groups qualified. Factor −0.22
lost 0.233 [−0.42, −0.06]. Neither trial was run on the fixed sample.

### Fixed comparison and limits

| Direction | Original abed784be | cfe8a4fd4 | Review | Change from original, paired 95% | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.29 | 52.29 | +0.272 [−0.46, +1.09] | 57.20 |
| EN → AZ | 43.97 | 43.97 | 43.97 | 0.000 [0.00, 0.00] | 45.00 |

Chromium reran the pinned 48 inputs per direction against the local
build. All 96 outputs matched the previous review. The one-point goal
remains open in both directions. The fixed IDs, scoring code, references,
Google archive, decoder and six pack files are unchanged. The other 964
passages per direction remain reserved. There were no new Google requests.

### Next investigation

Mozilla's current translation manifest at blob
`276ca3340b1a16511623a4881493b13757ace9d3` still lists 2.1 for both
directions. All six local hashes match. A new data source would need
its own licensing, size and mobile performance checks.

A screening pass on the earlier 997-row development logs per direction
suggests where to look next. Into English, 397 Azerbaijani inputs with
a possible dependent, future or attributive suffix scored 48.651
compared with 50.489 on the rest. The broad screen looked for the
letter sequences *dığ, dik, diy, duğ, düy, dəki, dakı, acaq, əcək*
inside a word. This includes false matches. Into Azerbaijani, 69 English
inputs with reporting cues scored 41.162 against 43.380 overall. These
are exploratory group scores from an earlier build. They do not
demonstrate the cause of any error. Start with independently written
examples involving a noun as subject, time shifts and more than one
possible actor. Verify on fresh full translations before considering
another preview. Avoid changing a gender-neutral pronoun to optimize
reference overlap.

### Verification for the speech review

All 55 selected JavaScript suites and four Python tests passed in the
initial run. Chromium passed 38 core, 36 sports, 70 command, 70 request
and loan, 34 payment and 54 clause and measurement checks. The worker
also reused each verified language pack after a simulated failure.

A follow-up keyboard check caught the missing suffix on *Muradin*.
After the fix we rebuilt asset versions and the offline manifest. We
reran the three comparisons, all 48 reporting checks, the two mobile
checks and 12 suites for the changed translation paths, offline updates,
progress and personal saving. The UI checks used 360-pixel light and
390-pixel dark Chromium layouts with model requests counted and outside
origins blocked. No model or outside requests were needed for those
examples. With the translation engine loaded and the browser explicitly
offline, three separate 3,000-character cases returned all expected
lines, 3,001 characters raised the limit error and a synthetic progress
entry stayed intact. A book selection of the informal name example
returned the same answer. Physical iPhone Safari remains untested.

Package `bbdf223e71532d5b` contains 1,311 files and 196,596,988 bytes,
16,520 bytes more than the previous package. The two personal save files
are byte-identical to the previous review. No deployment to production
or migration of stored progress is part of this change.

## Completed actions and embedded questions

29 December 2026 · Private review based on `9a3ea8897`.

### What to try

- *Dünən atam sənə zəng etdi?* now asks “Did my father call you
  yesterday?” The previous browser result switched the father to yours.
- *Sürücünün artıq getdiyini bilmirdim.* now gives “I didn't know that
  the driver had already left.” A destination changes the verb phrase.
  *Tələbələrin artıq evə getdiyini bilirəm* means “I know that the
  students have already gone home.”
- Try *Muradin dunen sene zeng edib-etmediyini bilmirem.* The suggested
  spelling is *Muradın dünən sənə zəng edib-etmədiyini bilmirəm.* The
  answer is “I don't know whether Murad called you yesterday.”
- “Do you know what the doctor told us yesterday?” gives *Həkimin dünən
  bizə nə dediyini bilirsənmi?* For a destination use *hara*, for a
  location *harada*. Compare “where the teachers will go” and “where
  the teacher was.”

The interpreter checks the outer speaker and recipient separately
from the owner of a clause. A plural noun can accompany either
*gəldiyini* or *gəldiklərini*. With no subject, *gəldiyini* alone can
fit two people. The new reading abstains if the ending leaves two
matches. A negative with *artıq* may mean “no longer”. A form ending
in *-dığını* can describe something ongoing. The completed-action
reading needs evidence such as *dünən* or an affirmative event with
*artıq*. For other readings the existing translator still applies.

The same conjugation and verb complements are used for questions,
statements and reported actions. The changes run on the device.
The language packs, selector and WebAssembly decoder are unchanged.

### Scope of the checks

A local Chromium comparison covered 28 authored pairs about reporting
and 18 about completed actions. All 92 inputs returned complete output.
62 strings changed. That count includes paraphrases and punctuation.
These examples guided development. A complete output alone says
nothing about whether it preserved the intended meaning.

The original 48 passages in each direction gave identical outputs to
the previous preview. The scoring scripts, Google archive and sample
IDs were unchanged. All 964 reserved passages per direction remain
outside this work.

| Direction | Starting chrF++ at abed784be | Review | Change with paired 95% interval | Archived Google |
| --- | ---: | ---: | --- | ---: |
| AZ → EN | 52.02 | 52.29 | +0.272 [−0.46, +1.09] | 57.20 |
| EN → AZ | 43.97 | 43.97 | 0.000 [0.00, 0.00] | 45.00 |

The one-point goal is still open in both directions.

### Event comparison

The new supplementary probe selects every distinct Tatoeba test
pair matching a broad time, exam or lateness pattern after removing matches to
Tatoeba development on either side and the 105 reporting pairs.
See the pinned sources and browser command in
[Supplementary public checks](#supplementary-public-checks).
Use `--events` when generating the JSON file and when comparing logs.
The script verifies a separate checksum over the ordered 36 pairs.
The broad English prefix *exam* also matches longer words in four
rows. We retained the original selection, including those rows.
One pair overlaps the earlier requests and loans probe and two
overlap the linked statements and units probe. Do not pool these scores.

| Probe | Direction | Before | After | Changed | Paired 95% change |
| --- | --- | ---: | ---: | ---: | --- |
| Events, 36 | AZ → EN | 70.253 | 70.253 | 0 | 0.00 to 0.00 |
| Events, 36 | EN → AZ | 65.178 | 66.527 | 2 | 0.00 to +4.43 |
| Reports, 105 | AZ → EN | 71.517 | 71.517 | 0 | 0.00 to 0.00 |
| Reports, 105 | EN → AZ | 57.016 | 57.066 | 1 | 0.00 to +0.16 |
| Firefox, 64 | AZ → EN | 55.709 | 55.709 | 0 | 0.00 to 0.00 |
| Firefox, 64 | EN → AZ | 51.218 | 51.218 | 0 | 0.00 to 0.00 |

The 1.349 gain on events comes from two changes. Both intervals
include zero. It provides limited evidence about everyday translation
and cannot stand in for the fixed comparison.

### Two decoder experiments kept out of the build

We traced the source positions the local decoder attended to during
generation. For head selection, the first 260 unused Firefox pairs
outside the 64-pair software probe supplied 247 AZ and 241 EN source
sentences with 8–95 source pieces and at most 100 target pieces.
We checked whether attention followed the previous emitted piece
when that piece was a unique match in the source. We used zero-based
heads 8, 4, 15 for AZ inputs and 11, 21, 7 for EN inputs, numbering
the eight heads per layer consecutively.

1. For each live path accumulate the mean attention of the three heads
   per source position, excluding the end marker. After the first
   generated token, reward the increase in coverage capped at 0.7 per
   position, subtract 0.42 times the uncapped increase, and multiply
   the difference by 0.85 before adding it to the path score.
2. In a separate run, downweight positions already attended to inside
   the final decoder layer. Subtract 1.25 times the accumulated mean
   clipped at one from the attention logits of head 24, also heads
   30 and 31 for Azerbaijani input. Keep original path scoring.

We used one-call groups whose original displayed answer equaled the
selected candidate. The first 220 development inputs supplied 182
eligible AZ and 174 EN groups. The confirmation used only the next
300 English inputs, with 245 eligible groups.

| Trial | AZ → EN change | EN → AZ change |
| --- | --- | --- |
| Path reward | −0.228 [−0.55, +0.07] | +0.091 [−0.19, +0.36] |
| Reward confirmation | — | −0.126 [−0.44, +0.17] |
| Attention adjustment | −0.101 [−0.31, +0.09] | +0.018 [0.00, +0.05] |

Both experiments had weak or inconsistent results. The unchanged
decoder remains the control for future work.

### Looking for broader gains

Neither the completed-action reading nor the indirect reading matched
any full input among 997 development passages per language. Their
value is concentrated in shorter user messages. For broader gains,
measure coverage on long, previously unseen prose before considering
another deployment.

`scripts/translation_screen.py` verifies the ordered source and
reference hashes for the full development split. For each cue it
groups passages by quintile of source character count. It reweights
nonmatching corpus counts to the number of matching inputs in each
quintile, then computes chrF++. Groups overlap and the patterns can
match unrelated words. These figures describe earlier development logs. They cannot
show causality or measure the review build.

| Source cue | Rows | With cue | Length-adjusted comparison |
| --- | ---: | ---: | ---: |
| AZ words containing *dığı, diyi, düyü, duğu* | 244 | 47.907 | 50.679 |
| AZ words ending in *dığını, diyini, düyünü, duğunu* | 60 | 48.174 | 50.269 |
| English modal verbs | 173 | 42.438 | 43.931 |
| English modal followed by *be* or *not be* | 59 | 42.113 | 43.791 |

For the next experiment, test how a possessed clause attaches to the
following noun or the main verb. In the other direction separate a
possibility from a requirement in sentences with *be*. Use original
contrast pairs for design. Keep the development data evaluation-only.
To create a fresh local log for one direction, use the same pinned
Mozilla evaluation directory and a local server serving `dist/`.

```sh
python3 scripts/translation_screen.py az "$SCRATCH/az-dev.jsonl" \
  --capture "$FLORES_DIR" --origin http://127.0.0.1:4932
python3 scripts/translation_screen.py az "$SCRATCH/az-dev.jsonl"
```

Use `en` and another new log for English input. Keep all logs outside
the repository. The capture passes only source texts and the source
language into the translator. Without `--capture`, the command
reuses the local JSONL and prints only aggregate results.

### Verification for completed actions

- 56 JavaScript suites and six Python tests passed. The embedded
  question suite passed again after adding three browser regressions.
  It now checks 42 examples through both the regular and fallback
  interfaces plus 21 agreement cases, malformed input, ambiguity,
  spelling and paragraphs. Both development logs passed the pinned
  screen. The browser capture was exercised on four synthetic inputs.
- Chromium passed 48 reporting, 38 core, 36 sports, 70 command,
  70 request and loan, 34 payment and 54 clause and measurement checks.
  Simulated failure reused verified cached packs in both directions.
- The 360-pixel light and 390-pixel dark checks completed with no
  external requests, no model fetches for those phrases and no page
  errors. In the loaded interpreter with networking disabled, six
  separate 3,000-character repeated-message checks retained every line.
  At 3,001 characters the limit error fired. Two selections in reading
  context translated correctly. A synthetic progress entry survived.
  Physical iPhone Safari remains untested.
- Offline package `662a14db9bb585c8` contains 1,312 files and 196,611,025
  bytes, an increase of 14,037 bytes. The two save files, primary
  evaluator, scoring script and all six language resources matched
  the previous review. There are no changes to the save format.

## Negation, availability and shared objects

### Reading a modal verb

Negation changes meaning depending on which part of the predicate
carries it. The same person and time can occur in all four readings.

| Azerbaijani | A possible English reading |
| --- | --- |
| Həkim sabah gəlməyə bilər. | The doctor might not come tomorrow. |
| Həkim sabah gələ bilməz. | The doctor can't come tomorrow. |
| Həkim sabah gəlməməlidir. | The doctor must not come tomorrow. |
| Həkimin sabah gəlməsinə ehtiyac yoxdur. | The doctor doesn't need to come tomorrow. |

*Gəlməməlidir* can also be advice, “shouldn't come”. Context matters.
English *may not* can express a ban or uncertainty. The new reading
leaves that ambiguity open. Explicit alternatives like *might not* or
*must not* are safer. The active and passive readings use the verb
engine from the conjugation screens. Inanimate plurals such as
*biletlər* normally take singular predicates. The browser checks the
whole expression, including the person on the ending, before accepting
a match. A person's *boş* in a scheduling expression can mean “free”.
This reading requires a recognized time and a human subject.

### Keeping the speaker and the object

In *Ayselin mənə verdiyi kitabı Murada qaytardım*, the embedded
verb describes Aysel giving me a book. The final verb says I returned
it to Murad. The shared object marks the boundary. A single *to Murad*
that could belong to either verb is left to the ordinary translator.
The same applies to a date that could belong to either of two past
events. The name check also stays conservative. Two names in the
dictionary, *Leyla* and *Leylan*, have the same genitive *Leylanın*.

*Başa düşmək* and *anlamaq* take embedded questions such as *Mənim
nə dediyimi başa düşdün?* The dative in *mənə nə dediyini* identifies
the person spoken to. This also works with familiar keyboard variants.
A bare *düşdüm* cannot trigger the idiom on its own.

In a separate check after the first implementation, *sabah boş ola
bilərəm* became “I can be empty tomorrow”, and *Açılmır* after a
request to resend a document came back garbled. These became
development examples. The interpreter now carries the availability
reading through a contrast with *amma*. It handles a request about
an object from a previous action and a short follow-up such as
“It won't open” or “The files won't load”. A general opinion about
whether it is necessary to do some work should also stay impersonal
when the speaker names no person who would perform the work.

~~~sh
node tests/translation-scope.cjs
python3 -B tests/translation-probes.py
python3 -B tests/translation-screen.py
~~~

### Experiments on general passages

Use only FLORES development for these experiments. As in the previous
review, take groups where one decoder call produced the displayed
winner. The initial 200 inputs yielded 165 Azerbaijani and 157 English
groups. All four experiments kept the existing selector, beam and
tokenizer. Intervals are from the same paired resampling as the main
comparison.

| Trial | AZ → EN change | EN → AZ change |
| --- | --- | --- |
| Scale the source positional vector by 0.92 | −0.085 [−0.27, +0.09] | +0.022 [−0.17, +0.20] |
| Scale the source positional vector by 1.08 | −0.451 [−0.80, −0.14] | +0.011 [−0.17, +0.17] |
| Add 0.75 at the source end token | −0.174 [−0.50, +0.15] | +0.030 [−0.21, +0.27] |
| Subtract 0.75 at the source end token | −0.220 [−0.58, +0.16] | +0.216 [−0.06, +0.50] |
| Subtraction on the next 280 EN inputs, 228 eligible | — | −0.088 [−0.41, +0.19] |

The first two tests restore the original positions before decoding.
The other two change only the attention logits before softmax for
the end of the source, across heads in zero-based decoder layers
1 and 2. The initial positive result reversed on the second group.
The review contains none of these experimental changes.

### Where the remaining differences are

Use the same saved, hash-verified 997-row development logs as in
[the earlier diagnostic](#looking-for-broader-gains). Run once per
source language with the matching file.

~~~sh
python3 -B scripts/translation_screen.py az "$SCRATCH/az-dev.jsonl" --word-gaps
python3 -B scripts/translation_screen.py en "$SCRATCH/en-dev.jsonl" --word-gaps
~~~

| Target | Exact word occurrences / reference | Missing words of 5+ letters | Same first five letters among unused output words | Exact adjacent pairs / reference pairs |
| --- | ---: | ---: | ---: | ---: |
| English | 12,221 / 21,000 | 4,553 | 678 | 5,811 / 20,003 |
| Azerbaijani | 7,568 / 18,287 | 8,228 | 1,889 | 3,146 / 17,290 |

Counts are clipped within each passage. An exact match consumes a word
before comparing prefixes. A shared beginning can indicate different
endings, unrelated words or several acceptable alternatives. A different
word can be a good translation. These figures are a way to prioritize
work. They cannot establish linguistic accuracy.

For the next broad experiment, compare generation of content words and
case endings on unfamiliar multi-clause sentences. Check the proportion
of whole passages affected before spending time on another full run.
A preliminary check of the new short readings for modal verbs, shared
objects and understanding a question found no whole matches across
the 997 development passages in either direction. The next attempt
at a general score gain needs to reach ordinary model-generated text.

### Supplementary comparisons for modal verbs

For the public modal comparison, reuse the pinned Tatoeba files and
the normalization and duplicate rules from the event check. Exclude
all 105 report pairs and 36 event pairs. The broad filter includes
English modal cues or Azerbaijani forms such as *bilər* and *-malı*.
It is possible for a cue to be unrelated to the intended reading.

The second new comparison uses [Nihat Garibli's AZ-Eval, version
2.0.1](https://github.com/nihatgaribli/AZ-Eval-benchmark)
([data license CC BY 4.0](https://creativecommons.org/licenses/by/4.0/),
question file Git blob `bc51d96a74b23190cb46042ea1d33069af438feb`).
The authors describe the questions as human-checked. The original
resource evaluates factual and mathematical answers. Here we compare
only the two wordings of a question, which can be independently phrased.
We take six eligible pairs per category in hashed ID order. Require
aligned numbers, 4–30 words on each side and two question marks, one
at the end of each version. Exclude normalized Tatoeba and development
matches. All pair lists are pinned and stay outside the product.
No answer keys, comparison text or private messages enter training.

~~~sh
python3 -B scripts/translation_probes.py "$TATOEBA_DEV" "$TATOEBA_TEST" \
    --modals > "$SCRATCH/modals.json"
python3 -B scripts/translation_probes.py "$TATOEBA_DEV" "$TATOEBA_TEST" \
    --questions "$AZ_EVAL/data/az_eval_v0.jsonl" --flores "$FLORES_DIR" > "$SCRATCH/questions.json"
~~~

Use the local browser procedure from [the speech checks](#supplementary-public-checks)
for each file. Repeat the corresponding probes command with `--compare`
and the two resulting logs, omitting the redirect.

### Fixed comparison for negation and shared objects

The fixed browser run compared the same 48 passages in each direction
with the original starting record, the previous review and the archived
Google translations. All 96 outputs matched the previous review at
`2eefd40f8`. The one-point check failed in both directions.

| Direction | Starting chrF++ | Review | Gain and paired 95% interval | Archived Google |
| --- | ---: | ---: | --- | ---: |
| AZ → EN | 52.02 | 52.29 | +0.272 [−0.46, +1.09] | 57.20 |
| EN → AZ | 43.97 | 43.97 | 0.000 [0.00, 0.00] | 45.00 |

The same primary evaluator, scorer, IDs and pack bytes were used.
The other 964 test passages per direction remain reserved. The
primary score supports no claim of beating the archived comparison.

### Supplementary results and checks

All numbers below are chrF++ from local Chromium against the
corresponding human wording. The intervals apply to the change.

| Group | Source → target | Previous | Review | Changed | Paired 95% change |
| --- | --- | ---: | ---: | ---: | --- |
| Modals, 121 | AZ → EN | 69.205 | 69.810 | 5 | +0.04 to +1.30 |
| Modals, 121 | EN → AZ | 63.769 | 64.044 | 3 | −0.34 to +1.08 |
| Reports, 105 | AZ → EN | 71.517 | 71.517 | 0 | 0.00 to 0.00 |
| Reports, 105 | EN → AZ | 57.066 | 57.066 | 0 | 0.00 to 0.00 |
| Events, 36 | AZ → EN | 70.253 | 70.253 | 0 | 0.00 to 0.00 |
| Events, 36 | EN → AZ | 66.527 | 66.527 | 0 | 0.00 to 0.00 |
| AZ-Eval questions, 42 | AZ → EN | 69.926 | 69.926 | 0 | 0.00 to 0.00 |
| AZ-Eval questions, 42 | EN → AZ | 64.664 | 64.664 | 0 | 0.00 to 0.00 |
| Firefox, 64 | AZ → EN | 55.709 | 55.709 | 0 | 0.00 to 0.00 |
| Firefox, 64 | EN → AZ | 51.218 | 51.218 | 0 | 0.00 to 0.00 |

Only eight answers changed across the 368 supplementary pairs
in both directions. On sentence chrF++, five improved into English,
two improved into Azerbaijani and one regressed into Azerbaijani.
An automatic check found no new loss of an explicit negative marker
in those eight, no change of digits and no change of question marks.
It cannot certify nuances of modality, idiom or register. The public
comparison measures overlap with one wording. The small number of
changes limits confidence in generalization.

The 40 authored pairs used during development gave complete answers
in all 80 directions, with changes to 24 English and 23 Azerbaijani
outputs. Some changes were just contractions or wording. In a further
12-pair exercise, three issues informed the follow-up changes on
availability, shared tasks and resending files. All three are checked
in both directions in the final browser run. These checks are part of
development and are separate from all public comparisons.

### Validation for the scope review

- 57 JavaScript regression suites and nine Python tests passed,
  including the primary scorer, candidate checks, development split
  validation and supplementary exclusions. Kainat retained every one
  of its 92,649 positions. No save keys, save formats or private-save
  code changed.
- On 360-pixel light and 390-pixel dark Chromium screens, 43 input
  checks per screen matched the expected text with no external calls,
  language pack requests or page errors. These particular examples
  use local readings. General text still needs the on-device pack.
  Physical iPhone Safari remains untested.
- Offline package `1bb4d8548a36ace7` has 1,314 files and 196,630,348
  bytes, up 19,323 bytes from `2eefd40f8`. All six language file hashes
  matched. The primary evaluation and scoring scripts, decoder binary
  and save files were byte-identical to the preceding review.
- Chromium passed 48 report, 36 sports, 38 core, 70 command, 70 request
  and loan, 34 payment and 54 clause and measurement checks. Both
  directions reused verified packs after a simulated worker failure.
  In the loaded interpreter with networking disabled, six repeated
  messages padded to 3,000 characters retained every line. The limit
  rejected 3,001 characters, two reading selections translated correctly
  and an invented progress value survived.

## Printed pages, abbreviations and numbered events

A line copied from print can end in the middle of a sentence or word.
Previously each line went through translation separately. In the browser
check a sentence about trying to call friends became three fragments.
The first one told the reader not to call. The joined version read
*I tried to call my friends last night, but no one answered.*

The reader, interpreter, batch translator and local fallback now check
for print layout after the original input length check. The source
field stays as entered. The translator looks for adjacent lines that
could have wrapped at a common margin. An isolated line break needs
other evidence, such as an unfinished clause or a continuation beginning
in lowercase after a long opening. Blank lines, sentence endings,
list markers, addresses and speaker labels limit joining. The spelling
check for a split word uses the local dictionary and Azerbaijani
inflection tables. *kitab-* followed by *xanaya* can become *kitabxanaya*.
*Yavaş-yavaş* and *well-known* retain their hyphen.

This is a heuristic. Two separate unpunctuated messages of similar width
can look like print. Narrow columns, poetry, unfamiliar hyphenated words
and capitalized continuations can be ambiguous. Blank lines separate
paragraphs reliably.

The sentence splitter and the check that selects the local decoder now
recognize the same abbreviated names, labels and units. A single sentence
containing *Dr. White*, *U.S. Embassy* or *Room No. 24* can retain all
its context through ranking. The sentence splitter sees a masked copy of
the same length. The clock and place corrections distinguish a numbered
room from a second time. The translator also handles numbered pages,
case endings on clock readings and the ordinal ending on a year.

For explicit sequences such as *əllinci ad günü* and *twenty-first
attempt*, the translator supplies the corresponding digits and ending
to the model. The Azerbaijani form comes from the same number generator
as the time and date lesson. This covers 10–99 before selected nouns.
Larger compound numbers, dates and quotations have separate safeguards.
In a browser check, a father's fiftieth birthday had become his first.
The revised translation kept *50th birthday*. Wording can still be
awkward, for example *Open the page 30*.

### Decoder experiments kept out of the preview

For the same first 200 FLORES development inputs as the previous
review, we compared the selected token embedding with nearby alternatives.
At each recurrent step, take the nine leading tokens from the parent.
Exclude the end token and add the weighted differences between the
other embeddings and the chosen embedding, using their original
conditional probabilities. The zero setting reproduced all 24 control
outputs. The model weights, input and ranking procedure stayed fixed.

| Change | AZ → EN, 165 eligible | EN → AZ, 157 eligible |
| --- | --- | --- |
| Add 20% of the weighted difference | +0.044 [−0.13, +0.22] | −0.131 [−0.26, −0.02] |
| Subtract 20% of the weighted difference | −0.050 [−0.35, +0.24] | +0.068 [−0.08, +0.26] |

A second trial let the decoder attend to both the ordinary input and
a differently segmented copy. Each letter-bearing candidate piece
received a deterministic perturbation of six times a uniform draw minus
1.92, resetting the generator for each input. Only pairs with distinct
tokenizations decoding to identical text and at most 126 pieces in
total were eligible. In the first 235 inputs, the 166 eligible AZ
cases gained 0.036 [−0.35, +0.37] and the 128 eligible EN cases lost
0.146 [−0.39, +0.09]. Neither approach produced a reliable gain.

### Development checks for pasted text

Run the old and new builds on separate local ports. The script checks
both pinned development file hashes and sends only the input and source
language to each browser. It blocks off-origin and API requests. It
computes corpus chrF++ and paired 95% intervals with the existing scorer.

~~~sh
python3 -B scripts/evaluate_translation_prose.py "$EVAL" "$BEFORE" "$AFTER" "$CHROMIUM" page confirmation punctuation
node tests/translation-prose.cjs
python3 -B tests/translation-screen.py
~~~

The page check wraps every 25th passage starting at index 0 to 48
columns. Development included reviewing how those boundaries were
handled. Confirmation starts at index 12 and uses 56 columns. These
two groups are disjoint. The ordinary prose check keeps the original
spacing. It selects passages containing abbreviated forms or a short word
followed by a period and more text, or sentence breaks with quotation
marks or parentheses. This group can overlap the other two. All three
are diagnostics, separate from the independent comparison.

| Input | Direction | Passages | Previous | Current | Change, 95% interval | Lower individual scores |
| --- | --- | ---: | ---: | ---: | --- | ---: |
| Wrapped, 48 columns | AZ → EN | 40 | 42.736 | 49.417 | +6.681 [+4.43, +9.32] | 8 |
| Wrapped, 48 columns | EN → AZ | 40 | 38.574 | 43.852 | +5.278 [+3.42, +7.38] | 6 |
| Confirmation, 56 columns | AZ → EN | 40 | 46.114 | 50.999 | +4.884 [+3.32, +6.40] | 5 |
| Confirmation, 56 columns | EN → AZ | 40 | 40.627 | 43.592 | +2.965 [+1.12, +5.06] | 12 |
| Punctuation, original layout | AZ → EN | 48 | 52.035 | 52.432 | +0.398 [+0.05, +0.85] | 1 |
| Punctuation, original layout | EN → AZ | 55 | 43.562 | 44.147 | +0.584 [+0.10, +1.24] | 2 |

Changes use unrounded scores. At 48 columns, rejoining the text
reproduced 77 of the 80 original inputs exactly. On confirmation it
reproduced 67 of the 77 inputs whose layout changed. The other three
were already short enough. Review of the three largest individual
drops each way on confirmation found the correct sentence joins.
Word choice remained imperfect. For example, a ship sailing a route
still received the sense of playing, and a translation about convention
facilities used the unnatural English word *congresshouses*. No further
tuning used the confirmation results.

### Fixed comparison for printed pages and numbered events

The same 48 IDs per direction, same archived Google translations and
same chrF++ scorer were used. The other 964 passages per direction were
left reserved. Neither Google nor another service was called.

| Direction | Starting commit `abed784be` | Previous `c523f83cf` | Current | Gain from start, 95% interval | Archived Google |
| --- | ---: | ---: | ---: | --- | ---: |
| AZ → EN | 52.02 | 52.29 | 52.29 | +0.272 [−0.46, +1.09] | 57.20 |
| EN → AZ | 43.97 | 43.97 | 43.97 | 0.000 [0.00, 0.00] | 45.00 |

All 96 outputs matched the preceding review. The command with
`--require-gain 1` failed for both directions. The fixed sample provides
no evidence of a gain from this change. No evaluation text or decoder
experiments were added to the model.

We separately screened the original 997 development passages per source
language. We compared eligibility for ranking, abbreviation masking,
reference and ordinal clarification and display adjustments applied
to the earlier development logs. Only 11 Azerbaijani and 15 English
passages triggered any of these checks. This counts potential changes
in ordinary prose, not measured gains. Only some reach the output.
Further work on the general score should first establish broad coverage
on intact sentences.

### How much can selecting a different option recover?

We used the same earlier development logs and the same single-call
groups as in the analysis of distinct decoding paths. In each passage,
count reference words of five or more letters after normalizing case,
including Azerbaijani dotted and dotless I. Subtract exact occurrences
in the displayed option. Of those remaining, count how many occur in
any alternative, using the maximum occurrence count per option. A word
appearing once in every option cannot supply two mentions. This is an
optimistic bound because the best words can occur in incompatible options.

| Direction | Groups | Missing exact mentions | Available in another option | Absent across options |
| --- | ---: | ---: | ---: | ---: |
| AZ → EN | 812 | 3,633 | 262 (7.2%) | 3,371 |
| EN → AZ | 820 | 6,660 | 347 (5.2%) | 6,313 |

An alternate phrasing or a different suffix can account for a missing
exact word. These counts do not measure how often the translator makes
a mistake. They do show why repeatedly changing the order of the same
eight choices has limited potential for improving reference overlap.
A better next experiment would introduce materially different content
words while preserving inflection, entities and clause structure.

To reproduce on an existing log use the first command. To record a
fresh development run use the second with a new path outside the
project. Repeat for English. The optional observer copies the local
worker's choices into its reply to the development browser. The site
does not record choices or learner inputs.

~~~sh
python3 -B scripts/translation_screen.py az "$AZ_LOG" --candidate-gaps
python3 -B scripts/translation_screen.py az "$NEW_AZ_LOG" --candidate-gaps --capture "$EVAL" --origin "$AFTER"
~~~

Checked the English and Azerbaijani model, vocabulary and lexical
file sizes, names and hashes against the [Firefox model registry](https://github.com/mozilla-firefox/firefox/blob/main/services/settings/dumps/main/translations-models.json)
at Git blob `276ca3340b1a16511623a4881493b13757ace9d3`. All six
match version 2.1, the newest listed pair in that snapshot.

### Verification of the printed text review

- All 58 selected JavaScript suites and ten Python tests passed.
  The Kainat comparison retained 92,649 headwords in their positions.
  No save keys or personal save capabilities changed.
- The optional decoder observer returned the same displayed answers as
  the unmodified development browser on four fresh inputs each way.
  All 80 previous focused development outputs were unchanged.
- A 390-pixel touch viewport ran nine interpreter checks. Each direction
  loaded its own pack once. Seven subsequent checks worked with network
  requests disabled, with no attempted connections, page errors, source
  edits, horizontal overflow or changes to the invented progress value.
  The first cold run under heavy test load exceeded the test's 40-second
  wait. A rerun with less concurrency and a 150-second test wait passed.
  App timeouts were unchanged. Physical iPhone Safari is still untested.
- The earlier 43 prompts passed in each of the 360-pixel light and
  390-pixel dark views. These checks needed no language pack. All
  1,316 offline assets and the package manifest matched their hashes.
  Version `b850072c62213e3f` uses 196,638,352 bytes, up 8,004 bytes.
  The language packs are separate.
- All 338 supplementary translations matched `c523f83cf`. For the 105
  Tatoeba pairs scores stayed at 71.517 into English and 57.066 into
  Azerbaijani. The 64 Firefox localization pairs stayed at 55.709
  and 51.218 respectively.
- Chromium passed 48 report, 36 sports, 38 core, 70 command, 70 request
  and loan, 34 payment and 54 clause and measurement checks. After a
  simulated worker failure the browser reused verified packs in both
  directions. The offline checks retained six 3,000-character passages,
  rejected 3,001 characters, translated two reading selections and kept
  the simulated progress record.

## Phone keyboards and rescheduling

### What a learner can try

Try *Burada yasadiginizi ve iwlediyinizi bilmirdim.* The suggestion
should read *Burada yaşadığınızı və işlədiyinizi bilmirdim.* The
possessive and case endings belong to the verbs. The keyboard reader
now uses the verb lesson's forms for past and future participles, all
six persons, both polarities and the nominative, genitive, dative,
accusative, locative and ablative. It indexes shared endings for the
supported verbs among the 10,000 highest ranked words. Twelve groups
represent 118,482 distinct generated spellings in 28,448 bytes. These
forms are grammatical possibilities, not a count of attested words.
The reader requires a
unique spelling compatible with the letters that were supplied.

The keyboard reader also uses nearby words when interpreting short
connectors and pronouns. Compare *Mən də işləyirəm* with *Mənə de ki…*.
A capitalized place with a case ending can draw on the travel lesson's
inventory. For example, *Wekiden Genceye getdik* can recover *Şəkidən
Gəncəyə getdik*. Introduced personal names, ambiguous place spellings,
handles, addresses and code have separate protections. An English run
recognized by the chat reader is shielded from a later spelling pass.

In English, the previous search for possible corrections considered a
subset built from the first 3,500 rows. The new reader checks adjacent
transpositions, a missing internal letter and a duplicated letter
against the full English lookup and attested dictionary spellings.
It skips alternatives when more than one correction fits. A separate
guard protects valid words close to other words. For instance, *causal*
and *casual* are both legitimate, and so are *relied* and *replied*.

The guard uses a modified subset of [SCOWL](https://wordlist.aspell.net/).
Reproduce it with Debian hunspell-en-us 1:2020.12.07-4 and
`python3 -B scripts/build_english_guard.py` after refreshing the bilingual
lexicon. The builder verifies both input hashes and keeps only valid
forms at risk of a collision. The generated file is checked in so
ordinary builds work offline without a system dictionary. See
`dist/translator/SCOWL-LICENSE.txt`. On the same 121,644 expanded
five-to-nineteen-letter forms, the isolated typo function changed 62
before and zero after. This is a guard consistency check. SCOWL helped
build that guard, so these counts do not establish independent accuracy.

*Please move the meetng to tomorrow.* should give *Zəhmət olmasa, iclası
sabaha keçirin.* Previously the repaired request could be read as
continuing the meeting until tomorrow. The time reader distinguishes
an event with an accusative ending from a passive subject and requires
an explicit new date or time. It shares the noun tables with the site.
It keeps possessors, requests, negative commands and questions, including
*Could you move our practice to next Thursday?* An instruction to move
equipment to a room or continue an event until a deadline does not fit
that construction.

### Dictionary guidance experiment

A separate experiment used the 73,577-entry translation lexicon to bias
the next decoder step toward possible content words. It matched source
words and two-word groups, including possible inflections. It ignored
entries with more than six possible translations. A matching target
prefix of at least four letters received a score increase of 1.2 divided
by the fourth root of the number of translations. Once a related piece
appeared on that path, it was no longer boosted. The comparison used the
first 200 development inputs each way, restricted to single calls with a
selected option equal to the displayed output.

| Direction | Eligible | Before | Trial | Change and paired 95% interval |
| --- | ---: | ---: | ---: | --- |
| AZ → EN | 165 | 50.340 | 50.059 | −0.280 [−0.72, +0.13] |
| EN → AZ | 157 | 43.393 | 43.244 | −0.150 [−0.39, +0.06] |

Neither direction improved. The decoder, its weights and the ranker
are unchanged. The next attempt should account for which part of the
source is being translated at the current step. Boosting every plausible
word from anywhere in a sentence can favor the wrong sense or position.

### Testing keyboard input

The command below uses the same pinned development files as the print
comparison. Only the source strings and the direction reach each local
browser. The reference translations are unchanged. Use the version at
`43ece1bdf` as the earlier build. These are simulated keyboard tests,
separate from the independent benchmark and from actual private chats.

~~~sh
python3 -B scripts/evaluate_translation_prose.py "$EVAL" "$BEFORE" "$AFTER" /usr/bin/chromium plain-keys chat-keys mixed-keys clean-keys
~~~

Use every 25th row, starting at zero-based positions 7, 19 and 3.
The first group replaces Azerbaijani diacritics with plain letters or
swaps two middle letters in one English word. The second uses *w* and
*ch* and removes an internal letter in English. The third independently
varies the keyboard, position and kind of slip using a hash of the
source. Its clean comparison uses the same rows without synthetic edits.
The first two groups helped diagnose the spelling reader. No evaluation
sentences were used to train a model.

Each translation row below compares 40 passages using chrF++.
The last two rows pool the three modified groups in each direction.
Intervals use paired resampling. Neither pooled score is an estimate
for ordinary, unmodified sentences.

| Input | Target | Earlier | Current | Change and paired 95% interval | Higher / lower per sentence |
| --- | --- | ---: | ---: | --- | --- |
| Plain | English | 48.469 | 48.188 | −0.281 [−1.03, +0.49] | 12 / 6 |
| Chat | English | 51.392 | 52.092 | +0.700 [−0.15, +1.68] | 9 / 6 |
| Mixed | English | 52.218 | 52.457 | +0.240 [−0.21, +0.80] | 5 / 5 |
| Clean | English | 54.139 | 54.139 | 0.000 [0.00, 0.00] | 0 / 0 |
| Plain | Azerbaijani | 44.002 | 44.373 | +0.371 [−0.17, +1.09] | 8 / 4 |
| Chat | Azerbaijani | 42.609 | 43.202 | +0.593 [+0.11, +1.12] | 12 / 10 |
| Mixed | Azerbaijani | 44.343 | 45.255 | +0.912 [−0.19, +2.20] | 12 / 9 |
| Clean | Azerbaijani | 45.313 | 45.313 | 0.000 [0.00, 0.00] | 0 / 0 |
| Modified, 120 | English | 50.693 | 50.916 | +0.223 [−0.20, +0.66] | 26 / 17 |
| Modified, 120 | Azerbaijani | 43.648 | 44.274 | +0.626 [+0.15, +1.13] | 32 / 23 |

For all 18 changed translations in the plain Azerbaijani keyboard group,
the corrected source had fewer differing characters against its original
at equal length. Six still had worse translation scores, outweighing
the twelve improvements. Spelling accuracy alone is a poor proxy for
the meaning of a whole sentence.

The spelling-only check compares the output of `spelling(input, lang)`
from `translator/text-normalization.js` with the original source,
including every letter, space and punctuation mark. It measures full
sentence recovery, independent of translation quality. Each group has
40 inputs per language. Four English distortions left the word as it
was and count in both builds.

| Input | Plain earlier → current | Chat earlier → current | Mixed earlier → current | Total |
| --- | --- | --- | --- | --- |
| Azerbaijani | 9 → 23 | 7 → 20 | 9 → 18 | 25 → 61 of 120 |
| English | 17 → 35 | 2 → 32 | 8 → 35 | 27 → 102 of 120 |

The original, unmodified inputs were also passed through spelling.
Both builds kept 119 of 120 Azerbaijani strings verbatim. English went
from 120 to 119. The additional difference was a transposition present
in the source itself. Exact reconstruction of the source and appropriate
editorial correction can disagree. Ambiguous *de*, *səhər* versus
*şəhər*, names and unusual vocabulary still need care.

### Fixed comparison for the keyboard review

The same 48 inputs each way produced exactly the same 96 translations
as `43ece1bdf`. Compared with `abed784be`, the values are below.
The pinned Mozilla archive provides the Google comparison. No new
Google queries were made. The 964 remaining passages in each direction
stay reserved. Both directions failed the one-point check.

| Direction | Start | Current | Change and paired 95% interval | Archived Google |
| --- | ---: | ---: | --- | ---: |
| AZ → EN | 52.02 | 52.29 | +0.272 [−0.46, +1.09] | 57.20 |
| EN → AZ | 43.97 | 43.97 | 0.000 [0.00, 0.00] | 45.00 |

### Which missing words share a dictionary head

Use the previous full 997-row development logs, with both source and
reference hashes checked. Remove exact matches separately in each
passage. Count each missing reference word of five or more letters.
Only isolated word types reach the local morphology lookup. Compare a
word with an unused output word only if each has one identifiable head.
A word cannot supply two occurrences. English includes noun plurals
and verb forms. Azerbaijani includes noun declensions, verbs and
selected embedded forms. No suffix guess is enough on its own.

~~~sh
python3 -B scripts/translation_screen.py az "$AZ_LOG" --inflection-gaps
python3 -B scripts/translation_screen.py en "$EN_LOG" --inflection-gaps
~~~

| Direction | Missing exact mentions | Unknown head | Multiple heads | Unique head | Shared among unique |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 4,553 | 1,241 | 620 | 2,692 | 192 (7.1%) |
| EN → AZ | 8,228 | 2,352 | 309 | 5,567 | 1,203 (21.6%) |

A match can hide changed polarity, person, number or case. A gap can
reflect a synonym, a proper name or an analysis the dictionary lacks.
These counts measure possible inflection differences. They cannot establish errors.
For Azerbaijani output, evaluate case selection conditional on the
governing verb and the role of the noun. For English output, prioritize
contextual content word choice. Keep these logged evaluations separate
from any learning data.

### Verification of the keyboard review

- All 59 selected JavaScript suites and 11 Python tests passed. The
  dictionary comparison kept 92,649 headwords and their positions.
  The six language files matched their recorded lengths and hashes.
  The benchmark evaluation and scoring scripts were byte-identical to
  the preceding preview, as were the decoder binary and both private
  save modules. No production data was used.
- Chromium completed 43 previous prompts at 360 pixels in light mode
  and again at 390 pixels in dark mode. Neither run required a pack.
  Ten more checks at 390 pixels covered suggestions and editable
  source text. Each direction fetched its three pack files once. Eight
  subsequent cases ran offline with no network attempts, overflow, page
  errors or changes to the simulated progress value. Physical Safari
  remains untested.
- The 80 earlier focused development outputs were unchanged. Both
  directions passed report, match score, core, command, request,
  loan, payment, clause and measurement checks. The worker fallback
  reused the verified packs. The offline reader retained a selected
  passage and three 3,000-character inputs. It rejected 3,001.
- The 105 Tatoeba report pairs were unchanged at 71.517 into English
  and 57.066 into Azerbaijani. On 64 Firefox localization pairs three
  English outputs changed. Scores went from 55.709 to 55.795 into
  English and stayed at 51.218 into Azerbaijani.
- All 1,319 offline assets and their manifest passed verification.
  Version `bd44bfbdba2fd15d` uses 196,772,836 bytes, up 134,484.
  Language packs remain separate. No new account, API or server is
  needed for the keyboard or scheduling changes.

## Case questions and translation choices

### What to try on the private preview

Open Tərcümə at `/#interpret`. Change which person is asking, the
verb, or the tense. Compare both directions.

| Azerbaijani | English | What makes the difference |
| --- | --- | --- |
| Kim sənə zəng etdi? | Who called you? | *Kim* is the caller. |
| Mənə kim zəng etdi? | Who called me? | The caller can come after the recipient. |
| Kimə zəng etdin? | Who did you call? | *Kimə* is the recipient. The verb supplies “you”. |
| Kimin mənə zəng etdiyini bilmirəm. | I don't know who called me. | *Kimin* is the subject inside the reported question. |
| Kimə zəng etməli olduğumu bilmirəm. | I don't know who I should call. | *Kimə* stays dative inside the other clause. |
| Səninlə razıyam. | I agree with you. | *ilə* expresses agreement here. |
| Səndən razıyam. | I am satisfied with you. | *-dən* changes the meaning. |
| Telefonumdan istifadə edə bilərsən. | You can use my phone. | *telefon-um-dan* expresses both ownership and case. |

The translator uses the verb patterns from case practice plus additional
readings, 46 in total. It checks full predicates, both participants,
agreement and polarity. It can recover the spelling of *Kime zeng
etmeliyem?* while preserving the original input. It keeps *Mənə kim*
in that order in a suggestion. A separate check for *istifadə etmək*
uses noun declensions for 20 common objects. A past habit such as
*I used to use the app* cannot match this simple transitive use.

The invitation examples in the dictionary cover both the person
invited and the event. The examples for *incimək* and *istifadə etmək*
show the ablative. The sense and case checks use *Azərbaycan dilinin
izahlı lüğəti* (2006), DƏVƏT (1:606), İNCİMƏK (2:547) and İSTİFADƏ
(2:584). The short teaching sentences are original.

There are real ambiguities. For example, *-diyini* may refer to “you”
or a third person. The new rule declines an ambiguous match in the
absence of an explicit possessor. The language pack can still pick
the wrong reading. *Leylanın* is ambiguous to the name analyzer and
one example with *üzr istəmək* still confuses the recipient with the
reason for apologizing. The rules accept both *sən* and *siz*.
English “you” defaults to *sən* in these patterns.

### Focused checks for participant roles

For development, we wrote 110 bilingual pairs in three groups and
ran both directions in Chromium on `d131e80c9` and this review.
The figures count exact strings. They include choices of register,
contractions and optional subjects. These checks are closely related
to the implementation and cannot estimate general translation quality.

| Group | Pairs | AZ → EN exact, before → after | EN → AZ exact, before → after |
| --- | ---: | ---: | ---: |
| Direct questions | 40 | 8 → 40 | 9 → 32 |
| Predicates and case contrasts | 50 | 15 → 20 | 10 → 15 |
| Reported questions | 20 | 6 → 16 | 4 → 10 |
| Total | 110 | 29 → 76 | 23 → 57 |

All 220 final readings were complete. In three cases the older answer
matched the reference exactly and the new one used *sən* in place of
*siz*. A separate mechanical check generated 4,152 person, tense and
polarity combinations with a person as object. All could be read back
as English questions and recognized in reverse. This checks coverage
only. The independently written expectations for both translation
paths are in `tests/translation-cases.cjs`.

### Two experiments excluded after comparison

1. A decoder experiment narrowed the earlier dictionary prefix bonus
   to choices where the attention at the current step aligned with
   the source term. It used the head groups from the earlier
   development-only alignment check, required mean mass of at least
   0.22, capped the bonus at 1.5 and discounted multiple senses.
   On the single-call groups from the first 220 development inputs
   each way, the change was −0.414 into English (182 groups) and
   −0.222 into Azerbaijani (174 groups). The original decoder remains.
2. For English input we tried comparing the completed predictions
   by spelling length, token count and distinct content words. The
   check also guarded numbers, names, negation and longer terms.
   Of 820 single-call development groups, 819 reproduced the previous
   choice before this change. On those 819, 117 changed. chrF++ moved
   from 43.440 to 43.534. This was selected after multiple trials.
   The trial build reached 43.98 on the fixed English-source sample,
   up 0.011. Across the separate Firefox localization check it dropped
   from 51.218 to 50.852, with nine changed outputs and a paired 95%
   interval of −0.81 to −0.03. We removed the entire ordering change
   and repeated the comparisons. No decoder or ranking change ships
   with this review.

### How much could choosing a different complete translation help?

To separate a missing translation from a missed opportunity to select
one, replay the earlier pinned development logs with the following
commands. Only aggregate scores and counts leave the diagnostic.

~~~sh
python3 -B scripts/translation_screen.py az "$AZ_LOG" --choice-headroom
python3 -B scripts/translation_screen.py en "$EN_LOG" --choice-headroom
~~~

Each row starts with the displayed text. For a single call where the
selected output was displayed verbatim, allow an evaluator that can
see the reference to pick the best sentence chrF++ among that answer
and the first one, three or eight distinct model choices. Score all
997 passages again as a corpus, including the other passages unchanged.

| Direction | Eligible | Displayed | + first | + first three | + first eight | Gained ≥5 sentence points with eight |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 812 | 49.699 | 49.977 | 51.052 | 51.821 | 170 |
| EN → AZ | 820 | 43.380 | 43.700 | 44.489 | 45.013 | 120 |

These are retrospective diagnostics. The extra 2.122 and 1.633 points
require reference access and cannot be reported as translation gains.
A useful next experiment is to distinguish alternatives that lose a
specific participant, action or modifier using source alignment and
case evidence. Check whether this predicts a better option on separate
development groups before adding any logic to the phone. Simple length
and word-count rewards have already failed the cross-domain check.
Do not use these logs to fit weights, extract training pairs or make
lists of specific phrases to correct.

### Reproducing the additional case check

Use the same Tatoeba source files and browser comparison procedure
as the modal check. The collection command excludes the development
strings, duplicates and earlier report, event and modal groups.
The script verifies a digest of all 163 pairs before comparing.
These sentences have a participant or case cue and can include
meanings outside the new rules. Keep this material evaluation-only.

~~~sh
python3 -B scripts/translation_probes.py "$TATOEBA_DEV" "$TATOEBA_TEST" --cases > "$SCRATCH/cases.json"
node scripts/evaluate_translation_reports.cjs "$BEFORE" "$CHROMIUM" --probe "$SCRATCH/cases.json" > "$SCRATCH/cases-before"
node scripts/evaluate_translation_reports.cjs "$AFTER" "$CHROMIUM" --probe "$SCRATCH/cases.json" > "$SCRATCH/cases-after"
python3 -B scripts/translation_probes.py "$TATOEBA_DEV" "$TATOEBA_TEST" --cases --compare "$SCRATCH/cases-before" "$SCRATCH/cases-after"
~~~

### Fixed comparison for the case review

The final review build and `d131e80c9` had identical output on all
96 fixed inputs. The paired interval compares this build with the
original `abed784be` starting point. Both directions remain short of
the one-point goal. The Google column comes from the archived comparison.
No live service was contacted. The other 964 passages each way stay
reserved. No evaluation pair was used for training.

| Direction | Start | Previous | Review | Cumulative change and paired 95% interval | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.29 | 52.29 | +0.272 [−0.46, +1.09] | 57.20 |
| EN → AZ | 43.97 | 43.97 | 43.97 | 0.000 [0.00, 0.00] | 45.00 |

### Verification of the case review

- All 163 supplementary Tatoeba pairs completed both ways. Into
  English one translation changed and chrF++ moved from 65.660 to
  65.769. Into Azerbaijani two changed and it moved from 70.975 to
  71.376. The paired 95% intervals for the changes were [0.00, 0.34]
  and [0.00, 1.07]. These few changes cannot establish a broad gain.
- All 62 selected JavaScript suites and 12 Python checks passed,
  including scoring, development data isolation, verb examples,
  spelling, study, progress, backup, offline and reading checks.
  The release comparison found all 92,649 Kainat entries at their
  existing coordinates.
- Light and dark mobile Chromium checks passed at widths 360 and
  390. In a separate phone run, each direction loaded three pack
  files once. The next 12 translations ran with networking disabled.
  There were no attempted requests, horizontal overflow, changes
  to the original input, page errors or changes to the simulated
  study value. Physical iPhone Safari remains untested.
- All six pack hashes, the decoder binary, personal save files and
  primary scoring scripts match the preceding review. Offline package
  `647ea13f6b7ff031` uses 196,796,285 bytes. All 1,321 offline assets
  and the manifest passed SHA-256 verification.
- The 105 Tatoeba report pairs, 64 Firefox pairs and 80 earlier
  focused development outputs matched `d131e80c9`. The ranking
  regression was gone. Browser checks also passed for reports,
  match scores, core meanings, commands, paragraph segmentation,
  cache reuse and fallback to the verified packs.
- Browser checks for payments, requests, loans, clauses and units
  passed both ways. With networking disabled, the reader translated
  the selected passage, handled three inputs of 3,000 characters
  and rejected 3,001.

## Linked actions and callers

### What to try

On the protected preview, open `/#interpret`. Try both directions.
These examples were written for development.

| Azerbaijani | English |
| --- | --- |
| Sənədi imzalayıb göndərdik. | We signed the document and sent it. |
| Sənədləri imzalayıb göndərdik. | We signed the documents and sent them. |
| Şəkil çəkib sənə göndərdim. | I took a photo and sent it to you. |
| Gəlib qapını aç. | Come and open the door. |
| İşi bitirib evə gedib sənə zəng edəcəyəm. | I'll finish the work, go home and call you. |
| Maşını saxlayıb düşdük. | We stopped the car and got out. |
| Sənə zəng edib sənin nə vaxt gələcəyini soruşdum. | I called you and asked when you would come. |

Azerbaijani can use *-ıb, -ib, -ub, -üb* between two actions.
In *oxuyub imzaladım*, the ending of *imzaladım* tells us who read
and signed, and when. In *oxuyub imzala*, the same first word goes
with a command. English often repeats an object with *it* or *them*
where Azerbaijani leaves it understood.

The new reading requires two to four complete, recognized actions.
It checks the subject and time against the final verb before translating
the chain. The two directions share the action vocabulary, inflection
rules and object forms. The reader distinguishes the object of an
action from the person receiving it. It checks *get out* against a
vehicle context. The meaning of *saxlamaq* depends on what was stopped,
kept or saved. A capitalized word such as *Şəkil* can be part of the
first action even when it also matches the name list.

In a call followed by a report, the caller and the speaker of the
report agree. The person inside the report can be someone else.
*Gələcəyimi soruşdu* can ask whether I would come. With no earlier
subject, the speaker of *soruşdu* is rendered as singular *they*.
English *you* defaults to *sən*. A different actor mid-chain, a
negated action, an incompatible object or an unknown phrase can
require the other translation paths. Ambiguous ownership still
matters. In particular, *gələcəyini* can refer to the second or
third person. The language pack can choose the wrong person without
an explicit *sənin* or *onun*.

### Comparing complete alternatives on longer texts

The following exploratory trials used only saved development runs.
They introduced no changes to the decoder, ranking, model files or
storage. We replayed the displayed single-call choices with an
instrumented copy of the decoder. Of 812 groups into English and 820
into Azerbaijani, one in each direction lacked the displayed choice
on replay. Both were excluded.

For each source word, the experiment summed the attention over its
pieces at the current step and at the next step using separate head
groups for each. It averaged those two signals and took the maximum
over the target word's pieces. The coverage score accumulated values
above 0.10 across target words, capped each source word at 1.15 and
summed over source words. We replaced the displayed choice only if
another candidate exceeded its total by more than 0.10. References
were withheld until scoring.

| Direction | Replayed | Changed | chrF++ before → after | Paired 95% interval for change |
| --- | ---: | ---: | ---: | ---: |
| AZ → EN | 811 | 394 | 49.599 → 49.424 | −0.34 to −0.01 |
| EN → AZ | 819 | 398 | 43.453 → 43.517 | −0.12 to +0.24 |

In the groups before and after development index 460 the change was
−0.184 and −0.167 into English, +0.031 and +0.090 into Azerbaijani.
A target dictionary overlap count with the same decision threshold
lost ground on both groups in both directions. The intervals are
descriptive because several related signals were tried. The evidence
does not justify changing hundreds of translations or paying the
extra processing cost on a phone.

### Do the alternative translations differ in their verbs?

Use the same local, hash-checked development logs with choices as
in the previous review.

~~~sh
python3 -B scripts/translation_screen.py az "$AZ_LOG" --verb-choices
python3 -B scripts/translation_screen.py en "$EN_LOG" --verb-choices
~~~

Each passage belongs to one group. The diagnostic compares the
displayed answer and up to eight alternatives by counts of target
verbs. Only words with one recognized dictionary head exclusively
marked as a verb count. A difference in heads takes priority over
a difference in forms. With no difference, at least one recognized
verb is required for the same-verbs group. All others remain
unclassified. These groups are formed without the references.

The last column estimates the potential for selecting a different
whole sentence within that group alone. A diagnostic with reference
access chooses the option with the highest sentence chrF++ and
rescores the corpus of 997 passages, leaving other groups unchanged.
These are hypothetical gains. Other parts of the sentences also vary.
Neither the cause of a change nor the correctness of a verb can be
inferred from these totals.

| Direction | Alternatives compared to displayed text | Groups | Higher scoring option | Hypothetical corpus gain |
| --- | --- | ---: | ---: | ---: |
| AZ → EN | Different verb heads or counts | 419 | 370 | +1.167 |
| AZ → EN | Same heads, different forms | 13 | 11 | +0.033 |
| AZ → EN | Same recognized verbs | 297 | 244 | +0.715 |
| AZ → EN | Unclassified | 83 | 66 | +0.202 |
| EN → AZ | Different verb heads or counts | 326 | 256 | +0.761 |
| EN → AZ | Same heads, different forms | 58 | 42 | +0.132 |
| EN → AZ | Same recognized verbs | 340 | 221 | +0.593 |
| EN → AZ | Unclassified | 96 | 57 | +0.145 |

The development baselines are 49.699 into English and 43.380 into
Azerbaijani. A change confined to recognized verb endings would miss
most of the opportunity. There is a further limitation in the reverse
direction. Even the reference-assisted choice for the 326 groups
with different recognized verb heads would fall short of a one-point
gain. Test a method that can produce additional complete translations
for missing actions and modifiers, including cases where every choice
already shares the same recognized verbs. Compare general prose and
dialogue before adding any processing to the phone.

### Checking coordination separately

This supplementary check takes the first eligible Tatoeba pairs with
an Azerbaijani converb ending or English *and* or *then*. It excludes
development overlap on either side, duplicates and the earlier report,
event, modal and case groups. The pinned set has 50 pairs. The cues
also cover constructions outside this rule. Keep the pairs and all
benchmark material outside the app and out of training.

~~~sh
python3 -B scripts/translation_probes.py "$TATOEBA_DEV" "$TATOEBA_TEST" --sequences > "$SCRATCH/sequences.json"
node scripts/evaluate_translation_reports.cjs "$BEFORE" "$CHROMIUM" --probe "$SCRATCH/sequences.json" > "$SCRATCH/sequences-before"
node scripts/evaluate_translation_reports.cjs "$AFTER" "$CHROMIUM" --probe "$SCRATCH/sequences.json" > "$SCRATCH/sequences-after"
python3 -B scripts/translation_probes.py "$TATOEBA_DEV" "$TATOEBA_TEST" --sequences --compare "$SCRATCH"/sequences-{before,after}
~~~

### Validation of linked actions

In Chromium, 60 development pairs were translated both ways before
and after this review. All 120 returned complete translations. Exact
matches to the preferred wording rose from 12 to 47 into English and
from 0 to 31 into Azerbaijani. None of the initial exact matches
was lost. These are development checks for the constructions above.
The set includes natural alternatives that were already correct,
particularly choices of *sən* or *siz* and explicit versus omitted
subjects. Exact-match counts cannot be interpreted as accuracy.

| Input | At `10ca310ca` | Current |
| --- | --- | --- |
| İşi bitirib evə gedib sənə zəng edəcəyəm. | I'll get back home and call you. | I'll finish the work, go home and call you. |
| Maşını saxlayıb düşdük. | We stopped the car and stopped. | We stopped the car and got out. |
| Aysel mənə zəng edib gələcəyimi soruşdu. | Aysel called me and asked me about my future. | Aysel called me and asked whether I would come. |
| I'll go to work and call you. | Çalışacağam ki, sənə zəng edim. | İşə gedib sənə zəng edəcəyəm. |

The additional 50-pair public check changed one English translation.
chrF++ moved from 77.886 to 77.887, with a paired interval including
zero. Azerbaijani stayed at 69.462. This is effectively unchanged.
The earlier 105 report, 163 case and 64 Firefox pairs matched the
preceding review during development, as did 80 earlier focused
outputs. Neither new whole-sentence reading matched any of those
332 public pairs in the final build.

The fixed comparison uses the same 48 passages each way. All 96
outputs matched `10ca310ca` on the final build. The original
`abed784be` baseline, archived Google results, scoring code,
six language files and 964 reserved passages per direction remain
unchanged. The one-point check failed both ways. No fixed or
reserved passage was used to design rules or fit weights.

| Direction | Original | Current | Change since original | Paired 95% interval | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.29 | +0.272 | −0.46 to +1.09 | 57.20 |
| EN → AZ | 43.97 | 43.97 | 0.000 | 0.00 to 0.00 | 45.00 |

- All 63 JavaScript suites passed across the review and reruns,
  including a clean run of 13 relevant suites after rebuilding.
  An older check had expected the bus sentence to be unsupported.
  It now checks the full translation and a separate unknown
  continuation. The offline installation check failed during
  regeneration and passed twice with stable assets. All 15 Python
  checks passed. The dictionary comparison retained all 92,649
  positions.
- The light and dark mobile Chromium runs passed at widths 360
  and 390. A separate phone-sized run downloaded the three files
  per direction, then tested 12 translations with networking
  disabled. It recorded no network attempts, page errors, overflow,
  input changes or changes to the simulated study record. Physical
  iPhone Safari remains untested.
- Verified all 1,322 offline assets and the manifest by SHA-256.
  Offline package `3d378688d7076607` uses 196,813,475 bytes.
  The decoder, primary score scripts and personal-save files match
  the prior review. Both fallback directions reused verified packs.
- Browser checks covered both directions for 48 reports, 36 match
  results, 38 core meanings, commands, payments, requests, loans,
  clauses, units and mixed paragraphs. With networking disabled the
  reader translated a selection, accepted three inputs of 3,000
  characters and rejected a 3,001-character input.

## Contrasts, intentions and changes of plan

### What to try in Tərcümə

Compare *I don't want you to come* with *I want you not to come*.
The first negates the wish (*Sənin gəlməyini istəmirəm*). The
second asks for the other person to stay away (*Sənin gəlməməyini
istəyirəm*). The ending of *istəmək* identifies the person expressing
the wish. The genitive and the ending of the action word identify
who would act. An omitted owner can still leave two possible
interpretations. The rule declines to choose between them.

- *What do you want me to do?* asks about an action. *What do you
  want from me?* uses the ablative. The reader also handles questions,
  a pair of subjects with *nə … nə də* and an inner action with its
  own time. The same action vocabulary supports requests and sequences.
- *I paid 150 manats, but they paid only 50 manats.* The reader inflects
  each action separately, keeping the number, unit and *only* with
  the right person. It can recover an omitted second verb when the
  unit is compatible. Other contrasts include hours worked, distances
  run, pages read and tickets sold.
- *Konsert cümə günü keçirildi* states when a concert was held.
  *Konsert cümə gününə keçirildi* moves it to Friday. Announcements
  distinguish *təxirə salınmaq* from *ləğv edilmək*. In longer model
  outputs, a correction requires a single recognizable event and
  change on each side. A new date also needs evidence such as
  *gününə*. The longer-sentence check cannot recover every omitted
  detail or independently verify the date.
- *Süfrəni yığışdırmaq* means to clear the table. A meal context
  helps distinguish clearing away the dishes from lifting or wiping
  a table.

The rules run on the device. No additional language files, service
calls, profile changes or benchmark data are needed. Test the two
engines, a paragraph, batch and selection with
`node tests/translation-contrasts.cjs`.

### Extra translations of the same prose

We tried producing additional complete sentences without a new
model. The inputs came from the previously captured, hash-checked
development logs. We used only rows where the displayed answer
matched a single call's chosen option. No references went into
generation or selection. The first 235 development positions gave
196 eligible AZ inputs and 189 EN inputs. For the follow-up we used
242 eligible EN inputs at positions 235 through 534, counting from
zero. This was a comparison on development text only.

The same eight-path decoder read each source inside double quotes,
inside parentheses, or after a list number. A valid result must keep
the corresponding delimiters or list marker. Strip them, remove
duplicates, then apply the usual selector to the original source
and the new complete translations. If none survive, keep the earlier
answer. For a vote, select the translation with the highest sum of
pairwise similarities among the original and valid new winners.
Similarity is the clipped multiset F1 of lowercased character
sequences of length 2, 4 and 6 after removing whitespace.

The last method lets every distinct choice in each group vote. Take
the mean counts in each group, compute each complete option's F1
against each mean and give the original group 75% of the weight.
Prefer the displayed answer on ties. We screened several weights
and decision rules. We kept the quote comparison for a separate
follow-up after an encouraging early reading. Results below give
changes in corpus chrF++ with paired 95% intervals.

| Method | AZ → EN pilot | EN → AZ pilot | EN → AZ follow-up |
| --- | ---: | ---: | ---: |
| Original score | 50.790 | 43.153 | 44.152 |
| Quotes | −0.393 [−0.95, +0.12] | −0.064 [−0.39, +0.25] | +0.080 [−0.32, +0.49] |
| Parentheses | −1.067 [−1.72, −0.49] | −0.124 [−0.70, +0.41] | — |
| List number | −0.674 [−1.11, −0.28] | −0.388 [−0.85, +0.07] | — |
| Vote on winners | −0.373 [−0.83, +0.03] | −0.141 [−0.49, +0.17] | — |
| Original and quoted choices, 75/25 | −0.214 [−0.50, +0.05] | +0.068 [−0.29, +0.43] | −0.070 [−0.33, +0.17] |

The three extra passes produced an average of 7.2 additional choices
into English and 5.6 into Azerbaijani. A separate diagnostic *with
reference access* selected the highest sentence chrF++ and then
rescored the corpus. Expanding the options raised this hypothetical
score from 53.312 to 54.465 and from 45.190 to 46.535 respectively.
On the follow-up, adding just quotes raised it from 46.298 to
46.963. A better candidate often existed. The reference-free vote
could not reliably identify it. Each extra pass also required a
median 0.62–0.81 seconds on the shared CPU across these runs. We
have no physical iPhone speed measurement for this experiment.
None of these extra passes ship.

For a new test, use independently sourced parallel material to
check whether a choice drops an argument, qualifier or event. Use
contrast pairs with the same content words and the participants,
polarity or time changed. Check whether a selection method can reject
the altered meaning without preferring an exact wording or an extra
subject. Validate on separate prose and conversation before considering
a runtime change. Keep all evaluation material out of fitting.

### Validation of contrasts

Compared with `6cbf5ff30`, exact matches to a single authored wording
changed as follows. The first set was written before the changes.
The second set focuses on the new readings. Both helped guide the
work. Four inputs per direction recur across sets. The last row
counts each source once, keeping the broader set's wording first.
These numbers describe development examples and are poor estimates
of general accuracy.

| Browser inputs | AZ → EN before → after | EN → AZ before → after |
| --- | ---: | ---: |
| 30 broader pairs | 0 → 3 | 4 → 5 |
| 50 targeted pairs | 10 → 35 | 2 → 29 |
| 76 distinct inputs each way | 10 → 35 | 6 → 32 |

Run the same fixture against each local build. Each line gives the
source language, index in the fixture, group, completeness and
translated text. Compare to the other language in the same row.
These original examples are for checking future changes only.

~~~sh
node scripts/evaluate_translation_reports.cjs "$LOCAL_URL" "$CHROMIUM" \
  --probe tests/fixtures/translation-contrasts.json
~~~

| Input | At `6cbf5ff30` | Current |
| --- | --- | --- |
| Sərnişinlərə bildirildi ki, güclü küləyə görə reys təxirə salınıb. | Passengers were told that the flight had been canceled due to strong winds. | Passengers were told that the flight had been postponed due to strong winds. |
| I paid 150 manats, but they paid only 50 manats. | Mən 150 manat ödəmişəm, amma cəmi 50 manat ödəmişəm. | Mən 150 manat ödədim, onlar isə cəmi 50 manat ödədilər. |
| Nə müəllim, nə də məşqçi bizim getməyimizi istəyirdi. | Neither the teacher nor the teacher wanted us to leave. | Neither the teacher nor the coach wanted us to leave. |

The one previously exact output that changed added the optional *Sən*
in *Sən mənim nə etməyimi istəyirsən?* The answer keeps the same
meaning. For longer questions there are still cases where the model
loses a time reference or a repeated action.

The fixed sample has 48 passages per direction. All 96 answers
matched the previous preview at `6cbf5ff30`. The original comparison
is against `abed784be`. The one-point gate failed in both directions.
The Google scores come from the same archive as earlier reviews.
The scorer, membership, ordering and the 964 reserved passages per
direction are unchanged. We used no benchmark passages for fitting
or rule design.

| Direction | Original | Current | Change | Paired 95% interval | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.29 | +0.272 | −0.46 to +1.09 | 57.20 |
| EN → AZ | 43.97 | 43.97 | 0.000 | 0.00 to 0.00 | 45.00 |

- Light and dark Chromium checks at 360 and 390 pixels passed.
  A separate phone-sized run loaded the three files for each
  direction and then translated 12 additional messages offline.
  No network attempts, errors, layout overflow, input replacement
  or changes to the simulated study record were observed. We did
  not test physical iPhone Safari.
- Package `1f9e98075be7d544` contains 1,322 assets and uses
  196,830,925 bytes, up 17,450 bytes. All asset hashes and the
  manifest matched. Both packs, the decoder and the personal-save
  code remain unchanged. The dictionary release check preserved
  all 92,649 Kainat positions.
- All 64 JavaScript suites and 16 Python checks passed, including
  the additional edit-distance diagnostic and the expanded tests
  for tense, negation and who paid each amount. The checked-in
  browser fixture reproduced all 160 outputs from the final build.
- The 105 Tatoeba report pairs and 64 Firefox localization pairs
  matched their earlier runs in both directions. All 100 outputs
  on the 50 coordination pairs matched `6cbf5ff30`. The 80 earlier
  focused results were unchanged as well.
- Browser checks passed for 48 reported statements, 36 match
  results, 38 core meanings, 70 commands, 34 payment cases, 40
  requests, 30 loans, 30 clause examples and 24 unit examples.
  Both fallback directions reused the verified language files.
  With networking disabled, the reader translated a selection and
  three inputs of 3,000 characters and rejected 3,001 characters.

### How many words differ between alternatives

A separate screen on the two pinned development logs found no
whole-passage matches for the new quantity, wish or event readings
among 997 sources each way. Reapplying the old and new term
corrections to the logged answers also gave identical text. This
screen omits internal sentence splits and does not measure the
end-to-end score. It helps explain the importance of going beyond
common short exchanges.

Run the existing `--choice-headroom` commands under
[whole translations](#how-much-could-choosing-a-different-complete-translation-help).
The new `by_max_word_edits` result measures word distance from the
displayed answer to each of up to eight existing options. It counts
insertions, deletions and substitutions after NFC normalization and
case folding, keeping numbers and ignoring punctuation. It does
not edit the answers. For each limit an evaluator with the reference
keeps the highest sentence chrF++ among eligible choices, including
the displayed text. It then rescores all 997 rows as a corpus.

| Max edits from displayed | AZ → EN changes | Hypothetical gain | EN → AZ changes | Hypothetical gain |
| --- | ---: | ---: | ---: | ---: |
| 0 | 43 | +0.095 | 61 | +0.085 |
| 1 | 472 | +0.932 | 386 | +0.737 |
| 2 | 575 | +1.326 | 506 | +1.109 |
| 4 | 656 | +1.788 | 555 | +1.442 |
| Unrestricted | 691 | +2.122 | 576 | +1.633 |

The development baselines are 49.699 and 43.380. The one-edit
comparison fell short in both directions even with reference access.
The two-edit comparison left little room for ordinary selection
errors, particularly into Azerbaijani. The next comparison should
include changes to whole phrases. Test which candidate preserves
who did what to whom across the clause. Distinguish an inflection
change that preserves the meaning from the loss of a participant.
These are retrospective diagnostics only. The fixed evaluation,
model weights and phone runtime never receive the reference.

## Who helped whom and when

### Reading participant roles

* **Mən sənə yox, sən mənə borclusan.** You owe me, not the other way
  around. Reverse the two pairs and change the ending to *borcluyam*
  and now I owe you. Both inputs previously produced “You owe it to
  me, not to you.”
* **Müəllim mənə yox, sənə kömək etdi.** The teacher helped you,
  not me. Both alternatives have the dative ending. In *Sənə mən
  yox, Leyla zəng etdi*, the recipient stays the same and it is
  the caller who changes. The reader compares the two groups and
  checks the person on the verb against the affirmed subject.
* **Dünən mənə yazdıqlarını bu gün oxudum.** Today I read what was
  written to me yesterday. The old answer supplied a male writer
  and lost *today*. The new reading can leave a writer implicit,
  or use the owner if supplied. An appeal to repeat what was said
  to me takes the person being addressed as the speaker. In some
  contexts a different speaker is possible. English *you* still
  defaults to *sən* and *they* to *onlar*.
* **Repeat what I said yesterday.** *Dünən dediklərimi təkrar et.*
  This was previously a statement about what I am repeating.
  The plural participle can have its own subject, recipient and
  time. *Nə dediyimi* is another valid construction. Existing
  indirect questions keep priority where the patterns overlap.
* **İşçilər bu barədə vaxtında xəbər tutmadılar.** The workers didn't
  find out about it in time. **İşçilərə bu barədə vaxtında xəbər
  vermədilər.** They didn't notify the workers about it in time.
  The dative marks the recipient of the news. The ending on *vermək*
  can supply an unspoken subject.

The two engines reuse the case and verb tables. Names have to
match the dictionary and the generated case ending. For instance,
*Leylanı* can have more than one name as its base. The reader leaves
that choice to the rest of the translator. A rejected clause, a
named participant or a negative ending must fit the complete pattern.
The app still uses the device model outside supported constructions.

For longer sentences, check the existing alternatives for an explicit
day, a deadline attached to an action, or someone receiving news.
Keep the constraints on numbers, dates, quantities and days of the
week ahead of this check. *If you had told me in time* used to pick
*right now* for *vaxtında*. English *in time* can also mean *zamanla*,
as in “In time, you will understand.” The check requires evidence
of a timed action. A separate repair for *traffic jam* handles a
literal rendering about fruit preserves, including several case
endings. Mixed references to both traffic and fruit are left alone.

### Can the reverse model detect a missing word?

An offline experiment used the existing decoder and the opposite
language pack. For each alternative it measured how well the pack
could reproduce each piece of the original input, given all the true
preceding pieces. We added these negative log probabilities within
each source word, excluding the end marker. Piece costs were rounded
to three decimals. References were used only to calculate scores.

The same eligibility check as [the previous experiment](#extra-translations-of-the-same-prose)
required the displayed answer to equal the selected alternative of
a single call. The first 200 development positions gave 165 AZ and
157 EN sources. Positions 200 through 439 gave another 193 and 197.
The starting development scores in each group were 50.340 and 43.393,
then 51.252 and 44.221. Each cell below is the change in corpus chrF++.

| Choice | First AZ → EN | First EN → AZ | Second AZ → EN | Second EN → AZ |
| --- | ---: | ---: | ---: | ---: |
| Lowest total cost | −0.216 | −0.282 | −0.718 | −0.466 |
| Smallest sum of word gaps | −0.295 | −0.103 | −0.549 | −0.211 |
| Same comparison against the median | −0.046 | −0.057 | −0.143 | −0.209 |
| Smallest worst gap | −0.496 | −0.264 | −0.712 | −0.214 |
| Large improvement on one word with limited losses | −0.149 | −0.191 | −0.459 | −0.165 |

For summed gaps, compare each word cost with its minimum or median
across alternatives, subtract 1.5 and clip to the range 0–5. The
worst gap uses the largest unadjusted excess over a minimum. The
last test requires a gain of at least 3 on one word, a total gain
greater than 1.5 and no loss above 1.5 on any word. Preserve the
original choice on a tie. The extra evaluation took a median
0.74–1.33 seconds per set of alternatives on the shared CPU across
the four groups. All five methods regressed in both groups in both
directions. None of this extra computation runs in the app.

### Does the reverse score notice a role reversal?

We also tested the total cost with 48 invented sentences each way.
Pair each name with the next, looping back to the first (Murad,
Leyla, Aysel, Rauf, Nigar, Elvin). Combine those six pairs with the
past forms of invite, see, call, help, wait for, thank, listen to and
hire. Compare a correct version with one change at a time. Exchange
the people, negate the action or replace yesterday with today.
Repeat the comparison with a second correct version that moves
*yesterday* to the front in English or moves the inflected object
to the front in Azerbaijani. Leave the altered sentences in their
ordinary order. Count a success only for strictly lower total cost.

| Source and correct target order | Role | Negation | Time | Beat all three |
| --- | ---: | ---: | ---: | ---: |
| Azerbaijani, ordinary English | 48 | 46 | 48 | 46 |
| Azerbaijani, time first in English | 48 | 44 | 47 | 44 |
| English, ordinary Azerbaijani | 48 | 48 | 48 | 48 |
| English, object first in Azerbaijani | 45 | 32 | 13 | 10 |

The last comparison is especially important. The dative or accusative
on a name still identifies the object. With that name first, the
score often preferred a different day in a more familiar order. A
contrast check that always presents the correct answer in the same
order as the wrong ones would miss this failure.

### How much change could a clause check reach?

In a separate diagnostic, we used the [earlier single-call development
recordings](#how-many-words-differ-between-alternatives). For each
group below, use the option with the highest sentence chrF++ from
the original and up to eight alternatives. Leave other rows alone.
Rescore the entire 997-row development set each way. Ties favor the
original. This analysis **uses the reference** to estimate how much
room there is for better selection. The app has no such information.

| Source marker | AZ inputs | Hypothetical gain into English | EN inputs | Hypothetical gain into Azerbaijani |
| --- | ---: | ---: | ---: | ---: |
| Contrast | 24 | +0.068 | 41 | +0.091 |
| Coordination | 305 | +0.784 | 338 | +0.736 |
| Comma, semicolon or colon followed by space | 396 | +1.116 | 455 | +0.993 |
| Any clause marker | 532 | +1.390 | 586 | +1.211 |
| At least 16 words | 488 | +1.264 | 637 | +1.271 |
| Long or linked | 603 | +1.574 | 696 | +1.401 |
| All eligible inputs | 812 | +2.122 | 820 | +1.633 |

Markers need at least four whitespace-separated words on each side.
Use *but, yet* or *amma, lakin, ancaq* for contrast and *and, or* or
*və, ya, yaxud* for coordination. The full set also counts the three
punctuation marks and *while, whereas, because, though, although,
however, so* or *halbuki, çünki, baxmayaraq, ki*. Groups overlap.
These are surface cues. Some mark lists or noun phrases.

A choice restricted to contrast markers will reach very few passages.
Even the comparison with references was below one point in both
directions for coordination alone. For any new generation experiment,
measure both coverage and clause completeness, including
longer sentences without explicit connectors. Before enabling any
additional decoding, check whether it introduces the missing action
or argument and whether it damages already-correct agreement or names.
Keep a separate sample for confirming any improvements.

### Checking changes in participant roles

We checked 146 original pairs against the previous preview at
`f17124fc2`. This set excludes duplicate inputs and malformed drafts.
The local comparison kept all 154 rough pairs during development.
No exact matches were lost on the full set or the cleaned fixture.
The counts use one possible wording per language. These examples
helped design and debug the rules. Use them for future regressions
only. They cannot measure general accuracy.

| Group | Pairs | AZ → EN exact before → after | EN → AZ exact before → after |
| --- | ---: | ---: | ---: |
| Participants and contrasts | 45 | 0 → 45 | 0 → 19 |
| Broader clauses | 44 | 8 → 11 | 3 → 4 |
| Reported content | 25 | 8 → 20 | 1 → 7 |
| Timing, news and journeys | 32 | 0 → 5 | 2 → 3 |
| Total | 146 | 16 → 81 | 6 → 33 |

74 English and 70 Azerbaijani outputs changed. A grammatical answer
can still differ in word order, pronouns, subject omission, or tense.
For example, *dediklərini* may not identify a writer, while a single
reference assumes one. Some longer translations are still awkward.
The model can say “get to the last bus” where “catch the last bus”
would be clearer. Some explicit times and subjects can still be lost.

~~~sh
node tests/translation-participants.cjs
node scripts/evaluate_translation_reports.cjs "$LOCAL_URL" "$CHROMIUM" \
  --probe tests/fixtures/translation-participants.json
~~~

### Validation of participant roles and timing

All 96 fixed translations matched `f17124fc2`. The one-point target
remains unmet in both directions. We compared the same 48 passages per
direction using the original baseline at `abed784be` and the archived
Google responses. The inputs, order, scorer and 964 reserved passages
in each direction are unchanged. No benchmark text went into the app,
training or rule design.

| Direction | Original | Current | Change | Paired 95% interval | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.29 | +0.272 | −0.46 to +1.09 | 57.20 |
| EN → AZ | 43.97 | 43.97 | +0.000 | 0.00 to 0.00 | 45.00 |

- At 360 and 390 pixels the light and dark Chromium checks passed.
  In two separate 390 × 844 runs we loaded the three language files
  for each direction, disabled networking and entered seven more
  sentences per direction. All 14 gave the expected result with no
  network attempts, horizontal overflow, script errors, replacement
  of the source or changes to the simulated study record. Physical
  iPhone Safari remains untested.
- Package `a9921c82eb0f649b` contains 1,324 assets and uses
  196,855,037 bytes, up 24,112 bytes. All 1,325 checksums including
  the manifest matched. The six language files, decoder, scoring
  scripts and personal-save code are unchanged. The dictionary
  release check against production kept all 92,649 Kainat positions.
- 65 JavaScript suites and 16 Python tests passed, including reader
  selections, paragraph and batch translation, study progress, recovery,
  personal saves and offline updates. Running the 146-pair fixture again
  in Chromium reproduced all 292 outputs. Each was marked complete.
- The 160 earlier contrast checks have three overlapping inputs with
  this fixture. Exactly those three outputs changed. The translation
  into English now retains the repetition and both days. One answer
  into Azerbaijani now uses *vaxtında* instead of *zamanla*. The
  other makes *sənin* explicit and changes the expression for *in
  front of everyone*. All 100 coordination outputs and 80 earlier
  focused results were unchanged.
- In a replay of the [single-call development groups](#how-many-words-differ-between-alternatives),
  none of the 812 AZ or 820 EN inputs matched a whole new participant or
  reported-content pattern. Ten AZ inputs had timing or news checks,
  with a compatible option for nine. Neither the selection nor the
  schedule repair changed a displayed answer in this replay. The
  prior selector already differed once from the archived English-source
  choice. This comparison uses historical calls and cannot estimate
  the score of a full new run.
- In the separate 105-pair Tatoeba report sample one output changed
  into Azerbaijani, moving chrF++ from 57.066 to 57.082 (paired
  95% interval on the difference 0.00 to 0.06). All outputs into
  English were unchanged at 71.517. Both directions on the 64
  Firefox pairs were unchanged at 55.795 and 51.218 respectively
  into English and Azerbaijani. Neither comparison establishes a
  general gain. These are supplementary evaluation sets only.
- Browser checks passed for 48 reports, 36 match results, 38 core
  meanings, 70 commands, 34 payment cases, 40 requests, 30 loans,
  30 clause examples and 24 unit examples. The device worker
  reused the verified packs on fallback. With the network off,
  selection and three 3,000-character inputs worked. The app rejected
  a 3,001-character input.

### What happened when we split linked clauses

Using only the previously validated development inputs, we tried
translating two halves separately with the local decoder. We required
exactly one boundary (a semicolon, a contrast like *but* or *amma*,
or a comma with a conjunction like *and* or *və*), four words on
each side and a final period. We excluded quotes, brackets, interior
sentence breaks and several other punctuation marks. This was a
surface check and did not require two distinct subjects. Each part
received the initial capital and final period of a complete sentence.
We used the usual selection on complete alternatives and rejoined
the two with the translated conjunction, lowercasing common initial
articles and pronouns. Keep the displayed answer if a side fails.
We used no references during generation or selection.

The first two comparisons score only the eligible rows in each group.
The last comparison in each direction applies the replacement across
the 997-row corpus and leaves other answers intact.

| Source | Development positions (zero based) | Eligible | Changed | Baseline | Change | Paired 95% interval |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| AZ | 0–499 | 8 | 7 | 54.891 | −2.263 | −3.99 to −0.98 |
| AZ | 500–996 | 26 | 25 | 43.624 | −0.577 | −2.01 to +0.80 |
| AZ | All | 34 | 32 | 49.699 | −0.033 | −0.08 to +0.01 |
| EN | 0–499 | 34 | 34 | 43.044 | −1.265 | −2.59 to −0.09 |
| EN | 500–996 | 69 | 68 | 42.632 | −0.921 | −1.90 to +0.02 |
| EN | All | 103 | 102 | 43.380 | −0.119 | −0.21 to −0.03 |

The median extra time was 1.76 seconds from Azerbaijani and 1.03
seconds from English on a shared CPU. Separate checks on 15 original
inputs showed why keeping both clauses matters. With *məktubu
göndərdi* in view the decoder got *haven't received it yet* for
*hələ almamışam*. Without the letter, it chose *haven't bought it
yet*. A teacher example changed *read* in the past to *oxuyurlar*
in the present. These compare raw decoder runs without the app's
full name and tense restoration. No automatic splitting was added.
The existing recovery path for incomplete translations remains.

For the next experiment keep the full sentence visible and compare
alternative continuations at a clause boundary. Challenge the
selector with both true paraphrases and actual changes in the
person, negation and time. Establish how many long passages
benefit before considering any extra phone computation.

## Promises, messages and replies

### What changed in Tərcümə

A follow-up can change how we understand the first half of a message.
Try these in either direction on the private preview. The same translation
code serves the reader, selections, batches and pasted paragraphs.

| Input | At `c22b6ae13` | Current reading |
| --- | --- | --- |
| Leyla said she would call me, but she didn't. | Leyla dedi ki, mənə zəng edəcək, amma o, yox idi. | Leyla mənə zəng edəcəyini dedi, amma zəng etmədi. |
| Murad said he wouldn't come, but he did. | Murad dedi ki, gəlməyəcək, amma o, bunu etdi. | Murad gəlməyəcəyini dedi, amma gəldi. |
| Aysel called you, not me, but you didn't answer. | Aysel sənə zəng etdi, mən yox, sən cavab vermədin. | Aysel mənə yox, sənə zəng etdi, amma sən cavab vermədin. |
| Murad sent me a letter, but I didn't receive it. | Murad mənə məktub göndərdi, amma mən onu qəbul etmədim. | Murad mənə məktub göndərdi, amma mən onu almadım. |
| Mən sənə yox, sən mənə borclusan, ona görə də pulu mənə qaytar. | I owe you money, not me, so give me the money back. | You owe me, not the other way around, so give me the money back. |
| Mən vaxtında gəldim, amma sən gecikdin. | I arrived on time, but you're late. | I arrived on time, but you were late. |
| Leyla məni dəvət etdi, amma mən gedə bilmədim. | Leyla invited me, but I couldn't leave. | Leyla invited me, but I couldn't go. |

For reported intentions, match the subject, intended action, tense
and subsequent outcome. Supply the appropriate inflected action when
English ends in a bare auxiliary. Distinguish failure, inability, lack
of time, forgetting and doing something one said one would avoid. With
different speakers or incomplete agreement, leave the sentence available
to the other readings and the on-device model.

The two-clause reading can now combine earlier corrections of a speaker
or recipient, reports of what someone said, and actions from the request
and verb-case tables. The person who received the call in the third
example is the alternative to *me*. Putting *mən yox* after the verb
would make *me* a competing caller. The passive voice, speaker changes
and complicated timelines remain open work.

For a fully recognized delivery, remember the item while translating
the second clause. For instance *onu aldım* can mean *I received it*.
An unrelated purchase or a negated delivery cannot establish that
context. The special reading for signing requires a document. Item
and person information stays inside this translation. No message or
name goes into the shared verb tables. There is no cross-message memory.

These readings have limits. *O* gives no gender. We use singular
*they* for a person whose gender is unspecified. A name and a pronoun
can still refer to different people. English *you* defaults to *sən*.
A short statement about *ona* can lose the distinction between *him*
and *her*. Two completed actions in one sentence can repeat a subject
where a speaker might omit it. Unknown clauses still rely on the normal
translation path.

### Comparison on newly written examples

The [74 distinct pairs](../tests/fixtures/translation-followup.json) include
50 connected sentences and 24 additional reports, with one repeated pair
removed. They were written before the changes, used during development
and scored with a single suggested wording per language. They include
unsupported constructions. A different pronoun, accepted contraction,
word order or polite form can change these counts without a change in
meaning. These results cannot estimate progress against Google.

| Direction | Exact wording before → after | chrF++ before → after | Changed outputs | Inputs handled without a ranked decoder call before → after |
| --- | ---: | ---: | ---: | ---: |
| AZ → EN | 13 → 30 | 79.712 → 86.839 | 41 | 0 → 51 |
| EN → AZ | 9 → 33 | 71.289 → 89.591 | 44 | 0 → 52 |

One English result lost an exact match. *Leyla mənə dünən zəng etdi və
mesaj göndərdi* now ends with *sent a message*. The earlier answer
supplied an implied *me* after *sent*. That interpretation is plausible.
The second verb has no explicit recipient. No Azerbaijani result lost
an exact match.

Use `node tests/translation-followup.cjs` for the two APIs, combinations
and rejection checks. To replay the full set, serve the chosen revision
on localhost and use the same fixture for both runs. Compare outputs
to the opposite language by source and zero-based index. Compute chrF++
over each whole direction with SacreBLEU CHRF and word order two. The
optional diagnostic in `translation_screen.py` records ranked decoder
calls on localhost. It does not enter the site.

~~~sh
node scripts/evaluate_translation_reports.cjs "$LOCAL_URL" "$CHROMIUM" \
  --probe tests/fixtures/translation-followup.json
~~~

### Using two views of the same source

We tested a second copy of the verified local model in scratch space.
It followed the same target history as the first for each live path.
We averaged the two sets of 32,000 next-token logits before selection
at every step, keeping the original eight paths and final ranking.
A zero-weight control reproduced 8 AZ and 9 EN outputs.

In one experiment the second model read a numbered item with a leading
*1.* and had to generate that same prefix before contributing 40% of
the score. In another, the second model read the same source with
different word segmentation. We subtracted 3.2 from the tokenizer score
of any previously used piece longer than one code point containing a
letter. We required identical decoded source text, a different token
sequence and at most 128 tokens including the end marker. Other rows
kept their displayed answer. The second model received one initial
word-boundary token in the target history and contributed 33%.

The table uses the same eligible single-call groups in the first 200
development positions. Changes are paired corpus chrF++ against
50.340 for the 165 AZ inputs and 43.393 for the 157 English inputs.
The intervals use 2,000 paired resamples. A new choice means the
selected string was absent from the original set of alternatives.

| Second view | Direction | Changed | New choices | Change | 95% interval | Median total time on shared CPU |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Numbered | AZ → EN | 64 | 20 | −0.349 | −0.68 to −0.02 | 1.35 s |
| Numbered | EN → AZ | 65 | 33 | −0.045 | −0.31 to +0.24 | 1.31 s |
| Alternate segmentation | AZ → EN | 58 | 21 | −0.175 | −0.51 to +0.11 | 1.25 s |
| Alternate segmentation | EN → AZ | 25 | 10 | −0.019 | −0.21 to +0.15 | 1.32 s |

Neither experiment justified the extra work or memory. Both stayed
outside the app and outside fixed testing. The second trial combines
segmentation and the extra initial boundary. It cannot attribute a
change solely to segmentation.

### Where alternatives first differ

The existing `--choice-headroom` development command now also returns
`by_first_change`. It verifies the pinned development inputs and
references for each direction. For each of up to eight alternatives
to the displayed text, compare words from the start, ignoring case
and punctuation and keeping numbers. Classify a change as early if the
shared prefix covers less than half the displayed words. The groups
can contain the same input with different alternatives. Within each
group, keep the displayed answer unless a whole alternative has higher
sentence chrF++ against the reference. Rescore the entire 997 rows,
including the unchanged ones. No per-input choices leave the report.

~~~sh
python3 -B scripts/translation_screen.py az "$AZ_LOG" --choice-headroom
python3 -B scripts/translation_screen.py en "$EN_LOG" --choice-headroom
~~~

| Direction | First difference | Eligible with this kind of alternative | Would change | Hypothetical difference |
| --- | --- | ---: | ---: | ---: |
| AZ → EN | First half | 689 | 495 | +1.486 |
| AZ → EN | Second half | 663 | 443 | +0.991 |
| AZ → EN | Same words | 102 | 43 | +0.095 |
| EN → AZ | First half | 617 | 376 | +1.131 |
| EN → AZ | Second half | 581 | 354 | +0.801 |
| EN → AZ | Same words | 118 | 61 | +0.085 |

These differences require access to the reference and cannot be added.
The available late alternatives fell short of a point even with that
advantage. The early choices may also change everything that follows.
The first different word need not be the cause of the error.

A separate scratch run tried to keep earlier alternatives alive without
adding another model. Starting with decoding step four, keep the top six
unfinished paths. Compare the first half of their parent token histories,
rounded down and decoded as text. Reserve up to two of the eight slots
for paths with different earlier text within 1.5 log units of eighth
place. Skip incomplete characters and fill the remaining slots in score
order. Keep the original score and selection procedure. No reference
enters generation or selection.

On the same 165 AZ and 157 EN development groups, 34 and 29 selected
outputs changed, respectively. Eleven and fifteen were previously
unavailable. The paired chrF++ differences were −0.069 [−0.29, +0.15]
and +0.033 [−0.18, +0.25]. These intervals do not support making that
change on the phone. The next step is to check whether a candidate
preserves the first action and its participants on independent parallel
material. Simply keeping more ways of starting a sentence did not
reliably improve the final translation.

### Validation of promises and messages

The fixed comparison uses the same 48 passages per direction, the
baseline at `abed784be` and archived Google output. All 964 reserved
passages per direction remain unused. We did not fit a model, extract
phrases or choose rules from benchmark data.

All 96 translations matched the previous private preview at
`c22b6ae13`. The one-point goal is still unmet in both directions.

| Direction | Original | Current | Gain | 95% interval on gain | Archived Google |
| --- | ---: | ---: | ---: | ---: | ---: |
| AZ → EN | 52.02 | 52.29 | +0.272 | −0.46 to +1.09 | 57.20 |
| EN → AZ | 43.97 | 43.97 | +0.000 | 0.00 to 0.00 | 45.00 |

Package `d6478f15db046051` has 1,325 assets and 196,871,977 bytes,
up 16,940 bytes. All 1,326 checksums including the manifest matched.
There are no changes to the six language files, decoder, fixed
evaluation scripts or private-save code. The comparison with production
kept all 92,649 Kainat positions.

- 66 JavaScript suites and 17 Python tests passed. The new suite
  checks 37 translations through both APIs, selection, batches,
  paragraphs, changes of speaker and intentionally unsupported
  interpretations. A further 448 combinations check the clause reader
  with different senders, recipients, nouns and positive or negative
  outcomes in both directions. These generated combinations are
  regression checks only.
- A regression initially made *They called me and helped you* translate
  as two coordinated clauses. The final version prefers the existing
  *mənə zəng edib sənə kömək etdilər* construction. The unchanged
  sequence tests passed. We also checked an explicit switch of subject
  after *və* and kept the second subject.
- All 700 browser outputs completed across four groups. All 148 new
  results were reproduced through a second browser harness. The 160
  earlier contrast and 100 coordination outputs were unchanged from
  `c22b6ae13`. Only one of the 146 previous participant pairs changed.
  *Sənin dediklərini eşitdim, amma başa düşmədim* now uses *I heard*
  in place of *I've heard*. In the other direction, *mən* moved to
  the second clause. That pair occurs in both the earlier and new
  examples. All 80 other focused results were unchanged.
- Both supplementary comparisons returned identical outputs. On the
  105 Tatoeba pairs chrF++ was 71.517 into English and 57.082 into
  Azerbaijani. On the 64 Firefox pairs it was 55.795 and 51.218
  respectively. No public comparison was used for fitting.
- Chromium checks at 360 pixels in light mode and 390 pixels in dark
  mode passed. Two 390 × 844 runs each downloaded three verified
  files, went offline and translated eight more messages. All 16
  answers matched expectations. There were no network attempts after
  disconnection, page errors, horizontal overflow, changes to the
  typed source or changes to the simulated saved record. A physical
  iPhone was unavailable.
- Browser checks passed for 48 reports, 36 match results, 38 core
  meanings, 70 commands, 34 payment cases, 40 requests, 30 loans,
  30 clause examples and 24 unit examples. Both worker fallbacks
  reused the verified packs. With networking disabled, three inputs of
  3,000 characters and a selection translated successfully. The app
  rejected a 3,001-character input and preserved the existing text.
