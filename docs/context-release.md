# Sözlər · Search and everyday meanings

This preview starts from production revision `c9dd0d8d1`. No progress keys, storage format, sync endpoint or universe coordinates changed. A preview is a separate browser origin with its own local storage.

## Try it

* Type **kitbalari** in Kainat. Open **kitab** via the suggested form **kitabları**. Correctly typed words still take priority.
* In Tərcümə, open **İfadəni araşdır** after typing **Orda kim var?** and compare it with **Qızıl Orda**. The first is a location. The second is a historical name.
* Try **Mewqe gelir?**, **Aylıq gəlirim artıb.** and **Mənə elə gəlir ki, sabah məşqə gəlir.** The first asks about coming to practice, the second is about income and the third expresses an opinion.
* Try **O, bazar günü bazara gedir.** Compare the day with the destination. Then try **Səninlə fəxr edirəm.** and **Were you proud of me?**
* In İfadə kitabı, filter by what you want to say. Read the first turn, make up a reply, then open **Sən nə deyərdin?** to compare. A possible reply is one example among many.

## Editorial scope

The 55 examples in `scripts/content/verification/context-readings.tsv` cover 21 headwords. Nineteen were flagged among the first 1,000 headwords at the baseline. The other two are **gəlir** and **fəxr etmək**. The display uses stable sense keys within a headword. Existing progress remains attached to the original word. The TSV records each proposed reading and example. They still require bilingual review. Check the historical readings of **adına** separately before restoring any older calendar gloss to the current learning card.

The case panel now contains 50 more example pairs across 41 frequent verbs. The first 100 ranked verbs all have at least one pair. Pattern evidence varies by verb. Review each example for idiom, case, meaning and agreement before treating it as a reference.

Phrase cards have 62 more usage notes and register labels. There are 92 new possible replies and 12 new intention filters. A card may match several filters. The teaching examples and replies add no hits to the original source counts.

## Check the next release

Run these checks from the repository root. For the dictionary comparison choose the last production commit, or let the command use the fetched production branch. It checks stable IDs, spellings and typed endpoint pairs. A planned removal or rename needs a separate migration review.

```sh
node scripts/check_dictionary_release.cjs c9dd0d8d1
python3 scripts/audit_definition_coverage.py --require-ranked
bash scripts/run_tests.sh tests/search-quality.cjs tests/search-misspelled.cjs tests/typed-azerbaijani.cjs tests/context-learning.cjs tests/usage-filters-and-phrases.cjs tests/chat-spellings.cjs tests/translation-everyday.cjs tests/personal-save.cjs tests/library-backup.cjs tests/progress-keeper.cjs tests/world-shapes.cjs tests/sentence-games.cjs tests/offline-update.cjs
```

The generated search development set contains 20 queries in each of five groups and 500 exact controls. It measures dictionary retrieval. A separate, unseen sentence set and bilingual judges are needed for a translation comparison.
