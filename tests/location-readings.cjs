'use strict';
const assert=require('node:assert/strict');

(async()=>{
 const {translateDetailed,translateSelection,translateParts,spelling}=await import('../dist/translator/engine.js');
 const {locationReading}=await import('../dist/translator/location-readings.js');
 const {clarify,restoreTerms}=await import('../dist/translator/context.js');
 const {POST}=await import('../api/translate.mjs');
 const cases=[
  ['az','Bu gün Bakıda hava necə olacaq?','What will the weather be like in Baku today?'],
  ['en','What time is it in New York now?','İndi Nyu-Yorkda saat neçədir?'],
  ['az','Nə vaxt Şəkidən Bakıya qayıdacaqsan?','When will you return from Shaki to Baku?'],
  ['az','İstanbuldan Gəncəyə avtobusla gəldik.','We came from Istanbul to Ganja by bus.'],
  ['en','We went from Rome to Berlin by train.','Romadan Berlinə qatarla getdik.'],
  ['az','Bakidan Genceye nece gede bilerik?','How can we get from Baku to Ganja?'],
  ['az','Mən Bakıya qayıdıram.','I am returning to Baku.'],
  ['az','Sən Şəkidən gəlmisən?','Have you come from Shaki?'],
  ['az','Mən Gəncədən Bakıya gedirəm.','I am going from Ganja to Baku.'],
  ['az','Men Genceden Bakiya gedirem.','I am going from Ganja to Baku.'],
  ['az','Wekiden Bakiya nece gede bilerem?','How can I get from Shaki to Baku?'],
  ['az','Sabah biz Qəbələdən Şamaxıya gedəcəyik.',"We'll go from Gabala to Shamakhi tomorrow."],
  ['az','Siz haralısınız?','Where are you from?'],
  ['az','Mən azərbaycanlıyam, amma Almaniyada yaşayıram.',"I'm Azerbaijani, but I live in Germany."],
  ['az','Bu gün biz Kiyevdən İstanbula uçuruq.','We are flying from Kyiv to Istanbul today.'],
  ['az','Naxçıvandan Bakıya uçmaq istəyirəm.','I want to fly from Nakhchivan to Baku.'],
  ['az','Onlar Bakıda yaşamırlar.',"They don't live in Baku."],
  ['az','Bakıdan Şəkiyə bilet neçəyədir?','How much is a ticket from Baku to Shaki?'],
  ['az','Sən indi Şəkidəsən?','Are you in Shaki now?'],
  ['en','She lives in Paris.','O, Parisdə yaşayır.'],
  ['en','He moved from Turkey to Azerbaijan.','O, Türkiyədən Azərbaycana köçdü.'],
  ['en','Are you going to Nakhchivan tomorrow?','Sabah Naxçıvana gedirsən?'],
  ['en','We flew from Baku to Dubai yesterday.','Dünən Bakıdan Dubaya uçduq.'],
  ['en','How can I get from Shaki to Baku?','Şəkidən Bakıya necə gedə bilərəm?'],
  ['en','I will fly from Baku to Berlin on Sunday.','Bazar günü Bakıdan Berlinə uçacağam.'],
  ['en',"I'm from the United States.",'ABŞ-danam.'],
  ['en','Did they come back from Turkey yesterday?','Dünən Türkiyədən qayıtdılar?'],
  ['en',"She's going to Baku from Ganja.",'O, Gəncədən Bakıya gedir.'],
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
 const [a,b]=[cases.find(c=>c[1].startsWith('Mən Gəncədən')),cases.find(c=>c[1]==='Siz haralısınız?')];
 assert.equal((await translateDetailed(a[1]+' '+b[1],'az')).text,a[2]+' '+b[2]);
 assert.deepEqual(await translateParts([a[1],b[1]],'az'),[a[2],b[2]]);
 assert.equal(await translateSelection(a[1],{before:'Dedi. ',after:' Bir az sonra.'}),a[2]);
 assert.equal(await spelling('Men Genceden Bakiya gedirem.','az'),a[1]);
 assert.equal(await spelling('Sabah biz Qebeleden Samaxiya gedeceyik.','az'),'Sabah biz Qəbələdən Şamaxıya gedəcəyik.');
 assert.equal(clarify('Şəkildə iki bina var.','az'),'Şəkildə iki bina var.');
 assert.equal(restoreTerms('Şəkillər çox gözəldir.','Geneva is beautiful.','az'),'Geneva is beautiful.');
 assert.equal(clarify('Qubadlıdan gəlmişəm.','az'),'Ankaradan gəlmişəm.');
 for(const [lang,s] of [
  ['az','Mən Bakıya gedirsən.'],['az','Sən haralıyam?'],['az','Mən Bakıda gedirəm.'],
  ['az','Qəzaya gedirəm.'],['az','Şəkildə yaşayıram.'],['az','Gəncədən Bakıya'],
  ['az','Bakıda Bakıya gedirəm.'],['az','Sabah Bakıya gedirəm, sonra baxarıq.'],
  ['en','I live to Ganja.'],['en','I went from Baku to Baku.'],['en','Fly to Rome tonight.'],
  ['en',"I'm going to meet in Paris."],['en','We are flying from New York to an airport.'],
  ['en','I live in Turkey, but he lives in Germany.'],['en','My sister lives in Paris.']
 ])assert.equal(locationReading(s,lang),undefined,s);
 // Independently specified case pairs, tested in every combination and both directions.
 const cities=[
  ['Baku','Bakıdan','Bakıya'],['Shaki','Şəkidən','Şəkiyə'],['Shusha','Şuşadan','Şuşaya'],
  ['Ganja','Gəncədən','Gəncəyə'],['Guba','Qubadan','Qubaya'],['Munich','Münhendən','Münhenə'],
  ['Berlin','Berlindən','Berlinə'],['New York','Nyu-Yorkdan','Nyu-Yorka'],
  ['London','Londondan','Londona'],['Rome','Romadan','Romaya'],['Tbilisi','Tbilisidən','Tbilisiyə'],
  ['Kyiv','Kiyevdən','Kiyevə'],['Istanbul','İstanbuldan','İstanbula'],['Tokyo','Tokiodan','Tokioya']
 ];
 let n=0;
 for(const [a,from] of cities)for(const [b,,to] of cities){
  if(a===b)continue;
  const az=from+' '+to+' uçduq.',en='We flew from '+a+' to '+b+'.';
  assert.equal(locationReading(az,'az')?.en,en,az);
  assert.equal(locationReading(en,'en')?.az,az,en);
  n+=2;
 }
 console.log('PASS',cases.length,'location checks through translation and API,',n,'paired routes plus spelling, selection and false-positive controls.');
})().catch(e=>{console.error(e);process.exitCode=1});
