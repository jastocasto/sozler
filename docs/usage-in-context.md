# Sözlər · Word meanings and changing endings

This draft builds on production revision `83fb82b612`. It changes learning content and reuses the existing lesson journal. Vocabulary ratings, bookmarks, sync, word identities and world coordinates keep their existing formats. A private preview has its own local browser storage.

## Try it

* Open **Formanı seç → Cümləni dəyiş**. Keep **mən** and **sən**. Try **görmək**, **güvənmək**, **qorxmaq** and **fəxr etmək**. The highlighted forms are **səni**, **sənə**, **səndən** and **səninlə**. Then switch just the speaker to **biz** and watch the predicate.
* For **imkan vermək** and **icazə vermək**, choose who carries out the second action. Compare **onun danışmasına**, **sənin danışmana** and **onun gəlməsinə**. In **danış + ma + sı + na**, **ma** makes an action noun, **sı** marks the person acting and **na** marks the whole action as dative.
* Try **Özünü yoxla → Özün yaz**. The quiz holds the two people constant, changes the required form and prioritizes due mistakes. Selecting an option or typing a form already displayed in this exercise counts as supported practice. A fresh typed answer uses the recall channel. The exercise gives no vocabulary rating. The speaker control appears only when the browser supplies a local Azerbaijani voice.
* In **Tərcümə**, enter **Biz onun daniwmasina imkan veririk.** Open **İfadəni araşdır → Cümləni dəyiş**. Check the original subject, possessor, action and verb there. The command **Onun danışmasına imkan ver.** opens the corresponding present-tense exercise.
* Compare **Qalın palto** with **Evdə qalın.** Try **Biz acari tapdiq.** or **Çox sayda oyunçu gəldi.** Open the associated dictionary entry to see the alternative readings.

## Editorial record

The initial roadmap audit listed 108 flags between ranks 1,001 and 3,000. This pass covers the first 54 in ascending order, from **peşəkar** to **steroid**. The next 54 begin with **vəssalam** and end with **üsyançı**. The separate first batch covered 19 earlier flags.

* [Decision log](../scripts/content/verification/usage-review.tsv) lists all 54 items with their prior record type and a specific check. Inspect the prior meanings at revision `83fb82b612`. A spelling dictionary page attests spelling only. Imported glosses can be wrong, refer to a rare sense or come through another language.
* [Context readings](../scripts/content/verification/context-readings.tsv) adds 87 original bilingual drafts across 50 entries. They are pedagogical proposals awaiting independent review. They carry no new citation or observed frequency. The 16 rows added to [ranked connections](../scripts/content/verification/ranked-connections.tsv) explain links, including seven already in the graph. The release comparison found 92,573 stable identities and 251,183 relationships, up nine. All 10,000 ranked entries have bilingual text and a connection. The audit still flags 1,669 of these entries for review.
* **san**, **sir**, **açı** and **bürünc** retain their existing records. The first three need direct evidence to separate glosses, spelling variants and homographs. For **bürünc** retain the competing alloy readings until dated technical sources establish usage. No inferred spelling merges were made.
* The common readings of **sayda** and **tapdıq** now come before the fish and foundling senses. The office-holder gloss for **rəsm**, the minister gloss for **baxan** and the packhorse gloss for **peşəkar** are absent from the proposed learner readings. Their upstream records remain available for review.

## What the checks establish

The drill has 18 predicates, six subjects and seven compatible targets per subject. Two predicates support four embedded actions each. There are 1,008 distinct Azerbaijani sentences. Different Azerbaijani forms can converge on one English sentence. English “you” defaults to **sən** and a neutral “they” can also represent **o**. Learners can choose an alternative explicitly. This exercise covers specific affirmative readings and deliberately avoids reflexives.

The translation index uses complete clauses in either language. Letter substitution applies inside a matching construction. A longer input cannot match through its prefix. The ordinary translator still handles other text. The tests check internal consistency with conjugations and dictionary frames. Claims about fluency, learning gains or competing translators require separate human judgments and unseen examples.

To compare delayed recall, alternate matched verbs between cards and the exercise, then present both sets as fresh typed questions after the same delay. Score only first attempts without options shown. Keep the number of exposures and elapsed days with each result. No learner outcomes are claimed here.

## Release checks

```sh
node scripts/check_dictionary_release.cjs 83fb82b612
python3 -B scripts/audit_definition_coverage.py --require-ranked
python3 -B scripts/version_assets.py && python3 -B scripts/build_offline.py
bash scripts/run_tests.sh tests/{case-practice,usage-translation,context-learning,verb-cases,study-games,translation-everyday,search-quality,progress-keeper,personal-save,offline,offline-update}.cjs
```

If a regression appears after release, restore the previous deployment and keep the existing browser and private-save data intact.
