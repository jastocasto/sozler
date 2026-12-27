'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,translateSelection,translateParts,spelling}=await import('../dist/translator/engine.js');
 const {locationReading:read}=await import('../dist/translator/location-readings.js');
 const {restoreJourneyMode:restore}=await import('../dist/translator/journeys.js');
 const {POST}=await import('../api/translate.mjs');
 const cases=[
  ['en','We took the train to Tbilisi.','Tbilisiyə qatarla getdik.'],
  ['en','They drove us to the station.','Bizi stansiyaya maşınla apardılar.'],
  ['en','I walk to work every day.','Hər gün işə piyada gedirəm.'],
  ['en','I rode my bike to the hospital.','Xəstəxanaya velosipedimlə getdim.'],
  ['en','I am walking to the office.','Ofisə piyada gedirəm.'],
  ['en','Did you drive to the airport yesterday?','Dünən hava limanına maşınla getdin?'],
  ['en',"I didn't drive to the airport.",'Hava limanına maşınla getmədim.'],
  ['en','Could you drive us home tonight?','Bu axşam bizi evə maşınla apara bilərsiniz?'],
  ['en','We often cycle to school.','Tez-tez məktəbə velosipedlə gedirik.'],
  ['en','I drove to work and walked home.','İşə maşınla getdim və evə piyada getdim.'],
  ['en','I missed the bus and had to walk to work.','Avtobusu qaçırdım və işə piyada getməli oldum.'],
  ['az','Məktəbdən evə piyada qayıtdım.','I returned home from school on foot.'],
  ['az','Men her gun ise piyada gedirem.','I walk to work every day.'],
  ['az','Maşınla yox, piyada gəldik.','We came on foot, not by car.'],
  ['az','Mən piyada işə gedirəm.','I am walking to work.'],
  ['az','Qatarı qaçırdığın üçün mən işə piyada getdim.','I walked to work because you missed the train.'],
  ['az','Avtobusu qaçırdığım üçün məni evə maşınla apardılar.','They drove me home because I missed the bus.'],
  ['az','Məni stansiyaya maşınla apara bilərsən?','Can you drive me to the station?'],
  ['az','İki gündən bir dərsə avtobusla gedirəm.','I go to class by bus every two days.'],
  ['az','Mən məktəbə maşınla getmədim.','I did not go to school by car.'],
  ['az','Siz məktəbə piyada gedirsiniz?','Are you walking to school?'],
  ['az','Səhər evdən çıxıb dayanacağa piyada getdim.','I left home and walked to the bus stop in the morning.'],
  ['az','Oteldən çıxıb hava limanına taksi ilə getdilər.','They left the hotel and went to the airport by taxi.'],
  ['az','Mən məktəbdən çıxıb parka velosipedlə getdim.','I left school and went to the park by bike.']
 ];
 for(const [source,text,expected] of cases){
  const result=await translateDetailed(text,source);
  assert.equal(result.text,expected,text);
  assert.ok(result.complete,text);
  const request=new Request('https://example.test/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,source})});
  const response=await (await POST(request)).json();
  assert.equal(response.text,expected,text);
  assert.equal(response.complete,true,text);
 }
 const [a,b]=cases.slice(11,13);
 assert.deepEqual(await translateParts([a[1],b[1]],'az'),[a[2],b[2]]);
 assert.equal(await translateSelection(a[1],{before:'Dedi. ',after:' Bir az sonra.'}),a[2]);
 assert.equal(await spelling(b[1],'az'),'Mən hər gün işə piyada gedirəm.');
 for(const [lang,s] of [
  ['en','I walked my dog to school.'],['en','She drove a bus for years.'],['en','I took the train apart.'],
  ['en','We drove from the station to the station.'],['en','We took the train to school and missed the bus.'],
  ['en','I walked to work harder.'],['en','They drove the price down.'],['en','Did you drove to work?'],
  ['en','I rode your bike home.'],['en','I walked home and they drove to school.'],
  ['az','Mən işə piyada getdin.'],['az','Piyada keçidində sürəti azaldın.'],
  ['az','O, piyadaya yol verdi.'],['az','İşdə piyada getdim.'],['az','Bizi məktəbə piyada apardı.'],
  ['az','Maşınla yox, maşınla getdik.'],['az','Mən işdən çıxıb evə maşınla getdin.'],
  ['az','Mənim avtobusla getmədiyimi bildilər.']
 ])assert.equal(read(s,lang),undefined,s);

 const places=[
  ['work','işdən','işə'],['school','məktəbdən','məktəbə'],['the park','parkdan','parka'],
  ['the hospital','xəstəxanadan','xəstəxanaya'],['the bus stop','dayanacaqdan','dayanacağa'],
  ['the airport','hava limanından','hava limanına'],['the post office','poçt şöbəsindən','poçt şöbəsinə'],
  ['the beach','çimərlikdən','çimərliyə'],['Baku','Bakıdan','Bakıya']
 ];
 let count=0;
 for(const [a,from] of places)for(const [b,,to] of places){
  if(a===b)continue;
  for(const [enVerb,mode,verb,suffix] of [['walked','piyada','walked',''],['cycled','velosipedlə','went',' by bike'],['drove','maşınla','went',' by car']]){
   const az=from[0].toLocaleUpperCase('az')+from.slice(1)+' '+to+' '+mode+' getdik.';
   const route=' from '+a+' to '+b;
   assert.equal(read('We '+enVerb+route+'.','en')?.az,az,route);
   assert.equal(read(az,'az')?.en,'We '+verb+route+suffix+'.',az);
   count+=2;
  }
 }
 assert.equal(restore('She walked home alone.','O, evdə tək getdi.','en'),'O, evə tək piyada getdi.');
 assert.equal(restore('They walked to the park in the rain.','Yağışda parka tərəf getdilər.','en'),'Yağışda parka piyada getdilər.');
 assert.equal(restore('I drove to the airport.','Hava limanında getdim.','en'),'Hava limanına maşınla getdim.');
 assert.equal(restore('We cycled to class together.','Dərsə birlikdə getdik.','en'),'Dərsə birlikdə velosipedlə getdik.');
 assert.equal(restore('We did not walk to work.','İşdə getmədik.','en'),'İşə piyada getmədik.');
 assert.equal(restore('She walked home and I left.','O, evdə tək getdi.','en'),'O, evdə tək getdi.');
 assert.equal(restore('I walked to the office.','Ofisdə oturub gözlədim.','en'),'Ofisdə oturub gözlədim.');
 assert.equal(restore('Tom walked home alone.','Tom evə tək getdi.','en'),'Tom evə tək piyada getdi.');
 assert.equal(restore('He drove to school, then walked home.','O, məktəbə getdi, sonra evə getdi.','en'),'O, məktəbə maşınla getdi, sonra evə piyada getdi.');
 assert.equal(restore('Niyə evə piyada getdin?','Why did you go home?','az'),'Why did you walk home?');
 assert.equal(restore('O, işə qatarla getdi.','They went to work.','az'),'They went to work by train.');
 for(const [src,dst,lang] of [
  ['He walked home.','O, işə getdi.','en'],['He walked home.','O, evə avtobusla getdi.','en'],
  ['He walked home.','O, piyada evə getdi.','en'],['He walked home.','O, evə getdi, o da evə getdi.','en'],
  ['He walked home and she went home.','Evə getdi.','en'],['“I walked home.”','Evə getdim.','en'],
  ['I walked home at https://example.org.','Evə getdim.','en'],['He walked home.','O, evə baxdı.','en'],
  ['O, məktəbə piyada getdi.','They went home.','az'],['O, məktəbə piyada getdi.','They went to school by bus.','az'],
  ['Evə piyada getdik.','We went home, and then our friends went home.','az']
 ])assert.equal(restore(src,dst,lang),dst,src);
 console.log('PASS',cases.length,'journey checks through translation and API,',count,'paired routes plus spelling, selection and ambiguity controls.');
})().catch(e=>{console.error(e);process.exitCode=1;});
