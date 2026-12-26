# Words in use

Try **çay** in Kainat, expand the card and open **İşlənməsi və məşq**. The tea can be brewed (*çay dəmləmək*) or poured (*çay süzmək*). The latter leads to two case questions, a sentence and the tea conversation. The same links appear inside the three-dot menu on a vocabulary card.

Try typing *Fikrini deyissen, mene evvelceden xeber ver.* into Tərcümə. The spelling suggestion supplies *Fikrini dəyişsən, mənə əvvəlcədən xəbər ver.* Open **İfadəni araşdır** to practice the line or look up *xəbər vermək*, *fikir* and *dəyişmək*. The normal five-sentence round keeps its own draft while the page is open.

## Editorial record

The [expression table](../scripts/content/verification/verb-uses.tsv) adds 36 headwords and revisits four. Seven additional readings keep different uses distinct, including a promise and giving a speaker the floor. Each row includes a source location, original bilingual explanation and example, and the relevant complement where present. A complement in an example can be optional. The [33 explicit connections](../scripts/content/verification/verb-links.tsv) have short explanations. The remaining new connections come from components and the existing word-family rules. A shared component alone never establishes synonymy.

- The 2006 bilingual school dictionary supplies 33 sense references. The Azerbaijani explanatory dictionary supplies eight. Six modern uses are supported by examples in published Azerbaijani news text. The source keys point to [the source registry](../scripts/content/verification/ranked-sources.json) and [print comparison records](../scripts/content/verification/print-source-summary.json).
- The teaching sentences and English glosses are editorial. Treat a news example as evidence for the construction in context. It cannot establish a CEFR grade or frequency rank on its own.
- The 242 additional links between game activities and vocabulary were selected from the sentences and dialogues. The translator recognizes the whole sentence, its accepted tile orders, or a conversation opener. It does not learn the distractors as translations. Two informal texting prompts keep their original in-game spelling and have a standard rendering in the translator.

## Verification

The compiler retains the existing dictionary IDs. Use the additive map build when introducing a headword. Run the release comparison against the production revision before handing off a preview. The case table, search and translation data are rebuilt through the asset versioner. The tests cover the real dictionary, both translation directions, focused game routes, saved draft isolation, and word-family filters.

```sh
python3 -B scripts/build_verification.py
node --max-old-space-size=8192 scripts/build_runtime.cjs
node scripts/build_galaxy.cjs --extend-only
node scripts/check_dictionary_release.cjs origin/soz-toxumasi
python3 -B scripts/audit_definition_coverage.py --require-ranked --update-report
python3 -B scripts/version_assets.py
python3 -B scripts/build_offline.py
bash scripts/run_tests.sh tests/{lesson-links,case-practice,study-games,sentence-games,usage-translation,frequent-verb-readings,verb-card-links,relationship-interactions,offline,offline-update}.cjs
```
