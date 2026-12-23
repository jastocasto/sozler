#!/usr/bin/env bash
# The repository normally ships prebuilt. Regenerate this edition only where
# the checked-in package still predates the source changes.
set -euo pipefail
cd "$(dirname "$0")/.."
if grep -Fq 'GNOME GTK · masaüstü və proqram əmrləri' dist/verification.js &&
   grep -Fq 'I took water with me.' dist/reading-examples.js; then
  exit 0
fi

export PYTHONDONTWRITEBYTECODE=1
export NODE_OPTIONS=--max-old-space-size=5248
python3 --version
node --version
mkdir -p .cache/review-baseline
cp dist/soz-core.json dist/galaxy-data.js .cache/review-baseline/
python3 scripts/build_verification.py
node scripts/build_runtime.cjs
node scripts/check_dictionary_release.cjs --review-baseline
python3 scripts/audit_definition_coverage.py --require-ranked --update-report
python3 scripts/version_assets.py
python3 scripts/build_offline.py
python3 tests/ranked-coverage.py
bash scripts/run_tests.sh tests/{context-companions,verb-cases,ranked-review,ranked-readings,context-repairs,context-search,search-misspelled,translation-readings,usage-translation,translation-offline,offline,offline-update,settings-coverage,progress-keeper,edge-evidence-ids}.cjs || {
  for report in .cache/test-logs/*.txt; do
    grep -Eq 'Error|FAIL|Assertion|Exception' "$report" || continue
    echo "$report"
    tail -c 1750 "$report"
  done
  exit 1
}
