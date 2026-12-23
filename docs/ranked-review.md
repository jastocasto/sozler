# Reviewing the first 10,000 words

The [review ledger](../scripts/content/verification/ranked-audit.tsv) records the 1,668 open flags at revision `1a0daad189`. The four rows without a rank are supporting entries for spelling and meaning comparisons. The [references](../scripts/content/verification/ranked-sources.json) include page numbers, source lines, and several specialist dictionaries. The two volumes of the classical dictionary and the bilingual school dictionary use legacy font encodings. The line links point to the original files. For the zipped text collection, open `others.txt` at the indicated line.

| Decision | Original flags | How to read it |
| --- | ---: | --- |
| compare | 1,146 | Compared the primary meaning with a dictionary, specialist reference or usage in context. |
| form | 98 | Editorial interpretation of a form with evidence for its base and grammar. |
| draft | 61 | New teaching wording with a review flag, including provisional readings. |
| hold | 43 | Evidence does not settle the intended sense or register. |
| check-form | 8 | A possible base needs further checking. |
| research | 312 | Seek a direct source for the meaning. |

The last four groups total 424. Of those, three are in the first 3,000. The review decision is tied to the earlier Azerbaijani and English text. A change to the original pair invalidates the decision. A spelling entry only supports the existence of a spelling. An example of use can support one reading without establishing the origin or usage frequency of a word. The 117 bilingual examples in the ranked usage table are teaching material. They have not undergone independent bilingual review.

## What changed since `3c5d3f092`

The review now includes 178 more comparisons, 32 more teaching senses, 85 more phrase pairs and 19 new links between words. The new sources include Azerbaijani news, encyclopedic sentences, and legal and trade texts. The source index links to fixed revisions on GitHub. The [sources by meaning](../scripts/content/verification/ranked-sense-sources.tsv) track which readings the evidence supports. When checking the examples below, select the matching sense on the Kainat card.

- **Liqa** usually means a sports league in the news. The classical dictionary also records “face.”
- **Tablet** occurs in both medical and computing contexts. **Planşet** makes the device meaning clear.
- Azerbaijani **file** is a fillet. For the English computer term “file,” the Azerbaijani word is **fayl**.
- Before a quantity, **haradasa** can mean “about.” In a location phrase it can mean “somewhere.”

## The original seven questions

| Word | Decision and evidence |
| --- | --- |
| sir | Classical **tox, doymuş**, or “sated.” Compare **sirr** for “secret.” See the 2005 classical dictionary, volume II, under both spellings. |
| açı | Turkish “angle,” normally **bucaq** in Azerbaijani. Compare **acı** for “bitter” or “spicy.” See TDK and Apertium Turkish–Azerbaijani. |
| bürünc | The 2006 school dictionary gives **bürünc** and **latun** for brass, and **tunc** for bronze. In sport **bürünc medal** means “bronze medal.” Context determines the appropriate English term. |
| fiber | In telecommunications, **optik lif** or “optical fiber.” For generic fiber, look up **lif**. See the 2017 IT terminology dictionary. |
| cek | The Jek community and **Cek** village in Quba. See the 2007 encyclopedic dictionary of place names. |
| osman | A freshwater fish name. Capitalized **Osman** also works as a personal name. Compare the orthography dictionary, fish names list and historical text. |
| bun | Provisional “distress, grief.” The spelling is listed. A study of *Dədə Qorqud* attests **bunlu** and the Turkish dictionary gives the sense of **bun** in Turkish. Direct evidence for the independent Azerbaijani noun is still needed. Exclude split words such as *bun lar* in OCR text. |

## Check the same meaning in both tools

Use the [teaching examples](../scripts/content/verification/ranked-usage.tsv) and [directional phrases](../scripts/content/verification/ranked-phrases.tsv) to reproduce a lookup. The search menu can suggest a correction without changing the input. Only a supported whole construction can use the new phrase corrections in translation. The stricter matcher rejects uncertain alternatives, added clauses and mismatching questions. An exact headword, a personal definition and active filters retain precedence.

| Typed | Expected |
| --- | --- |
| əhvalı kolamaq | **korlamaq**, to spoil the mood |
| həyəti kolamaq | **kollamaq**, to fence the yard with brushwood |
| madat almaq | **mandat almaq**, to receive a mandate |
| imza tolamaq | **imza toplamaq**, to collect signatures |
| hoizontal xətt / hoizontal line | **horizontal xətt** in Azerbaijani input, **üfüqi xətt** from English |
| Saatin eqerbi dayandi. | **Saatın əqrəbi dayandı.** The clock hand stopped. |
| Komandamiz burunc medal qaznadi. | **Komandamız bürünc medal qazandı.** Our team won a bronze medal. |
| Dunen son avotbusu qachirmadiq. | **Dünən son avtobusu qaçırmadıq.** We did not miss the last bus yesterday. |
| toyuq fliesi | **toyuq filesi**, chicken fillet |
| ucus trenjaoru | **uçuş trenajoru**, flight simulator |
| Videonu sildim. / Masanı sildim. | I deleted the video. / I wiped the table. |

## Repeat the checks

```sh
python3 -B scripts/build_verification.py
node --max-old-space-size=8192 scripts/build_runtime.cjs
node scripts/check_dictionary_release.cjs 3c5d3f092
node scripts/check_dictionary_release.cjs origin/soz-toxumasi
python3 -B scripts/audit_definition_coverage.py --require-ranked --update-report --csv /tmp/soz-review.csv
python3 -B scripts/version_assets.py && python3 -B scripts/build_offline.py
python3 -B tests/ranked-coverage.py
bash scripts/run_tests.sh tests/{context-repairs,ranked-readings,ranked-review,search-quality,search-misspelled,context-search,context-learning,usage-translation,translation-readings,word-edits,progress-keeper,personal-save,library-backup,offline,offline-update}.cjs
```

The three remaining high-priority questions need direct evidence for **şi** as cabbage soup, **bun** as a standalone Azerbaijani noun, and **qaçırmaq** for missing public transport. The references for **şi qozu** (shea nut), **Şi Cinpin** (Xi Jinping) and hijacking or smuggling with **qaçırmaq** establish other meanings. A passing translation test confirms how the app behaves. It cannot establish usage independently.
