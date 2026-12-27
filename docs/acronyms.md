# Azerbaijani abbreviations

The shared list in `dist/acronyms.js` supplies the Kainat collection, standalone translations, reader selections and a small set of productive form and tax expressions. The 84 entries are a curated selection. Seven use existing headwords and 77 are added when the atlas loads. The word cards also include 24 short bilingual usage examples in `dist/word-info.js`. The English column gives a meaning or a conventional equivalent. Organization names sometimes have several English renderings. AZN is a currency code. UNEC, NATO, UNICEF and UNESCO are used in international spelling. SOCAR is the English equivalent of ARDNŞ.

## Reference points

- The [State Tax Service](https://www.taxes.gov.az/az/page/dovlet-vergi-xidmeti), its [Tax Code page](https://www.taxes.gov.az/az/page/ar-vergi-mecellesi) and [questions and answers](https://www.taxes.gov.az/az/page/suallar-ve-cavablar) cover registration and value-added tax. VÖEN identifies a taxpayer. FİN on a person's identity document is a different identifier. A bank card PIN is a separate secret.
- The [government directory](https://www.gov.az/), [state statistics](https://www.stat.gov.az/) and [ASAN services](https://asan.gov.az/) provide Azerbaijani institutional terminology.
- Official names and usage can be checked with [DOST](https://dost.gov.az/en/), [TƏBİB](https://tabib.gov.az/), [AYNA](https://www.ayna.gov.az/), [AQTA](https://afsa.gov.az/) and [DİM](https://dim.gov.az/).

## Reminders

The shared grammar in `dist/recall-readings.js` also recognizes short
reminders with identifiers. For example, try *VÖEN-ini daxil etməyi
unutma* or *Please remember to check your personal identification
number*. The latter uses *FİN-inizi* with *unutmayın*. A reminder
to include VAT uses *ƏDV-ni*. The endings belong after a hyphen.
In these patterns, *TIN* stands for a tax ID only when capitalized.

## Maintenance

Use one row per abbreviation. Choose dictionary anchors that describe the subject. Never merge a lower-case word or a name on the basis of a keyboard spelling alone. The uppercase institution DİN and the noun din must stay distinct. Match an existing exact entry first so its identity, notes and ratings survive. The supplementary nodes are added after names and before the atlas layout. They require no change to the core, archives or learner storage.

Only expand a code within a sentence when its grammatical pattern is supported. For example, BDU-da corresponds to Bakı Dövlət Universitetində. Leave arbitrary clauses to the general translator. The fallback does not send form data to a service.

Run `node tests/acronyms.cjs` and `node tests/translation-acronyms.cjs`. Use `node scripts/evaluate_acronyms.cjs URL CHROMIUM` on a local build for the 40 authored meaning checks. Use the separate fixed comparison to measure general translation quality.
