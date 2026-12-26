// The standalone translator and Kainat share the same verb readings.
import '../conjugation-engine.js?v=6c8a3da80ae90327';
import '../reading-matches.js?v=58da72237c5b640c';
import '../recall-readings.js?v=998e6ef1d09c6c99';
import '../obligation-readings.js?v=b165c21dcbcba785';
import {calendarReading} from './calendar-readings.js?v=93ff14a21b41e780';
import '../outcome-readings.js?v=26cc49befe290641';
const {recallReading,protectRecall}=globalThis.SozRecallReadings;
const {obligationReading,protectObligation}=globalThis.SozObligationReadings;
export {protectRecall,protectObligation};
export const predicateReading=(text,lang)=>globalThis.SozOutcomeReadings.read(text,lang)||calendarReading(text,lang)||recallReading(text,lang)||obligationReading(text,lang);
