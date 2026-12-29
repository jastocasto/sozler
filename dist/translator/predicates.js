import {chatState} from './chat-states.js?v=c28e00eb19c0ef31';
// The standalone translator and Kainat share the same verb readings.
import '../conjugation-engine.js?v=0b9fd4e7f72d0b6b';
import '../reading-matches.js?v=5e16978f33ef6149';
import '../recall-readings.js?v=7f9e6aad5abd6e8d';
import '../obligation-readings.js?v=b165c21dcbcba785';
import {calendarReading} from './calendar-readings.js?v=e77f8281d7253f1d';
import '../morphology.js?v=59e3bc318aac5641';
import '../permission-readings.js?v=21286ecabede9a6a';
import '../feeling-readings.js?v=86332ed44ace1668';
import '../plan-readings.js?v=d165e8adb32041ff';
import '../state-readings.js?v=cb24e98d0f3754da';
import '../outcome-readings.js?v=4a9dacb7eb47f966';
const {recallReading,protectRecall}=globalThis.SozRecallReadings;
const {obligationReading,protectObligation}=globalThis.SozObligationReadings;
export {protectRecall,protectObligation};
export const predicateReading=(text,lang)=>globalThis.SozReadingMatches.meansReading(text,lang)||
 globalThis.SozPlanReadings.read(text,lang)||globalThis.SozPermissionReadings.read(text,lang)||globalThis.SozFeelingReadings.read(text,lang)||globalThis.SozStateReadings.read(text,lang)||
 globalThis.SozOutcomeReadings.read(text,lang)||calendarReading(text,lang)||recallReading(text,lang)||obligationReading(text,lang)||chatState(text,lang);
