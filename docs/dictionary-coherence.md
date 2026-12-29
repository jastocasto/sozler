# Sözlər · Improving the existing site

The owner’s current priority is quality across existing tools. No new games are planned. Improve the words, language and interactions already in use. Reuse the existing search box, word card, translator, reader, study views and games.

## Current work · 29 December 2026

[Study continuity](study-continuity.md) covers the review branch based on production `34d766a717`. All 10,000 most frequent entries have bilingual definitions and connections. [The ranked review](ranked-review.md) resolved the 1,668 original primary flags with 1,557 comparisons and 111 grammatical interpretations. Alternative senses and original examples remain separate review work. The [frequent verb pass](frequent-verbs.md) reached 250 verbs.

The translator review on `codex/translation-quality` connects the same readings in Tərcümə and the book reader. [Connected statements and measurements](../scripts/spoken-translation.md#connected-statements-and-measurements) covers who lent money, who repaid it, how a match changed and which units a number uses. [Completed actions and embedded questions](../scripts/spoken-translation.md#completed-actions-and-embedded-questions) reuses the study conjugations, names, roles and case endings for earlier events. [Printed pages and numbered events](../scripts/spoken-translation.md#printed-pages-abbreviations-and-numbered-events) joins line breaks from print using the dictionary and reuses the clock lesson for ordinal numbers. [Participant roles and timing](../scripts/spoken-translation.md#who-helped-whom-and-when) uses the same case and conjugation tables to distinguish the speaker, listener and recipient when people correct one another or repeat a message. [Promises, messages and replies](../scripts/spoken-translation.md#promises-messages-and-replies) uses the action someone announced to translate a short follow-up like *but she didn't*. A sent item helps distinguish receiving from buying. [The latest comparison](../scripts/spoken-translation.md#validation-of-promises-and-messages) keeps the fixed benchmark separate from authored checks. The next priority is preserving who does what early in a long sentence, especially across a change of speaker. The current branch and approval status are in [the handoff](../HANDOFF.md).

## Earlier work at 83fb82b612

The earlier preview built on `83fb82b612` continued the dictionary and teaching work from `70c81767cb`. It left the storage format, sync endpoint, credentials, private-save logic and vocabulary scheduling unchanged. Browser storage is separate on each preview address.

The first audit listed 127 flagged entries through rank 3,000. The first pass covered 19, the second 54 and this pass the final 54. These are editorial decisions. A draft or hold still requires independent verification.

- [Batch decisions](../scripts/content/verification/usage-review-3.tsv) record all 54 words from **vəssalam** to **üsyançı**. Each line identifies the prior record type and what to verify. Spelling references attest spelling only. Source labels relate to the earlier entry. They do not endorse the new example.
- [Learning examples](../scripts/content/verification/context-readings.tsv) add 85 original bilingual readings for 50 entries. **bun**, **cek**, **fiber** and **osman** retain the prior wording while awaiting evidence. The four earlier holds are **san**, **sir**, **açı** and **bürünc**. For **qulluqçu** the old lamp gloss stays in the source record pending independent evidence.
- [Connections](../scripts/content/verification/ranked-connections.tsv) add explicit explanations for 22 pairs, including existing relationships. **gedəcək** links to **getmək**. **qaçırmaq** and **avtobus** have a usage connection. They are neither synonyms nor related by derivation.
- Search and Tərcümə now share complete examples and a small set of rules for verb meanings that depend on the object. The current card can lead with the matching sense. Returning to the plain headword brings back its default order. Private definitions take priority on the card. A lookup cannot rate a word.

## What to try

| Input | What to check |
| --- | --- |
| axle | **ox** opens with the mechanical meaning and its example. The arrow and axis readings are available below. |
| axis | **axış** remains the first keyboard match. **ox** appears beside it in the results with the mathematical sense. |
| Dünən son avtobusu qaçırdım. | The sentence describes missing the last bus yesterday. Compare with **Bu fürsəti qaçırma!** |
| I miss you. | Look for **darıxmaq**. The reading changes with the person or object. |
| Xemiri yaydiq. | The spelling suggestion restores **Xəmiri yaydıq.** The English sentence describes rolling out dough. Compare **Xəbəri yaydıq.** |
| Gedəcək yerim yoxdur. | The whole expression means “I have nowhere to go.” Compare the finite future in **O, sabah Bakıya gedəcək.** |
| Sabah boş ola bilərəm. | A person talking about tomorrow's schedule might be free. A box can be empty. Keep the time and subject when checking this distinction. |
| Sənəd bu gün göndərilməyə bilər. | The document might not be sent today. Change the ending to **göndərilə bilməz** for inability, or **göndərilməməlidir** for a prohibition or warning. |
| Mənə göndərdiyin sənədi yenidən göndərə bilərsən? Açılmır. | The sender is asked to resend the same document. The second sentence explains that it won't open. |

These checks cover supported phrases, participant changes, questions, negation and time expressions. An unsupported phrase continues through the existing translator. The examples are development cases. They do not measure performance on unseen text.

## Priorities from here

1. **Keep progress intact every time.** Start at current production and compare pending previews. Run the stable word ID and connection check, the saved-data fixture, offline upgrade, backup, private save and recovery tests. Preserve personal edits, bookmarks, reading place and study records. Use a private preview for review. Publish only after explicit approval.
2. **Verify the next frequency band.** Review the 44 missing bilingual entries through rank 11,000 before moving lower. Look up the intended reading in context and sample related forms after rebuilding. Track uncertain secondary senses and get independent review of teaching examples.
3. **Connect searches to the right reading.** Extend the 48 phone spelling tests to reading passages and vocabulary. Preserve exact matches and filters. Check ambiguous names, place types and the four simulated deletions below before changing ranks.
4. **Protect translation quality.** Preserve the 964 reserved passages per direction and the original 48 sample IDs. Retain tests for negation, intent, travel, dates, names, sports and long messages. The [request and loan checks](../scripts/spoken-translation.md#requests-reported-instructions-and-loans) cover who asks, acts, lends or borrows. Check [negation and shared objects](../scripts/spoken-translation.md#negation-availability-and-shared-objects) in both directions with unfamiliar combinations of people and actions. Measure how many ordinary development passages a change reaches. Any wider comparative claim needs unseen material and independent bilingual judgments.
5. **Deepen existing lessons.** Check that the 250 frequent verb examples agree with the book, cards and phrases. Prioritize common verbs without contextual examples and unresolved case questions. Use evidence for any new level or popularity claim.
6. **Keep the interface dependable.** On each pass check phone widths, light and dark modes, return navigation, keyboard use, scrolling, card positions and touch controls. Monitor offline size and avoid redundant deployments. Correct recurring failure patterns before broadening scope.

## Search checks and next cases

The local benchmark in `tests/search-quality.cjs` recovered 96 of 100 simulated spellings in first place and all 100 in the top three. All 500 sampled exact headwords stayed first. These are dictionary search results, with a separate test for the Kainat menu. Check the four ambiguous deletions with additional examples before changing ranking.

| Typed | Intended in this test | Current first suggestion |
| --- | --- | --- |
| kolamaq | korlamaq | kollamaq |
| madat | mandat | manat |
| hoizontal | horizontal | üfüqi |
| tolamaq | toplamaq | otlamaq |

The expected word comes from the test generator. The first result is sometimes a valid interpretation, especially for an English query like *hoizontal*. Keep a useful alternative available and avoid silently correcting the user’s text.

On phones, a compact card leaves the selected word visible. Check a long entry such as **yaymaq** at 360 × 780. In both compact and expanded states the card must clear the search controls, keep all five ratings accessible and leave the return link visible. After returning to Tərcümə, reopening Kainat separately should clear the old return link.

## Checks for the earlier preview

```sh
node scripts/check_dictionary_release.cjs 83fb82b612
python3 -B scripts/audit_definition_coverage.py --require-ranked
python3 -B scripts/version_assets.py && python3 -B scripts/build_offline.py
bash scripts/run_tests.sh tests/{context-search,context-learning,translation-readings,usage-translation,translation-everyday,search-quality,search-misspelled,word-edits,library-backup,personal-save,progress-keeper,study-model,offline,offline-update}.cjs
```

The sample in `tests/fixtures/dictionary-upgrade.json` comes from the production study model at the baseline revision using invented records for four ratings, one practice answer, a reading position, bookmarks, a sample page and an edited gloss. No owner records or credentials are part of the fixture. The test opens a new model with those records, changes the visible meaning and checks that the old records still match.
