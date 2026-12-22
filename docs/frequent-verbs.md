# Sözlər · Verb endings in context

This pass builds on preview `2c8d9fed7`. The comparison with production `83fb82b612` includes the earlier greeting, software and call expressions as well. There are no changes to personal-save data, the study record format or existing word IDs. Each preview address has separate browser storage.

## Try the complete learning path

1. Enter **Seni fexr edirem.** on the Azerbaijani side of Tərcümə. Look for **Hal təklifi** and **Səninlə fəxr edirəm.** The original input remains editable. Under **İfadəni araşdır**, open **Cümləni dəyiş**. Keep the two people and change the verb to compare **sənə bənzəyirəm**, **səni dəstəkləyirəm**, **səndən fərqlənirəm** and **səninlə fəxr edirəm**.
2. Enter **Men de mewqe qatildim.** Under **İfadəni araşdır**, follow **Formanı seç · bu cümlə**. Type **məşqdə** to see another sentence in which it fits. **Məşqə qatılmaq** and **məşqdə iştirak etmək** both express participation.
3. Try **Məşqdə iştirak edə bilmədik.** or **Will you take part in the game tomorrow?** Compare **Sənə rast gəldim** and **Səninlə qarşılaşdım**. Check both directions and different subjects.
4. Search for **Oyunu udduq** and **Həbi uddum** in Kainat. The same headword leads with the relevant meaning for each object. Compare **Bu söz danışıqda çox işlənir** and **Dəri bu sexdə işlənir**. Open **Felin işlənməsi** and check the endings inside the examples.

## Evidence and scope

The [2006 explanatory dictionary](https://github.com/azerbaijan-mcp/azerbaijan-mcp/releases/tag/dict-data-1) provides the reference readings. Pages are recorded in [the dictionary supplement](../scripts/content/verification/usage-supplement.json) and [the example rows](../scripts/content/verb-cases/frequent-examples.tsv). The sentences and translations are original teaching material. References identify vocabulary or senses. They do not attribute these exact sentences to the dictionary. A blank page field means that a supporting passage was not identified. These examples contribute no usage counts or CEFR ratings.

- **Evlənmək** (II, 46) has a singular use. The old gloss restricted the verb to the plural. **Qatılmaq** (III, 75) distinguishes joining a group and being added to a mixture.
- **Udmaq** (IV, 397–398) distinguishes swallowing and winning. **Bitmək** (I, 325) and **tikilmək** (IV, 341) each have distinct entries on a single page.
- **Görülmək** (II, 265, with **görmək** on 263), **işlənmək** (II, 602), **istətmək** (II, 582), **quraşdırılmaq** (III, 213), **bənzəmək** (I, 279) and **qarşılaşmaq** (III, 68) have revised examples or wording. Independent review of the new English and Azerbaijani wording is still useful.

At the previous preview, 138 of the first 250 verbs in the study ranking had a full example in both languages. Of the remaining 112, 38 had only a printed Azerbaijani illustration and 74 had no example. The new 133 teaching pairs bring coverage to 250. There are 88 fill-in prompts and 1,428 distinct subject and object combinations including the existing embedded actions. The case hints include optional places, recipients and companions. One example does not exhaust a verb’s meanings or imply that every slot is required.

The preview marks endings by hand in the editorial TSV files. The builder removes brackets and records the exact letters to emphasize. This keeps the normal spelling available for search, selection and translation. Specific lesson links reuse existing item keys. Eight present-tense constructions have narrowly scoped pronoun suggestions in the translator. A supported subject and predicate must agree. The app does not use this rule to rewrite a standalone pronoun, a name, a question or an unfamiliar clause.

## Next review

Work through the seven open meaning questions in [the earlier review](dictionary-coherence.md) with dated evidence. The greeting pass resolved **san**. Keep spelling variants and lexical meanings separate for **sir / sirr** and **açı / acı**. Check **bürünc** against contemporary technical terminology, and **bun**, **fiber**, **osman**, **cek** against regional and specialist references. Then review flags from rank 3,001 in frequency order. For verbs, sample whether the most useful everyday reading appears first. Build a separate test of unseen mixed-clause messages and have bilingual readers check meaning, omissions and register before claiming a change in translation accuracy.

## Repeat the checks

Run the dictionary build steps in [greeting usage](greeting-usage.md) after changing definitions. For changes limited to the exercises and their examples, rebuild the browser assets and offline package.

```sh
python3 -B scripts/version_assets.py && python3 -B scripts/build_offline.py
node scripts/check_dictionary_release.cjs origin/soz-toxumasi
python3 -B scripts/audit_definition_coverage.py --require-ranked
bash scripts/run_tests.sh tests/{frequent-verb-readings,verb-card-links,case-practice,context-learning,study-games,usage-translation,verb-cases,personal-save,progress-keeper,library-backup,offline,offline-update}.cjs
```
