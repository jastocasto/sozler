// Separate from the fixed comparison. Require the right event and participant,
// including tense, plurality or polarity when relevant. Allow natural variants.
'use strict';
const {chromium}=require('playwright');
const collapse=/collaps|fell (?:down|in)|caved in|came down/iu;
const outage=/went out|went off|power (?:cut|outage)|lost power|cut off/iu;
const supply=/ran out|out of|used up|no .*left/iu;
const cases={
 az:[
  ['Dünən körpü uçdu.',/bridge/i,/yesterday/i,collapse],
  ['Köhnə bina uçdu.',/old building/i,collapse],
  ['Məktəbin damı uçub.',/school/i,/roof/i,collapse],
  ['Zəlzələ zamanı üç bina uçdu.',/three buildings|3 buildings/i,/earthquake/i,collapse],
  ['Bu bina uçmadı.',/this building/i,/not|n['’]t/i,collapse],
  ['Tavan uça bilər.',/ceiling/i,/might|may|could|can/i,collapse],
  ['Bu səhər rayonda bir mehmanxana uçdu.',/this morning/i,/hotel/i,collapse],
  ['Onlar gələndə körpü artıq uçmuşdu.',/when they (?:came|arrived)/i,/bridge/i,/had already/i,collapse],
  ['Qorxuram ki, bu divar uçacaq.',/afraid|worried|fear/i,/wall/i,/will|going to/i,collapse],
  ['Quş damdan uçdu.',/bird/i,/roof/i,/flew|flying/i],
  ['Təyyarə binanın üstündən uçdu.',/plane/i,/building/i,/flew|flying/i],
  ['Bakıdan Londona uçduq.',/we flew/i,/from Baku/i,/to London/i],
  ['Dünən axşam işıq getdi.',/power|electricity/i,/last (?:night|evening)/i,outage],
  ['Birdən işıqlar söndü.',/lights/i,outage],
  ['Səhər işıqlar gəldi.',/lights|power/i,/back on|restored/i,/morning/i],
  ['Axşam su kəsildi.',/water/i,/cut off|went off|stopped/i,/evening/i],
  ['Yağış kəsildi.',/rain/i,/stop|let up/i],
  ['İmtahandan kəsildim.',/I /,/fail|didn['’]t pass/i,/exam/i],
  ['Telefonum dondu.',/my phone/i,/froze|hung|locked up/i],
  ['Səsim batdı.',/I lost my voice|my voice gave out/i],
  ['Ayağım burxuldu.',/twist|sprain|roll/i,/my ankle/i],
  ['Ürəyim bulanır.',/I /,/nause|queasy|feel sick/i],
  ['Başım gicəllənir.',/dizzy|my head is spinning/i],
  ['Başınız gicəllənir?',/you/i,/dizzy|spinning/i,/\?/u],
  ['Dünən biləyim burxuldu.',/yesterday/i,/twist|sprain/i,/my wrist/i],
  ['Vaxtımız bitir.',/we[ ’']/i,/running out of time|time is running out/i],
  ['Suyumuz qurtardı.',/\bwe\b/i,/water/i,supply],
  ['Benzinimiz qurtarmadı.',/not|n['’]t/i,/gas|fuel|petrol/i,/run out/i],
  ['Bizim pulumuz çatmır.',/\bwe\b/i,/not|n['’]t/i,/enough/i,/money/i],
  ['İnternet kəsildi.',/internet/i,/went (?:down|out)|cut (?:off|out)|disconnected/i],
  ['Telefonumun enerjisi bitdi.',/my phone/i,/died|out of (?:power|battery)|battery ran out/i],
  ['Mənim vaxtım çatmadı.',/I /,/not|n['’]t/i,/enough time/i]
 ],
 en:[
  ['The old building collapsed.',/köhnə bina/iu,/uçdu|uçub|çök|dağıl/iu],
  ['My house did not collapse.',/evim/iu,/uçma|çökmə|dağılma/iu],
  ['The ceiling caved in.',/tavan/iu,/uçdu|çök/iu],
  ['Three bridges collapsed yesterday.',/dünən/iu,/üç körpü|3 körpü/iu,/uçdu|çök|dağıl/iu],
  ['That wall might collapse.',/divar/iu,/uça bilər|çökə bilər|dağıla bilər/iu],
  ['The bird flew away.',/quş/iu,/uç/iu],
  ['The plane flew over the building.',/təyyarə/iu,/binanın/iu,/uç/iu],
  ['The lights went out.',/işıqlar/iu,/sön|kəsil|getdi/iu],
  ['The power went out last night.',/dünən (?:axşam|gecə)/iu,/işıq|elektrik/iu,/kəsil|getdi/iu],
  ['The electricity came back on.',/elektrik|işıq/iu,/bərpa|gəldi|qayıtdı/iu],
  ['The internet went down.',/internet/iu,/kəsil|getdi/iu],
  ['The call dropped.',/zəng|əlaqə/iu,/kəsil/iu],
  ['My computer froze.',/kompüterim/iu,/don/iu],
  ['My battery is dead.',/batareyam/iu,/bit|boşal|qurtar/iu],
  ['I lost my voice.',/səsim/iu,/bat|itir/iu],
  ['I feel nauseous.',/ürəyim|ürəkbulanma/iu,/bulan/iu],
  ['My head is spinning.',/başım/iu,/gicəllən|fırlan/iu],
  ['I twisted my wrist.',/biləyim/iu,/burx/iu],
  ['I sprained my ankle.',/ayağım|ayaq biləyim|topuğum/iu,/burx/iu],
  ['Do you feel dizzy?',/başın/iu,/gicəllən/iu,/\?/u],
  ['We ran out of money.',/pulumuz/iu,/qurtar|bit|tükən/iu],
  ['We ran out of milk.',/südümüz/iu,/qurtar|bit|tükən/iu],
  ['They ran out of water yesterday.',/dünən/iu,/onların suyu|onlar.*su/iu,/qurtar|bit|tükən/iu],
  ["We're running out of time.",/vaxtımız/iu,/bitir|qurtarır|tükənir/iu],
  ["We've run out of gas.",/benzinimiz|yanacağımız/iu,/qurtar|bit|tükən/iu],
  ["I haven't run out of time.",/vaxtım/iu,/bitmə|qurtarma|tükənmə/iu],
  ['Have we run out of bread?',/çörəyimiz/iu,/qurtar|bit|tükən/iu,/\?/u],
  ['She ran out of coffee.',/qəhvəsi/iu,/qurtar|bit|tükən/iu],
  ["You won't have enough money.",/pulun/iu,/çatmayacaq|kifayət etməyəcək|kifayət qədər.*olmayacaq/iu],
  ['We failed the exam.',/imtahan/iu,/kəsildik|keçə bilmədik|uğursuz/iu],
  ['Did you fail the test?',/test/iu,/kəsil|keçə bilmə|uğursuz/iu,/\?/u],
  ['The rain stopped.',/yağış/iu,/kəsil|dayan/iu]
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
