# Greeting usage in Sözlər

## Evidence and limits

The [2006 Azərbaycan dilinin izahlı lüğəti, searchable edition](https://github.com/azerbaijan-mcp/azerbaijan-mcp/releases/tag/dict-data-1) lists the older adjective **əsən**, meaning *sağ, salamat*, in volume II on page 135. Volume II, page 140 gives **əsmək**. In **dənizdən əsən külək**, the participle means *blowing*. In **soyuqdan əsən əllər**, it means *shaking*. The adjective is the base for the noun **əsənlik** (well-being). The dictionary search did not return a standalone **əsənlik** heading.

[Linux Mint’s Azerbaijani translation](https://github.com/linuxmint/cinnamon-translations/blob/6b5711547549bbb5b874a236620f7cde6d19ddcf/po-export/cinnamon/cinnamon-az.po#L2553-L2555) renders *Hi there!* as **Əsənliklər!** This is direct evidence of a written greeting. It cannot establish how often people use the greeting in speech, the history of this use or its distribution across regions. The singular greeting is a reported usage. The translator can recognize **Əsənlik!** with greeting punctuation and uses the noun for **əsənlik** alone. Examples and replies are teaching material. They add no observed usage counts or CEFR assignments.

Volume IV, pages 25–27, identifies the Arabic origin of **salam** and documents the expressions for greeting, responding, sending regards and knowing someone casually. Volume IV, page 32, resolves **san** from the earlier holds, including the sense of reputation in **ad-san**. The remaining seven holds still need evidence.

## Try it

- Enter **Esenlikler, dostlar!** in Tərcümə. Check the spelling suggestion, translation, phrasebook and word link. Search **əsənlik** in Kainat afterwards to see the primary noun again.
- Translate **Hello!** into Azerbaijani. The everyday answer is **Salam!** and the less common alternative is labeled separately.
- Compare **Mən sənə salam verdim** with **Salamımı almadı**. Check the dative recipient and the possessed object on the verb cards.
- Compare **əsən külək** and **əsən əllər**. Their readings share the same dictionary ID.

## Adding headwords

Append reviewed entries after existing editions. Build the map with the same dictionary before checking an additive release. Keep the published positions and spelling groups intact.

```sh
python3 -B scripts/build_verification.py
node --max-old-space-size=8192 scripts/build_runtime.cjs
node scripts/build_galaxy.cjs --extend-only
node scripts/check_dictionary_release.cjs origin/soz-toxumasi
python3 -B scripts/audit_definition_coverage.py --require-ranked --update-report
python3 -B scripts/version_assets.py && python3 -B scripts/build_offline.py
bash scripts/run_tests.sh tests/{greeting-readings,greeting-lookup,galaxy-data,context-search,context-learning,translation-readings,usage-filters-and-phrases,vocab-kinds,verb-cases,offline,offline-update}.cjs
```
