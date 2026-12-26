// The standalone translator and Kainat share the same verb readings.
import '../conjugation-engine.js?v=0b9fd4e7f72d0b6b';
import '../reading-matches.js?v=2c73a8da3b9bb9c6';
import '../recall-readings.js?v=d28ae90290842b73';
import '../obligation-readings.js?v=b165c21dcbcba785';
import {calendarReading} from './calendar-readings.js?v=93ff14a21b41e780';
import '../morphology.js?v=59e3bc318aac5641';
import '../permission-readings.js?v=21286ecabede9a6a';
import '../feeling-readings.js?v=86332ed44ace1668';
import '../outcome-readings.js?v=4a9dacb7eb47f966';
const {recallReading,protectRecall}=globalThis.SozRecallReadings;
const {obligationReading,protectObligation}=globalThis.SozObligationReadings;
export {protectRecall,protectObligation};
export const predicateReading=(text,lang)=>globalThis.SozReadingMatches.meansReading(text,lang)||
 globalThis.SozPermissionReadings.read(text,lang)||globalThis.SozFeelingReadings.read(text,lang)||globalThis.SozOutcomeReadings.read(text,lang)||calendarReading(text,lang)||recallReading(text,lang)||obligationReading(text,lang);
