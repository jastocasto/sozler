// Locally authored checks. These test selected meanings, not a reference
// translation score. Keep them separate from all fixed comparison material.
'use strict';
const {chromium}=require('playwright');
const statement=/^(?!don['’]t\b|do not\b|never\b)/iu;
const negative=/\b(?:don['’]t|do not|never)\b/iu;
const reminder=/unutma(?:yın)?(?:[.!]|$)/u;
const cases={
 az:[
  ['Qızdırma bir neçə gün davam etdi.',statement,/fever/i,/several days|a few days/i],
  ['Qızdırma və öskürək olmasa, sabah işə gedəcəyəm.',statement,/fever/i,/cough/i,/tomorrow/i,/work/i,/if|without|unless/i],
  ['Qızdırma uşaqlarda tez-tez olur.',statement,/fever/i,/children/i,/often|frequent|common/i],
  ['Qızdırma nə vaxt başladı?',statement,/when/i,/fever/i,/start|beg[iua]n/i],
  ['Öyrənmə prosesi vaxt tələb edir.',statement,/learning/i,/time/i],
  ['Öyrənmə və inkişaf üçün yeni imkanlar yaradıldı.',statement,/learning/i,/development/i,/opportunit/i],
  ['Araşdırma davam edir.',statement,/investigation|research|study/i,/continu|ongoing|underway/i],
  ['Araşdırma göstərir ki, bu üsul daha yaxşıdır.',statement,/research|study/i,/better/i],
  ['Planlaşdırma çox vacibdir.',statement,/planning/i,/important|crucial|essential/i],
  ['Hesablama səhvi nəticəyə təsir etdi.',statement,/calculat/i,/error|mistake/i,/result|outcome/i],
  ['Dondurma soyuducudadır.',statement,/ice cream/i,/fridge|refrigerator/i],
  ['Dondurma almağa getdik.',statement,/ice cream/i,/we /i,/get|buy/i],
  ['Müqayisə aparmaq üçün araşdırma lazımdır.',statement,/compar/i,/research|study/i],
  ['Görüşmə vaxtı dəyişdi.',statement,/meeting/i,/time/i,/chang/i],
  ['Çatdırılma pulsuzdur.',statement,/deliver|shipping/i,/free/i],
  ['Çatdırılma nə qədər vaxt aparır?',statement,/deliver|shipping/i,/how long|how much time/i],
  ['Daşınma xərcləri artıb.',statement,/transport|shipping/i,/cost/i,/increas|risen|grew|gone up/i],
  ['Tərcümə hazırdır.',statement,/translation/i,/ready/i],
  ['Partlayışdan sonra axtarış və xilasetmə işləri başladı.',statement,/explosion/i,/rescue/i,/search/i],
  ['Qidalanma sağlamlığımıza təsir edir.',statement,/nutrition|diet|food/i,/health/i],
  ['Yoxlama sabah başlayacaq.',statement,/inspection|test|check|exam/i,/tomorrow/i],
  ['İdarəetmə sistemi dəyişdi.',statement,/management|control|administrat/i,/system/i,/chang/i],
  ['Qarışma, bunu özüm həll edəcəyəm.',negative,/mess|interfere|get involved|meddle/i,/myself/i],
  ['Əsəbiləşmə, hər şey düzələcək.',negative,/angry|upset|mad/i,/everything/i],
  ['Unutma, səhər tezdən çıxırıq.',negative,/forget/i,/early/i],
  ['Sənədləri gətirməyi unutma.',negative,/forget/i,/bring/i,/documents/i],
  ['Mənə zəng etməyi unutma.',negative,/forget/i,/call me|phone me/i],
  ['Qapını bağlamağı unutmayın.',negative,/forget/i,/close|shut/i,/door/i],
  ['İşıqları söndürməyi yaddan çıxarma.',negative,/forget/i,/lights/i,/off/i],
  ['Evdən çıxanda açarları götürməyi unutma.',negative,/forget/i,/keys/i,/leave/i,/house|home/i],
  ['Qapını açma!',negative,/open/i,/door/i],
  ['Bu düyməni basmayın.',negative,/press|push/i,/button/i],
  ['Məktubu göndərmə.',negative,/send/i,/letter/i],
  ['Şəkil çəkmə.',negative,/take/i,/photo|picture/i],
  ['Sözümü kəsmə!',negative,/interrupt me|cut me off/i],
  ['Onu gözləmə, gecikəcək.',negative,/wait/i,/late/i],
  ['Artıq məni gözləmə.',negative,/wait for me/i,/anymore|any more|any longer/i],
  ['Evdən çıxanda işıqları söndürmə.',negative,/leave/i,/off/i,/lights/i]
 ],
 en:[
  ['Do not open the door.',/qapını/,/açma/],
  ["Don't forget to bring your documents.",/sənədlərini(z[i])? gətirməyi/,reminder],
  ["Don't forget to call me.",/mənə zəng etməyi/,reminder],
  ["Don't forget to pick up the keys before you leave.",/əvvəl|qabaq/,/açarları götürməyi/,reminder],
  ["Don't forget to turn off the lights when you leave.",/çıx|ayrıl|gedəndə/,/işıqları söndürməyi/,reminder],
  ["Don't forget to switch off the lights before you leave home.",/evdən/,/əvvəl|qabaq/,/işıqları söndürməyi/,reminder],
  ["Don't forget to lock the door.",/qapını kilidləməyi/,reminder],
  ['Remember to close the window.',/pəncərəni bağlamağı/,reminder],
  ['Please remember to bring your passport.',/pasportunuzu gətirməyi unutmayın/],
  ['Remember to send me the address.',/ünvanı/,/mənə/,/göndərməyi/,reminder],
  ["Please don't forget to buy bread on your way home.",/evə/,/çörək almağı unutmayın/],
  ["Don't forget to add the delivery costs.",/çatdır(ıl)?ma xərclərini əlavə etməyi/,reminder],
  ["Don't forget to pay the bill tomorrow.",/sabah/,/hesabı/,/ödəməyi/,reminder],
  ['Do not forget to take your medicine.',/dərmanını/,/qəbul etməyi|içməyi/,reminder],
  ["Don't interrupt me.",/sözümü kəsmə/],
  ["Don't wait for me.",/məni/,/gözləmə/],
  ["Don't fall asleep.",/yuxuya getmə|yatma/],
  ["Don't leave without me.",/mənsiz/,/getmə|çıxma/],
  ['Do not press this button.',/düyməni basma/],
  ["Don't worry, everything will be fine.",/narahat olma|dərd eləmə/,/hər şey/],
  ["Don't forget your keys.",/açarlarını(?: unutma|zı unutmayın)[.!]?$/],
  ["Don't forget your phone.",/telefonunu(?: unutma|zu unutmayın)[.!]?$/],
  ["Don't forget your passport.",/pasportunu(?: unutma|zu unutmayın)[.!]?$/],
  ['He forgot to call me.',/mənə zəng etməyi/,/unutdu|unutmuş/],
  ['I forgot to check the time.',/saatı/,/yoxlamağı/,/unutdum|unutmuşam/],
  ['I forgot to turn the light off.',/işığı söndürməyi/,/unutdum|unutmuşam/],
  ["I didn't forget to send the message.",/mesajı göndərməyi unutmadım/],
  ['Did you forget to bring your book?',/kitabını(?:zı)? gətirməyi unut/,/\?/],
  ['We forgot to buy milk.',/süd almağı/,/unutduq|unutmuşuq/],
  ["I didn't turn off the lights.",/işıqları söndürmədim/],
  ["Don't turn off the lights when you leave.",/işıqları söndürmə/,/çıx|ayrıl|gedəndə/],
  ['I forgot my keys at home.',/açarlarımı evdə unut/]
 ]
};
async function run(){
 const [url,executablePath]=process.argv.slice(2);
 if(!/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/u.test(url))throw Error('Expected a local origin');
 const browser=await chromium.launch({executablePath});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('**/*',r=>new URL(r.request().url()).origin===url?r.continue():r.abort());
  await page.goto(url+'/translator/NOTICE.txt');
  for(const [source,rows] of Object.entries(cases)){
   let passed=0;
   for(const [input,...checks] of rows){
    const result=await page.evaluate(async args=>(await import('/translator/engine.js')).translateDetailed(...args),[input,source]);
    const output=source==='en'?result.text.toLocaleLowerCase('az'):result.text;
    const ok=result.complete&&checks.every(re=>re.test(output));
    console.log(JSON.stringify({source,input,output:result.text,ok}));
    if(ok)passed++;
   }
   console.log(source,passed+'/'+rows.length);
   if(passed!==rows.length)process.exitCode=1;
  }
 }finally{await browser.close()}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports=cases;
