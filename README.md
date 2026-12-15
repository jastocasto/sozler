# SÖZ — Söz Toxuması

The active atlas lives in `dist/`, with data preparation scripts in `scripts/` and regression checks in `tests/`.

The [original Söz Xəritəsi project](archive/sozler/) is preserved as it appeared in `jastocasto/sozler` at `67ac2835060e7bf94fa7fa43a8553ee8e64c02d4`. The archive includes its HTML, CSS, JavaScript, Flask backend, and dependency list. The legacy backend reads a Google Sheet and expects `SERVICE_ACCOUNT_JSON` at runtime. The current atlas runs from static files.

Söz Toxuması is an interactive 3D atlas of **91,751 Azerbaijani headwords and 240,309 documented word connections**. Start with the region map, follow a connection between two words, or search for a headword and open its Azerbaijani and English definitions. The daily word, quiz, dictionary, saved words and grammar tools are also available from the desktop and mobile interface.

## Personal study

Sozler opens on **Home** with today’s tasks and progress. The bottom navigation is **Kainat**, **Vocab**, **Home**, **Study**, and **Settings**. The study routine follows the Baku calendar and starts at 20 minutes.

- **Söz məşqi** opens the vocabulary page (*Söz ehtiyatı*): **Yeni sözlər** (10 new flashcards a day), **Təkrar** (cards due today), the five word banks and atlas progress. Card type and word group (first 1,000, second 1,000, … or a CEFR level) are chosen on the *Yeni sözlər* page. Each card goes into one of five banks: **Heç** (red), **Az** (orange), **Babat** (yellow), **Rahat** (green) and **Tam** (blue). The Azerbaijani side can reach green at once. A green word comes back three days later from the English side; recalling the Azerbaijani word moves it to blue, which is never scheduled again. Red, orange and yellow return after one, three and seven days. Tapping a bank opens its cards (blue opens its word list); **Hansı sözlər** narrows a bank to the ten most recently added words, then the next ten, and so on. Study journals written before blue existed replay safely: a passed English check becomes blue, and a word rated green on the Azerbaijani side, or green by hand, stays green until its English check. Each desk names itself in the centre of the top bar.
- **Kainat** starts with monochrome stars on white and region names lettered directly on the map. Each region is drawn as its own shape (a loop for daily life, an hourglass for place and time, a cross for society, and so on); the words, groups and connections are the same as before, only their positions change. `?layout=classic` shows the earlier arrangement for comparison. Selecting a word fills its related bubbles with the colors in the relationship key under the card. The small proficiency marks show personal ratings.
- **Kainat bələdçisi** (menu) lists every region and word group by name, with counts and up to three example words. Search accepts Azerbaijani and English names, including Azerbaijani typed on a plain Latin keyboard. A group name centers its part of the map; an example word opens its card.
- **Study** brings together the rotating Söhbətgah and Əkinçi activities, grammar, listening and independent speaking practice.
- **Listening desk** opens the publishers’ original programmes, or loops a passage from a local audio/video file at an adjustable speed. The structured listening exercises include 16 human-read Azerbaijani recordings from nine Common Voice contributors. Source and CC0 attribution accompany the recordings. There are 33 contextual lessons in seven skills, including interpreting implied meaning and reconstructing a phrase.
- **Reading desk** keeps printed page numbers and opens books in a full-screen view. Tap the top margin to show navigation, text size and practice. Tap a word for an inline definition with vocabulary and Kainat actions. Hold and drag across text to see its English reference. The shelf opens chapter 11 of Zaur Pənahov’s *Qaranlıq günəş* on printed pages 162–169, with sentence translations and 24 reading exercises. **Find** searches the book, including words split across consecutive folios. Select one or more photos in the reading desk to recognize Azerbaijani print on the device. Review the folio, chapter, paragraphs and italics before saving each page. For photos that closely match a supplied page, the editor offers its proofread text and a switch to the raw scan. Backups include saved pages, their formatting and vocabulary notes. [Presidential Library catalog](https://www.preslib.az/az/book/8MbPRIFKDQlXWDF) · [OCR attribution](dist/ocr/v6.0.1/attribution.json)
- **Progress** distinguishes first-pass listening, supported answers, recall and independently self-checked sentence use. It reports daily activity, grammar practice, and coverage of the full dictionary and the most frequent words. The learner controls the proficiency rating.
- **Söz məşqi → Yalnız fellər** introduces new verbs in measured frequency order within the selected rank band or CEFR level. After the ranked verbs, automatic selection uses sample counts where available.
- **Edit any word.** The pencil on every word card and flashcard opens an editor for the main meaning and the other meanings in both languages. The owner's edits are laid over the dictionary on this device (`soz-toxumasi:word-edits`), sync through the private save, and can be restored to the dictionary text at any time. Every card now shows its other meanings directly under the main definition.
- **Ayarlar → Şəxsi yaddaş** connects the owner's device with a private code. The browser encrypts the study journal, Kainat bookmarks, personal reading pages and reading preferences. It saves changed batches automatically and merges them on another connected device. Offline edits stay on the device until reconnection. **Fayl ilə köçür** also supports the existing JSON export and import. Media files are selected separately. The completed offline package includes the study interface, lesson bank and volunteer recordings. Publisher video links require connectivity.

The personal save endpoint uses one row in a private PostgreSQL database via Neon. Connect a free Neon database to the production project with `DATABASE_URL`, `POSTGRES_URL`, or the dedicated `SOZ_LIBRARY_DATABASE_URL`. The first authenticated connection initializes the table. Production's `SOZ_OWNER_AUTH_SHA256` is the hex SHA-256 digest of the login token derived by `keysFor` in `dist/personal-save.js`. Keep the original owner code in a password manager. It also derives the decryption key for the saved library. Cloud saving begins when the owner connects on the device that holds the existing library. On a fresh checkout, run `npm ci` before `node tests/personal-save.cjs`.

The method draws on evidence for spaced language practice, retrieval and combining comprehension and production. The review intervals are application choices. [Kim & Webb](https://doi.org/10.1111/lang.12479) · [Karpicke & Roediger](https://pubmed.ncbi.nlm.nih.gov/18276894/) · [Shintani, Li & Ellis](https://doi.org/10.1111/lang.12001)

## Müqəddəs Kitab: Genesis 1–3 and Galatians to Colossians (December 2026)

The **Bibliya** tab (`#study/bible`, chapters at `#study/bible/gen-1` … `col-4`) shows the Azerbaijani text above the English, verse by verse. The two panes scroll together: the verse at the top of the pane being scrolled stays level with the same verse in the other pane, including where the Azerbaijani joins two verses (Ephesians 1:7–8). Tapping an Azerbaijani word opens its Sözlər entry with the five study levels and a link into the Kainat. The last chapter and verse are kept on the device (`soz-toxumasi:bible:v1`).

- Azerbaijani: *Azərbaycan dilində Müqəddəs Kitab*, © 2008 Müqəddəs Kitab Sirkəti (Institute for Bible Translation, Bible Society of Azerbaijan), CC BY-NC-ND 4.0. The words and punctuation are unchanged; the credit is shown at the end of every chapter.
- English: Berean Standard Bible, public domain.

Rebuild `dist/bible-text.json` from the eBible.org corpus (`corpus/azb-azb.txt`, `corpus/eng-engbsb.txt`, `metadata/vref.txt` in github.com/BibleNLP/ebible): `python3 -I scripts/build_bible.py VREF AZB ENG`. Code: `dist/study-bible.js`, `dist/bible.css`; test: `tests/study-bible.cjs`.

**Windows.** Each text sits in its own window with a header: the version name (tap it to switch that window to MƏNİM, AZE, BSB or the original language (GRK, or HEB in Genesis); picking one already open swaps the two), × to close the window (one always stays open), the reference (tap it for the book, chapter and verse picker: colored book grid, then a 4-column chapter grid, then a 5-column verse grid, with page dots and "Get"), a search button and + to add a window. The open windows and their order are kept in `soz-toxumasi:bible-windows:v1`; the older on/off setting `soz-toxumasi:bible-view:v1` is read once to carry the choice over. The windows scroll together from measured verse positions, so scrolling reads no layout and the windows that follow ignore their own scroll events.

**Search.** The search in a window finds verses with that exact word or phrase in that window's text: case is ignored, Greek accents are ignored, and Greek can also be searched by its Latin reading (`proorisas`). A result opens the verse and flashes it.

**Selecting words.** Holding a word and dragging selects more words with the app's own highlight; the phone's text selection is turned off in the reader. A tap or a selection opens a card docked under the windows (the text keeps scrolling above it) with a Copy button: one Azerbaijani word, or a selection that is a dictionary expression (such as a two-word verb), gets its meaning, the five study levels (a rating puts it in that Söz ehtiyatı deck) and "Kainatda aç"; other selections list each word. English words show the Greek behind them, Greek words their full entry.


**Greek (GRK).** The Greek New Testament (NA28 words) shows each word over its literal English. Tapping one shows the dictionary form, the gloss for that verse, the grammar in words, a short Abbott-Smith definition and the Strong's number, and lights up the Berean words it most likely stands behind. Tapping a Berean word does the reverse. Those links are worked out by matching glosses (about two thirds of Greek words get one), so the reader marks them as approximate (təxmini). `dist/bible-greek.json` loads only when GRK is first shown.
- Greek: STEP Bible (www.STEPBible.org), STEPBible-Data by Tyndale House Cambridge, CC BY 4.0: TAGNT (Greek text, glosses, grammar), TBESG (brief lexicon with Abbott-Smith definitions), TEGMC (grammar codes). Credited at the end of every chapter.
- Rebuild: `python3 -I scripts/build_bible_greek.py TAGNT TBESG TEGMC` with the three files from github.com/STEPBible/STEPBible-Data (Translators Amalgamated OT+NT, Lexicons, Morphology codes).

**The same Greek word in every window.** Picking a word in any window lights up, in the other open windows, the words that translate the same Greek word: Berean words through the links above, Azerbaijani words through `dist/bible-links.json`. An Azerbaijani card also shows that Greek word, how to say it in Azerbaijani letters (`azReading`: γ q, θ t, χ x, υ ü, ου u, rough breathing h) and what it means in Azerbaijani, taken from how Galatians to Colossians render it. `scripts/build_bible_links.cjs` works the links out: each IBT word goes to its dictionary form with the app's morphology, then its Sözlər English meaning is matched against the Greek glosses and linked Berean words, with how often the two share a verse (IBM model 1 both ways, plus Dice for rarer words) and word position; a light verb (etmək, olmaq...) joins the word before it, so "əvvəlcədən təyin etdi" stands for προορίσας. About two thirds of Azerbaijani words get a link, and the reader marks them approximate. The IBT text itself is not changed. Rebuild with `node scripts/build_bible_links.cjs` after either Bible build, then `python3 scripts/version_assets.py && python3 scripts/build_offline.py`.

**His own translation and his English.** The IBT text may not be changed or republished altered, so the reader never edits it; it stays as the AZE window, for reading. His own Azerbaijani translation is a separate window, MƏNİM, which starts blank and is shown once at the top on first visit (`soz-toxumasi:bible-mine-shown:v1`); after that it is a window like the others. Tapping a verse number in AZE or MƏNİM, or a blank verse, opens his editor; tapping a BSB verse number opens the English editor, prefilled with the Berean text, which he changes in place (his new words are underlined, the verse number gets a dot, and "BSB-yə qaytar" goes back to the Berean wording). The editor shows whether the verse is saved, the original-language words of the verse as chips that drop their Azerbaijani rendering (or English gloss) into the field, and the 2008 text, an older note ("Mətnə köçür") and the English beside it; "Saxla, növbəti ›" and "‹ Əvvəlki" move verse by verse, Ctrl/Cmd+Enter saves, and leaving the editor saves too, except "Ləğv et". MƏNİM shows how many verses of the chapter he has written. His own words link to the Greek or Hebrew through `lexicon` in `bible-links.json` (each Azerbaijani dictionary form and the original words it usually stands for, learnt from the whole IBT New Testament and Pentateuch), so they light up the other windows like the AZE words. Everything is kept in `soz-toxumasi:bible-notes:v1` as `{ref: {text, at}}`: `gal-1-3` an older note beside the 2008 text (still shown as "Sənin variantın"), `my.gal-1-3` his translation, `en.gal-1-3` his English; an empty text records a removal. It is backed up and carried by `progress-keeper.js` and synced by `personal-save.js`, where the newer wording of each verse wins. Tests: `tests/study-bible.cjs`, `tests/progress-keeper.cjs`, `tests/bible-notes-save.cjs`.

**Genesis 1–3 in Hebrew.** For Genesis the original-language window (ORİJ) shows the Hebrew text right to left, each word over its English gloss, with the same card (dictionary form, grammar, BDB definition, reading in Azerbaijani letters via `hebReading`) and the same links across windows. Data: STEP Bible TAHOT (Leningrad text via the Westminster Leningrad Codex), TBESH and TEHMC, CC BY 4.0, credited at the end of every chapter; cantillation marks are left out.

**Rebuilding, in order.** `python3 -I scripts/build_bible.py VREF AZB ENG` (books and chapter limits in its `BOOKS` list), `python3 -I scripts/build_bible_greek.py TAGNT TBESG TEGMC`, `python3 -I scripts/build_bible_hebrew.py TAHOT TBESH TEHMC` (TAHOT Gen–Deu file), `python3 -I scripts/build_bible_training.py VREF AZB TAGNT TBESG TAHOT TBESH` (writes `.cache/bible-train.json`, the rest of the IBT New Testament and Pentateuch paired with Strong's numbers, used only to learn the links), `node scripts/build_bible_links.cjs` (`LINK_THRESHOLD`, default 0.2), then `python3 scripts/version_assets.py && python3 scripts/build_offline.py`. Besides the light-verb rule, a word right beside a linked word joins it when it turns up in most verses with that Greek or Hebrew word, far more often than chance.

## Spoken loanwords and Azerbaijani typed any way (December 2026)

**Spoken loanwords.** `scripts/content/verification/spoken-loanwords.json` adds 471 words that people in Azerbaijan say and write but that the dictionaries leave out: peçat, razdevalka, razminka, salafan, klyonka (also klyoka), çeşka, yeşka and others. Each has sources, a register, the spellings people use, and short English glosses for the translator. The layer also adds the spoken senses of əməlli, əməlli-başlı and düz-əməlli, and the verb fərq atmaq (“Rəqiblərimizə əməlli fərq atmışıq” translates as “We have pulled well ahead of our rivals”). It is pending the owner's review.

**Typed Azerbaijani.** Search and the translator read Azerbaijani written in Azerbaijani Cyrillic, on a Russian keyboard, without the special letters (e for ə, g for ğ, sh or w for ş, 4 for ç), or as it is spoken (stretched letters, a joined particle as in “atmisiga”, burdayıq). `dist/typed-azerbaijani.js` proposes readings and gives each keyboard habit a cost; known words, their web frequency and the neighbouring words choose between them. The rules and the decision method are in [docs/typed-azerbaijani.md](docs/typed-azerbaijani.md). `scripts/build_keyboard_supplement.py` adds 34,066 spellings from Azerbaijani web text to the chat word list, and `scripts/version_assets.py` runs it.

    node tests/typed-azerbaijani.cjs
    node tests/spoken-loanwords.cjs

## Fast loading, word forms, frequency and word origins (November 2026)

**Loading.** The page no longer downloads the 17 data layers (about 96 MB of JavaScript) or runs `createModel` in the browser. `scripts/build_runtime.cjs` runs `createModel` once at build time and writes:

- `dist/soz-core.json` supplies the headwords, links, alphabetical order, verb and form indexes, frequency ranks and homonyms. It also carries the primary Azerbaijani and English definitions for the curated vocabulary and the first 1,500 words by corpus frequency. Their cards and meanings are searchable as soon as the map opens.
- `dist/meanings/HASH.json` supplies definitions and flashcard senses on demand. Opening a flashcard starts loading that word’s meanings separately from the full search index. Each of the 256 filenames identifies its contents.
- `dist/soz-text.json` supplies the complete definitions, additional senses and citations. A background download with integrity checking fills in the selected card and open search or library results and starts the picture quiz and daily word. Word cards can retry after a connection failure. A completed offline download includes this whole index, which also supplies every primary definition.
- `dist/details/N.json` (1,024 files): the sources behind each link (connection senses and citations) and each word's origin, fetched when a word is opened. A word's file is `shardOf(word, 1024)`.
- `dist/forms-archive.json`: the full noun-form records, fetched when the Forms section opens.

The build fails unless the restored model matches `createModel` for every word, link, ordering, connection sense and a set of sample searches. Search text and each word's link list are built on first use, so the map appears sooner. On a mid-range phone over 4G (Chrome throttling, local test server) the site is usable in 10–13 s instead of 29 s, uses about 150 MB of memory instead of 450 MB, and transfers 5 MB instead of 10 MB. `vercel.json` lets browsers cache the core, the detail files, the forms archive and every script and stylesheet except `sw.js` for a year; the page always requests them with a content-hash `?v=` key, so a new version has a new URL. The data layers stay in `dist/` as build inputs and for the data tests; the page and the offline package do not use them.

**Word forms in search.** `dist/morphology.js` recognises inflected words. Verbs: the conjugation engine generates every form of each verb whose stem the typed word starts with, and the word is matched against them, so `getdim` shows *getmək* · Şühudi keçmiş · I şəxs tək · "I went", with a shortcut to that cell of the verb wheel. Nouns and adjectives: plural, possessive, case, -kı and "to be" endings are generated for each headword the word starts with, including k→y, q→ğ, *su*→*suy-* and documented vowel loss (*ağız*→*ağzı*), so `kitablarımızdan` shows *kitab* · cəm · mənsubiyyət (bizim) · çıxışlıq hal · "from our books". Words typed without Azerbaijani letters (`gedirem`) are matched too. An analysis is shown only when a generated form equals the typed word. Choosing it opens the headword with the searched form noted on the meaning card. `tests/morphology.cjs` covers these cases.

**Frequency and levels.** `scripts/count_corpus_words.py` counts word tokens in Azerbaijani Wikipedia, the OPUS CCAligned web crawl and OPUS OpenSubtitles; `scripts/build_frequency.cjs` assigns each token to its headword (directly or through the analyser), averages occurrences per million across the three corpora and ranks the headwords (`scripts/content/frequency/headword-frequency.tsv`). The meaning strip shows five dots and an approximate level (A1 ≤ 500, A2 ≤ 1,500, B1 ≤ 3,500, B2 ≤ 7,000, C1 ≤ 15,000, C2 beyond); search lists more common words first within each kind of match; the menu and dictionary have a most-common-words list with level filters. Levels are estimates from frequency, not an official CEFR list. Sources and method: `dist/frequency-attribution.json`.

**Word origins and homonyms.** `scripts/build_etymology.py` reads English Wiktionary's Azerbaijani entries (Kaikki extract) into `scripts/content/etymology/etymology.json`: for 8,725 headwords, the etymology sentence and the chain of source languages it names (*avtomobil*: rus dili ← fransız dili ← qədim yunan dili), and for 224 headwords with separate etymologies, numbered homonyms (*çay* I "tea", Çin dilləri; *çay* II "river", Ulu Türk dili). The expanded meaning sheet shows them with the Wiktionary link; the strip marks homonyms. Sources and method: `dist/etymology-attribution.json`.

**Noun tables.** The expanded meaning sheet of a single-word noun shows a table of all seven cases (adlıq … çıxışlıq, and *ilə*), singular and plural, for each possessor (adi, mənim … onların). `declension()` in `dist/morphology.js` builds the forms by rule; the stem change before a vowel ending comes from `scripts/content/nouns/stems.json`, written by `scripts/build_noun_stems.cjs` from, in order: forms recorded in the forms archive, the corpus counts (changed and unchanged stems compared over several endings; one must be twice as frequent and found with three different endings), the noun's last compound part, and rules (native -lıq/-cıq suffixes soften; loans such as *fabrik*, *-loq* do not). So *çörək → çörəyi*, *otaq → otağı*, *ağız → ağzı*, *su → suyu*, but *fabrik → fabriki*, *hüquq → hüququ*, *qızıl → qızılı*. The 406 softenings with no evidence are marked with *; forms recorded in the archive with ●. The decisions travel in the word's detail file. `tests/noun-tables.cjs` covers them.

**Analytics.** On the deployed HTTPS site, `app.js` loads Vercel Web Analytics (anonymous page views, no cookies). Analytics must also be enabled once in the Vercel project's Analytics tab.

The build stores permanent connection IDs in `scripts/content/edge-evidence-ids.jsonl`. Each line identifies an unordered pair of headwords and its relationship type. Keep existing lines in place, including retired connections, and commit new lines from the runtime build alongside the generated files. This lets offline updates reuse detail files when other parts of the graph change.

Rebuild after changing any data layer, then refresh cache keys and the offline package:

    python3 -I scripts/build_etymology.py kaikki.org-dictionary-Azerbaijani.jsonl     # only when refreshing origins
    node --max-old-space-size=8192 scripts/build_runtime.cjs
    python3 scripts/version_assets.py && python3 scripts/build_offline.py
    node tests/morphology.cjs

To refresh frequency (needs the three corpus files), run `build_runtime.cjs` first, then `python3 -I scripts/count_corpus_words.py counts.tsv wikipedia=… web=… subtitles=…` and `node scripts/build_frequency.cjs counts.tsv`, then `build_runtime.cjs` again.

## Headword count and print-dictionary definitions

The atlas has **91,751 headwords**. The published counts include 23,109 dictionary entries with fixed atlas positions and 68,642 further spellings from the 2021 orthography dictionary (*Azərbaycan dilinin orfoqrafiya lüğəti*, 7th edition), placed in the topic or word-formation group of their meaning or base word. The orthography dictionary lists spellings only, so most of those entries started without a meaning, and many had no connection.

The print layer contributes **63,016 bilingual definitions** and **40,300 cited links**. At that stage of the build, the number of headwords without a definition falls from 63,985 to 969. The number without a connection falls from 30,802 to 5,517. A later dictionary review can add an attested expression or refine an older gloss. The definition sheet identifies the source and method for each entry.

- **18,162 paraphrases** (*Lüğət əsasında süni intellekt dəstəyi ilə yazılmış izah*): new Azerbaijani and English wording of the primary sense in *Azərbaycan dilinin izahlı lüğəti* (2006, four volumes), Musayev's *Azərbaycanca–İngiliscə lüğət*, or the 2007 *Azərbaycan dilinin dialektoloji lüğəti*, citing the PDF page. Regional definitions name their locality. Paraphrases sharing six or more consecutive words with the print entry are rejected; print prose is cited, not republished. 752 paraphrases written from thin or garbled evidence are marked *yoxlanılmalıdır / needs review*.
- **3,415 derivation notes**: the explanatory dictionary states the formation (`"Abadlaşdırmaq"dan f.is.`), so the word gets a verbal-noun, passive, causative, participle or diminutive definition and a root link to its base.
- **413 cross-references**: the explanatory dictionary refers the word to another headword (`b a x`), whose definition it shares, with a synonym link.
- **15,778 rule-based definitions** (*Qayda ilə qurulub*): transparent productive suffixes (-sız, -lı, -lıq, -çı, -laşmaq and -laşdırmaq after a noun or adjective, -lanmaq after an adjective, -ma, passive -ıl, passive or reflexive -n of a -lamaq verb, causative -dır, and -t after a vowel or a polysyllabic -r/-l stem; from a verb, -ıcı for the doer (*göndərici*), -ış for the action (*baxış*), -ıntı for its result (*kəsinti*) and -maz for "that does not" (*qorxmaz*); -vari for "like" (*kisəvari*); Persian-origin -xana and -gah for a place (*silahxana*), -şünas and -şünaslıq for a specialist and the study (*torpaqşünas*), -pərəst and -pərvər for a devotee, -anə for manner (*məcnunanə*)) of a defined base; the instrumental -la, ablative -dan, -ca (except after an ordinary adjective, where it means "somewhat X, in an X manner": *bozca*, *qızğınca*), -baz and relational -i have too many senses to define by rule, so they only link a word whose own definition names the base (*tatarca*: "Tatar dilində"); a quantity word with noun + -lı (*çoxbarmaqlı*, *ikimərtəbəli*; a word that already has a definition naming the noun is only linked, also with -lıq: *dördtonluq*, "Çəkisi dörd ton olan"), doubled converbs and nouns (*ağlaya-ağlaya*, *mərhələ-mərhələ*; a stem-final t becomes d: *tərpədə-tərpədə* is *tərpətmək*; a doubled adjective is described as emphasis or manner, *küsülü-küsülü*: "çox küsülü, küsülü halda"), diminutive -cıq/-ça, manner adverbs in -casına, place compounds (*qarınüstü*, *çənəaltı*, *relsboyu*) and "between" adjectives (*banklararası*), closed, paired and izafet compounds of defined words (plant names with the short head *-otu* or *-ağacı* included: *ilanotu* is *ilan* + *ot*, *ayrıqotu* is *ayrıq* + *ot*) (including paired verbs opened by a converb, *bölüb-paylamaq*), compounds whose second part is a participle or verbal noun of a defined verb (*gülbecərən*: *gül* + *becərmək*; *hesabaçma*: *hesab* + *açmaq*) or a word governing the case of the first (*heyvanaoxşar*, *tərifəlayiq*, *rinqdənkənar*), borrowed words built on one stem (*psixologiya*, *psixoloji*, *psixoloq*; *-izm*, *-ist*, *-istik*; *-qrafiya*, *-qrafik*; *-metriya*, *-metrik*; *-ika*, *-ik*), which are linked, with the dependent member defined from its head where the sense follows, learned compounds linked to their head (*dendrofobiya* → *fobiya*, *aqroturizm* → *turizm*; the combining form must recur before at least three headwords), and learned prefixes (bio-, mikro-, kiber-, …). The definition describes the formation and links to its parts; it does not claim a lexicalised meaning. Closed compounds are not split where a longer headword plus a suffix explains the word (*konturlamaq* is *kontur* + -lamaq, not *kont* + *urlamaq*). Suffix and compound links are added to words that already had a definition only when that definition, or the primary sense of the word in the explanatory dictionary, names the base (bare or with a case, possessive or plural ending, as in *kədərsiz*: "Kədəri olmayan…"; a verb also by a participle or verbal noun, as in *gülbecərən*: "Gül becərən adam."); the 1,049 links confirmed by the print entry also cite that page.
- **14,397 AI-written meanings** (*Mənası süni intellektlə yazılıb*) replace rule definitions that only said how a word is built (*«istək» və «arzulu» sözlərindən düzələn qoşa söz*): the definition now says what the word means (*istək-arzulu*: "Arzu və istəklə dolu; bir şeyi çox istəyən, həvəsli."), and the formation stays under it as a *quruluş* note, with the links to the parts. A word the rules had split wrongly is marked `"parts": false` and never split, so it loses the false links (*transport* is not *trans* + *port*; *tok-şou* is not *tok*, current, + *şou*). The sourced supplements also fill blank cards and link words through their documented senses. These meanings cite the orthography page and any additional sources used, are marked *yoxlanılmalıdır / needs review*, and live in `scripts/content/print-definitions/meanings/`; `scripts/autopilot.sh meaning-queue` lists the next words, most frequent first.
- **10,851 AI-written definitions** (*Süni intellektlə yazılıb*) cover headwords whose wording still needs comparison with a dictionary sense. They cite only the orthography page that attests the spelling, claim no print source, and are always marked *yoxlanılmalıdır / needs review*. They also serve as bases for the suffix rules.

5,306 further links join a paraphrased or AI-written word that is still unconnected to what its own definition is built on: the synonyms of a one-word or list definition (*eskalasiya*: "Kəskinləşmə, genişlənmə.", 1,023 links), a synonym given after a semicolon (*çaş*: "Gözləri eyni istiqamətə baxmayan; çəpgöz."), or the class word that heads a descriptive one (*doker*: "Liman fəhləsi." → *fəhlə*; *angioma*: "Damar şişi." → *şiş*; 4,283 links). Words too general to help (*şəxs*, *yer*, *növ*, *etmə*) are skipped, and these links cite the definition's own sources. When neither applies, a relational definition links to the noun it is built on (261 links): "relating to X" (*əlkimyəvi*: "Əlkimyaya aid." → *əlkimya*; *taktil*: "Toxunma ilə bağlı." → *toxunma*), "made of X" (*üçotaqlı*: "Üç otaqdan ibarət." → *otaq*) and "having X" (*dördproqramlı*: "Dörd proqramı olan." → *proqram*; *matrisasız*: "Matrisası olmayan." → *matris*), "from X" or "in X" (*estoniyalı*: "Estoniyadan olan." → *Estoniya*), with the case, plural or possessive ending removed (*bariatrik*: "Piylənmə müalicəsinə aid." → *müalicə*) and every noun joined by *və* before it (*tarixi-politoloji*: "Tarix və politologiyaya aid." → *tarix*, *politologiya*). Finally, 897 synonym links follow Musayev's own cross-references (*qımıldanmaq*: "f. bax qımıldamaq"; *nəhayətsizlik*: "i. bax sonsuzluq") and cite his page; they only add links, so no definition is copied from them. An unlabelled «bax X» is skipped, since the PDF extraction splits phrases such as «abad etmək bax abadlaşdırmaq» off the previous entry. Another 157 synonym links follow an explanatory entry whose first sense is a cross-reference followed by quotations or further senses (*geyəcək*: "b a x geyim. …"), only for words with a single entry, because a homonym can refer elsewhere (*köpük*, foam, has a colloquial homonym that refers to *qəpik*). Last, a word that is still unconnected but already had a definition in the atlas is linked the same way, citing that definition's own source (its print page or Wiktionary entry): a form-of definition to the word it names (96 links; *şüvən*: "alternative form of şivən" → *şivən*), else synonyms (692), class words (770; *qorilla*: "Afrikada yaşayan iri insanaoxşar meymun." → *meymun*) or the noun of a relational definition (23). Leading domain labels (*kimya.*) are dropped first, and form words (*alternativ*, *qısaltma*) and light verbs (*vermək*, *keçirmək*) never count as a class word. A function word, adverb or adjective that is still unconnected and is an inflected form of another headword is linked to it, naming the ending (88 links; *tərəfindən*: *tərəf* + -indən; *aşağıdakı*: *aşağı* + -dakı); nouns and verbs are left out, where a homograph is too easily taken for a form (*tap*, the sound, is not *tapmaq*).

Sense-specific links cite the source of the connection. The atlas includes 14 contrasts that the explanatory dictionary marks with *ziddi* (“opposite”), including *köçərilik* and *oturaqlıq* for nomadic and settled life. Regional definitions are added after the word-formation rules, so a regional homonym cannot supply a meaning for a standard derivative.

The source PDFs use a legacy font that stores Azerbaijani Cyrillic in Windows-1251 byte positions; `scripts/extract_print_dictionaries.py` decodes them and rebuilds the local SQLite caches that `scripts/build_orthography_links.py` and `scripts/build_print_definitions.py` read. The caches are build inputs only and are not published. Rebuild:

    python3 scripts/extract_print_dictionaries.py --explanatory v1.pdf v2.pdf v3.pdf v4.pdf --explanatory-db izahli.sqlite --bilingual musayev.pdf --bilingual-db musayev.sqlite
    node scripts/export_print_definition_model.cjs model.json --without-print
    curl -fsSL https://urmu.eu/Azerbaycan_dilinin_dialektoloji_lugeti.pdf -o dialect.pdf
    python3 scripts/build_print_definitions.py model.json izahli.sqlite musayev.sqlite --dialect-pdf dialect.pdf
    python3 scripts/write_print_definitions_readme.py
    node tests/print-definitions-data.cjs

The [verification report](dist/verification-report.html) shows whole-atlas coverage and links to the [latest definitions](dist/verification-report.html#latest-words). The page citations and bilingual wording for 392 individually compared entries are recorded in `scripts/content/print-definitions/dictionary-review.tsv`. These include expressions defined under a different headword. Run `python3 scripts/audit_definition_coverage.py` for whole-atlas counts, or add `--csv review.csv` for the outstanding entries. With `--dictionary-gzip dict-1.sqlite.gz`, the CSV also lists matching headwords from the recorded research extraction as leads for checking a sense.

Paraphrases and AI-written definitions are editorial text under CC BY-SA 4.0, kept in `scripts/content/print-definitions/paraphrases/` and `scripts/content/print-definitions/authored/`; method, sources and hashes are in `dist/print-definitions-attribution.json`. This is not native-speaker verification.

## Run

The live site is https://soz-toxumasi.vercel.app, deployed by Vercel from the `dist/` folder of branch `soz-toxumasi`. Locally, serve `dist` with any static HTTP server or open `dist/index.html`. No build/runtime dependencies or external fonts are required.

## Picture quiz

**Şəkilli sınaq** is a separate page (`#sekil`), opened from the menu. Each round has 10 questions in one of two modes: *Şəkil → söz* (see a line drawing, pick the word from four) or *Söz → şəkil* (see a word, pick its drawing from four). Rounds can be limited to one topic: animals, food and plants, things, people and body, nature and places, or actions. After each answer the word's Azerbaijani and English definitions appear, with a link that opens the word in the map. Results list every picture, and a missed-only retry is offered. Keys 1–4 answer and Enter continues. The best score per mode and topic is kept in this browser only.

A question always fits one screen, on phones and laptops, and nothing scrolls. The picture shrinks to the height that is left. The answer bar (✓/×, the word, a short definition and the English gloss) has its space reserved from the start, with the Next button beside it, so answering never moves the picture or the options. On narrow phones the Next button is a round arrow. Sideways phones put the picture on the left and the options on the right.

Pictures appear **only on this page**. The word map, meaning sheet, daily word and other quizzes have no pictures.

`dist/pictures.js` holds **715 line drawings**, one word each:

- **539 from [OpenMoji](https://openmoji.org) 15.1.0's line set** (CC BY-SA 4.0, authors credited per picture). Each match between a word and a drawing was checked by eye. Mismatched senses, ambiguous drawings and duplicates were dropped.
- **176 drawn for SÖZ** (`scripts/draw_pictures.py`, CC BY-SA 4.0, AI-assisted). These use the same 72 × 72 grid and 2 px round stroke, and each was reviewed on a contact sheet. Examples include xalça, samovar, tar, saz, kəlağayı, papaq, səməni, buta, paxlava, plov, ceyran and mayak. Body parts are drawn with a pointer (*boyun*, *diz*), and drawings that share a base are never shown in the same question.

All drawings use `currentColor`, so they take the page's cream ink. The build accepts only drawing elements (`path`, `circle`, `rect` and the like) with plain geometry values, so the page can insert them as markup. Within a question, the dictionary's synonym and root links and the English glosses keep near-identical answers apart; for example, *qayıq* and *kater* are never offered together. Credits are in `dist/pictures-attribution.json`.

The candidate list (9,469 drawable headwords) and the plan for further pictures are in `scripts/content/pictures/PLAN.md`. To rebuild:

    python3 scripts/draw_pictures.py                      # SÖZ drawings -> scripts/content/pictures/drawn.json
    python3 scripts/import_openmoji.py OPENMOJI_SVG_DIR   # picked OpenMoji SVGs -> scripts/content/pictures/openmoji.json
    python3 scripts/build_pictures.py                     # -> dist/pictures.js, dist/pictures-attribution.json
    python3 scripts/version_assets.py && python3 scripts/build_offline.py
    node tests/picture-quiz-data.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/picture-quiz-page.cjs

## Continuous magnetic selection and intact labels

Tap a star or a word bubble to fly to that word’s permanent location in the atlas. The flight starts from the exact position and size you touched, even if the bubble is already moving. The camera turns along the route, and nearby stars sweep past faster than distant lights. The word card comes into view as the camera arrives. Its bilingual text is available to assistive technology from the moment of selection.

New neighbors draw back along their atlas bearings, launch toward the selected word in waves, and rebound into their orbits. Their labels are readable on the way in. Shared words glide into the new arrangement. Former neighbors keep their colors as they fan outward and fade. Once the family settles, the animation sleeps.

The map follows the device’s motion preference by default. In the menu, **Xəritə animasiyaları** lets a visitor choose full or reduced motion for this site. A link can select a mode for one visit, as in `?motion=full#w=g%C3%B6z%C9%99l`.

Canvas and SVG labels fit whole lexical words without character splitting or ellipses; multiword expressions can break at spaces. The selected bubble has a consistent size for its screen layout; long words fit using type sizing. The selected definition title is measured to fit, forced mid-word CSS wrapping is removed, and narrow quiz/dictionary cards use one column. The conjugation wheel retains its one stationary stem and fitted suffixes, with compound prefixes fitted as whole text.

    node tests/whole-word-labels.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/whole-word-page.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/continuous-gathering.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/complete-web-interactions.cjs

## Full-page verb wheel

The conjugation page fits its primary controls and a live English meaning into the viewport. A compact navigation strip replaces the introductory heading, one thin pill outlines the selected suffix row, and the wheel fills the space between the controls and bottom meaning. Short landscape screens use two columns. Source notes and the preserved archive are available through the header's ellipsis menu, with their own scroll area. Very short portrait viewports (under 450 CSS pixels, including heavy accessibility zoom) retain a scroll fallback to avoid clipping controls.

The English line follows the visible tense/person during dragging and settling, as well as polarity, question and verb changes. It distinguishes, for example, `yazdım` → “I wrote”, `yazmışam` → “I have written” and `yazacağam` → “I will write”. All 2,638 dictionary verb profiles have an English teaching equivalent; the defective `imək` remains excluded from the ordinary conjugation UI. English morphology includes irregular principal forms, auxiliary agreement, stative verbs, phrasal verbs, negation and questions. Nonfinite forms show phrases, not fabricated sentences. The primary dictionary sense is selected; exact translations depend on context. `scripts/conjugation-english-review.json` records AI-assisted editorial normalizations for malformed/non-verbal source glosses without modifying the dictionary. These are learning equivalents, not a claim of native-speaker review of every generated sentence.

**Fel təsrifləri** opens a separate, reloadable page (`#grammar=qaçmaq`) with a back link to the existing map. The verb stem is drawn once, at a fixed anchor. Only the suffixes recede and fade vertically; sideways dragging moves adjacent person endings continuously through the same field. The six pronouns above the wheel highlight the current person. Clickable pronouns, category shortcuts, tense arrows and keyboard arrows provide alternatives. Nonpersonal forms explicitly explain why they do not change by person. A muted ∅ denotes an empty ending. Reduced motion preserves direct dragging and snaps programmatic changes.

Typed autocomplete searches **2,638 dictionary infinitives**, including compounds, by Azerbaijani word/stem or English meaning. The user must choose a dictionary entry; unknown words, non-verbs and prototype property names cannot reach the generator. The defective copula `imək` remains searchable but is excluded from ordinary generation, leaving **2,637 supported verb entries**. Invalid deep links remain inactive rather than silently showing a different verb. The current tense, person, polarity and question setting are reloadable in the URL.

The rule engine covers **39 form families**: the principal tenses and their past/reported forms, imperative, optative, necessity, conditional, analytic ability, participles, verbal adverbs, verbal nouns, possessed participles and all five oblique infinitive cases (the uninflected infinitive is the nominative). Positive/negative and personal question forms are available where appropriate. This is broad standard coverage, not a claim to include every voice, dialect, register or possible combination. Morphological voice derivatives remain separate dictionary infinitives.

`dist/conjugation-engine.js` applies vowel harmony, buffers, stem alternations, future and infinitive softening, person endings and negation. `scripts/build_conjugation_wheel.py` builds the dictionary gate, source-supported stems, inherited compound profiles and compact exact-form evidence masks from the existing English Wiktionary/Kaikki snapshot. Explicit additional t/d profiles are recorded in `scripts/conjugation-stem-review.json`. Forms matching the corresponding source table cell are labeled **mənbədə göstərilib**; all other forms are labeled **qayda ilə qurulub**, with provenance and limits in `conjugation-attribution.json`. Malformed table spellings are not blindly copied. New rules and profiles are AI-assisted editorial work, not comprehensive native-speaker verification.

All 991 original archive records remain accessible in an expandable section on the page, with their existing search, pagination and download. Opening a supported archived form selects its actual tense, person and polarity. Unsupported forms still open their preserved archive results. Page navigation suspends the map and cleans up active gestures; returning restores it.

Map pinch gestures transform the existing SVG/canvas drawing during movement and commit the layout once at release. They work when starting on a word or region label, retain the midpoint anchor, and do not rebuild the touched DOM on each pointer movement. Pinching inward beyond the fitted group enters the wider atlas instead of stopping at 1×. The original dictionary, grammar archives and permanent atlas coordinates are unchanged.

    node tests/conjugation-data.cjs
    node tests/conjugation-english.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/conjugation-meaning.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/conjugation-page.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/conjugation-suffixes.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/pinch-zoom.cjs

## Persistent word galaxy

The overview groups the vocabulary into **10 regions and 76 smaller groups**. Each headword has a fixed position in three dimensions. At the widest scale, region labels, clouds of words and a small selection of routes show how to start exploring. Zooming in reveals individual words and their recorded links. Spatial placement helps with navigation. The lexical relationship between two words comes from a typed dictionary link.

**Follow a route.** Select a line between two regions, or open **Bölgələrarası əlaqələr** to browse all **45 inter-region routes** with the full set of filters enabled. A route counts the word connections that cross that pair of regions. The panel breaks its total down by relationship type and offers up to four actual word pairs whose endpoints have bilingual definitions. Select either word to open its entry or either region to visit it. For example, enable only antonyms and open *Məkan və zaman ↔ Anlayışlar* to find *qış* (winter) and *yay* (summer). Changing the filters updates the map, counts and examples together.

**Move around the atlas.** On a phone, drag with one finger to pan. With two fingers, move the map, pinch to zoom and twist to rotate around the point between your fingers. Enable **Orbit** and drag in any direction for a full 360° turn. Lift your finger and drag again to keep rotating. Tap **Bütöv xəritə** to return to the whole map. On desktop, drag to pan and use the wheel or the zoom buttons to change scale. With keyboard focus on the map, the arrow keys pan, `+` and `-` zoom, and `Home` returns to the whole atlas. With Orbit active, the arrow keys rotate the camera. Enter or Space opens a focused word. The system reduced-motion preference makes camera and word transitions immediate.

**Trace a word connection.** Open a word from search, the map or a route example. Its direct neighbours gather around it. Hover over a neighbour or focus it with the keyboard to highlight the line back to the selected word. Where two words have multiple active relationship types, their coloured paths remain individually visible. Select the neighbour to follow it, or expand the definition sheet for the list of connections. The five labelled colour dots below the word card filter the map by relationship type.

The layout comes from `scripts/build_galaxy.cjs` and `scripts/galaxy/taxonomy.cjs`. Editorial anchors, definitions, documented neighbours and word formation determine group placement. Each polysemous word has one primary map location. The compact codes in `dist/galaxy-data.js` place spelling-dictionary entries after the dictionary words in each group. Earlier words keep their offsets from their group centres as the layout grows. The layout attribution lists placement methods and counts. [Galaxy attribution](dist/galaxy-attribution.json)

At wide scales, `dist/atlas-routes.js` groups the dictionary graph by region pair and relation type. It counts repeated or reversed copies of the same typed word pair once. The default map draws up to two routes per region, while the panel can browse every region pair with matching links. At word scale, Canvas draws the stationary context and SVG connects the moving bubbles at their current positions. The animation settles when the words come to rest.

Rebuild the current additions and atlas:

    python scripts/build_additions.py
    node scripts/build_galaxy.cjs
    python scripts/version_assets.py

The committed `scripts/galaxy/layout-base.json` preserves all 19,652 earlier coordinates. New entries extend their topic clusters without moving existing words.

## Gathering connections and 567 more words

Tapping a word gives it a warm amber fill and dashed halo. Its direct connections rapidly gather into a compact local arrangement, while the selected word travels from its current position into the center of the usable map area. Synonyms, antonyms and root-family words are placed before ending and topic connections. The stronger, damped spring attraction retains contact rebound and dragging, then settles to rest. Contact and screen-boundary constraints prevent bubbles from overlapping or escaping the usable stage. While a bubble is being dragged the group can respond; releasing it restores the selected center. Only close-up display coordinates change. Pinch, wheel and zoom controls enlarge that same arrangement; background dragging pans it. The fit control restores the entire family and recenters it. Background touch movement cannot exit this view. Use Kainat or an explicit region button to return to atlas exploration.

The arrangement measures available screen space and reserves the search, definition and map-control areas. All 19 connections of `gözəl`, including the opposite cluster's `çirkin`, fit a 390 × 844 phone. Larger families shrink to fit together as one zoomable group, with no paging or neighbor cap. For example, all 132 neighbors of `tibb` gather at once. Small circles gain labels as they are enlarged. Extremely short embedded windows can pan the complete group when it cannot physically fit. No documented relation is silently omitted; the expanded sheet also lists the complete set. Reduced motion places bubbles directly in their gathered slots. Pointer jitter below six map pixels is ignored, active gestures are cleaned up on selection/resize/backgrounding, and pointer coordinates are converted into SVG coordinates to support scaled displays.

`dist/additions.js` adds **567 single-word headwords**: 114 medicine, 121 biology, 120 earth science, 68 mathematics, 86 engineering and 58 arts/crafts entries. Every addition has an original Azerbaijani and English definition and an explicitly labelled topic link. Five variants already represented were excluded. No conjugations, cases, plurals or invented synonym/root links were added. The definitions are AI-assisted editorial material with limited terminology spot-checks, not a claim of comprehensive linguistic review or frequency ranking. Source records and exclusions are in `scripts/content/additions`; attribution is in `dist/additions-attribution.json`.

The prior data layers, both grammar archives, all earlier nodes and edges, daily-word schedule and quiz bank remain unchanged. `dist/word-count.json` gives current totals; `nominal.js` keeps its original historical separation counts.

## Vocabulary and sources

At the vocabulary-expansion checkpoint the main web contained **20,219 distinct dictionary entries**, including 17,707 single words and 2,512 phrases or compound terms. Case, plural and possessive inflections are excluded from this total. The earlier expansion added **6,744 distinct dictionary headwords**, without generating new conjugations or noun paradigms. Its source definitions come from Turkish and Russian Wiktionary through Kaikki; the displayed definitions are now Azerbaijani and English. This is a dictionary collection, not a frequency ranking.

The existing 32,659-row collection is preserved byte for byte in `dist/data.js` and `dist/lexicon.js`. The app moves 538 exclusively inflectional entries out of the main search, graph, random picker and dictionary. `dist/grammar.js` holds 991 verb–form records, including separately archived verbal senses of homonyms. Base verbs and derived infinitives such as `eləmək`, `etdirmək` and `alınmaq` remain in the main web. Negative infinitives belong in Grammar. Independent noun/adjective senses remain in the web. Nominal inflections are preserved separately in Forms.

The **qrammatika** tab searches by base or conjugated form, groups records by base verb, links back to the word web and offers `grammar-archive.json` for later development. That export includes the archived senses, tags, original associated rows and relationships. It is a preserved starting point, not a complete conjugator. Old bookmarks are retained; saved conjugations open Grammar. Old word links resolve to their base where available, or open the archive. A conjugation entered in main search offers its base and an explicit Grammar shortcut.

`dist/vocabulary.js` contains the additional headwords and documented connections, including links from older entries to newly available words. Imported material is CC BY-SA 4.0. Source editions and headwords are stored per entry. The main meaning card displays Azerbaijani and English together and links to the original source page. Original bilingual definitions and 52 authored examples remain intact.

Attribution, adaptations and dated source hashes are in `dist/LEXICON-LICENSE.txt`, `dist/lexicon-attribution.json` and `dist/vocabulary-attribution.json`. No roots or synonyms are inferred merely from shared spelling or glosses.

Rebuild the original import and subsequent non-destructive views with Python 3:

    python scripts/import_lexicon.py /path/to/az-enwiktionary.jsonl dist/data.js
    python scripts/separate_grammar.py /path/to/snapshot-directory

The latter directory must contain `az-enwiktionary.jsonl`, `az-trwiktionary.jsonl` and `az-ruwiktionary.jsonl`, from these Kaikki indexes:

- https://kaikki.org/dictionary/Azerbaijani/index.html
- https://kaikki.org/trwiktionary/Azerice/index.html
- https://kaikki.org/ruwiktionary/Азербайджанский/index.html

## Headwords and Forms

The **formalar / hal və cəm** tab preserves nominal inflections separately from the web. `otaqda`, `otaqdan` and `otaqlar` resolve to `otaq`; they are not separate headwords. This removes **21,092 inflection-only entries** from the previous 40,746-entry main view and merges **two capitalization aliases**, leaving **19,652 entries**. The single-word count is **17,140**; **2,512** entries contain spaces and are phrases or compound terms. This is a count of dictionary headwords, not word senses or a frequency-ranked vocabulary list.

The non-destructive `dist/nominal.js` overlay uses documented source analyses, not suffix stripping. It retains independent derived words such as `kitabça`, `müəllimə`, `gözlük` and `elətdirmək`, lexicalized adverbs, borrowed lexical plurals, and homonyms such as `ölüm` (death), `sənə` (year), `məni` (sperm) and `gəlir` (income). Their grammatical readings are kept only in the archives; obsolete form labels and form-only graph links are suppressed. Words such as `dollar` and `çalar` are not removed merely because they end in `-lar`.

Forms contains **21,145 word–base records across 21,141 spellings**, including separately archived senses of homonyms that remain in the web. Each analysis has Azerbaijani and English explanations; alternate analyses can be expanded. Search by a form, base or meaning, browse in pages, and open the base in the graph. Saved forms are retained and open the appropriate archive. Old form links resolve to the base when available. `dist/nominal-archive.json` exports these analyses together with their original rows and relationships. The existing 991-record verb archive is unchanged.

All original data layers, all 795 recent additions and the frozen daily/quiz data remain byte-for-byte intact. `dist/word-count.json` records the count policy, source hash and preservation hashes. The archive is a preserved dataset for future grammar development, not a complete case generator. The source dictionary and translation limitations described below still apply.

Rebuild from the same English Wiktionary snapshot:

    node scripts/export_nominal_input.cjs /path/to/pre-nominal-view.json
    python scripts/build_nominal.py /path/to/pre-nominal-view.json /path/to/az-enwiktionary.jsonl

`nominal-reviewed-forms.json` records explicit plural/pronoun corrections; `nominal-translations.json` supplies three missing lexical translations. The source export deliberately omits the nominal overlay so rebuilds always start from the preserved earlier view.

## Definition-to-relation audit

`dist/relations.js` adds a non-destructive layer of **763 connections**: **505 synonyms, 168 documented root/derivation links, six antonyms and 84 type/part/topic links**. Nineteen redundant yellow links are replaced by more specific relationships; three existing synonym links gain explicit sense context. The graph has **19,855 edges** across the same **20,219 headwords**. **417** previously isolated words now have a connection. `şallaq ↔ qamçı` is green in both directions, supported by the Turkish entries' shared `kırbaç` sense and the English `whip` gloss. Clicking through a relationship shows its Azerbaijani/English sense and actual source links.

All 20,219 definitions were scanned for references to existing headwords. Of 2,488 missing candidate synonym links, 860 had matching part of speech and an English gloss in common. Every one of those 860 received an AI-assisted editorial decision: 494 accepted for a specified sense and 366 held. The remaining 1,628 matches are not asserted as synonyms. Another 824 explicit dictionary/etymology candidates were screened; loose related-term metadata and erroneous source classifications are held. Source labels alone are insufficient: for example, a hippopotamus is a mammal, not a biological amphibian, and `titrləmə` (titration) is not derived from `titrəmək` (trembling).

Thirty-one explicit bilingual definition corrections resolve polysemy and translation failures, including `miz` (furniture table), `artikl` (grammatical article), `ban` (rooster's crowing), `küncüd` (sesame) and `xaya` (testicle). The original dictionary layers, grammar archives, frozen daily/quiz pool and every galaxy coordinate remain unchanged. This is an AI-assisted, candidate-based review, not professional validation of the entire lexicon. Synonymy is reciprocal and sense-specific; no transitive closure, blanket English-gloss matching or inferred suffix roots run in the browser.

The two definition review files, `scripts/content/relations/source-review.json` and `manual.json`, preserve explicit decisions and reasons. `dist/relations-attribution.json` includes source excerpts, hashes, accepted/held counts and limitations. Rebuild the reviewed overlay and cache keys without re-laying out the galaxy:

    node scripts/build_relations.cjs
    python scripts/version_assets.py

To repeat source extraction, use `scripts/audit_relation_sources.py` with the original six offline Kaikki snapshots and a nine-argument `createModel` export (nodes, word-pair edges and aliases), deliberately excluding the new relations overlay. Candidate extraction does not approve a relation.

## Earlier vocabulary and relationship review

`dist/review.js` adds **1,086 distinct words and expressions**: 545 additional headword entries from French, German and Kurdish Wiktionary, plus 541 explicitly glossed derived/related terms from English Wiktionary. Infinitive verbs remain eligible; conjugation-table forms and negative inflections are excluded. Original source-language text is preserved in the source data; the UI uses the bilingual display layer. Existing `data.js`, `lexicon.js`, `vocabulary.js` and the Grammar archive remain unchanged.

Semantic edges are reciprocal, never globally transitive. Their source sense, part of speech, register and source page are retained. Clicking a relationship displays this context in the meaning card. Different words can have different numbers of documented synonyms. A reviewed six-word temporal-sense family links `həmişə`, `daim`, `daima`, `hər vaxt`, `hər zaman` and `hər an`; this is an explicit editorial group, not graph-wide synonym closure.

The audit found eight pairs with contradictory synonym/antonym labels and three additional incorrect talkative/silent synonym links. Eleven targeted corrections resolve these. General conflict handling preserves but suppresses unresolved contradictory pairs for later review; none remain after this review. See `dist/relationship-audit.json` for the changes, references, source versions and hashes. It is a targeted audit, not a claim that every dictionary relationship has been reviewed by a linguist.

Reproduce with the three earlier snapshots plus `az-frwiktionary.jsonl`, `az-dewiktionary.jsonl`, `az-kuwiktionary.jsonl` and their `*-source.json` metadata files:

    python scripts/expand_and_review.py /path/to/snapshot-directory

## Azerbaijani and English definitions

At that checkpoint all 20,219 main entries displayed Azerbaijani and English together. Search previews, library rows, additional senses, grammar records and relationship explanations also use these two languages. The original source data remains byte-for-byte unchanged, including the Grammar archive.

`dist/bilingual.js` stores exact-source-text translation pairs and editorial definitions. The build fails if any required translation is missing. Existing bilingual entries remain intact. Missing definitions and additional senses use cached Google Translate results and 922 AI-assisted editorial translations (plus two source typography corrections); visitors never call a translation service. Machine-translated primary definitions carry a discreet label. Common selected entries have edited definitions; the full translation corpus has not received a linguist's review.

The model localizes the active word records before English/Azerbaijani meaning search and rendering. Original records and source citations remain accessible separately. Russian and other source-language glosses are never used as a display fallback. `dist/bilingual-attribution.json` records coverage, translation method and the cache hash. Translated dictionary material retains the source CC BY-SA 4.0 attribution.

Rebuild with the source snapshot and translation cache:

    node scripts/export_bilingual_snapshot.cjs /path/to/model.json
    python scripts/translate_definitions.py /path/to/model.json /path/to/translation-cache.jsonl
    python scripts/build_bilingual.py /path/to/model.json /path/to/translation-cache.jsonl

The translator numbers each batch and checks alignment before saving; results are reusable across retries. It stops on service rate limits and preserves completed work. Editorial definitions are maintained in `scripts/definition-overrides.json`; exact-source-text translation edits are maintained in `scripts/translation-edits.json` and applied by both scripts.

## New vocabulary, daily word and quiz

This update adds **795 distinct lexical entries**: 732 single words and 63 established multiword terms, covering science, medicine, technology, finance, arts, education and everyday social life. They have original Azerbaijani and English explanations, with AI-assisted editorial attribution. Duplicate headwords, overlapping additions and four spelling variants of existing words were excluded. No conjugations or generated nominal forms were added. Each entry has a topic connection to an existing word; these connections make no synonym or root claim.

Sources and spelling checks are documented in `dist/expansion-attribution.json`. The references support selected terminology and spelling, not a claim of full linguistic review. Earlier data, translation overlays and the Grammar archive remain byte-for-byte intact. The new data is separate in `dist/expansion.js`, built from the records in `scripts/content`.

**Günün sözü** shows the same daily word to everyone, changing at midnight in `Asia/Baku`. Its editorial rotation draws from advanced literary and academic headwords with both Azerbaijani and English meanings, without repetition during a cycle. The visible page checks for a date change every 30 seconds and when returning to the app. Opening the daily card refreshes it immediately. Both meanings, available examples, and a link into the word web are provided. This is a local calendar calculation; it needs no account, network request or scheduled automation.

**Özünü sına** gives ten-question rounds drawn from 75 explicitly written bilingual definition questions, including 15 on newly added vocabulary. Each question has three individually selected distractors and one answer. Choices are shuffled, questions do not repeat within a round, and feedback explains the answer in both languages. The result view links every word back to the graph and offers a missed-word-only retry. Closing the quiz keeps the current round in memory; reloading starts a fresh round. Best scores and the number of completed full rounds are saved in this browser, with a session-only fallback if storage is unavailable. Reviews do not inflate the best score. No timer or external tracking is used.

Build these additions:

    python scripts/build_expansion.py
    python scripts/build_learning.py

`daily-words.json` is deliberately frozen; ordinary rebuilds must not reshuffle it. `quiz-content.tsv` contains the authored clues and distractors.

## Interaction

Blue = root/family/derived word; green = synonym; red = antonym; dashed purple = spelling/ending similarity; gold = documented topic or semantic relationship. The persistent atlas shows the whole collection at overview scale; the selected-word layer gathers direct connections, and the definition sheet lists every direct connection. Main search covers the main collection; Grammar and Forms have their own searches. Azerbaijani, diacritic-free and English searches are supported. Exact Azerbaijani spelling takes priority. Bookmarks stay in the browser.

The pause/play button is removed. Spring interactions are always enabled, with damped rebound that settles to a stopped position. Hidden documents suspend work until visible again, and the OS reduced-motion preference is respected.

The fixed-step spring simulation uses scale-aware hard contact constraints and collision impulses. Separation runs at initialization, during physics, before rendering, and along pointer-drag paths, including while paused. Collision bounds include maximum bubble squash/stretch. Degenerate piles have a deterministic non-overlapping recovery path. Bubble labels and word-type labels stay inside their bubble. The selected-word control returns to its permanent map location and gathers its connections; the universe control shows the entire atlas.

## Verification

The route tests cover counts by relationship type, duplicate and reversed links, region coverage and filter changes. The panel checks open real word pairs and visit their regions. Camera tests exercise orbit and keyboard controls, and tracing tests check the live paths between a focused neighbour and the selected word.

    node tests/atlas-routes.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/camera-orbit.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/atlas-route-panel.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/atlas-word-traces.cjs

The complete-web checks cover individual word links, including long lines crossing the viewport, exact endpoints on moving bubbles, dense families, non-overlap, zoom, pan and settling on phone, landscape and desktop layouts.

    node tests/complete-web-data.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/complete-web-interactions.cjs

The atlas-continuity regressions follow specific words from dots through the former 0.20 zoom threshold into fully labeled circles, comparing every center against the permanent projection. DOM/canvas checks cover every intermediate zoom frame, actual drawn circles, line endpoints, transparent hit targets, touch selection, round-trip zoom, pinch/pan, reduced motion and idle rendering.

    node tests/atlas-continuity.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/atlas-zoom-interactions.cjs

The `zorakılıq` regression reproduced both exits from the magnetic view: zoom controls and one-pixel background touch jitter. Tests now cover its exact five connections, centered selection, line endpoints tied to rendered bubbles, viewport containment, and selection through search, bubble taps, history, URL hashes and overview points. They also check gesture continuity and rapid reselection.

Browser assets receive content-hashed query keys via `scripts/version_assets.py`. Re-run it after editing served JS, CSS or the icon. An already-open older tab still needs one refresh to load the corrected page.

Node tests cover all entries' definitions and provenance, exact/transliterated/English search, dictionary counts, source forms, unique valid edges, bounded neighborhoods, spring overshoot, contact rebound, and separation on every sampled frame. Collision tests include coincident starts, 48-body piles, maximum scale/stretch, dragging through neighbors, paused dragging and release. DOM tests cover automatic meaning cards, bookmarks, search, filtering, pagination, pinch, drag/cancel, resize and reduced motion.

The DOM interaction checks exercise map behaviour. Use a browser to inspect typography, contrast and label placement at desktop and mobile widths.

    NODE_PATH=/path/to/linkedom/node_modules node tests/selection-magnet.cjs
    node tests/additions-data.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/gathering-interactions.cjs
    node tests/galaxy-data.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/galaxy-interactions.cjs
    node tests/nominal-data.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/nominal-interactions.cjs
    node tests/learning-data.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/learning-interactions.cjs
    node tests/bilingual-data.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/bilingual-interactions.cjs
    node tests/relationships.cjs
    node tests/relation-audit-data.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/relation-audit-interactions.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/relationship-interactions.cjs
    node tests/grammar-data.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/grammar-interactions.cjs
    node tests/expanded-lexicon.cjs
    node tests/word-info-and-physics.cjs
    node tests/collision-constraints.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/interactions.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/responsive-interactions.cjs

## Explicit reference entries and selection sizing

The reference layer adds 1,372 headwords and expressions, bringing the map to 21,591 entries. Each has an Azerbaijani and English meaning and at least one reciprocal source-supported connection. The source records explicitly supply a standalone meaning, an inline gloss (such as `nazil etmək` and `nazil olmaq`), or a sense-level synonym. Synonym-derived entries carry a usage note limiting the imported definition to that source sense. Public gloss translations are machine-assisted; the two nazil expressions have editorial Azerbaijani definitions. Original dictionary, grammar archives, and definitions are preserved. The fixed atlas baseline now includes all 20,219 prior positions, so adding the reference layer does not shift existing words.

`references-attribution.json` records provenance per entry. `scripts/content/reference-audit.json` retains 5,609 unresolved references without enough evidence for an independent definition. These are research candidates, not invented meanings or synonym claims. Known inflections, archived forms, and capitalization duplicates are excluded. The audit covers explicit structured lexical references and linked inline glosses in the six existing Kaikki source snapshots; ordinary words appearing in definition prose are not automatically treated as lexical entries or synonyms.

The selected circle uses a consistent smaller default radius, with whole-word type sizing. Zoom commits use the new layout's target radius directly, rather than multiplying an unfinished growth radius; zooming in, out, and resetting stay consistent while ordinary selection retains continuous motion. A fresh real-time animation clock is started after idle periods, preventing newly selected words from immediately sleeping at unfinished positions and sizes.

    node scripts/export_reference_model.cjs /tmp/reference-model.json
    python scripts/audit_references.py /tmp/reference-model.json /path/to/kaikki-snapshots /tmp/reference-candidates.json
    python scripts/build_references.py /tmp/reference-model.json /tmp/reference-candidates.json scripts/content/reference-audit.json /path/to/translation-cache.jsonl
    node scripts/build_galaxy.cjs
    python scripts/version_assets.py
    node tests/reference-completion.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/selection-sizing.cjs

## Camera follows the selected anchor

The camera follows the selected word from its visible position to its permanent three-dimensional location. The background stars and static connection endpoints share the same camera transform. On a slow first paint, subsequent frames still show the approach. Mobile address-bar and orientation changes retarget the flight at its current progress. Hiding the page suspends it until the map is visible again.

    NODE_PATH=/path/to/linkedom/node_modules node tests/camera-selection.cjs

## Visible arrivals and equal family bubbles

Newly related words start at their projected map positions. During the approach, even a nearby word pulls back far enough for its inward journey to be visible. Fast-moving words trail their relationship colors and their lines become visible as they approach. Pinching or dragging the map releases pending arrivals. Tapping a moving word redirects the camera from the position you can see.

All circles in the gathered family use the same radius as the selected circle. Large groups extend across the map, and the caption invites panning to see the outer rings. Direct connections have rounded ends and a 4.05 px stroke in ordinary families. When a word has hundreds of neighbors, its spokes grow thinner and fade as their destinations leave the screen. Focusing a neighbor highlights its own connection.

    NODE_PATH=/path/to/linkedom/node_modules node tests/visible-arrivals.cjs

## Daily and practice word races, and offline installation

The menu's **Söz yarışı** offers **Gündəlik / Daily**, a shared challenge rotating at midnight in Asia/Baku, and **Məşq / Practice**, repeatable random challenges. **Yeni sözlərlə məşq** starts a fresh pair while keeping the daily challenge unchanged. Practice avoids repeating either word from the immediately preceding round and skips recently played pairs when alternatives exist. Daily and practice scores use separate IDs; a practice pair can also be explicitly replayed to improve its record. The committed bank contains 340 challenges with documented 3–5-edge routes. Players may tap any readable visible map word, including unrelated words, and find their own route across galaxy regions. Manual pan, zoom, bubble dragging, galaxy navigation and search are disabled during the race; automatic camera motion after a word selection remains enabled. Each word-selection tap (including selecting the same word again) and each valid Back action counts; pan/zoom gestures do not. Search, dictionary selection, quiz jumps, grammar routes and relationship chips cannot bypass the map during a race. Timing starts after the starting word reaches the center and ends after the selected target reaches the center. The timer continues while the app is in the background.

Fastest time and fewest taps are ranked independently in local storage, with routes recorded and results shareable as text. There is no online leaderboard or account synchronization. Screen size and device speed can affect scores. Challenge IDs include a hash of the bank so an updated bank cannot overwrite scores for a different route. Reloading abandons an unfinished run; completed results remain on the device. The engine checks documented graph reachability but prescribes no route or same-neighborhood restriction. There is no claim that its documented path is globally shortest under the rule allowing unrelated visible-word jumps.

**Oflayn istifadə üçün yüklə** downloads the full static application, dictionary, grammar archives, game data, attribution and icons (about 56 MiB). It is an explicit download, not an automatic large transfer. A service worker checks each file against its build-time SHA-256 before atomically marking a package ready. Login/error responses and partial downloads cannot replace the previous complete package. The current and previous completed versions are retained; older packages are pruned. Online navigation fetches the current page, with the completed package as an offline fallback. A versioned script or stylesheet is served from the package only when its requested content hash matches; a current page never silently receives an older same-name script. Older packages without hash metadata remain usable through digest validation. Updates reuse unchanged verified files from the previous package. An available service-worker update exposes a manual update prompt in the menu; refresh after downloading an update. Browser storage eviction or clearing site data requires another download.

On iPhone: Share → Add to Home Screen, then open that installed app and complete its offline download. Other supporting browsers expose an install button. The AZ network logo has 192/512 px maskable PNGs and a 180 px Apple touch icon. This Site retains its existing access permissions. An initial online visit and completed download are required; source links to external dictionaries still require internet. Installed browser behavior and airplane-mode reopening have not been visually tested because managed browser tooling is unavailable. Automated service-worker tests use a simulated cache/network, not a real phone.

Build order after any served-file changes:

    node scripts/build_race.cjs
    python scripts/version_assets.py
    python scripts/build_offline.py
    node tests/race.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/race-ui.cjs
    NODE_PATH=/path/to/linkedom/node_modules node tests/race-finish.cjs
    node tests/offline.cjs

Origins and frequency research are deferred under the user's race-then-offline priority. Unpublished research is saved outside `dist` in `/workspace/soz-sources`; the map, dictionary relations and word metadata have not been changed in this release.

Offline download compatibility: some hosts redirect `/index.html`, so the package fetches the canonical scope root for that file and saves it under both cache aliases. SHA-256 validation still checks the original page bytes. The download button checks for an updated worker before starting; download timeouts reset with progress. The offline test reproduces the index redirect and confirms the downloader never requests that redirecting URL.

Race navigation lock: the renderer blocks drag, pinch, wheel and map-navigation keys during a race, as well as public galaxy/zoom actions. Disabled/hidden controls and the selection guard also block search and navigation shortcuts. A plain bubble tap and the existing counted Back action remain valid. Ending the race restores ordinary map navigation.

    NODE_PATH=/path/to/linkedom/node_modules node tests/race-navigation-lock.cjs

Update recovery: the original cache-first navigation and query-insensitive asset lookup could keep an installed app on old race rules. The worker now prefers live HTML when online and validates versioned asset matches. Old completed packages remain immutable offline snapshots. Reopening an already old controlled tab may still need one offline update and reload to migrate to this behavior; no reinstall is required.

    NODE_PATH=/path/to/linkedom/node_modules node tests/race-practice.cjs
