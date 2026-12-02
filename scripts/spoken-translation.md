# Spoken Azerbaijani in Interpret

Interpret runs the Mozilla bilingual engine on the device. For Azerbaijani input it first expands supported conversational verb endings and can restore a missing question mark. The shipped adaptation consists of 154 spelling pairs and 41 logistic regression coefficients. Training runs locally. Inference adds no network service.

## Sources for this fit

| Input | Use |
|---|---|
| Nijat Zeynalov’s [47-book corpus](https://github.com/NijatZeynalov/Norvig-s-Spell-Checker-Algorithm-for-Azerbaijani-Language/blob/9b9037163379745764f8f12413487f309c12d65b/data/book_sentences_200k.txt) | Frequencies of printed verb forms. The source groups text from novels, reference books and four other fields. Some lines contain word fragments, so a full form must also pass the dictionary conjugator. |
| Peter M. Stahl’s [Leipzig web sample](https://github.com/pemistahl/lingua/blob/8aa23cd523c9e13464159e7f35571c1169c9ec94/src/accuracyReport/resources/language-testdata/sentences/az.txt) and Mozilla Common Voice’s [Azerbaijani Wikipedia sentences](https://github.com/common-voice/common-voice/blob/2e5d326e8e34e2365b80d6ff216d7788f5e448b4/server/data/az/wiki.az.txt) | Written forms and sentence punctuation. Together with the books, the trainer counted 2,156,125 written tokens. The Leipzig sample is training input for this project. |
| Söhbətgah 1 and 2, transcripts supplied by the site owner | The first 60 and 42 minutes respectively yielded 11,517 tokens. Dialogue provides evidence that speakers actually use the shortened endings. The training output contains no transcript passages. |
| Tatoeba contributors and Helsinki-NLP’s [Azerbaijani–English development split](https://github.com/Helsinki-NLP/Tatoeba-Challenge/blob/bd05f087e91e359a88594bd6d6c99a079e0ac621/data/dev/aze-eng/dev.txt) | Azerbaijani punctuation labels. English references are excluded from fitting. See the [publisher’s license and attribution notes](https://github.com/Helsinki-NLP/Tatoeba-Challenge/tree/bd05f087e91e359a88594bd6d6c99a079e0ac621#license). |
| Amerikanın Səsi, [video interview with Rasim Musabəyov](https://www.amerikaninsesi.org/a/rasim-musabeyov/3279453.html) | Usage evidence for the editorial rule treating *arxa plana keçmək* as losing prominence with abstract subjects. |

The punctuation classifier fits 2,021 distinct utterances with question cues, including 312 questions. A score above the 90% decision threshold permits marking a bare utterance as a question. Existing punctuation and recognizable embedded questions bypass this step. Source punctuation is a weak label, especially in automatic captions.

## Reproduce the fit

Download the pinned text files above as UTF-8. With the two original timestamped transcript exports, run from the repository root:

```sh
node scripts/train_spoken_forms.cjs \
  --written book_sentences_200k.txt --written az-web.txt --written wiki.az.txt \
  --captions 'sohbetgah1.txt@60' --captions 'sohbetgah2.txt@42' \
  --parallel tatoeba-dev.txt
python3 scripts/version_assets.py
python3 scripts/build_offline.py
```

Each caption cutoff is in minutes and excludes the cue starting at the cutoff. A written form needs two observations, a dictionary verb with the corresponding person and tense, and evidence for its contraction family. An alias that is itself a dictionary headword is excluded to protect words such as *gəlirsiz* (“without income”).

## Evaluation

Use the [separate Tatoeba test file](https://github.com/Helsinki-NLP/Tatoeba-Challenge/blob/bd05f087e91e359a88594bd6d6c99a079e0ac621/data/test/aze-eng/test.txt). The comparison excludes duplicate Azerbaijani source sentences and matches against the development file. The test runner uses the real browser engine twice, disabling the learned parameters on the first run. Four short lines from İTV and the Fərhad Pərvizi interview exercise recordings excluded from this fit. Earlier Sozler rules used material from these shows.

```sh
node scripts/evaluate_spoken_forms.cjs http://localhost:3000 tatoeba-test.txt tatoeba-dev.txt /usr/bin/chromium > comparison.jsonl
```

Scores below use SacreBLEU corpus chrF++ (word order 2, default character order 6). The metric measures overlap with one English reference. Azerbaijani pronouns often leave gender unspecified, and fluent English alternatives can receive different scores.

| Set | Sentences | Previous layers | Plus learned parameters |
|---|---:|---:|---:|
| Original Tatoeba conversational spellings | 25 | 70.26 | 73.22 |
| Tatoeba sentences with simulated contractions | 41 | 75.99 | 77.54 |
| Tatoeba questions with final punctuation removed | 50 | 57.85 | 58.30 |
| Tatoeba statements with final punctuation removed | 50 | 65.81 | 65.81 |
| Broadcast excerpts | 4 | 54.17 | 51.40 |
| Combined | 170 | 66.31 | 67.08 |

In the broadcast sample the interpreter still missed a programme title. The clause-level comparison and the broader bilingual meaning checks measure different things. Use a fresh recording and independent bilingual review before making claims about spontaneous speech generally.
