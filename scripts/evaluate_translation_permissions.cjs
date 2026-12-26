// Independent of FLORES. Each authored case checks selected facts and
// wording in the browser. A pass is not a claim of general fluency.
'use strict';
const {chromium}=require('playwright');
const cases={
 az:[
  ["Mənə içəri girməyə icazə vermədilər.",/they (?:did not|didn't|wouldn't|would not) (?:let me (?:go |come )?in|allow me to enter)/iu],
  ["Bizə şəkil çəkməyə icazə verilmədi.",/we (?:were not|weren't) (?:allowed|permitted) to take (?:pictures|photos)/iu],
  ["Müəllim uşaqlara evə getməyə icazə verdi.",/teacher (?:allowed the (?:kids|children) to|let the (?:kids|children)) go home/iu],
  ["Uşaqların burada oynamağına icazə vermirlər.",/they (?:don't|do not) (?:let|allow) the (?:children|kids) (?:to )?play here/iu],
  ["Anam mənə gecə tək çıxmağa icazə vermir.",/my (?:mom|mother) (?:doesn't|does not) let me go out alone at night/iu],
  ["Mən sənə onunla danışmağa icazə verməmişəm.",/i (?:have not|haven't) (?:given you permission|allowed you) to (?:talk|speak) to/iu],
  ["Sənə bunu etməyə kim icazə verdi?",/who (?:gave you permission|allowed you) to do this/iu],
  ["İçəri girməyə icazəm var?",/(?:do i have permission|am i allowed) to (?:go in|come in|enter)/iu],
  ["Sənin burada işləməyə icazən yoxdur.",/you (?:are not allowed|aren't allowed|don't have permission|do not have permission) to work here/iu],
  ["Bizim bu səhifəni redaktə etməyə icazəmiz yoxdur.",/we (?:are not allowed|aren't allowed|don't have permission|do not have permission) to edit this page/iu],
  ["Bu sənədi açmağa icazəniz yoxdur.",/you (?:are not allowed|aren't allowed|don't have permission|do not have permission) to open this document/iu],
  ["Bu faylı silməyə icazən var?",/(?:do you have permission|are you allowed) to delete this file/iu],
  ["Burada şəkil çəkməyə icazə verilmir.",/(?:taking (?:photos|pictures) is not allowed|you are not allowed to take (?:pictures|photos)) here/iu],
  ["Burada maşın saxlamaq olmaz.",/(?:can't park|cannot park|parking is not allowed)(?: a car)? here/iu],
  ["Bu otağa girmək qadağandır.",/(?:forbidden to enter this room|entering this room is prohibited)/iu],
  ["Mənə bir sual verməyə icazə verin.",/(?:let me|allow me to) ask a question/iu],
  ["Mənə kömək etməyə icazə ver.",/(?:let me|allow me to) help/iu],
  ["İcazə ver, sənə kömək edim.",/(?:let me|allow me to) help you/iu],
  ["İcazə versən, bir söz deyim.",/if (?:you don't mind|you will allow me|i may).*say something/iu],
  ["Bu səhifəyə girişim yoxdur.",/i (?:don't|do not) have access to this page/iu],
  ["Bizim internetə çıxışımız yox idi.",/we (?:didn't|did not) have (?:access to the internet|internet access)/iu],
  ["Mən bu faylı aça bilmirəm.",/i (?:can't|cannot) open this file/iu],
  ["Dünən bu səhifəni aça bilmədim.",/yesterday/iu,/i (?:couldn't|could not) open this page/iu],
  ["Bu faylı açmaq mümkün olmadı.",/(?:not possible to open this file|this file (?:couldn't|could not) be opened)/iu],
  ["Bu sənədi dəyişmək mümkün deyil.",/this document (?:cannot|can't) be (?:changed|modified)/iu],
  ["Sənədi yükləmək mümkün olmadı. Bir daha cəhd edin.",/(?:the document (?:couldn't|could not) be downloaded|download the document)/iu,/try (?:again|once more)/iu],
  ["Fayl yadda saxlanılmadı.",/the file (?:was not|wasn't) saved/iu],
  ["Dəyişikliklər yadda saxlanıldı.",/the changes (?:have been|were) saved/iu],
  ["Faylı tapa bilmədik.",/we (?:couldn't|could not) find the file/iu],
  ["Fayl tapılmadı.",/the file (?:was not|wasn't) found/iu],
  ["Heç kimə içəri girməyə icazə verilmədi.",/(?:no one|nobody) was allowed (?:in|to enter|to come in)/iu],
  ["Burada gözləyə bilərəm?",/(?:can|may) i wait here/iu],
 ],
 en:[
  ["They didn't let me in.",/mən[əi] içəri (?:buraxmadılar|girməyə icazə vermədilər)/iu],
  ["We weren't allowed to take pictures.",/bizə (?:şəkil|foto) çəkməyə icazə verilmədi/iu],
  ["The teacher let the children go home.",/müəllim/iu,/uşaqlar[ıa] evə (?:getməyə icazə verdi|buraxdı)/iu],
  ["They don't let the children play here.",/uşaqlar(?:ın burada oynama(?:s|ğ)ına|a burada oynamağa) icazə vermirlər/iu],
  ["My mother doesn't let me go out alone at night.",/anam/iu,/mənə gecə(?:lər)? tək çıxmağa icazə vermir/iu],
  ["I haven't given you permission to talk to him.",/sənə/iu,/onunla danışma/iu,/icazə verməmişəm/iu],
  ["Who gave you permission to do this?",/(?:sənə|sizə)/iu,/bunu etmə/iu,/kim icazə verdi/iu],
  ["Am I allowed to come in?",/içəri/iu,/(?:girməyə icazəm var|daxil olmağa icazə verilir)/iu,/[?]/iu],
  ["You aren't allowed to work here.",/(?:sənə|sizə) burada işləməyə icazə verilmir/iu],
  ["We don't have permission to edit this page.",/bu səhifəni redaktə etmə/iu,/icazəmiz yoxdur/iu],
  ["You don't have permission to open this document.",/bu sənədi açma/iu,/icazəni?z? yoxdur/iu],
  ["Do you have permission to delete this file?",/bu faylı silmə/iu,/icazəni?z? var/iu],
  ["Taking photos is not allowed here.",/burada (?:şəkil|foto) çəkmə(?:yə icazə verilmir|k qadağandır)/iu],
  ["You can't park here.",/burada (?:park etmək|maşın saxlamaq) olmaz/iu],
  ["You are not allowed to enter this room.",/bu otağa (?:girməyə|daxil olmağa) icazə verilmir/iu],
  ["May I ask you a question?",/(?:sənə|sizə) bir sual verə bilərəm/iu],
  ["Let me help you.",/icazə ver/iu,/(?:sənə|sizə) kömək edim/iu],
  ["If you don't mind, I'd like to say something.",/(?:icazə versə|etiraz etmirs(?:inizs)?ə)/iu,/bir (?:şey|söz) de/iu],
  ["Could you let me know when you're ready?",/hazır ol/iu,/mənə (?:xəbər|məlumat) ver/iu],
  ["I don't have access to this page.",/bu səhifəyə girişim yoxdur/iu],
  ["We didn't have internet access.",/internetə çıxışımız yox idi/iu],
  ["I can't open this file.",/bu faylı aça bilmirəm/iu],
  ["I couldn't open this page yesterday.",/dünən/iu,/bu səhifəni aça bilmədim/iu],
  ["The file could not be opened.",/faylı açmaq mümkün (?:olmadı|deyildi)/iu],
  ["This document cannot be changed.",/(?:bu sənədi dəyişmək mümkün deyil|bu sənəd dəyişdirilə bilməz)/iu],
  ["The document could not be downloaded. Please try again.",/sənədi (?:yükləmək|endirmək) mümkün (?:olmadı|olmayıb)/iu,/(?:bir daha|yenidən|təkrar) cəhd/iu],
  ["The file was not saved.",/fayl (?:yadda )?saxlanılmadı/iu],
  ["The changes have been saved.",/dəyişikliklər yadda saxlanıl(?:dı|ıb)/iu],
  ["We couldn't find the file.",/faylı tapa bilmədik/iu],
  ["The file was not found.",/fayl tapılmadı/iu],
  ["No one was allowed in.",/heç kimə içəri girməyə icazə verilmədi/iu],
  ["Can I wait here?",/burada gözləyə bilərəm/iu],
 ]
};
async function run(){
 const [base,executablePath]=process.argv.slice(2);
 const browser=await chromium.launch({executablePath});
 try{
  const page=await browser.newPage();
  await page.goto(new URL('/translator/NOTICE.txt',base).href);
  for(const [src,items] of Object.entries(cases)){
   let passed=0;
   for(const [input,...checks] of items){
    const result=await page.evaluate(async({input,src})=>
     (await import('/translator/engine.js')).translateDetailed(input,src),{input,src});
    const ok=result.complete&&checks.every(re=>re.test(src==='en'?result.text.toLocaleLowerCase('az'):result.text));
    passed+=Number(ok);
    console.log(JSON.stringify({src,input,output:result.text,ok}));
   }
   console.error(src,passed+'/'+items.length);
  }
 }finally{await browser.close();}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports=cases;
