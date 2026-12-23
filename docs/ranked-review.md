# Reviewing the first 10,000 words

The [review ledger](../scripts/content/verification/ranked-audit.tsv) records the 1,668 open flags at revision `1a0daad189`. The four rows without a rank are supporting entries for spelling and meaning comparisons. The [references](../scripts/content/verification/ranked-sources.json) include page numbers, source lines, and several specialist dictionaries. The two volumes of the classical dictionary and the bilingual school dictionary use legacy font encodings. The line links point to the original files. For the zipped text collection, open `others.txt` at the indicated line.

| Decision | Original flags | How to read it |
| --- | ---: | --- |
| compare | 1,557 | Compared the primary meaning with a dictionary, specialist reference or usage in context. |
| form | 111 | Editorial interpretation of a form with evidence for its base and grammar. |
| draft | 0 | New teaching wording with a review flag, including provisional readings. |
| hold | 0 | Evidence does not settle the intended sense or register. |
| check-form | 0 | A possible base needs further checking. |
| research | 0 | Seek a direct source for the meaning. |

All 1,668 original flags have a decision for the primary meaning. The review decision is tied to the earlier Azerbaijani and English text. A change to the original pair invalidates the decision. A spelling entry only supports the existence of a spelling. An example of use can support one reading without establishing the origin or usage frequency of a word. The 155 bilingual examples in the ranked usage table are teaching material. They have not undergone independent bilingual review.

## Final 25 at `13a422187`

The last pass includes 24 source comparisons and one grammatical form, **şeyxi**. The audit covers the primary reading. Each source on a focused Kainat card belongs to that reading. Alternative teaching senses without their own references carry a separate review notice. An English equivalent or an example of a name in a news report alone cannot validate the technical senses of the same spelling.

- An Azerbaijani text uses **şi** for the Russian soup. Compare **şi yağı** for shea butter and **Şi Cinpin** for Xi Jinping. A wildlife list records **Qafqaz tetrası** as a grouse. **Neon tetra** names a fish.
- In the explanatory dictionary, volume IV, page 151, **söz-sov** covers gossip, disagreements and discontent. Compare **söz-sov yaymaq** and **aralarında söz-sov düşdü**. Keep the second element in its expression.
- **Bun** has a historical Turkic reading. A separate place-name analysis by Q. Kazımov connects **bun** with the start of a mountain pass. When the source language is English, **bun** in the food sense leads to **kökə**.
- Dictionary entries already cited by the print supplement provide the references for the geographical term **pad** and the Qazax dialect word **kaya**. The Azerbaijan Automobile Federation identifies the sporting use of **trial**. Search also recognizes **trial period** and **court trial** when the source is English.
- **Term** in English can denote a technical term, a period of office or a semester. English **public transport** translates as **ictimai nəqliyyat**. **Petroleum** translates as **neft**. **Nitron ştapel sapı** occurs in textile regulations. A historical **triba** can refer to a tribe.
- Distinguish **Porto şəhəri**, **Porto futbol klubu** and **porto şərabı**. A **metropol** can be a major city. The geographical and institutional readings of **Bolonya**, **Atlant**, **Report**, **Tramp**, **qrin kart**, **Premyer Liqa** and **Gibbs enerjisi** have their own examples or word combinations.
- **Supermen** can describe someone figuratively. **İbnə** is labelled as a highly offensive slur and excluded from automatic reverse translation. **İmperativ göstərişli** describes a binding rule. **Sufi şeyxi** contains a possessive suffix and has separate evidence from the religious school.

## Review of the 222 entries open at `84ae17fd7`

This pass compared another 185 primary readings against dictionaries or usage in context. Another 12 decisions concern grammatical forms. The last 25 were reviewed in the following pass. A supporting source for one reading does not approve other readings, a translation, a register label or a frequency estimate. The linked laws, software strings, articles and translations include material with differing levels of editorial review. For instance, the GTK translation shows what a desktop menu calls the Print command, not what a textile print means.

- **Başcı** occurs alongside standard **başçı** in one court decision. Compare lines 25 and 35. **Aile bascisi** and **ailə başcısı** lead to **ailə başçısı**, “head of the family.” The separate spelling entry remains accessible.
- **Neft bumu** is an oil boom. **Bum elədi** refers to a sound. Compare **qrin kart** (green card) with **qrin** in golf. **Şi yağı** is shea butter. Both **shiyagi** and **wiyagi** preserve enough spelling evidence to suggest it. **Siyagi** could be **siyağı** and is left alone by this rule.
- **Lük** and **lyuk** both appear in references to an access opening and to a car roof. Try **lyuk qapagi** (“manhole cover”) and **panoramlyuk** (“panoramic sunroof”). The entry keeps the legal examples for each usage separate.
- **Morqan** measures genetic map distance along a chromosome. The earlier definition incorrectly described a distance between chromosomes. **Forte** describes volume and **andante** describes tempo. These distinctions carry through to related words.
- **Kil** refers to a ship’s keel in the shipbuilding convention. **Lot** is a sounding lead in the instructions for measuring depth. The two readings are linked to **gəmi** and **dərinlik** respectively.
- **Çəkim** can mean “my weight” or express a proposal to take a photograph. Compare **Çəkim artıb** and **Şəkil çəkim?** The word card links to both **çəki** and **çəkmək**.
- **Fakturalı xətt** is a postpaid phone line. The line about mobile subscribers supports the billing sense. The fabric meaning needs separate evidence.
- **Küknar** is linked to the customs text that explicitly identifies *Picea*. A bilingual school dictionary gives “fir-tree,” so its English label should not be used to distinguish the two genera.
- **Özümlə su götürdüm**, **Özümüzlə su götürdük** and **Özünüzlə su gətirin** illustrate subject agreement. The underlying examples come from narrative text, travel writing and the Firefox interface. The practice sentences are original.
- Try **Ozumnen su goturecem.** for **Özümlə su götürəcəyəm.** The conversational ending and the reduced future tense can occur together. The dative **özümə** means “for myself” and stays distinct.
- An omitted hyphen in **ard arda beş gün** or **qeyri xetti tenlik** can be restored. Counted time expressions reuse the clock lesson's number words. The matcher checks number, unit and the complete phrase.

### Source limits and remaining questions

For some international terms, an Azerbaijani orthography entry establishes the headword, sometimes with a field or plural marker. The second reference checks the concept in another language. Examples include **dipol** (OpenStax), **lambert** (Pint), and **andante** (Da Capo). The encyclopedia excerpts for ethnic groups are secondary sources. A quoted court statement gives an example of usage, not a legal definition. No example or technical reference establishes everyday frequency.

The additional regression checks live in `tests/context-companions.cjs` and `tests/ranked-readings.cjs`. The release ships prebuilt data. Keep the generated assets and the append-only connection registry together.

## Review at `84ae17fd7`

The review compares another 202 entries with contextual examples and reference works. A source may show one use of a term without defining all its technical properties. For example, CLDR is useful for currency names and a restaurant menu shows how a dish is named. Neither establishes frequency or proficiency level. Some sources are public project files with unknown editorial history. Treat these comparisons as usage evidence. No independent human review is implied.

- **Qatarı qaçırdım** means “I missed the train” in a passenger's account. The cited transit project independently uses the same construction for a bus. Article 219 uses the verb for hijacking. Each citation belongs to its own reading.
- **Faylın uzantısı** and **host adı** occur in Azerbaijani software translations. The links support the technical senses. The broader sense of **uzantı** remains separate.
- **Yaşanmaq** now has an explicit Azerbaijani example for the passive form so a change to the English gloss can no longer remove the cue.
- **Açıqca** can modify how someone speaks or name a postcard. **Zəhləmi tökür** expresses annoyance, while **zəhləm gedir** expresses strong dislike.
- In **Nəticələr açıqlanmadı** a singular predicate goes with an inanimate plural noun. English requires “The results were not announced.” Search and translation now share this agreement rule, including time expressions, questions and spelling repairs.
- Try **toyuqfilesi** or **ucustrenajoru** for an omitted space. A correction requires one unambiguous boundary in a reviewed phrase. Try **tuncheykel** for **tunc heykəl**. The c and h sit on opposite sides of the space. **Hostname** and **filename** are valid English spellings and can be translated directly.


## Previous review at `0c2894fa2`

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
| bun | Historical Turkic “distress, grief.” The Orkhon glossary gives **buŋ** and the Turkish dictionary gives **bun**. Azerbaijani literary evidence here is for **bunlu**. Evidence for an independent modern Azerbaijani noun in this sense is insufficient. Exclude OCR splits such as *bun lar*. |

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
node scripts/check_dictionary_release.cjs 13a422187
node scripts/check_dictionary_release.cjs origin/soz-toxumasi
python3 -B scripts/audit_definition_coverage.py --require-ranked --update-report --csv /tmp/soz-review.csv
python3 -B scripts/version_assets.py && python3 -B scripts/build_offline.py
python3 -B tests/ranked-coverage.py
bash scripts/run_tests.sh tests/{context-companions,context-repairs,ranked-readings,ranked-review,search-quality,search-misspelled,context-search,context-learning,usage-translation,translation-readings,word-edits,progress-keeper,personal-save,library-backup,offline,offline-update}.cjs
```
