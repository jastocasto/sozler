# Sözlər · Improving the existing site

The owner’s current priority is quality across existing tools. No new games are planned. Improve the words, language and interactions already in use. Reuse the existing search box, word card, translator, reader, study views and games.

## Current work

The production baseline is `83fb82b612`. This preview continues the dictionary and teaching work from `70c81767cb` and adds no games. It leaves the storage format, sync endpoint, credentials, private-save logic and vocabulary scheduling unchanged. Browser storage is separate on each preview address.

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

These checks cover supported phrases, participant changes, questions, negation and time expressions. An unsupported phrase continues through the existing translator. The examples are development cases. They do not measure performance on unseen text.

## Priorities from here

1. **Keep progress intact every time.** Start at current production and compare pending previews. Run the stable word ID and connection check, the saved-data fixture, offline upgrade, backup, private save and recovery tests. Preserve personal edits, bookmarks, reading place and study records. Use a private preview for review. Publish only after explicit approval.
2. **Finish meaning verification.** Resolve the eight holds with dated Azerbaijani references where possible. Review the highest-risk proposed readings first. Check meanings, examples, register and noun or verb patterns together. Keep corrections distinct from popularity evidence. For the remaining top 10,000, work in frequency order and review a random sample of apparently good entries for missed errors.
3. **Make searches reliable across screens.** Expand real spelling and inflection checks for phone keyboards. Compare the ranked suggestions with exact spellings, protect names and dictionary filters, and trace the selected sense through Kainat, Tərcümə, reading and vocabulary study. Preserve the starting screen and text when returning.
4. **Improve complete translations.** Work through negative sentences, questions, combined clauses, natural messages and paragraphs in both directions. Check dates, pronouns, numbers, omissions and register separately. Use fresh bilingual judgments before reporting comparisons. Keep private examples out of published data and test with synthetic messages.
5. **Deepen existing study material.** Audit the first 100 verbs, then extend reliable case examples toward 250. Check that phrases, weekly grammar, the book, poetry, cards and existing games agree on meaning. Reassess levels and popularity only when the evidence supports them.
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

## Reproducible checks

```sh
node scripts/check_dictionary_release.cjs 83fb82b612
python3 -B scripts/audit_definition_coverage.py --require-ranked
python3 -B scripts/version_assets.py && python3 -B scripts/build_offline.py
bash scripts/run_tests.sh tests/{context-search,context-learning,translation-readings,usage-translation,translation-everyday,search-quality,search-misspelled,word-edits,library-backup,personal-save,progress-keeper,study-model,offline,offline-update}.cjs
```

The sample in `tests/fixtures/dictionary-upgrade.json` comes from the production study model at the baseline revision using invented records for four ratings, one practice answer, a reading position, bookmarks, a sample page and an edited gloss. No owner records or credentials are part of the fixture. The test opens a new model with those records, changes the visible meaning and checks that the old records still match.
