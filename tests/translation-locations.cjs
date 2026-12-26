'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {clarify,restoreTerms,hasLocation,locationRetry}=await import('../dist/translator/context.js');
 // The model dropped the destination. A second reading must not lose
 // the origin, change direction, change a figure, or reverse polarity.
 const trip=locationRetry('Dünən James Londondan Saxalinə getmədi.','Yesterday James did not leave London.','az');
 assert.equal(trip.input,'Dünən James Londondan Berlinə getmədi.');
 assert.equal(trip.restore('Yesterday James did not go from London to Berlin.'),'Yesterday James did not go from London to Sakhalin.');
 for(const bad of [
  'Yesterday James did not go from Berlin to London.',
  'Yesterday James did not go from London to Madrid.',
  'Yesterday James did not go from London to Berlin and Berlin.',
  'Yesterday James did not go from Paris to Berlin.',
  'Yesterday James went from London to Berlin.',
  'Yesterday John did not go from London to Berlin.',
  'Yesterday James did not go from London to Berlin?',
  'Yesterday James did not go from London to Berlin at 8.'
 ])assert.equal(trip.restore(bad),undefined,bad);
 const both=locationRetry('We went from Warsaw to Munich in 2018.','2018-ci ildə səyahət etdik.','en');
 assert.equal(both.input,'We went from Berlin to London in 2018.');
 assert.equal(both.restore('2018-ci ildə Berlindən Londona getdik.'),'2018-ci ildə Varşavadan Münhenə getdik.');
 assert.equal(both.restore('2019-cu ildə Berlindən Londona getdik.'),undefined);
 assert.equal(both.restore('2018-ci ildə Londondan Berlinə getdik.'),undefined);
 assert.equal(both.restore('2018-ci ildə Berlindən Londona getmədik.'),undefined);
 assert.equal(both.restore('2018-ci ildə Londona getdik.'),undefined);
 const article=locationRetry('He lives in the Netherlands.','O, xaricdə yaşayır.','en');
 assert.equal(article.input,'He lives in Berlin.');
 assert.equal(article.restore('O, Berlində yaşayır.'),'O, Niderlandda yaşayır.');
 assert.equal(article.restore('O, Berlindən gəlir.'),undefined);
 const area=locationRetry('Gənclər Cənubi Koreyada təhsil alıblar.','Young people studied abroad.','az');
 assert.equal(area.restore('Young people studied in Berlin.'),'Young people studied in South Korea.');
 const country=locationRetry('Fələstin də tədbirdə iştirak etdi.','Israel also attended the event.','az');
 assert.equal(country.input,'İsveç də tədbirdə iştirak etdi.');
 assert.equal(country.restore('Sweden also attended the event.'),'Palestine also attended the event.');
 assert.equal(locationRetry('Fransa nümayəndələri gəldi.','French representatives arrived.','az'),undefined);
 for(const text of ['She met Paris Hilton.','I wrote to Paris Hilton.','I went to West Berlin.','We are near London Bridge.',
  'He went to Berliners.','I went to Paris. She came back.','Travel to Paris https://example.com','We moved to New York City.']){
  assert.equal(locationRetry(text,'Sınaq.','en'),undefined,text);
 }
 assert.ok(hasLocation('He is studying in New Zealand.','en'));
 assert.ok(hasLocation('Xəbər Berlindən gəldi.','az'));
 assert.equal(locationRetry('Dünən Münhenə gəldik.','We came to Munich yesterday.','az'),undefined);
 assert.equal(locationRetry('Kiyevdə görüşdük.','We met in Kiev.','az'),undefined);
 assert.equal(locationRetry('Kiyevdə görüşdük.','We met in Kyiv.','az'),undefined);
 assert.equal(locationRetry('Dünən Şəkiyə getdim.','I went to Sheki yesterday.','az'),undefined);
 assert.equal(locationRetry('We met in Paris.','Parisdə görüşdük.','en'),undefined);
 assert.equal(locationRetry('Parisdən Parisə qayıtdıq.','We went home.','az'),undefined);
 assert.equal(locationRetry('Şəkildə iki nəfər var.','Two people are pictured.','az'),undefined);
 // Personal names and astronomical usage differ even with identical case.
 assert.match(clarify('Yer Günəşin ətrafında fırlanır.','az'),/Günəşin/u);
 assert.match(clarify('Bu panel Günəş enerjisi ilə işləyir.','az'),/Günəş enerjisi/u);
 assert.match(clarify('Fələstin və İsrail nümayəndələri gəldilər.','az'),/İsrail/u);
 assert.doesNotMatch(clarify('Aysel Günəşə məktub yazdı.','az'),/Günəşə/u);
 assert.doesNotMatch(clarify('Dünən Günəş xanım gəldi.','az'),/Günəş xanım/u);
 assert.doesNotMatch(clarify('Dünən İsrail bəy gəldi.','az'),/İsrail bəy/u);
 assert.equal(restoreTerms('Hava açıq olacaq.','The weather will be open.','az'),'The weather will be clear.');
 assert.equal(restoreTerms('Hava limanı açıq olacaq.','The airport will be open.','az'),'The airport will be open.');
 assert.equal(restoreTerms('Mən yeni məlumat aldım.','I received a new information.','az'),'I received some new information.');
 assert.equal(restoreTerms('Yeni məlumat sistemi var.','There is a new information system.','az'),'There is a new information system.');
 const ability=(s,phrase)=>restoreTerms(s,phrase,'en');
 assert.equal(ability('The scientists have not yet been able to explain why.','Alimlər səbəbini izah edə biliblər.'),'Alimlər səbəbini izah edə bilməyiblər.');
 assert.equal(ability("I haven't been able to confirm it.",'Təsdiq edə bilmişəm.'),'Təsdiq edə bilməmişəm.');
 assert.equal(ability('She has been unable to solve it.','Həll edə bilib.'),'Həll edə bilməyib.');
 assert.equal(ability('She has been unable to solve it.','Həll edə bilməyib.'),'Həll edə bilməyib.');
 for(const text of ['They have been able to do it.','She has been unable to come, but they have been able to come.',
  "He said they haven't been able to do it.",'Have they not been able to come?']){
  assert.equal(ability(text,'Onlar gələ biliblər.'),'Onlar gələ biliblər.',text);
 }
 console.log('Translation place, role, common-noun and negative ability checks passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
