// Independent of FLORES. Each authored case checks selected facts and
// wording in the browser. A pass is not a claim of general fluency.
'use strict';
const {chromium}=require('playwright');
const cases={
 az:[
  ['Mən sənin üçün narahatam.',/^I(?: am|'m) worried about you/iu],
  ['Sən mənim üçün narahatsan?',/^Are you worried about me/iu],
  ['Sənin üçün narahat deyiləm.',/^I(?: am|'m) not worried about you/iu],
  ['Mənə görə narahat olma.',/^Do(?: not|n't) worry about me/iu],
  ['Bizə görə narahat olmayın.',/^Do(?: not|n't) worry about us/iu],
  ['Onlar bizdən ötrü narahat idilər.',/^They were worried about us/iu],
  ['Dostlarım mənim üçün narahat idilər.',/^My friends were worried about me/iu],
  ['Uşaqlar sənin üçün narahatdırlar.',/^(?:The )?(?:children|kids) are worried about you/iu],
  ['Anam məndən ötrü nigarandır.',/^My (?:mother|mom) is (?:worried|concerned) about me/iu],
  ['Atam bizə görə narahat oldu.',/^My (?:father|dad) (?:was worried|worried) about us/iu],
  ['Aysel Leylaya görə narahatdır.',/^Aysel is worried about Leyla/iu],
  ['Mən həmişə qardaşım üçün narahat oluram.',/always worr/iu,/about my brother/iu],
  ['Niyə mənə görə narahat olursan?',/^Why (?:are you worried|do you worry) about me/iu],
  ['Nə üçün narahatsan?',/^Why are you worried/iu],
  ['Səni nə narahat edir?',/^What(?: is|'s) bothering you/iu],
  ['Bu xəbər məni narahat edir.',/^This news (?:bothers|worries|troubles|concerns) me/iu],
  ['Onları narahat etmək istəmirəm.',/^I (?:don't|do not) want to (?:bother|disturb|worry|trouble) them/iu],
  ['Xahiş edirəm, məni narahat etməyin.',/^Please/iu,/(?:do not|don't) (?:bother|disturb|worry|trouble) me/iu],
  ['Bu səni narahat etmir?',/^Does(?:n't this| this not|n't that| that not) (?:bother|worry|trouble) you/iu],
  ['Gecə gələn zəng hamını narahat etdi.',/(?:night|late)/iu,/call/iu,/(?:bothered|worried|troubled|disturbed) everyone/iu],
  ['Mən səndən qorxmuram.',/^I(?: am|'m) not (?:afraid|scared) of you/iu],
  ['Sən məndən qorxursan?',/^Are you (?:afraid|scared) of me/iu],
  ['Uşaqlar itdən qorxurlar.',/children are (?:afraid|scared) of the dog\b/iu],
  ['İt uşaqları qorxutdu.',/dog (?:scared|frightened) the children/iu],
  ['Sən məni qorxutdun.',/^You (?:scared|frightened) me/iu],
  ['Gecə növbəsində işləyirəm.',/^I work (?:the )?night shift/iu],
  ['Bu həftə səhər növbəsindəyəm.',/^I(?: am|'m) on (?:the )?morning shift/iu,/this week/iu],
  ['Dünən atam gecə növbəsində idi.',/^My (?:father|dad) was on (?:the )?night shift/iu,/yesterday/iu],
  ['Növbəm nə vaxt bitir?',/^When (?:does|will) my shift (?:end|finish)/iu],
  ['Bu gecə kim növbədədir?',/^Who(?: is|'s) on duty tonight/iu],
  ['Dünən iki saat növbədə gözlədik.',/^We waited in (?:line|the queue)/iu,/two hours/iu,/yesterday/iu],
  ['Mənim növbəm çatanda qapını bağladılar.',/^When it was my turn/iu,/they closed the door/iu],
 ],
 en:[
  ['I am worried about you.',/sənin üçün|sənə görə|səndən ötrü/iu,/narahatam|nigaranam/iu],
  ['Are you worried about me?',/mənim üçün|mənə görə|məndən ötrü/iu,/narahat(san|sınız)|nigaran(san|sınız)/iu],
  ['I\'m not worried about you.',/sənin üçün|sənə görə|səndən ötrü/iu,/narahat deyiləm|nigaran deyiləm/iu],
  ['Don\'t worry about me.',/mənim üçün|mənə görə|məndən ötrü/iu,/narahat olma/iu],
  ['Please don\'t worry about us.',/xahiş|zəhmət/iu,/bizim üçün|bizə görə|bizdən ötrü/iu,/narahat olma/iu],
  ['They were worried about us.',/onlar/iu,/bizim üçün|bizə görə|bizdən ötrü/iu,/narahat idi/iu],
  ['My friends were worried about me.',/dostlarım/iu,/mənim üçün|mənə görə|məndən ötrü/iu,/narahat idi/iu],
  ['The children are worried about you.',/uşaqlar/iu,/sənin üçün|sənə görə|səndən ötrü|sizin üçün/iu,/narahatdır/iu],
  ['My mother is worried about me.',/anam/iu,/mənim üçün|mənə görə|məndən ötrü/iu,/narahatdır/iu],
  ['My father was worried about us.',/atam/iu,/bizim üçün|bizə görə|bizdən ötrü/iu,/narahat idi/iu],
  ['Leyla is worried about Aysel.',/^Leyla Aysel/iu,/üçün|görə/iu,/narahatdır/iu],
  ['I always worry about my brother.',/həmişə/iu,/qardaşım üçün/iu,/narahat/iu],
  ['Why are you worried about me?',/^Niyə (?:mənim üçün|mənə görə|məndən ötrü) narahat/iu],
  ['What are you worried about?',/^Nəyə görə|^Nədən/iu,/narahat/iu],
  ['What\'s bothering you?',/səni|sizi/iu,/nə narahat edir|narahat edən nədir/iu],
  ['This news worries me.',/^Bu xəbər məni narahat edir/iu],
  ['I don\'t want to bother them.',/onları narahat et/iu,/istəmirəm/iu],
  ['Please don\'t disturb me.',/xahiş|zəhmət/iu,/məni narahat etmə/iu],
  ['Doesn\'t this worry you?',/bu səni|bu sizi/iu,/narahat etmir/iu],
  ['The phone call worried everyone.',/telefon zəngi/iu,/hamını|hər kəsi/iu,/narahat etdi/iu],
  ['I\'m not afraid of you.',/səndən qorxmuram/iu],
  ['Are you afraid of me?',/məndən qorxur/iu],
  ['The children are afraid of the dog.',/uşaqlar itdən qorxur/iu],
  ['The dog scared the children.',/^(?:İt|Köpək) uşaqları qorxutdu/iu],
  ['You scared me.',/məni qorxutdu(?:n|nuz)/iu],
  ['I work the night shift.',/gecə növbəsində işləyirəm/iu],
  ['I\'m on the morning shift this week.',/bu həftə səhər növbəsindəyəm/iu],
  ['My father was on the night shift yesterday.',/dünən/iu,/atam/iu,/gecə növbəsində idi/iu],
  ['When does my shift end?',/növbəm nə vaxt/iu,/bitir|başa çatır/iu],
  ['Who\'s on duty tonight?',/bu gecə kim/iu,/növbədədir|iş başındadır/iu],
  ['We waited in line for two hours yesterday.',/dünən/iu,/iki saat/iu,/növbə/iu,/gözlədik/iu],
  ['They closed the door when it was my turn.',/qapını bağladılar/iu,/növbəm (?:çatanda|gələndə)/iu],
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
    const ok=result.complete&&checks.every(re=>re.test(result.text));
    passed+=Number(ok);
    console.log(JSON.stringify({src,input,output:result.text,ok}));
   }
   console.error(src,passed+'/'+items.length);
  }
 }finally{await browser.close();}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports=cases;
