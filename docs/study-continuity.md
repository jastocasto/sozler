# Sözlər · Learning across screens

29 December 2026 · Private review on `codex/study-continuity`, based on `34d766a717` from `soz-toxumasi`.

## Why this came first

The live course offered 50 lessons and 332 exercises, yet only 132 of 240 lesson rows had a resolvable dictionary or phrase anchor. Looking up an answer could lose the feedback or the rest of a retry queue. That made routine lookups costly. All 240 rows now lead to a relevant resource. The 32 foundation lessons can show individual terms after an answer. The 18 later lessons retain contextual links.

## Try the actual flows

- Open `/#study/path/drinks`. Try *çay* for “water”. Read the correction, open *su* in Kainat and use **Dərsə qayıt**. The same feedback is still there. Continue and refresh in the same tab. Finish the retry and check the score. A full seven answers gives 14 XP. A dictionary visit gives none.
- On **See how it’s built**, tap part of a sentence and return. A match exercise offers **Explore the words**. In `/#study/path/greet`, *Hələlik!* opens “bye for now”. In `/#study/path/travel`, *Bakıya* opens the place map. The back control appears when arriving from a lesson. Clock, phrasebook and long sentence links follow that rule.
- In Kainat try *evdeyem*, *nedir*, *haradasan*, *bakiya* and *goygol*. The last exposes separate town and lake cards. The query stays editable. An exact name still wins for *Adım* and *Atam*. A level filter suppresses places and out-of-band words.
- In Tərcümə try *Nənəm axşama qovurma bişirdi.* Compare the food with the process on the card. Try the reverse with “This is a way to confuse the opponent.” See [the new two-way checks](../tests/study-dictionary.cjs).

## Decisions and limits

**Lesson recovery.** The existing journal determines scores, the most recent lesson and due dates. Temporary `soz-path-run-v1:` checkpoints in session storage retain item IDs, retry order, assistance and an attempt signature. They expire when the Bakı day or relevant journal evidence changes. In-app returns preserve the last rendered exercise in memory. A reload resumes the pending queue. Free text stays in memory only. Closing a tab or disabling storage can discard temporary state. No changes to durable keys, scheduling, private save or account data.

**Lookup.** [27 course forms](../dist/study-foundations.js) share a small surface analysis with Kainat. For example, *gedirəm* shows *ged + ir + əm* and opens *getmək*. Fixed greetings stay together. Geographic lookups use the existing map and disambiguate place type only when needed. They do not create duplicate word IDs.

**Meaning.** [The source records](../scripts/content/verification/usage-supplement.json) cite the 2006 [Azərbaycan dilinin izahlı lüğəti](https://github.com/azerbaijan-mcp/azerbaijan-mcp/releases/tag/dict-data-1). The compressed dictionary used for comparison has SHA-256 `44515ffca32d7cefc9f659bbe1ecefa82dc6908f17b5d434daffd1f921162022`. Examples and link explanations are teaching material pending independent language review. No private queue item was marked accepted. The owner's laptop queue and private messages were outside this review.

| Entries | Volume and page | Decision |
| --- | --- | --- |
| çay, hələlik | I 453, II 357 | Tea first in the starter card. Retain river, leaves and plant. Keep temporal and farewell readings distinct. |
| çalışqan, çaşdırmaq, çaşdırma | I 441, 450, 450 | Add bilingual explanations, distinguish the action noun from the verb and show confusion, surprise and misleading someone. |
| fəlakətli, fikirli, iftar, iyirminci, kəklikotu | II 181, 195, 507, 615, 669 | Add missing Azerbaijani definitions with examples. |
| leylək, hacıleylək | III 249, II 318 | Explain the bird directly on both cards and label the joking description of a very tall person. |
| məcazi, pijama, püstə, qovurma, zirinc | III 313, 601, 630, 190, IV 680 | Add bilingual readings and keep separate food and figurative senses. |

The 17 entries above have 29 bilingual examples across their senses. Standalone *ay* and *can* examples now leave the family call-and-response readings intact. On-device lookup preserves the two common readings of *çay* and avoids a repeated stop after quoted speech. There is no external translation dependency or new comparative score.

**Eight connections.** The seven topic pairs are *qovurma / ət*, *püstə / ləpə*, *kəklikotu / çay*, *zirinc / meyvə*, *iftar / oruc*, *pijama / paltar* and *fəlakətli / daşqın*. *Məcazi / hərfi* is an opposition.

## Coverage and verification

| Measure | Production baseline | Review |
| --- | ---: | ---: |
| Headwords | 92,649 | 92,649 |
| Connections | 252,363 | 252,371 |
| Missing either language across Kainat | 7,138 | 7,124 |
| Missing either language at ranks 10,001–11,000 | 57 | 44 |
| Unlinked entries | 4,810 | 4,810 |
| Entries flagged for editorial review | 37,272 | 37,272 |
| Top 10,000 bilingual and connected | 10,000 | 10,000 |

No word IDs or positions moved in the release comparison. Coverage counts do not establish accuracy. The next 44 entries and secondary senses deserve manual source comparison. Recreate the queue in a temporary location with `python3 -B scripts/audit_definition_coverage.py --require-ranked --csv /tmp/soz-review.csv` and select rows with status `missing` in the stated band.

The local Kainat menu placed the expected word or place within three results for 48 course spellings. The separate search sample kept 500 exact matches first and recovered 96 of 100 simulated typos first, all 100 within three. The four ambiguous deletions remain in the [roadmap](dictionary-coherence.md). These are development tests.

Isolated Chromium touch checks covered 360 × 780 light and 390 × 844 dark, the wrong answer, reload, matching, typing, the final score, and returns from the dictionary, phrasebook and map. The browser tests used synthetic data and disabled external requests. Offline package and update tests run separately. Physical iPhone Safari, home-screen installation and a personal cloud restore still need device verification.

The 31 targeted test files below passed, as did the three ranked coverage tests. The runtime matched the source model on 387 search samples and both ends of all 252,371 connections. Offline package `73a0489c5dbee349` has 1,307 files and 196,539,642 bytes, up 111,489 bytes from production. Download, failure recovery and worker update checks passed. This was a focused regression run. The full repository suite remains outside this review.

## Reproduce

Run from this branch with project dependencies installed. The icon script uses ImageMagick and derives all missing platform sizes from the existing symbol. Run the runtime builder to completion before packaging.

```sh
npm ci
bash scripts/build_app_icons.sh
python3 -B scripts/build_verification.py
node --max-old-space-size=8192 scripts/build_runtime.cjs
python3 -B scripts/audit_definition_coverage.py --require-ranked --update-report
python3 -B scripts/version_assets.py
python3 -B scripts/build_offline.py
node scripts/check_dictionary_release.cjs 34d766a717
python3 -B tests/ranked-coverage.py
bash scripts/run_tests.sh tests/{study-path,study-path-search,study-dictionary,study-offline-audio,lesson-links,study-model,personal-study,study-time,az-map,app-icons,page-navigation,continuous-corners,atlas-guide}.cjs
bash scripts/run_tests.sh tests/{search-quality,search-misspelled,context-search,context-learning,context-repairs,ranked-review,translation-family,translation-readings,cinnamon-readings,greeting-readings,usage-translation,usage-filters-and-phrases}.cjs
bash scripts/run_tests.sh tests/{offline,offline-update,library-backup,personal-save,progress-keeper,word-edits}.cjs
```
