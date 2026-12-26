// Independent of FLORES. Each authored case checks selected facts and
// wording in the browser. A pass is not a claim of general fluency.
'use strict';
const {chromium}=require('playwright');
const cases={en:[],az:[]};
const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const azDays=['bazar','bazar ertəsi','çərşənbə axşamı','çərşənbə','cümə axşamı','cümə','şənbə'];
const upper=s=>s[0].toLocaleUpperCase('az')+s.slice(1);
for(let i=0;i<7;i++){
 const a=azDays[i],e=days[i];
 const az=new RegExp('(?<!\\p{L})'+a+'(?!\\p{L})'+(i===0?'(?! ertəsi)':i===3||i===5?'(?! axşamı)':''),'iu');
 const en=new RegExp('\\b'+e+'\\b','iu');
 cases.en.push(['I will call you on '+e+'.',az],['The train leaves on '+e+' morning.',az,/səhər/iu],['The museum is closed on '+e+'s.',az,/günləri|hər /iu],['The children will be here on '+e+' evening.',az,/(?:günü|ertəsi|şənbə|bazar) axşam(?!\p{L})/iu]);
 cases.az.push([upper(a)+' günü sənə zəng edəcəyəm.',en],[upper(a)+' günü səhər qatar yola düşür.',en,/morning/iu],[upper(a)+' günləri muzey bağlıdır.',new RegExp(e,'iu')],[upper(a)+' günü axşam uşaqlar burada olacaqlar.',en,/evening/iu]);
}
for(const [en,az,root,from,to,acc] of [
 ['breakfast','səhər yeməyi',/(?:səhər yemə|səhər qəhvəaltı)/iu,'səhər yeməyindən','səhər yeməyinə','səhər yeməyini'],
 ['lunch','nahar',/(?:nahar|günorta yemə)/iu,'nahardan','nahara','naharı'],
 ['dinner','axşam yeməyi',/(?:axşam yemə|şam yemə|şam et|şam ed)/iu,'axşam yeməyindən','axşam yeməyinə','axşam yeməyini']]){
 const test=new RegExp(en==='dinner'?'dinner|supper':en,'iu');
 cases.en.push(['My grandmother told us about her childhood after '+en+'.',root],['I will call you before '+en+'.',root],['Will you come over for '+en+'?',root],['We have already had '+en+'.',root],['Who cooked '+en+' today?',root],['I went home after '+en+'.',root],['We talked during '+en+'.',root],['Do you want to have '+en+' together?',root]);
 cases.az.push(['Nənəm '+from+' sonra bizə uşaqlığından danışdı.',test],[upper(from)+' əvvəl sənə zəng edəcəyəm.',test],[upper(to)+' bizə gələcəksən?',test],['Biz artıq '+az+' yemişik.',test],['Bu gün '+acc+' kim hazırlayıb?',test,/made|cooked|prepared/iu],[upper(from)+' sonra evə getdim.',test],[upper(az)+' zamanı söhbət etdik.',test],['Bir yerdə '+az+' yemək istəyirsən?',test,/together/iu]);
}

const events=[
 ['I arrived','mən gələndə',/i arrived/iu],
 ['you got home','sən evə çatanda',/you (?:got|arrived|came) home/iu],
 ['the train left','qatar yola düşəndə',/train (?:left|departed)/iu],
 ['the meeting ended','iclas bitəndə',/meeting (?:ended|finished|was over)/iu],
 ['the guests arrived','qonaqlar gələndə',/guests (?:came|arrived)/iu],
 ['the lesson started','dərs başlayanda',/(?:lesson|class) (?:began|started)/iu],
];
const earlier=[
 ['we','biz','left','getmişdik','getməmişdik',/we had already (?:left|gone)/iu,/we had(?:n['’]t| not) (?:yet )?(?:left|gone)/iu],
 ['they','onlar','gone home','evə getmişdilər','evə getməmişdilər',/they had already gone home/iu,/they had(?:n['’]t| not) (?:yet )?gone home/iu],
 ['the shop','mağaza','closed','bağlanmışdı','bağlanmamışdı',/(?:shop|store) had already closed/iu,/(?:shop|store) had(?:n['’]t| not) (?:yet )?closed/iu],
 ['the rain','yağış','stopped','dayanmışdı','dayanmamışdı',/rain had already stopped/iu,/rain had(?:n['’]t| not) (?:yet )?stopped/iu],
];
const cap=(s,l)=>s[0].toLocaleUpperCase(l)+s.slice(1);
for(const [event,a,actor] of events)for(const [who,w,action,p,n,yes,no] of earlier)for(const negative of [false,true]){
 const text='By the time '+event+', '+who+(negative?" hadn't ":' had already ')+action+(negative?' yet.':'.');
 const az=cap(a,'az')+' '+w+(negative?' hələ ':' artıq ')+(negative?n:p)+'.';
 cases.az.push([az,actor,negative?no:yes]);
 cases.en.push([text,new RegExp(a,'iu'),new RegExp(w,'iu'),negative?/hələ/iu:/artıq/iu,new RegExp(negative?n:p,'iu')]);
}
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
