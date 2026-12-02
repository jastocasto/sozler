'use strict';
const assert = require('node:assert/strict');
const {gaps} = require('../scripts/build_settings_coverage.cjs');
const empty = gaps({}, {}, false, false);
assert.ok(empty.noDefinition && empty.noBilingual && empty.noConnection && empty.noPopularity && empty.noLevel);
assert.equal(empty.onlyEndings, false);
const supplementary = gaps({en:' ', bilingualSenses:[{az:'ev', en:'house'}]}, {band:2, level:'A2'}, true, false);
assert.deepEqual(supplementary, {noDefinition:false, incompletePrimary:true, noBilingual:false, noConnection:false, noLevel:false,
  noPopularity:false, noAz:false, noEn:false, onlyEndings:true, noRank:true});
const separate = gaps({en:'light', bilingualSenses:[{az:'yüngül'}]}, {rank:200, band:5, level:'A1'}, true, true);
assert.ok(separate.noBilingual);
assert.ok(separate.incompletePrimary);
assert.equal(Object.values(separate).filter(Boolean).length, 2);
require('node:child_process').execFileSync(process.execPath, [require.resolve('../scripts/build_settings_coverage.cjs'), '--check']);
