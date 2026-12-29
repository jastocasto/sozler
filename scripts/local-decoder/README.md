# Candidate decoder for both language directions

For a larger model, use the [offline development comparison](larger-models.md).
The browser decoder below has a specific tensor layout. Its exact byte
count is part of that layout and does not limit the comparison tool.

This worker is for the two exact Mozilla model releases
identified in dist/translator/device.js. It uses the same verified model,
lexical table and SentencePiece vocabulary as the standard worker. A pack
change, an unsupported browser, a long or marked-up passage or a worker
error uses Bergamot. There is no additional language pack or remote call.

Rebuild from the repository root with Zig 0.14.1 on PATH.

~~~sh
scripts/local-decoder/build.sh
python3 -B scripts/version_assets.py
python3 -B scripts/build_offline.py
node tests/translation-ranking.cjs
~~~

The C code uses the offsets in weights.h for these model layouts. For each
encoder and decoder layer, they locate the query, key, value and output
projection weights and biases, normalization vectors and two feed-forward
projections. Decoder rows also include the recurrent layer's weights, gate
bias and normalization vectors. The token embedding and output projection
are tied. The activations are quantized per vector with int16 by int8 dot
products and separate int32 lane sums. Model data stays in the original
byte layout. The worker never patches a downloaded model.

The JS decoder maintains at most eight live paths with recurrent states.
It orders completed paths by mean token log probability. For Azerbaijani input the worker scores English candidates by their
weighted agreement on character sequences, giving higher-ranked paths
more weight. Candidates that lose source figures or final punctuation
are ineligible when a complete alternative exists. For English input
the scorer uses 75 input and candidate features. Both directions also
compare explicit day/month pairs and weekdays with the source. The
development fit used 1,291 independent
groups, 4,638 candidate sentences and ridge penalty 1,150. Within each
group, subtract the mean from each feature and the sentence-level chrF++
reward. Concatenate the groups and standardize each feature. Divide the
fitted coefficients by each corresponding standard deviation for the
runtime scorer. Additive constants shared by all candidates can be omitted
when choosing the maximum. The coefficients contain no sentence data.

The mobile comparison used the recorded development material described
in scripts/spoken-translation.md. Compare changes with the previous
browser version. Check both directions, memory and latency. Archive
inputs locally. Never include private conversations, benchmark prompts,
human evaluation translations or competitor output in the training set.

Use `python3 scripts/local-decoder/choices.py az dev.jsonl` (or `en`)
to diagnose a development run. Each JSON line needs `split` equal to
`dev`, a `source`, a `reference`, and one to eight ordered `candidates`.
The `distinct_candidates` histogram counts different decoded strings.
The `higher_overlap_available` count identifies groups where a different
candidate would have scored higher against the development reference.
Higher overlap alone cannot establish that the meaning is better. Never
pass comparison passages, archived translations or private chats here.

To reproduce the coefficient fit from an independent training run, supply
a UTF-8 JSONL file in original group order. Each group has the English
source in `x`, a list of distinct Azerbaijani strings in `options` and the
aligned list of sentence chrF++ values on a 0–100 scale in `rewards`.
The original training run used five paths with a 0.42 sibling penalty
and rounded the rewards to three decimal places. Group indices equal to
5 modulo 8 are reserved before fitting. The local training file is
excluded from version control. Use NumPy, SentencePiece and scikit-learn.

~~~sh
python3 scripts/local-decoder/fit.py /path/to/training-groups.jsonl
node scripts/check_ranked_worker.cjs http://127.0.0.1:4173 /usr/bin/chromium
~~~
