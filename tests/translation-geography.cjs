'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {locationForms,locationReading}=await import('../dist/translator/location-readings.js');
 const {clarify,restoreTerms,hasLocation,locationRetry}=await import('../dist/translator/context.js');
 const az=s=>locationReading(s,'az')?.en;
 const en=s=>locationReading(s,'en')?.az;
 // Both directions must preserve every leg, including the case of the
 // last word in a compound, with either explicit or implicit subjects.
 for(const [a,b] of [
  ['Şimali Karolinadan Qərbi Virciniyaya getdik.','We went from North Carolina to West Virginia.'],
  ['Men ştatından Corciya ştatına getdik.','We went from Maine to the state of Georgia.'],
  ['Gürcüstandan Corciya ştatına getdik.','We went from Georgia to the state of Georgia.'],
  ['Nyu Hempşirə getdin?','Did you go to New Hampshire?'],
  ['Men ştatındanam.',"I'm from Maine."],
  ['Cənubi Qafqazda yaşayıram.','I live in the South Caucasus.']
 ]){
  assert.equal(az(a),b,a);
  assert.equal(en(b),a,b);
 }
 assert.equal(az('Bu gün Qərbi Virciniyadayam.'),"I'm in West Virginia today.");
 assert.equal(az('Siz Şimali Karolinadansınız?'),'Are you from North Carolina?');
 assert.equal(az('Qərbi Virciniyada hava necədir?'),"What's the weather like in West Virginia?");
 assert.equal(az('Sabah Cənubi Koreyadan Mərkəzi Asiyaya uçacağam.'),"I'll fly from South Korea to Central Asia tomorrow.");
 assert.equal(az('Men Simali Karolinada yasayiram.'),'I live in North Carolina.');
 assert.equal(az('Qüdsdən gəldim.'),'I came from Jerusalem.');
 assert.equal(locationRetry('We live in Jerusalem.','Biz Qüdsdə yaşayırıq.','en'),undefined);
 for(const text of ['Məndəyəm.','Mende var.','Məndən gəldi.','Mənə gəldilər.','Şimali Karolinadan tanımadığım yerə getdik.',
  'Şimali Karolinaya Berlindən getdik.','Qərbi Virciniyadə yaşayırıq.','Əli ilə Şimali Karolinada yaşayıram.']){
  assert.equal(az(text),undefined,text);
 }
 for(const text of ['I live in Men.','We went from Georgia to Georgia.','We live in northern West Virginia.',
  'We went from South Carolina to an old house.'])assert.equal(en(text),undefined,text);
 // Check every place as an origin and the next place as a destination.
 // Jerusalem has two Azerbaijani names and a single reverse spelling.
 for(const [i,from] of locationForms.entries()){
  const to=locationForms[(i+1)%locationForms.length];
  const route='We went from '+from.en+' to '+to.en+'.';
  const local=from.from+' '+to.to+' getdik.';
  assert.equal(az(local),route,local);
  assert.equal(en(route),local.replace('Qüdsdən','Yerusəlimdən').replace('Qüdsə','Yerusəlimə'),route);
 }
 for(const text of ['Qədim Misir haqqında kitab oxuyuram.','Biz Afinanın mərkəzində görüşdük.',
  'Bazar günü Bahar bayramını qeyd edəcəyik.','Tayfunun sürəti artdı.','İsrailin sahilində kiçik bir şəhər var.',
  'Onlar Qahirə şəhərində yaşayırlar.','Floridanın sahilində yaşayırıq.','Biz Amur çayını gördük.']){
  assert.equal(clarify(text,'az'),text,text);
 }
 for(const text of ['Bahar, sabah necəsən?','Dünən Mədinəni gördüm.','İsrailə zəng etdim.',
  'Dünən Bahar gəlmədi.','Aysel şəhərdə yaşayır.','İsrail bəy dünən gəldi.']){
  assert.notEqual(clarify(text,'az'),text,text);
 }
 assert.equal(hasLocation('İsrailə zəng etdim.','az'),false);
 assert.equal(hasLocation('Dünən Men ştatından gəldik.','az'),true);
 // Do not strip quotes around businesses, spoken text or mismatched cases.
 for(const [input,out,expected] of [
  ['Yesterday I received a package from Sakhalin.','Dünən mən "Saxalin"dən bir paket aldım.','Dünən mən Saxalindən bir paket aldım.'],
  ['They are going to Bavaria.','Onlar “Bavariya”ya gedirlər.','Onlar Bavariyaya gedirlər.'],
  ['I live in West Virginia.','Mən «Qərbi Virciniya»da yaşayıram.','Mən Qərbi Virciniyada yaşayıram.'],
  ['It came from "Bavaria".','“Bavariya”dan gəldi.'],
  ['They went to Bavaria.','Onlar “Bavariya”dan gəldilər.'],
  ['They went to Berlin.','Onlar “Bavariya”ya getdilər.'],
  ['It came from Bavaria.','O, “Bavariya”dən gəldi.']
 ])assert.equal(restoreTerms(input,out,'en'),expected||out,input);
 const repeated='Əli və Əlinin dostu Vəli gəldilər.';
 assert.equal(clarify(repeated,'az'),'Heidi və Heidinin dostu Sofi gəldilər.');
 assert.equal(restoreTerms(repeated,"Heidi and Heidi's friend Sophie arrived.",'az'),"Ali and Ali's friend Vali arrived.");
 console.log(locationForms.length+' routes in both directions, place and personal name checks passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
