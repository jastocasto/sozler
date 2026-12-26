// The standalone translator and Kainat share the same verb readings.
import '../conjugation-engine.js?v=6c8a3da80ae90327';
import '../reading-matches.js?v=4b0e87b4bccc48e3';
import '../recall-readings.js?v=998e6ef1d09c6c99';
import '../obligation-readings.js?v=b165c21dcbcba785';
const {recallReading,protectRecall}=globalThis.SozRecallReadings;
const {obligationReading,protectObligation}=globalThis.SozObligationReadings;
export {protectRecall,protectObligation};
export const predicateReading=(text,lang)=>recallReading(text,lang)||obligationReading(text,lang);
