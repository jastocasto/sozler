'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {intervalFrame:frame,intervalReading:read}=await import('../dist/translator/interval-readings.js');
 assert.equal(read('She calls me every other day.','en'),'O, iki gündən bir mənə zəng edir.');
 assert.equal(read('We text him every other week.','en'),'Biz iki həftədən bir ona mesaj göndəririk.');
 assert.equal(read('They write to us every two months.','en'),'Onlar iki aydan bir bizə yazırlar.');
 assert.equal(read('She called me every other day.','en'),undefined);
 const {clarify,restoreTerms,scheduleReading}=await import('../dist/translator/context.js');
 for(const [en,az] of [
  ['Every other day','İki gündən bir'],['Every other week','İki həftədən bir'],
  ['Every two months','İki aydan bir'],['Every other year','İki ildən bir'],
  ['Every other Sunday','İki həftədən bir bazar günü'],['On alternate days','İki gündən bir']
 ])assert.equal(scheduleReading(en,'en'),az);
 assert.equal(read('Günaşırı','az'),'Every other day');
 assert.equal(read('Həftəaşırı','az'),'Every other week');
 assert.equal(read('İki aydan bir','az'),'Every two months');
 const monthly=frame('She calls us every other month.','en');
 assert.equal(monthly.input,'She calls us every month.');
 assert.equal(monthly.review('O, hər ay bizə zəng edir.'),undefined);
 const correct='O, iki aydan bir bizə zəng edir.';
 assert.equal(monthly.review(correct),correct);
 assert.equal(monthly.render('O, hər ay bizə zəng edir.'),correct);
 assert.equal(monthly.render('Hər ay bizə zəng edir.'),'İki aydan bir bizə zəng edir.');
 for(const answer of ['O, bizə zəng edir.','Ayda bir zəng edir.','Hər ay yox, hər gün zəng edir.',
   'Hər ay 3 dəfə zəng edir.','Hər ay, hər ay.','Hər ayın əvvəlində zəng edir.']){
  assert.equal(monthly.render(answer),undefined,answer);
 }
 const weekly=frame('Biz həftəaşırı görüşürük.','az');
 assert.equal(weekly.input,'Biz hər həftə görüşürük.');
 assert.equal(weekly.render('We meet weekly.'),'We meet every other week.');
 assert.equal(weekly.render('Every week we meet.'),'Every other week we meet.');
 for(const bad of ['We meet every day.',"We don't meet every week.",'We meet every week. Every week.','We run a weekly meeting.'])assert.equal(weekly.render(bad),undefined,bad);
 assert.equal(frame('She trains every other day, not every day.','en').render('O, hər gün məşq edir.'),'O, hər gün yox, iki gündən bir məşq edir.');
 assert.equal(frame('I swim every week, not every other week.','en').render('Hər həftə üzürəm.'),'İki həftədən bir yox, hər həftə üzürəm.');
 assert.equal(frame('İki gündən bir yox, hər gün məşq edirəm.','az').render('I work every day.'),'I train every day, not every two days.');
 assert.equal(frame('Hər gün yox, günaşırı qaçıram.','az').render('I run every day.'),'I run every other day, not every day.');
 const sunday=frame('I visit them every other Sunday.','en');
 assert.equal(sunday.render('Hər bazar günü onlara baş çəkirəm.'),'İki həftədən bir bazar günü onlara baş çəkirəm.');
 assert.equal(sunday.render('Hər bazar ertəsi onlara baş çəkirəm.'),undefined);
 assert.equal(read('Take this medicine every other day.','en'),'Bu dərmanı iki gündən bir qəbul edin.');
 assert.equal(read('Həkimim mənə dərmanı bir gündən bir qəbul etməyi tapşırdı.','az'),'My doctor told me to take the medicine every other day.');
 assert.equal(read('My doctor told me to take this tablet every other morning.','en'),'Həkimim mənə bu həbi günaşırı səhərlər qəbul etməyi tapşırdı.');
 assert.equal(read('Take two pills every other day.','en'),undefined);
 assert.equal(read('Take this medicine every other day?','en'),undefined);
 for(const text of ['Every other student arrived.','They meet twice a day.','He runs once every two weeks.',
  'Like every other day, she arrived at nine.',"They don't work every other day.",'We meet every other day of the week.',
  'Every other day off was fine.','I work every other day and every other week.',
  'The note says “every other month”.','Try https://example.com every other day.','Use \x60every other day\x60.',
  'We offer alternate days to every visitor.','Check every other day, not every day next week.']){
  assert.equal(frame(text,'en'),undefined,text);
 }
 for(const text of ['Hər iki gündə bir dəfə gəlirəm.','İki gündən bir az çox çəkdi.','Bir gündən bir həftəyə qədər.',
  'Son iki gündən bir neçə şəkil göndər.','Ayda iki dəfə görüşürük.','Hər iki il çətin keçdi.']){
  assert.equal(frame(text,'az'),undefined,text);
 }
 const az=(s,t)=>restoreTerms(s,t,'az'),en=(s,t)=>restoreTerms(s,t,'en');
 assert.equal(az('Hər iki gün küləkli idi.','It was windy every two days.'),'It was windy both days.');
 assert.equal(az('Biz hər iki həftənin sonunda kəndə getdik.','We went to the village at the end of every two weeks.'),'We went to the village at the end of both weeks.');
 const recurring='They visited every two days.';
 for(const s of ['Hər iki gündən bir gəlirdilər.','Hər iki gündə bir dəfə gəlirdilər.','Hər iki gün gəlirlər.'])assert.equal(az(s,recurring),recurring);
 assert.equal(en("I'll return in half an hour.",'Yarım saatdan sonra qayıda bilərəm.'),'Yarım saatdan sonra qayıdacağam.');
 assert.equal(en('I may return in half an hour.','Yarım saatdan sonra qayıda bilərəm.'),'Yarım saatdan sonra qayıda bilərəm.');
 assert.equal(en('One is German, another is British, and the third is Canadian.','Biri alman, digəri britaniyalı, üçüncüsü isə Kanadadır.'),'Biri alman, digəri britaniyalı, üçüncüsü isə kanadalıdır.');
 for(const s of ['One is American and the other is Canada.','The country is Canada.','He is Canadian by birth.','The other is Canadian law.','The other language is French.']){
  const unchanged='Biri alman, digəri isə Kanadadır.';
  assert.equal(en(s,unchanged),unchanged);
 }
 assert.equal(en('Three out of five adults cannot read.','Hər beş böyükdən üçü oxumaq mümkün deyil.'),'Hər beş böyükdən üçü oxuya bilmir.');
 assert.equal(en('It is impossible to swim here.','Burada üzmək mümkün deyil.'),'Burada üzmək mümkün deyil.');
 assert.match(clarify('Biri alman, biri amerikan bir isə kanadalıdır.','az'),/biri amerikalı, biri isə kanadalıdır/u);
 assert.match(clarify('Maaşımın yarısını kirayəyə verirəm.','az'),/kirayəyə xərcləyirəm/u);
 assert.match(clarify('Evi ayda 500 manata kirayəyə verirəm.','az'),/kirayəyə verirəm/u);
 assert.equal(az('Mən kirayəyə ayda 500 manat verirəm.','I pay 500 manats a month.'),'I pay 500 manats a month in rent.');
 assert.equal(az('Mən kirayəyə ayda 500 manat verirəm.','I pay 50 manats a month.'),'I pay 50 manats a month.');
 assert.equal(az('Mən kirayəyə ayda 500 manat verirəm.','I pay 500 manats a year.'),'I pay 500 manats a year.');
 assert.equal(az('Mən ayda 500 manat ödəyirəm.','I pay 500 manats a month.'),'I pay 500 manats a month.');
 console.log('Recurrence, both vs. every two, alternate schedules, reported instructions, quantified abilities and nationalities passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
