(function(root){
'use strict';
function mount({model,galaxy,select,resetHistory,prepareMap,selected,toast}){
 const $=id=>document.getElementById(id),E=root.WordRace;
 let bank;
 const routes=()=>bank??=E.mapRoutes(root.WORD_RACE_DATA,galaxy.atlas);
 const proofs=new Map();
 function proof(challenge){
  const key=challenge.start+'>'+challenge.target;
  if(!proofs.has(key))proofs.set(key,E.findPath(challenge.start,challenge.target,routes().neighbors));
  return proofs.get(key);
 }
 function proven(challenge){
  if(challenge&&proof(challenge))return challenge;
  const fallback=routes().challenges.find(pair=>proof(pair));
  if(!fallback)throw Error('The race bank has no playable pair.');
  return {...challenge,start:fallback.start,target:fallback.target,id:challenge.id+':repaired'};
 }
 let state=null,preparing=false,timer=0,restoreMap=null,records={},mode='daily',preview=null,recent=[],walk=null,hint=null;
 try{records=JSON.parse(localStorage.getItem('soz:race:scores')||'{}');if(!records||typeof records!=='object')records={};records=Object.fromEntries(Object.entries(records).filter(([k,v])=>typeof v?.time?.ms==='number'&&typeof v?.taps?.taps==='number'));recent=JSON.parse(localStorage.getItem('soz:race:practice-recent')||'[]');if(!Array.isArray(recent))recent=[];}catch{}
 const blocked=['menuStudyButton','search','atlasGuideButton','dictionaryTab','savedTab','quizButton','randomButton','grammarTab','formsTab','dailyButton','routesToggle','resetFilters','universeButton','backButton'];
 function lock(value){
  $('atlasTitle').textContent=value?'Söz yarışı':'Kainat';
  document.title=value?'Söz yarışı — SÖZ':'SÖZ — Söz kainatı';
  galaxy?.setNavigationLocked(value);document.body.classList.toggle('race-active',value);$('appTabs').toggleAttribute('inert',value);for(const id of blocked)$(id).disabled=value;for(const b of document.querySelectorAll('#filters button,#mapFilterKeys button,#regionDirectory button,#mapStudyRatings button'))b.disabled=value;}
 function time(ms){const sec=Math.floor(ms/1000);return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+'.'+Math.floor(ms%1000/100);}
 function hintText(message=''){
  $('raceHintText').textContent=message;$('raceHintText').hidden=!message;
 }
 function showTools(walking=false){
  $('raceHint').hidden=$('raceGiveUp').hidden=walking;
  $('raceStopWalk').hidden=!walking;
  $('raceRules').disabled=walking;
  $('raceTime').hidden=$('raceTaps').hidden=walking;
 }
 function stop(){
  const hadMap=Boolean(restoreMap);
  clearInterval(timer);timer=0;preparing=false;walk=null;hint=null;
  if(state)state.active=false;
  if(hadMap){lock(false);galaxy.setRaceMode(false);restoreMap();restoreMap=null;}
  showTools();hintText();$('raceHud').hidden=true;$('racePreparing').hidden=true;
 }
 function showBest(id){const best=records[id];$('raceBest').textContent=best?'Bu cihazda ən yaxşı: '+time(best.time.ms)+' · ən az '+best.taps.taps+' toxunuş':'Bu cütlük üçün bu cihazda hələ nəticə yoxdur.';}
 function draw(){
  const c=preview||proven(E.daily(routes()));mode=c.mode||mode;
  $('raceDailyTab').setAttribute('aria-pressed',String(mode==='daily'));$('racePracticeTab').setAttribute('aria-pressed',String(mode==='practice'));
  $('raceModeTitle').textContent=mode==='daily'?'GÜNÜN YARIŞI':'SƏRBƏST MƏŞQ';$('raceDate').textContent=mode==='daily'?c.day+' · Bakı vaxtı':'İstədiyin qədər oyna. Hər yeni məşqdə başqa sözlər.';
  $('raceFrom').textContent=c.start;$('raceTo').textContent=c.target;const path=proof(c);
  $('raceMapNote').textContent='Yoxlanmış yol · '+(path.length-1)+' əlaqə';
  $('raceShowSolution').hidden=!(state?.complete&&state.challenge.id===c.id);
  $('raceSolution').hidden=true;
  const resume=(state?.active||preparing)&&state.challenge.id===c.id;
  $('raceStart').textContent=resume?'Yarışa qayıt →':mode==='practice'?'Məşqə başla →':'Gündəlik yarışa başla →';
  $('raceAgain').textContent=mode==='practice'?'Bu məşqi təkrar et':'Gündəlik yarışı təkrar et';$('raceNewPractice').hidden=false;showBest(c.id);$('raceResult').hidden=!(state?.complete&&state.challenge.id===c.id);
 }
 function show(){preview=state?.active||preparing||state?.complete?state.challenge:mode==='daily'?proven(E.daily(routes())):preview||newPair();draw();$('raceDialog').showModal();}
 function newPair(){return proven(E.practice(routes(),state?.challenge||preview,Math.random,new Date(),recent));}
 function pickMode(next){mode=next;preview=next==='daily'?proven(E.daily(routes())):(state?.challenge.mode==='practice'?state.challenge:newPair());draw();}
 function result(score){
  stop();records[score.id]=E.rank(records[score.id],score);records=Object.fromEntries(Object.entries(records).sort((a,b)=>(a[1].time.day||'').localeCompare(b[1].time.day||'')).slice(-500));let saved=true;try{localStorage.setItem('soz:race:scores',JSON.stringify(records));}catch{saved=false;}
  preview=state.challenge;draw();$('raceResultScore').textContent=score.taps+' toxunuş · '+time(score.ms);$('raceResultPath').textContent=score.path.join(' → ');$('raceRecordNotice').textContent=saved?'Nəticə bu cihazda saxlanıldı.':'Brauzer yaddaşı əlçatan deyil; nəticə bu sessiyada qalır.';$('raceDialog').showModal();
 }
 function tick(){if(preparing){if(!galaxy.isCenteredWord(state.challenge.start))return;state=E.begin(state.challenge,Date.now());preparing=false;$('racePreparing').hidden=true;}if(!state?.active)return;$('raceTime').textContent=time(Math.max(0,Date.now()-state.started));$('raceTaps').textContent=state.taps+' toxunuş';const score=E.finish(state,selected(),galaxy.isCenteredWord(state.challenge.target),Date.now());if(score)result(score);}
 function start(challenge=null,restart=false){
  if(!galaxy){toast('Yarış üçün xəritə açıq olmalıdır.');return;}
  const c=challenge||preview||(mode==='daily'?proven(E.daily(routes())):newPair());
  if(!restart&&(state?.active||preparing)&&state.challenge.id===c.id){$('raceDialog').close();return;}
  stop();state={challenge:c,active:false};preview=c;mode=c.mode||'daily';preparing=true;resetHistory();restoreMap=prepareMap();lock(true);
  $('raceHud').hidden=false;galaxy.setRaceMode(true);
  if(mode==='practice'){recent=[...recent.filter(id=>id!==c.id),c.id].slice(-1000);try{localStorage.setItem('soz:race:practice-recent',JSON.stringify(recent));}catch{}}
  $('raceDialog').close();$('raceResult').hidden=true;$('raceHud').hidden=false;$('racePreparing').hidden=false;$('raceHudMode').textContent=mode==='practice'?'MƏŞQ · HƏDƏF':'GÜNDƏLİK · HƏDƏF';$('raceTarget').textContent=c.target;
  const measure=document.createElement('canvas').getContext('2d');if(measure){measure.font='16px Georgia';const available=Math.min(240,Math.max(80,innerWidth-220)),width=Math.max(...c.target.split(/\s+/).map(t=>measure.measureText(t).width));$('raceTarget').style.fontSize=Math.min(16,16*available/Math.max(1,width))+'px';}
  $('raceTime').textContent='0:00.0';$('raceTaps').textContent='0 toxunuş';select(model.byWord.get(c.start),false,true,null,false,'race-start');timer=setInterval(tick,100);
 }
 function allow(word,source){
  if(walk)return source==='race-walkthrough';
  if(!preparing&&!state?.active)return true;
  if(source==='race-start')return true;
  if(preparing){toast('Başlanğıc sözün yerləşməsini gözləyin.');return false;}
  const adjacent=routes().neighbors(selected());
  if(!(source==='map'||source==='back')||!adjacent.has?.(word)){
   toast('Yalnız cari sözlə əlaqəsi olan qabarcıqları seç.');return false;
  }
  E.tap(state,word,true,Date.now());hint=null;hintText();
  $('raceTaps').textContent=state.taps+' toxunuş';return true;
 }
 function relationship(from,to){
  const link=model.related(model.byWord.get(from)).find(item=>item.node.w===to);
  return link?root.WordWeb.types[link.edge.type].description:'';
 }
 function giveHint(){
  if(!state?.active||preparing||walk)return;
  const from=selected(),path=E.findPath(from,state.challenge.target,routes().neighbors);
  if(!path||path.length<2)return;
  hint=path[1];hintText('İpucu · '+hint+' · '+relationship(from,hint));galaxy.hintRaceWord(hint);
 }
 function closeWalk(){
  const path=walk.path;stop();draw();
  $('raceSolution').textContent='Həll yolu: '+path.join(' → ');
  $('raceSolution').hidden=false;$('raceShowSolution').hidden=false;
  $('raceDialog').showModal();
 }
 function walkStep(){
  if(++walk.index>=walk.path.length){closeWalk();return;}
  const word=walk.path[walk.index],next=walk.path[walk.index+1];
  $('raceHudMode').textContent='HƏLL YOLU · '+(walk.index+1)+' / '+walk.path.length;
  $('raceTarget').textContent=word;
  select(model.byWord.get(word),false,false,null,false,'race-walkthrough');
  if(next){
   hintText('Sonrakı söz · '+next+' · '+relationship(word,next));galaxy.hintRaceWord(next);
  }else hintText('Hədəfə çatdın.');
 }
 function showSolution(){
  const challenge=state?.challenge||preview;
  if(!challenge||walk)return;
  const path=proof(challenge);
  if(!path)return;
  stop();preview=challenge;resetHistory();restoreMap=prepareMap();lock(true);
  walk={path,index:-1};$('raceDialog').close();showTools(true);$('raceHud').hidden=false;
  galaxy.setRaceMode(true);walkStep();timer=setInterval(walkStep,2300);
 }
 $('raceHint').onclick=giveHint;$('raceGiveUp').onclick=showSolution;
 $('raceShowSolution').onclick=showSolution;$('raceStopWalk').onclick=closeWalk;
 $('raceButton').onclick=show;$('raceStart').onclick=()=>start();$('raceRules').onclick=show;$('raceDailyTab').onclick=()=>pickMode('daily');$('racePracticeTab').onclick=()=>pickMode('practice');
 $('raceExit').onclick=()=>{stop();$('raceDialog').close();toast('Yarış dayandırıldı.');};$('raceAgain').onclick=()=>start(state?.challenge||preview,true);$('raceNewPractice').onclick=()=>start(newPair(),true);
 $('raceShare').onclick=async()=>{if(!state?.complete)return;const message='SÖZ · '+(state.challenge.mode==='practice'?'Məşq':state.challenge.day)+'\n'+state.challenge.start+' → '+state.challenge.target+'\n'+state.taps+' toxunuş · '+time(state.elapsed)+'\n'+location.origin+location.pathname;try{if(navigator.share)await navigator.share({title:'SÖZ — Söz yarışı',text:message});else if(navigator.clipboard){await navigator.clipboard.writeText(message);toast('Nəticə kopyalandı.');}else toast(message);}catch{toast('Paylaşma tamamlanmadı.');}};
 return {allow,get blocking(){return preparing||Boolean(state?.active||walk);},inspect:()=>({mode,preparing,walkthrough:walk?.index??null,hint,active:!!state?.active,complete:!!state?.complete,taps:state?.taps||0,challenge:state?.challenge,path:state?.path||[],records}),tick,stop};
}
root.RaceUI={mount};
})(window);
