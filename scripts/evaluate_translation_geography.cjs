'use strict';
// Check the referent and relation. Different descriptions of the same
// event can be valid, so avoid exact-string checks for free prose.
const {chromium}=require('playwright');
const cases={
 az:[
  ['Qədim Misir haqqında kitab oxuyuram.',/ancient Egypt/i,/book/i,/read/i],
  ['Biz Misirin paytaxtında yaşayırıq.',/Egypt/i,/capital/i,/\bliv/i],
  ['Misir və Türkiyə arasında ticarət artır.',/Egypt/i,/Turk(?:ey|iye)|Türkiye/i,/trade/i],
  ['Biz Afinanın mərkəzində görüşdük.',/Athens/i,/cent(?:re|er)|downtown/i,/met/i],
  ['Məkkədə hava çox istidir.',/Mecca|Makkah/i,/hot/i],
  ['Onlar Qahirə şəhərində yaşayırlar.',/Cairo/i,/liv/i],
  ['İstanbul Universitetində oxuyuram.',/Istanbul University|University of Istanbul/i,/study|studying|student/i],
  ['İsrailin sahilində kiçik bir şəhər var.',/Israel/i,/coast|shore/i,/town|city/i],
  ['Bazar günü Bahar bayramını qeyd edəcəyik.',/spring/i,/Sunday/i,/celebrat/i],
  ['Dostumla Florida ştatına gedirəm.',/Florida/i,/friend/i,/go|travel|head/i],
  ['Tayfunun sürəti artdı.',/typhoon/i,/speed|faster|accelerat/i],
  ['İstanbuldan Qahirəyə gedirik.',/from Istanbul/i,/to Cairo/i],
  ['Mən Floridada yaşayıram.',/\bliv(?:e|ing) in Florida\b/i],
  ['Mən Kaliforniyadan gəldim.',/(?:came|come|arrived) from California/i],
  ['Biz Ontarioda yaşayırıq.',/\bliv(?:e|ing) in Ontario\b/i],
  ['Sabah Kvebekə gedəcəyəm.',/to Quebec/i,/tomorrow/i],
  ['Biz Texasdan Ohayoya getdik.',/from Texas/i,/to Ohio/i],
  ['Mən Şimali Karolinada yaşayıram.',/liv(?:e|ing) in North Carolina/i],
  ['Bavariyada hava necədir?',/weather/i,/Bavaria/i],
  ['Dünən İstanbula getdim.',/yesterday/i,/to Istanbul/i],
  ['İsrail bəy dünən gəldi.',/\bIsrail\b/i,/yesterday/i],
  ['Rəşad müəllim Bakıda yaşayır.',/Rashad/i,/Baku/i],
  ['Dünən Leylanı gördüm.',/Leyla/i,/yesterday/i,/saw/i],
  ['Aysel Günəşə məktub yazdı.',/Aysel/i,/Gunash|Gunesh|Günəş/i,/letter/i]
 ],
 en:[
  ['We live in Florida.',/Floridada/iu,/yaşayırıq/iu],
  ['I went to California yesterday.',/Kaliforniyaya/iu,/dünən/iu,/getdim/iu],
  ['I am going to Ohio tomorrow.',/Ohayoya/iu,/sabah/iu,/ged/iu],
  ['I live in Massachusetts.',/Massaçusetsdə/iu,/yaşayıram/iu],
  ['We went from Texas to Virginia.',/Texasdan/iu,/Virciniyaya/iu,/getdik/iu],
  ['I live in North Carolina.',/Şimali Karolinada/iu,/yaşayıram/iu],
  ['We are going to Pennsylvania.',/Pensilvaniyaya/iu,/gedirik/iu],
  ['They live in Michigan.',/Miçiqan(?: ştatın)?da/iu,/yaşayır/iu],
  ['We live in Quebec.',/Kvebekdə/iu,/yaşayırıq/iu],
  ['We went from Ontario to Manitoba.',/Ontariodan/iu,/Manitobaya/iu,/getdik/iu],
  ['She is from Bavaria.',/Bavariyadan/iu],
  ['I went to Hamburg.',/Hamburqa/iu,/getdim/iu],
  ['We went to Queensland.',/Kvinslendə/iu,/getdik/iu],
  ['I live in Tasmania.',/Tasmaniyada/iu,/yaşayıram/iu],
  ['I live in Georgia.',/Gürcüstanda/iu,/yaşayıram/iu],
  ['I went to the state of Georgia.',/Corciya/iu,/getdim/iu],
  ['We are going to New York.',/Nyu[- ]York[aə]/iu,/gedirik/iu],
  ['We live in Egypt.',/Misirdə/iu,/yaşayırıq/iu],
  ['I went to Mecca.',/Məkkəyə/iu,/getdim/iu],
  ['We went to Athens.',/Afinaya/iu,/getdik/iu],
  ['I live in Cairo.',/Qahirədə/iu,/yaşayıram/iu],
  ['I came from Baghdad.',/Bağdaddan/iu,/gəldim/iu],
  ['We went to Israel.',/İsrailə/iu,/getdik/iu],
  ['I went from Paris to Berlin.',/Parisdən/iu,/Berlinə/iu,/getdim/iu]
 ]
};
async function run(){
 const [url,executablePath]=process.argv.slice(2);
 if(!/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/u.test(url))throw Error('Expected a local origin');
 const browser=await chromium.launch({executablePath});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('**/*',route=>new URL(route.request().url()).origin===url?route.continue():route.abort());
  await page.goto(url+'/translator/NOTICE.txt');
  for(const [source,rows] of Object.entries(cases)){
   let passed=0;
   for(const [input,...checks] of rows){
    const result=await page.evaluate(async({input,source})=>
     (await import('/translator/engine.js')).translateDetailed(input,source),{input,source});
    if(result.complete&&checks.every(re=>re.test(result.text)))passed++;
    else console.log(JSON.stringify({source,input,actual:result.text}));
   }
   console.log(source,passed+'/'+rows.length);
   if(passed!==rows.length)process.exitCode=1;
  }
 }finally{await browser.close()}
}
if(require.main===module)run().catch(error=>{console.error(error);process.exitCode=1;});
module.exports=cases;
