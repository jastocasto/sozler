// Locally authored checks. These test selected meanings, not a reference
// translation score. Keep them separate from all fixed comparison material.
'use strict';
const {chromium}=require('playwright');
// Include motion, present wishes and imminent events as contrast cases.
// "Going to work today" may refer to either the journey or the job.
const cases={
 az:[
  ["Mən sənə zəng edəcəkdim.",/^I was (?:going|planning) to call you/ui],
  ["Sən mənə nə deyəcəkdin?",/^What were you going to (?:tell me|say to me)/ui],
  ["Biz sabah yola düşəcəkdik.",/^We were (?:going to (?:leave|set out)|leaving|planning to leave).*tomorrow/ui],
  ["Onlar nə vaxt gələcəkdilər?",/^When were they (?:going to (?:come|arrive)|coming|arriving)/ui],
  ["Onlar Bakıya gedəcəkdilər.",/^They were going to (?:go to )?Baku/ui],
  ["Məktubu sabah göndərəcəkdim.",/^I was (?:going|planning) to send the letter tomorrow/ui],
  ["Sən mənə kömək edəcəkdin?",/^Were you going to help me/ui],
  ["Bu gün işləməyəcəkdim.",/^I (?:was(?: not|n['’]t) going to work|wouldn['’]t be working) today/ui],
  ["O, bizi gözləməyəcəkdi.",/^(?:He|She|They) (?:was|were)(?: not|n['’]t) going to wait for us/ui],
  ["Dünən sənə yazacaqdım, amma unutdum.",/I was going to write to you/ui,/yesterday/ui,/but I forgot/ui],
  ["Sənə zəng edəcəkdim, amma vaxtım olmadı.",/I was going to call you/ui,/but I (?:didn['’]t|did not) have time/ui],
  ["Evdən çıxacaqdıq, amma yağış başladı.",/We were going to (?:leave|get out of) the house/ui,/but (?:it started raining|the rain started)/ui],
  ["Sənə bir sual verəcəkdim.",/^I was going to ask you a question/ui],
  ["Sənə xəbər verəcəkdim.",/^I was going to (?:let you know|inform you)/ui],
  ["Bu axşam görüşəcəkdik, amma o xəstələndi.",/^We were (?:going to meet|meeting) (?:tonight|this evening)/ui,/but (?:he|she|they) (?:got|was|were) (?:sick|ill)/ui],
  ["Men sene zeng edecekdim.",/^I was going to call you/ui],
  ["Evə qayıtmaq fikrində idim.",/^I (?:was planning|intended|had planned) to (?:go back|come back|return) home/ui],
  ["İşdən çıxmaq fikrində deyildim.",/^I (?:was(?: not|n['’]t) planning to|had no intention of|didn['’]t intend to) (?:quit|leave).*my job/ui],
  ["Biz yeni ev almaq fikrindəyik.",/^We (?:are planning|intend|plan) to buy a new (?:house|home)/ui],
  ["Sən ora getmək fikrindəsən?",/^(?:Are you planning|Do you intend|Do you plan) to go there/ui],
  ["Biz bunu etmək fikrində deyildik.",/^We (?:were(?: not|n['’]t) planning to|didn['’]t intend to|had no intention of) do(?:ing)? (?:this|that)/ui],
  ["Sənə yazmaq istəyirdim.",/^I wanted to write to you/ui],
  ["Gəlmək istəyirdim, amma alınmadı.",/^I wanted to come/ui,/but it didn['’]t work out/ui],
  ["Sənə kömək etmək istəyirdik.",/^We wanted to help you/ui],
  ["Elə indicə sənə zəng etmək istəyirdim.",/^I was just about to call you/ui],
  ["Evdən çıxmaq üzrə idim.",/^I was about to leave (?:the house|home)/ui],
  ["Qatar yola düşmək üzrədir.",/^The train is about to (?:leave|depart)/ui],
  ["İclas başlamaq üzrədir.",/^The meeting is about to (?:begin|start)/ui],
  ["Evə getmək üzrə idik.",/^We were about to go home/ui],
  ["Mən gələcəyəm.",/^I(?: will|['’]ll) come[.!]?$/ui],
  ["Mən gələcəkdim.",/^I was going to come/ui],
  ["İşə gedirdim.",/^I was (?:going|on my way) to work/ui],
 ],
 en:[
  ["I was going to call you.",/(?:sənə|sizə)/u,/zəng edəcəkdim/u],
  ["I was going to tell you.",/(?:sənə|sizə) deyəcəkdim/u],
  ["We were going to leave tomorrow.",/sabah/u,/(?:yola düş|ged|çıx)əcəkdik|çıxacaqdıq/u],
  ["They were going to meet us at the station.",/bizi/u,/stansiyada/u,/qarşılayacaqdılar/u],
  ["I was going to send the letter tomorrow.",/sabah/u,/məktubu/u,/göndərəcəkdim/u],
  ["Were you going to help me?",/mənə kömək edəcəkdi(?:n|niz)\?/u],
  ["I wasn't going to work today.",/bu gün/u,/işləməyəcəkdim|işə getmirdim|işə getməyəcəkdim/u],
  ["She wasn't going to wait for us.",/bizi gözləməyəcəkdi/u],
  ["I was going to write to you yesterday, but I forgot.",/dünən/u,/(?:sənə|sizə)/u,/yazacaqdım/u,/amma unut/u],
  ["I was going to call you, but I didn't have time.",/(?:sənə|sizə) zəng edəcəkdim/u,/amma vaxtım (?:olmadı|yox idi)/u],
  ["We were going to go out, but it started raining.",/çıxacaqdıq|çıxmağa hazırlaşırdıq/u,/amma yağış.*başladı/u],
  ["I was going to ask you a question.",/(?:sənə|sizə) (?:bir )?sual verəcəkdim/u],
  ["I was going to let you know.",/(?:sənə|sizə) (?:xəbər verəcəkdim|bildirəcəkdim)/u],
  ["I was going to go home, but I changed my mind.",/evə gedəcəkdim/u,/amma fikrimi dəyişdim/u],
  ["We were never going to agree to this.",/heç vaxt/u,/bununla razılaşmayacaqdıq/u],
  ["When were they going to arrive?",/nə vaxt (?:çat|gəl)[aə]c[aə][qk]d[ıi]l[aə]r/u],
  ["What were you going to say?",/nə deyəcəkdi(?:n|niz)\?/u],
  ["I was planning to return home.",/evə qayıtma(?:q fikrində idim|ğı planlaşdırırdım)/u],
  ["I wasn't planning to quit my job.",/iş(?:dən|imi)/u,/(?:çıxmaq|tərk etmək) fikri(?:ndə deyildim|m yox idi)/u],
  ["We are planning to buy a new house.",/yeni (?:bir )?ev alma(?:q fikrindəyik|ğı planlaşdırırıq)/u],
  ["Are you planning to go there?",/ora getmə(?:k fikrindəsən|yi planlaşdırırsan|yi planlaşdırırsınız)\?/u],
  ["I had no intention of interrupting you.",/sözünü kəsmək/u,/fikrim yox idi|niyyətim yox idi|fikrində deyildim/u],
  ["I wanted to write to you.",/(?:sənə|sizə) yazmaq istəyirdim/u],
  ["I wanted to come, but I couldn't.",/gəlmək istəyirdim/u,/amma bacarmadım/u],
  ["We wanted to help you.",/(?:sənə|sizə) kömək etmək istəyirdik/u],
  ["I was just about to call you.",/(?:elə|indicə)/u,/(?:sənə|sizə) zəng etmək (?:üzrə idim|istəyirdim)/u],
  ["I was about to leave the house.",/evdən çıxma(?:q üzrə idim|ğa hazırlaşırdım)/u],
  ["The train is about to depart.",/qatar/u,/yola düşmək üzrədir/u],
  ["The meeting is about to start.",/iclas/u,/başlamaq üzrədir/u],
  ["We were about to go home.",/evə getmə(?:k üzrə idik|yə hazırlaşırdıq)/u],
  ["I'm going to school.",/məktəbə gedirəm/u],
  ["I was going to work when you called.",/zəng edəndə/u,/işə gedirdim/u],
 ],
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
