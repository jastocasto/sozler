# Sözlər handoff · 29 December 2026

Start with [the project rules](AGENTS.md) and the Studio OS owner rules. Production at [sozler-aze.vercel.app](https://sozler-aze.vercel.app) was `34d766a717` on `soz-toxumasi` at review. The other two production domains serve the same project. The default GitHub branch `main` is a retired Flask app.

## Awaiting owner review

**Translation quality · conversational Azerbaijani** on
`codex/translation-quality` includes the previous sentence generation work
at `d0faf0dc3`. Open the latest protected preview at `/#interpret`.
Try *sabah biznen gelessen?*, *sabah isden sora gorusek?*, *Məncə ora
getmiyək* and *Sənə demişdim axı, yadından çıxdı?*. Check both the
spelling suggestion and who does what. In reverse try *Let's meet after
work tomorrow.* Compare reader selections with the translation fields.

[Browser measurements and reproduction](scripts/translation-training/README.md#conversational-sentence-generation)
show +3.219 chrF++ across 561 conversational Tatoeba pairs into English
and +7.097 for a simulated typing subset of 128. These sets overlap.
The fixed 48 passages per direction still score 52.29 into English and
43.97 into Azerbaijani. No claim of beating Google. Neither the model
weights nor the 964 reserved pairs per direction were touched.

The separate 310 TED development captions went from 46.435 to 46.366
into English, a small decline with a paired interval spanning zero.
Keep this separate from the shorter conversation results. All 65 targeted
JavaScript test files and 32 Python tests passed, including offline update,
personal storage and reader checks. Local Chromium verified both directions,
corrections and network isolation in 360 and 390 pixel layouts.

The app adds 49,064 bytes to the full offline package. No new service,
account or change to personal storage. Recheck on a physical iPhone
before release. Next focus on omissions of descriptive words, emphasis
and linked clauses in independent speech. Get fresh, matched,
speaker-reviewed Azerbaijani and English turns for evaluation. Keep raw
text, private material, captures and trial weights outside the repository.
Leave production alone pending approval.

### Earlier sentence generation review

**Translation quality · sentence generation** on `codex/translation-quality`
supersedes the keyboard preview at `e3ebd3091`. Open the latest private
deployment for that branch at `/#interpret`. Try *I asked the coach to
send us the schedule tomorrow.*, *Müəllim uşaqların pəncərələri açmasına
icazə vermədi.* and *We had to sign the contract.* Check the speaker,
recipient, object, negative and time. Also try *Deniz yata bilmir.* The
old browser output translated the name as “the sea”. The new output is
“Deniz can't sleep.”

The [sentence generation notes](scripts/translation-training/README.md#sentence-generation-and-independent-subjects)
record two separate results. On 30 authored pairs targeting these
constructions the browser scores rose by 36.346 chrF++ into Azerbaijani
and 12.408 into English. All 96 fixed outputs were unchanged at 52.29
into English and 43.97 into Azerbaijani. No overall win over the archived
Google comparison. The 964 reserved pairs per direction remain sealed.
The new training tools and trial results are research only. Keep all
raw corpora and experimental weights out of Vercel.

All 62 targeted app test files, 32 Python checks and 336 additional
round trips passed. Local Chromium at 360 and 390 pixels covered input,
both directions, keyboard correction and layout without external requests.
The interrupted download, 3,000-character, worker, offline package,
personal save, progress and library backup checks passed. The offline
package grew by 11,102 bytes. No change to personal storage or production.
Physical iPhone testing remains open.

### Earlier keyboard and conversation review

**Translation quality · keyboard and conversation review** on
`codex/translation-quality` at `e3ebd3091` is included in the new preview.
Try *My brothrr is workimg at the hospital.*, *Mənə vsyo ravno.* and
*Po moyemu, sən haqlısan.* Check the correction line and try the same
complete replies in the reader. The new English frequency model, two-way
conversation rules and Azerbaijani context model run locally. The latter
uses a worker. The full offline package grew by 345,110 bytes. No
account, paid API, change to personal storage or production update.

[Measurements and reproduction](scripts/translation-training/README.md#sentence-context-and-english-keyboard-mistakes)
compare the previous preview with 400 sources per condition. English
adjacent-key mistakes gained 2.852 chrF++, other English mistakes 0.334
and Azerbaijani keyboard variants 0.224. The 96 clean benchmark outputs
were unchanged. Keep the 24 mixed-language development examples separate.
All 61 targeted app test files and 32 Python tests passed. Local mobile
Chromium checks at 360 and 390 pixels covered both directions, layouts
and network isolation. Worker and missing-download checks passed.
Physical iPhone performance still needs review before live release.

### Previous keyboard review

The December 29 [protected preview](https://soz-toxumasi-v3cwig64l-jasons-projects-ec574315.vercel.app/#interpret)
at `91dca7255` includes the [keyboard reader](scripts/translation-training/README.md).
It restores unfamiliar Azerbaijani word endings.
Try *Dunen duwunduklerimi size dedim.* at `/#interpret`. The new spelling
should be *Dünən düşündüklərimi sizə dedim.* The 80 separate noisy captions
scored 41.758 → 42.020 into English. That estimate is uncertain. Vercel protects
the preview. Translation runs locally without a subscription or 4B download. Check the mobile keyboard on a physical
iPhone before live release. The app's personal data keys did not change.
All 59 app tests in the targeted run passed, including offline updates
and personal saves. Local Chromium at 360 and 390 pixels verified the
correction, reverse translation, lazy loading and network isolation.

**`codex/translation-quality`** includes study continuity at `8f85c8fbb`, [sports, dates and paragraphs](scripts/spoken-translation.md#match-reports-dates-and-long-paragraphs) at `46074b2b3`, [instructions and loans](scripts/spoken-translation.md#requests-reported-instructions-and-loans) at `b25b37a8d` and [connected statements and measurements](scripts/spoken-translation.md#connected-statements-and-measurements) at `cfe8a4fd4`. The [speech review](scripts/spoken-translation.md#speakers-reported-plans-and-questions) at `9a3ea8897` covers speakers, listeners and plans. [Completed actions and embedded questions](scripts/spoken-translation.md#completed-actions-and-embedded-questions) at `2eefd40f8` covers earlier events, whether, where, who and what.

The [negation and shared object review](scripts/spoken-translation.md#negation-availability-and-shared-objects) at `c523f83cf` includes uncertainty, inability and obligation, availability, passive actions, different senders and recipients, and questions about what someone meant. Compare *Həkim sabah gəlməyə bilər* with *Həkim sabah gələ bilməz*.

The [printed pages and numbers review](scripts/spoken-translation.md#printed-pages-abbreviations-and-numbered-events) at `43ece1bdf` improves the handling of pasted text, titles, page and room references, and ordinals. Open `/#interpret` on the protected preview. Paste *Bir neçə həftə əvvəl kitab-* and place *xanaya getdim.* on the next line. The reader should get one sentence about going to the library. Also try *The meeting will start in room No. 24 at 6 pm.* and *Atam bu il əllinci ad gününü qeyd edir.* The printed text preview used package `b850072c62213e3f`.

The [phone keyboard and scheduling review](scripts/spoken-translation.md#phone-keyboards-and-rescheduling) at `d131e80c9` adds English typo protection, Azerbaijani spelling for declined place names and verbs inside longer sentences, and requests to reschedule events. On the protected preview, open `/#interpret` and try *Burada yasadiginizi ve iwlediyinizi bilmirdim.* or *Please move the meetng to tomorrow.* Confirm that the original stays editable, the small line shows the correction and the translation keeps both actions or the new date. That preview used offline package `bd44bfbdba2fd15d`.

The [participant and case review](scripts/spoken-translation.md#case-questions-and-translation-choices) at `10ca310ca` builds on the keyboard changes. Try *Kime zeng etdin?* and *Mənə kim zəng etdi?* in `/#interpret`. Then contrast *Səninlə razıyam* with *Səndən razıyam*. Check the dictionary examples for *dəvət etmək*, *incimək* and *istifadə etmək*. The new case check on 163 Tatoeba pairs changed one translation into English and two into Azerbaijani. In mobile Chromium the phone checks passed with the network disabled after initialization. That review used offline package `647ea13f6b7ff031`.

The [linked actions and callers review](scripts/spoken-translation.md#linked-actions-and-callers) at `6cbf5ff30` covers sentences with one shared actor. In `/#interpret`, compare *Sənədi imzalayıb göndərdik* with *Sənədləri imzalayıb göndərdik*. Check *it* versus *them*. Try *I'll go to work and call you.* and *Mənə zəng edib harada olduğumu soruşdu.* The new reading preserves the caller, the person being asked about and up to four linked actions in supported sentences. A missing owner can still make *gələcəyini* ambiguous. Offline package `3d378688d7076607` added 17,190 bytes.

The [contrasts and intentions review](scripts/spoken-translation.md#contrasts-intentions-and-changes-of-plan) at `f17124fc2` keeps different people’s amounts separate, distinguishes postponed from canceled events and puts negation on the right verb. In `/#interpret`, compare *I don't want you to come* and *I want you not to come*. Then try *I paid 150 manats, but they paid only 50 manats.* and *Konsert cümə gününə keçirildi.* Package `1f9e98075be7d544` adds 17,450 bytes. The language packs and private save are unchanged.

The [participant and timing review](scripts/spoken-translation.md#who-helped-whom-and-when) at `c22b6ae13` covers corrections about who owes whom, what someone said and whether a warning arrived in time.

The [promises and messages review](scripts/spoken-translation.md#promises-messages-and-replies) on `codex/translation-quality` is private. In `/#interpret` try *Leyla said she would call me, but she didn't.* Then reverse the outcome with *Murad said he wouldn't come, but he did.* Check that the second half says *zəng etmədi* and *gəldi*. Try *Mən sənə məktub göndərdim, amma sən onu hələ də almamısan.* The delivery makes *almaq* mean *receive*. Readings are limited to supported actions and participants. English *you* defaults to *sən*. Offline package `d6478f15db046051` adds 16,940 bytes. The language packs, decoder and personal save are unchanged. Both branches require owner approval for production.

**`codex/study-continuity`** builds on that production revision. [Review notes, coverage and checks](docs/study-continuity.md) cover lesson recovery, links from all 240 rows, keyboard search, bilingual meanings, offline lookups and install icons. Try `/#study/path/drinks` on the protected branch preview. Browser progress is local to each origin. Use invented data on previews.

There were no open GitHub issues at review. Two older open changes about sharing word cards and browsing by region already have equivalents in production at `5d820a561` and `ca3d69b13`. Neither was merged again. Check branch ancestry and active previews before starting another batch. Preserve this branch while review is pending.

## Next work

The sentence generator experiments are documented in
[training and evaluation](scripts/translation-training/README.md#training-the-generator).
The two full checkpoints and two speech checkpoints remain outside the
site. A small single-path gain disappeared in the browser. Next, prioritize
original Azerbaijani dialogue with credited, independently edited English.
Keep whole speakers and conversations separate. Evaluate whether the best
meaning is present among the eight candidates before deciding whether to
change generation or ranking. Protect verbal roles, names, times and
negation. Never fit to the fixed comparisons or the reserved partition.


The owner restarted the translation research goal on 29 December.
The budget is zero and there is no model size ceiling. Keep the large
checkpoints and private raw data out of deployments. The
[4B model trials](scripts/local-decoder/larger-models.md#four-billion-parameter-model-pilot)
and [12,703-pair training run](scripts/translation-training/README.md) are
local research. The previous review included keyboard models and conversation rules. Neither
4B model improved on the existing engine in either direction. Choosing
by agreement gained 1.08 on the 12-passage English-output pilot with a
wide interval and lost 3.13 in reverse. [The 36 additional passages](scripts/local-decoder/larger-models.md#follow-up-on-36-separate-passages-into-english)
scored 49.886 for SÖZ, 48.915 for agreement, 48.156 for Qwen and 44.896
for TranslateGemma. Reject the three-model selector. The original
bilingual word-choice model regressed both ways. Filtering for 7,932
dictionary-supported training pairs yielded −0.050 and +0.018 respectively
on 997 rows, both uncertain. None of those experiments shipped. Next,
seek new speaker-separated Azerbaijani originals with credited English
translations for adapting and testing a complete sentence generator.
Keep a separate blind sample of independently translated chat. Check
whether corrected input helps the decoder keep names, tense, negation,
actors and every clause. The noisy Azerbaijani test had 11 improvements
and 12 declines among changed translations despite fewer spelling errors.
More keyboard work alone is unlikely to close the clean-text gap.
The spelling fit cut 518 errors to 428 on simulated keyboard
variants of unseen talk captions. Its fixed-sample browser rerun matched
all 96 previous outputs. Neither this work nor the larger checkpoint
trials changed production or the personal save format. The reserved
964 examples per direction remain unopened.

1. Use the [roadmap](docs/dictionary-coherence.md) and [ranked decisions](docs/ranked-review.md). Start with 44 missing bilingual entries in ranks 10,001–11,000 and review the surrounding derived senses. Keep independent language review separate from automated coverage.
2. Check the new return paths on physical iPhone Safari, especially detours through place names and a reload after a missed review. Expand keyboard cases only with evidence for the intended word. Preserve exact names.
3. [All 96 fixed outputs](scripts/spoken-translation.md#validation-of-promises-and-messages) matched `c22b6ae13`. Current scores of 52.29 into English (+0.272 since `abed784be`) and 43.97 into Azerbaijani (+0.000) miss the one-point target. Keep the fixed IDs, scoring code, original baseline, six language files and 964 reserved passages per direction intact. All evaluation data stays out of training. The [simulated keyboard checks](scripts/spoken-translation.md#testing-keyboard-input) gained +0.223 and +0.626 overall across 120 modified passages per direction. The 80 unmodified controls were unchanged. The plain AZ subgroup lost 0.281 even with closer spellings. Evaluate meaning after correction before expanding the spelling rules again.
4. Prioritize the start of longer translations. [Grouping alternatives by the first differing word](scripts/spoken-translation.md#where-alternatives-first-differ) found that even with the reference the second half alone fell short of one point in both directions. [Splitting linked clauses](scripts/spoken-translation.md#what-happened-when-we-split-linked-clauses) and [combining two decoder passes](scripts/spoken-translation.md#using-two-views-of-the-same-source) lost ground. Keep the full sentence and check the first verb and its arguments before committing to a reading. Use original source paraphrases, changed actors, polarity, time and quantities as controls. Measure changes to complete passages and verify on a second development group and on conversation. Keep the [slow reverse pass](scripts/spoken-translation.md#can-the-reverse-model-detect-a-missing-word) out. All five methods regressed twice in both directions.
5. [Dictionary and inflection checks](scripts/spoken-translation.md#which-missing-words-share-a-dictionary-head) found another ending for a possible dictionary head in 21.6% of missing, uniquely identifiable Azerbaijani target words and 7.1% for English. [Extra renderings](scripts/spoken-translation.md#extra-translations-of-the-same-prose) sometimes improved the options. A reference-free vote failed to pick them reliably. The [edit comparison](scripts/spoken-translation.md#how-many-words-differ-between-alternatives) also found that even ideal one-word changes on the existing options missed a point. The previous attention, dictionary and length trials regressed. Keep evaluation separate from fitting, including Tatoeba and AZ-Eval. Regenerate the SCOWL collision guard and repeat the clean spelling checks if the English lookup changes.

Use one protected branch preview per review. Production requires explicit owner approval. The old automatic publishing procedure is retired. Preserve the personal save format and keys. Never put private records or secrets in the repository. No paid services.

<details>
<summary>Historical dictionary work and build notes from November 2026</summary>

The counts and branch references below describe earlier revisions. Follow the current rules above for all releases.

## Adding sourced senses to the dictionary

The `supplement-*.json` files in `scripts/content/print-definitions/meanings/` supply bilingual definitions and cited links for blank and formation-only cards. Each meaning keeps the native-speaker review label. The full print build applies these files in filename order. To append a supplement using an existing release, export the matching model with `node scripts/export_print_definition_model.cjs model.json --without-print` and run `python3 scripts/build_print_definitions.py model.json --from-reviewed DIR`. `DIR` must contain the release's `print-definitions.js` and `print-definitions-attribution.json`. To revise an applied supplement, use a release from before that supplement or rebuild from the print sources. Then rebuild the runtime and offline files and update the coverage report.

When a source disproves an automatic compound analysis, `omit_components` lists the misleading links to remove. The build hides the old formation note and accepts removals only for links supported solely by the spelling entry and spelling rules. Use `links` to add connections supported by the new definition's citations.

## November 24 frequency and regional dictionary review

The frequency-ranked review covers the first 100 formation-only cards from the reconciled atlas at `1891392`. Meanings batches 72–75 contain the sources for 80 accepted interpretations and reasons for deferring 20. Use the [review sheet](scripts/content/print-definitions/priority-review-2026-11-24.csv) for a native-speaker pass. The new meanings retain their review label.

Paraphrases batch 66 uses the 2007 dialect dictionary for 77 regional senses. Run `scripts/autopilot.sh setup` to cache its PDF before rebuilding in an older checkout. The builder applies regional meanings after deriving other words. Explicit opposites from the explanatory dictionary are recorded with bilingual sense notes in `scripts/content/print-definitions/antonyms.json`.

## November 24 dictionary reconciliation

The combined dictionary builds on the published atlas at `8d53cf8` and the dictionary work in PR #1 through `efec71c`. That PR's last 765 definitions are in meanings batch 71. Earlier PR batches were renumbered where their filenames collided with production. Existing production meanings take precedence where both branches supplied an uncited interpretation. The owner's batch 98 still loads last.

Paraphrases batch 65 adds page-checked expressions and their sense links. Some appear inside longer dictionary entries. The stored citation points to the page where the expression is defined. For example, *başına qalmaq* is on volume 1, page 236, several pages into the entry for *baş*.

Run `python3 scripts/audit_definition_coverage.py` for the current counts. Add `--csv review.csv` to list missing definitions, formation-only explanations, and meanings flagged for review. The older progress figures below describe earlier builds.

## November authoring history

Progress (22–23 Nov 2026): the authoring queue is empty. Authored batches 00–61 cover every spelling that no print dictionary covers (defined, or skipped as uncertain); `scripts/autopilot.sh queue` now prints "next 0". Headwords without a definition: 9367 → 4706 (most of the rest were skipped as uncertain or derive from such words). Without a connection: 9425 → 5816. Live at `e60d8c8` (later commits are on the branch). Rules added in `scripts/build_print_definitions.py`, each applied only where the older steps found nothing: relational definitions ("Əlkimyaya aid", "Estoniyadan olan", "Matrisası olmayan", "Piylənmə müalicəsinə aid"), izafet heads behind homonyms (rüşeym qatı → qat), plural class words, synonyms after a semicolon, Musayev «bax X» references (labelled entries only), leading explanatory «b a x X» references, also sense-specific ones (single-entry words only), links from definitions the atlas already had (`original_definition_links`, citing the definition's own source; the model export carries `refs`, `review` and reviewer-rejected `blocked` pairs), plant names in -otu/-ağacı, quantity words with -lıq, doubled converbs and passives of t-stem verbs (tərpədə-tərpədə, turşudulmaq), doubled adjectives, -ca after ordinary adjectives (bozca), izafet heads listed as adjectives (pul vahidi → vahid), lexicalised inflected forms of function words, adverbs and adjectives (`inflected_forms`: tərəfindən → tərəf, nədən → nə), and fixes for wrong compound splits (yar + arlanmaq, din + sizcə, yaş + anılmaq). Only words of two or more syllables voice a final q/k (`unvoiced`, `possessive_stem`: payı is pay, dağı is dağ). A spot check of 738 `"conf": "low"` paraphrases against the print evidence (`.cache/evidence`, built by `python3 scripts/build_paraphrase_batches.py .cache/print/izahli.sqlite .cache/print/musayev.sqlite --out .cache/evidence`) found no clear errors, and a sample of 80 AI-written definitions one doubtful entry. To try a new link rule, dry-run the Builder (as `main()` does) and compare its edges with `dist/print-definitions.js` before rebuilding; skip-entries in authored batches can be replaced in place by a definition when a word turns out to be clear. Write each batch in two halves, check them against `.cache/print/queue.txt` (every queued word exactly once), and delete the halves only after the merged file is written (`python3 merge.py && rm …`).

**Meanings (23 Nov 2026).** The owner asked that definitions say what a word *means*, not only how it is built ("«istək» və «arzulu» sözlərindən düzələn qoşa söz" is not a definition). `scripts/content/print-definitions/meanings/batch-NN.json` holds AI-written meanings `{"az", "en", "pos"}` (optional `"src": "izahli|musayev|both"` when print evidence was used, `"parts": false` when the rule split is wrong or a part is shown in an unrelated sense: *transport* ≠ trans + port, *qaz-turbin* is gas not goose); `{"skip": reason}` when unsure. `Builder.meanings()` replaces a formation-only rule definition (`FORMATION_ONLY`: paired/compound/phrase/prefix/-lıq formations) and keeps it as `formation`, shown in the meaning sheet as a *quruluş* note; `"parts": false` words are never split (`unsplit`) and get their meaning before the rules run (`meanings(early=True)`), so derivatives still build on them. Method label `meaning`, needs review. `scripts/autopilot.sh meaning-queue N` lists the next words (frequent first, then paired, compound, phrase, -lıq, prefix). Batches 01–65 are in (slices of 200 written by parallel agents from a shared guide; batch = slice + 6), plus the owner’s own batch (kept as batch-98 so it loads last): 10,179 meanings. The first pass over the queue is complete; what remains are words skipped as uncertain (rare plant and animal names, -lıq words with several possible senses, rule-made prefix words), which `meaning-queue` still lists. Running many agents at once exhausts the 5-hour usage limit within about half an hour; about eight per window is sustainable. Selections now rest on the selection's own bubbles (`galaxy-view.js`; background words whose map spots sit closer than their circles used to jiggle until the cut-off, now 4.2 s), which made `camera-selection`, `selection-sizing` and `whole-word-page` layout-independent.

## November 2026 improvement round

The owner approved five improvements; they were published to `soz-toxumasi` at `744d79e` (22 Nov 2026) and the owner enabled Web Analytics. Later work continues on branch `claude/tender-davinci-qpimp0`; each merge into `soz-toxumasi` needs the owner's approval. After publishing: two-stage loading (`soz-text.json`, see README). README section "Fast loading, word forms, frequency and word origins" documents them and the rebuild order.

1. **Fast loading.** `scripts/build_runtime.cjs` runs `createModel` at build time and writes `dist/soz-core.json`, `dist/details/N.json` and `dist/forms-archive.json`; `restoreModel` in `dist/model.js` rebuilds the model API and the build fails unless it matches `createModel`. The 17 layer files stay in `dist/` as build inputs and for the data tests (`tests/layers.cjs` lists them); the page and the offline package no longer load them. `vercel.json` caches the data files and every script and stylesheet except `sw.js` for a year (the page requests them with content-hash `?v=` keys); it also sets `X-Content-Type-Options: nosniff`.
2. **Inflected forms in search**: `dist/morphology.js`, tested by `tests/morphology.cjs`.
3. **Frequency and levels**: `scripts/count_corpus_words.py` + `scripts/build_frequency.cjs` → `scripts/content/frequency/headword-frequency.tsv` (committed; corpora are not). Run `build_runtime.cjs` after changing the TSV.
4. **Word origins and homonyms**: `scripts/build_etymology.py` → `scripts/content/etymology/` (committed; the Kaikki file is not).
5. **Vercel Web Analytics**: loaded by `app.js` on the deployed site. The owner still has to enable Web Analytics in the Vercel project (Analytics tab); the API used here cannot switch it on.

6. **Noun tables** (owner-approved next round): case/possessive tables in the meaning sheet; `scripts/build_noun_stems.cjs counts.tsv` → `scripts/content/nouns/stems.json` (committed), read by `build_runtime.cjs`. Without the corpus counts, `build_noun_stems.cjs --extend` (run by `autopilot.sh rebuild`) keeps every decision and adds ones for newly defined nouns from the archive and rules.

After any change in `dist/`, run `python3 scripts/version_assets.py && python3 scripts/build_offline.py`. `scripts/run_tests.sh` runs the tests three at a time (installs linkedom into `.cache/` on first use). An hourly scheduled check-in (minute 41) resumed this work in the owner's Claude session while it was in progress.

## November scope

Every headword should have a correct, cited definition (Azerbaijani + English) and real connections. The atlas has 90,849 headwords: 22,207 dictionary entries plus 68,642 spellings from the 2021 orthography dictionary, which lists spellings only. `dist/print-definitions.js` fills definitions and links for headwords that had none, using five labelled methods (paraphrase, derivation note, cross-reference, rule, and AI-written `authored` definitions for words no print source covers). Current counts are in `dist/print-definitions-attribution.json` → `summary`.

## November backlog

All 64 paraphrase batches (`batch-00` … `batch-63`) are written, and none shares five consecutive words with its print entry. This work is on branch `claude/wonderful-davinci-g526vf` and has not been merged into `soz-toxumasi`. To confirm that no batch is missing:

    python3 -c "import os;have={f[6:8] for f in os.listdir('scripts/content/print-definitions/paraphrases') if f.endswith('.json') and 'part' not in f};print('missing:',[f'{i:02d}' for i in range(64) if f'{i:02d}' not in have])"

A `batch-NN.partK.json` file is a half-finished batch: keep it, write the remaining words, merge into `batch-NN.json`, delete the parts. Rebuild and test after any change to a batch (see "Rebuild" below).

Possible next steps:

1. Review the paraphrases marked `"conf": "low"` (shown in the app as *yoxlanılmalıdır / needs review*).
2. Keep writing AI-written definitions for spellings that no print source covers (about 13,800 remain, mostly international loanwords). They go in `scripts/content/print-definitions/authored/batch-NN.json` (`batch-00` … `batch-18` are done) with the same entry format as paraphrases but no `src`: `{"word": {"az": "...", "en": "...", "pos": "noun"}}`, or `{"skip": "reason"}` when unsure. The builder refuses a word that either print dictionary covers, cites only the orthography page, and the app always marks these *yoxlanılmalıdır / needs review*. `python3 scripts/list_authoring_queue.py model.json izahli.sqlite musayev.sqlite 250` prints the next words, most useful first: a base word lets the suffix rules define its derivatives, so those come first.
3. Links: a word that has a paraphrase gets its suffix or compound link only when the paraphrase (or its print entry) names the base word, bare or inflected. A word that is itself another headword (*yerin*, *ətrafında*) does not count as an inflected form. So a paraphrase that could link should name its base word (*Nəm yerlərdə bitən zəhərli baldırğan növü.*). About 100 paraphrased words remain isolated; most have a base of a word class the suffix rules skip.

4. **Picture quiz**: a separate page (`#sekil`) with 715 line drawings (539 OpenMoji, 176 drawn for SÖZ). Pictures must stay off the word map. `scripts/content/pictures/PLAN.md` lists what is built, the house style, and the next words to draw; README "Picture quiz" has the rebuild steps.

## How to write a paraphrase batch

1. Get the source PDFs (public, cited throughout the data):
   - Explanatory dictionary, four volumes: `https://www.urmu.eu/Azerbaycan_dilinin_izahli_lugeti_1.pdf` … `_4.pdf`
   - Musayev Azerbaijani–English: `https://urmu.eu/Azerbaycanca_Ingilisce_luget.pdf`
2. Build the local caches (needs `pdftotext` from poppler):

       python3 scripts/extract_print_dictionaries.py --explanatory v1.pdf v2.pdf v3.pdf v4.pdf --explanatory-db izahli.sqlite --bilingual musayev.pdf --bilingual-db musayev.sqlite

3. Write the evidence batches (they contain print excerpts; keep them out of git):

       python3 scripts/build_paraphrase_batches.py izahli.sqlite musayev.sqlite --out /tmp/soz-evidence

4. For each missing `NN`, follow `scripts/content/print-definitions/BRIEF.md` exactly: read `/tmp/soz-evidence/batch-NN.jsonl`, write `scripts/content/print-definitions/paraphrases/batch-NN.json` with every word as a key, and run the validation command in the brief.

Rules that matter: write new wording, never copy the print definitions (the build rejects any paraphrase sharing six consecutive words with its print entry, and the brief asks for no five-word reuse); name the base word where the word is a transparent derivation or compound, so it can be linked; one sentence of Azerbaijani ending with a period plus a short lowercase English gloss; use `{"skip": "reason"}` rather than guessing.

## Rebuild

    node scripts/export_print_definition_model.cjs model.json --without-print
    python3 scripts/build_print_definitions.py model.json izahli.sqlite musayev.sqlite
    python3 scripts/write_print_definitions_readme.py
    node tests/print-definitions-data.cjs
    python3 scripts/version_assets.py
    python3 scripts/build_offline.py
    node tests/offline.cjs

`version_assets.py` refreshes the `?v=` cache keys in `dist/index.html`; `build_offline.py` regenerates `dist/sw.js` and `dist/offline-package.json`. Run both whenever any file in `dist/` changes, or offline installs break.

</details>
