# Azerbaijani typed without its alphabet

People write Azerbaijani on whatever keyboard they have. A phone with an English
layout gives `e` for `ə` and `s` or `sh` for `ş`. A Russian layout gives Cyrillic.
A Turkish layout has `ş` and `ğ` but no `ə`. Speech also leaks into spelling:
particles join the verb before them and final consonants change before a vowel.

Sözlər reads all of these as the same words. This page lists the rules. The rules
only *propose* spellings. The dictionary, word frequencies and the neighbouring
words decide which proposal, if any, is used. A word that no rule turns into a
known word is left exactly as typed. Nothing is ever forced.

The code is in `dist/typed-azerbaijani.js` (proposals, shared by the atlas
search and the translator), `dist/translator/keyboard.js` (the decision for
sentences) and `dist/model.js` (the decision for the atlas search).

## 1. Letters a plain keyboard lacks

| Standard | Typed as | Example |
|---|---|---|
| ə | e (rarely ä, a) | `gelirem` → gəlirəm |
| ı | i | `yazilib` → yazılıb |
| ö | o | `gorusek` → görüşək |
| ü | u | `gun` → gün |
| ğ | g, gh | `sag ol`, `bagh` → sağ ol, bağ |
| ç | c, ch, 4 | `cox`, `chox`, `4ox` → çox |
| ş | s, sh, w, 6 | `yaxsi`, `yaxshi`, `yaxwi` → yaxşı |
| x | x, kh, h | `khosh`, `hahis` → xoş, xahiş |
| c | c, j, dj | `javab` → cavab |
| j | j, zh | `zhurnal` → jurnal |
| q | q, g, k | `gardash` → qardaş |

A plain letter can stand for itself or for the letter it lacks, so `e` may be
`e` or `ə`. Only spellings that name a real word are considered. When several
do, the more frequent one wins, unless the neighbouring words point to another
(`seher tezden durdum` → səhər tezdən durdum, `seherde yasayiram` → şəhərdə
yaşayıram). When nothing decides, the word stays as typed (`bu seher`).

`ä` is the 1991 Latin letter for ə and always reads as ə.

## 2. Cyrillic

**The Azerbaijani Cyrillic alphabet (1958 to 1991)** maps letter for letter:

| Cyrillic | Latin | Cyrillic | Latin | Cyrillic | Latin |
|---|---|---|---|---|---|
| а | a | ј | y | ү | ü |
| б | b | к | k | ф | f |
| в | v | ҝ | g | х | x |
| г | q | л | l | һ | h |
| ғ | ğ | м | m | ч | ç |
| д | d | н | n | ҹ | c |
| е | e | о | o | ш | ş |
| ә | ə | ө | ö | ы | ı |
| ж | j | п | p | й | y |
| з | z | р | r | ю, я, ё | yu, ya, yo |
| и | i | с | s | ц | s |

A text that contains any of ә ғ ҝ ҹ ө ү һ ј is in this alphabet, and its
letters are read exactly. (`Мән бу ҝүн евдәјәм` → Mən bu gün evdəyəm.)

**On a Russian keyboard** those letters are missing, so writers type the nearest
Russian letter:

| Missing | Typed as | Read as |
|---|---|---|
| ә | е, э | e or ə, decided as in section 1 |
| ғ, ҝ | г, гъ, к | q or g, k or g: the reading that names a known word |
| ҹ | ч, дж | ç or c |
| ө, ү | о, у | o or ö, u or ü |
| һ | х | x or h |
| ј | й | y |
| јә | я | ya or yə, by vowel harmony |

So `мен бу гун евдеям` → mən bu gün evdəyəm, and `чох сагол` → çox sağ ol.
When no reading names a known word, the one that begins with the longest known
stem wins, because Azerbaijani adds endings to an unchanged stem.

The translator converts Cyrillic to Latin first, then applies every other rule.
Russian words in Cyrillic become their Latin transliteration and then go through
the Russian chat expressions the translator already knows (`я не знаю` → I don't
know).

## 3. Writing as it is spoken

* **Letters stretched for emphasis** are shortened to one or two: `coooox`,
  `salaaam`.
* **A joined particle** is separated when the first part is a finite verb:
  `bilirsenki` → bilirsən ki. The emphatic particle **a** voices a final q to ğ,
  so `atmışığa` (typed `atmisiga`) → atmışıq a. A word that is itself a real
  form, such as `uşağa` (to the child), is never split.
* **A personal ending on a noun or adjective** takes the stem's vowel harmony:
  `evdeyem` → evdəyəm, `isdeyik` → işdəyik, `burdayiq` → buradayıq,
  `xestedir` → xəstədir. The stem must be a known word.
* **Spoken forms** of common words have their own list
  (`dist/translator/spoken-forms.js`): `gəlcəm`, `harda`, `yoxdu`, `neynirsən`.
* **Clause-final particles** `a`, `ha`, `ey` and `axı` add emphasis, not
  content. The translator reads the clause without them and renders `axı` as
  "after all".
* **A Turkish-style apostrophe** before an ending is dropped: `Bakı'da` →
  Bakıda.

## 4. Compounds

A hyphenated headword is found whether it is typed with the hyphen, a space or
neither: `əməlli-başlı`, `əməlli başlı`, `emelli basli`, `əməllibaşlı`.

## 5. How a proposal is chosen

Each rule has a cost:

* 0 for a rule with one possible reading (Cyrillic letters, ä, a dropped apostrophe);
* 0.5 for a texting habit (sh, ch, gh, kh, zh, dj, w, 4, 6, stretched letters,
  joined particles, personal endings);
* 1 for a letter swap that a real word could also contain (j to c, g to q,
  k to q, h to x).

At most one costly swap is made per word. A proposal counts only if it names a
known word: a word in the chat vocabulary (`keyboard-data.js`), in the web
vocabulary (`keyboard-supplement.js`), or a regular inflection of a known stem
(`keyboard-paradigms.js`). Its score is the word's frequency bucket (log2 of its
occurrences), less four points per unit of cost, plus six for each neighbouring
word it usually appears with. The best proposal is used if it leads the next by
three points; otherwise the word is left as typed.

A spelling that is already a known word is changed only when the neighbouring
words show the writer left off a mark: `qalib` (winner) stays unless the
context needs `qalıb` (has stayed).

## 6. Where the word lists come from

* `keyboard-data.js`: the chat vocabulary and context cues, trained by
  `scripts/build_keyboard_readings.py` from the sources in
  `scripts/content/frequency/usage-sources.json`.
* `keyboard-supplement.js`: 34,066 spellings with ə ı ö ü ğ ç or ş that occur
  at least 200 times in a sample of Azerbaijani web text (FineWeb-2, `azj_Latn`)
  and dominate every other spelling of the same letters, plus the colloquial
  loanword headwords. Built by `scripts/build_keyboard_supplement.py` from
  `scripts/content/frequency/keyboard-web-counts.tsv`. It only adds words the
  chat vocabulary lacks and never overrides it.
* The atlas search uses every headword and search alias directly.

## Adding a rule

Add the proposal to `dist/typed-azerbaijani.js` with an honest cost, add an
example to `tests/typed-azerbaijani.cjs`, and run
`scripts/run_tests.sh tests/typed-azerbaijani.cjs tests/translation-chat.cjs`.
A new rule must not change any sentence that is already correct.
