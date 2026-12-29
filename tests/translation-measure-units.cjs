'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {quantityCheck}=await import('../dist/translator/quantity-checks.js');
 const {englishConsensus,preferDetails}=await import('../dist/translator/candidate-ranking.js');
 const {prepareMeasurements,restoreMeasurements}=await import('../dist/translator/measurements.js');
 const same=[
  ['750 ml','0,75 litr'],['1000 mg','1 qram'],['1.4 kg','1400 qram'],['one liter','1000 ml'],
  ['0.75 million manats','750 000 manat'],['0.05 billion','50 milyon'],['0.001 kg','1000 mq'],
  ['2500 m','2,5 km'],['3.5 centimeters','35 mm'],['12 cm','12 sm'],['0.6 m','60 sm'],
  ['1.75 km and 500 ml','0,5 litr və 1750 metr'],['45 seconds','45 saniyə'],
  ['65 km/h','saatda 65 kilometr'],['65 km per hour','65 km/saat'],
  ['14 m/s','saniyədə 14 metr'],['16 meters per second','16 m/san'],
  ['45 mph','saatda 45 mil'],['22 miles per hour','22 mil/saat'],
  ['18 km in 3 hours','3 saatda 18 km'],['80 km in two hours','iki saatda 80 km'],
  ['43 km/h (27 miles per hour)','saatda 43 km (saatda 27 mil)'],
  ['-8 °C','mənfi 8 dərəcə Selsi'],['-5 degrees Fahrenheit','−5 °F'],
  ['the nineteenth century','XIX əsr'],['17th-century','XVII əsrə'],['21st century','21-ci əsr'],
  ['12th century','XII əsrdə'],['9th century','IX əsrin'],['33 °C','33 dərəcə Selsiyə']
 ];
 const different=[
  ['5 cm','5 mm'],['50 km','50 km/saat'],['25 kilometers per hour','25 mil/saat'],
  ['35 mph','35 mil'],['24 km/h','2 saatda 24 km'],['53 m/s','53 metr'],
  ['1.5 grams','1,5 kq'],['2.5 kg','250 qram'],['750 ml','750 litr'],['75 seconds','75 dəqiqə'],
  ['5 ml and 8 grams','8 ml və 5 qram'],['6 seconds and 6 seconds','6 saniyə'],
  ['2 degrees Fahrenheit','2 °C'],['-5 °C','5 °C'],['5 °F','mənfi 5 °F'],
  ['0.75 million','75 milyon'],['17th century','XVIII əsr'],['21st century','XX əsr'],
  ['19th century','19 il'],['3 km','3000000'],['7,500 kg','7,500 kq']
 ];
 for(const [sameValue,rows] of [[true,same],[false,different]])for(const [en,az] of rows){
  assert.equal(quantityCheck(en,'en')?.(az),sameValue,en+' → '+az);
  assert.equal(quantityCheck(az,'az')?.(en),sameValue,az+' → '+en);
 }
 assert.equal(quantityCheck('Section IV','en'),undefined);
 assert.equal(quantityCheck('XIV fəsil','az'),undefined);
 const choose=(text,...options)=>preferDetails(text,options,{best:0,scores:options.map((_,i)=>2-i)});
 assert.equal(choose('We drove at 45 mph.','45 km/saat sürətlə getdik.','Saatda 45 mil sürətlə getdik.'),1);
 assert.equal(choose('I bought 350 ml.','350 litr aldım.','350 ml aldım.'),1);
 assert.equal(choose('In the 19th century.','XIX əsrdə.','19-cu əsrdə.'),1);
 assert.equal(choose('In the 19th century.','XVIII əsrdə.','XIX əsrdə.'),1);
 assert.equal(choose('It was -15 °C.','15 °C idi.','-15 °F idi.'),0);
 assert.equal(englishConsensus('10 saniyə gözlə.',['Wait 10 minutes.','Wait 10 seconds.']),1);
 assert.equal(englishConsensus('Mənfi 4 °C idi.',['It was 4 °C.','It was -4 °C.']),1);
 assert.equal(englishConsensus('XIX əsrdə.',['In the 18th century.','In the nineteenth century.']),1);
 // If no answer retains the unit, detecting the unit alone must not
 // reset the consensus to the first candidate.
 const wrong=['It took 25 days.','It took 25 hours.','It took 25 hours today.','It took 25 hours to run.'];
 assert.equal(englishConsensus('25 saniyə çəkdi.',wrong),englishConsensus('25 çəkdi.',wrong));
 assert.equal(englishConsensus('25 saniyə çəkdi.',[...wrong,'It took 25 seconds.']),4);
 assert.equal(choose('Bring one liter.','1 ml gətir.','1000 ml gətir.'),1);
 assert.equal(choose('We have 50 cm.','50 km var.','500 mm var.'),1);
 assert.equal(prepareMeasurements('We traveled at 41mph.','en'),'We traveled at a speed of 41 miles per hour.');
 assert.equal(prepareMeasurements('At four kph.','en').toLowerCase(),'at a speed of 4 km/h.');
 assert.equal(prepareMeasurements('The wind is at twenty-five kph.','en'),'The wind is at a speed of 25 km/h.');
 assert.equal(prepareMeasurements('Temperatur 50 dərəcə Farenheytdən 70 dərəcə Farenheytə qalxdı.','az'),
  'Temperatur 50 °F-dən 70 °F-ə qalxdı.');
 assert.equal(prepareMeasurements('It is -10 degrees Celsius.','en'),'It is -10 °C.');
 assert.equal(restoreMeasurements('Up to 80 degrees Fahrenheit.','80 ° F -ə qədər.','en'),'80 °F-ə qədər.');
 const literal='See https://example.org/32mph, @at60mph and '+String.fromCharCode(96)+'25 degrees Celsius'+String.fromCharCode(96);
 assert.equal(prepareMeasurements(literal,'en'),literal);
 assert.equal(prepareMeasurements('The car is modelK42mph.','en'),'The car is modelK42mph.');
 console.log('PASS exact quantities and competing alternatives in both directions, temperature, speed and centuries.');
})().catch(error=>{console.error(error);process.exitCode=1;});
