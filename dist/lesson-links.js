/* One index for whole lesson readings, the games and both word cards.
   Only link meanings present in the actual exercise. A substring of a word
   or a plausible answer to a conversation isn't a translation. */
(function(root){
'use strict';
if(root.SozLessonLinks)return;
const related={
 table:['süfrə','salat'],'phone-stop':['telefon','dayanacaq'],'silent-mode':['dərs','səssiz'],
 bakery:['hiss etmək','iy'],grandmas:['nənə','yay'],'shirt-size':['köynək','böyük'],
 'last-laugh':['dəfə','axırıncı'],'spare-key':['qonşu','ehtiyat'],'voice-note':['mesaj','göndərmək'],
 'wind-disc':['külək','əsmək'],'shop-open':['aptek','açıq'],'other-side':['küçə','tərəf'],
 'bus-walk':['piyada','avtobus'],'second-half':['hissə','oyun'],'split-bill':['bölmək','bərabər'],
 'text-again':['nömrə','unutmaq'],'weekend-visit':['nahar','vaxt'],'rain-stop':['yağış','qurumaq'],
 'game-on':['təxirə salmaq','hava'],'early-message':['məşq','vaxtında'],'past-door':['açar','unutmaq'],
 'no-matter':['başa salmaq','demək'],'look-again':['başa düşmək','yazmaq'],
 'waited-long':['bitmək','oyun'],team:['komanda','oyun'],'find-address':['vağzal','görüşmək'],
 recheck:['ünvan','göndərmək'],night:['güclə','səhər'],directions:['izah etmək','demək'],
 'train-seat':['pəncərə','soruşmaq'],oven:['soba','çörək'],'held-door':['qapı','saxlamaq'],
 'bus-change':['minmək','avtobus'],'photo-album':['kənd','yay'],'earlier-train':['qatar','çıxmaq'],
 'meet-place':['harada','saat'],'moved-house':['məhəllə','gəzinti'],soup:['şorba','duzlu'],
 instructions:['təkrar etmək','zəhmət olmasa'],'shop-return':['gödəkçə','ölçü'],
 listening:['danışıq','başa düşmək'],'waiting-rain':['gözləmək','kəsmək'],
 'wind-direction':['əsmək','xal'],'training-group':['qrup','komanda'],'missed-throw':['atmaq','əsəbiləşmək'],
 'lend-car':['şərt','maşın'],'first-week':['öyrənmək','həftə'],'late-parcel':['bağlama','xəbər'],
 'old-saying':['söz','başa düşmək'],'twice-read':['zarafat','ciddi'],unheard:['azaltmaq','eşitmək'],
 'follow-recipe':['şorba','dad'],'route-home':['sağollaşmaq','söhbət etmək'],
 read:['kitab'],bread:['qayıtmaq','almaq'],which:['getmək'],keys:['qoymaq'],now:['oyun','vaxt'],
 close:['qapı','zəhmət olmasa'],soon:['yazmaq','ev'],walking:['getmək','kitab'],
 weekend:['getmək'],lost:['telefon','ev'],kiosk:['kart'],meet:['metro','saat'],
 work:['gəlmək'],borrow:['kitab'],bus:['dayanacaq'],pass:['disk'],behind:['oyun','başlamaq'],
 speak:['yavaş'],until:['qayıtmaq'],easier:['danışmaq','asan'],whether:['ev','olmaq'],
 even:['yağış','məşq'],because:['avtobus','qaçırmaq'],'if-free':['çay','iş'],
 'call-back':['iclas','qurtarmaq'],request:['həqiqət','demək'],let:['imkan vermək','bitirmək'],
 reading:['söz','dəftər'],when:['çatmaq','ev'],instead:['mesaj','zəng etmək'],
 'pass-on':['oyun','başlamaq'],before:['qapı','yoxlamaq'],opportunity:['imkan'],
 result:['avtobus'],permit:['imkan vermək'],plan:['xəbər vermək','fikir'],
 'fresh-tea':['çay süzmək','stəkan'],photo:['şəkil çəkmək','şəkil'],
 radio:['qulaq asmaq','xəbər'],'late-call':['gecikmək','çıxmaq'],
 'last-bus':['yola düşmək','qaçırmaq'],'speak-first':['qərar vermək','imkan vermək'],
 'after-lunch':['iclas','nahar'],'old-friend':['tanımaq','eşitmək'],busy:['mesaj','yazmaq'],
 choose:['kitab','bəyənmək'],weather:['yağış'],later:['qatar'],evening:['söndürmək','unutmaq'],
 lesson:['başa düşmək'],schedule:['xəbər vermək','məşq'],'which-route':['soruşmaq','tıxac'],
 speaking:['qorxmaq'], 'wrong-stop':['avtobus','dayanacaq'],reminder:['disk','unutmaq'],
 'team-plan':['qərar vermək'],'home-late':['xəbər vermək','narahat olmaq'],'missed-call':['mesaj'],
 'quiet-baby':['körpə','qapı'],'pass-space':['disk','tutmaq'],roof:['fikir vermək','dam'],
 'guess-price':['başa gəlmək','telefon'],'weekend-work':['söz vermək','işləmək']
};
const topics={
 raincheck:['görüş'],taxi:['işıqfor'],fruit:['alma','armud'],lost:['kömək','metro'],
 pay:['ödəmək'],thanks:['yemək'],exchange:['köynək','ölçü'],busy:['iş'],plans:['dağ'],
 practice:['gəlmək'],tea:['çay süzmək','stəkan'],voice:['qulaq asmaq','mesaj'],
 late:['tıxac'],disc:['atmaq','disk'],health:['xəstə'],congrats:['işə götürmək'],
 repeat:['başa düşmək'],neighbour:['səs-küy'],score:['əməlli','fərq atmaq'],
 invite:['toy'],break:['hava'],reading:['oxumaq'],mistake:['mesaj']
};
function companions(item){
 return (item.turns?topics[item.id]:related[item.key.slice(6)])||[];
}
const normalize=(text,lang)=>{
 const key=text.normalize('NFC').trim().replace(/[.!?…]+$/u,'').replace(/[,\s]+/gu,' ').replaceAll('’',"'");
 return lang==='az'?root.SozReadingMatches.azKey(key):key.toLowerCase();
};
let byText,byWord;
function index(){
 const {sentences,dialogues,printed}=root.SozSentenceGamesData;
 byText={az:new Map(),en:new Map()};
 byWord=new Map();
 function add(word,link){
  if(!byWord.has(word))byWord.set(word,[]);
  byWord.get(word).push(link);
 }
 function record(reading,variants,title){
  const {word,route,others,az,en}=reading;
  for(const w of [word,...others])add(w,{route,title,detail:az});
  function put(lang,text){
   const key=normalize(text,lang),map=byText[lang];
   // If unrelated cards ever normalize to one sentence, leave it to the
   // regular contextual reader rather than silently picking either sense.
   if(!map.has(key))map.set(key,reading);
   else if(map.get(key)?.route!==route)map.set(key,null);
  }
  put('az',az);put('en',en);
  for(const variant of variants)put('az',variant);
 }
 for(const card of sentences){
  const [az,...variants]=card.orders.map(order=>printed(card,order));
  record({word:card.word,az,en:card.en,route:'build/'+card.key.slice(6),others:companions(card)},variants,'Cümləni qur');
 }
 for(const scene of dialogues){
  const {az,en}=scene.turns[0];
  const standard={score:'Əməlli fərq atmışıq, a!',keyboard:'Haradasan? Mən çatdım.'}[scene.id]||az;
  record({word:scene.word,az:standard,en,route:'chat/'+scene.id,others:companions(scene)},[az],'Söhbəti davam etdir · '+scene.title);
 }
}
function match(text,lang){
 if(!text||text.length>400||/[\r\n]/u.test(text)||!['az','en'].includes(lang))return;
 if(!byText)index();
 const found=byText[lang].get(normalize(text,lang));
 if(!found||(/\?$/u.test(text.trim())&&!found[lang].endsWith('?')))return;
 return found;
}
function links(word){
 if(!byWord)index();
 const expressions=(root.SozVerbExpressions||[]).filter(([base])=>base===word)
  .map(([,target,detail])=>({target,title:target,detail,lang:'en'}));
 const forms=(root.SozFormPractice?.items||[]).filter(item=>item.verb===word)
  .map(item=>({route:'forms/'+encodeURIComponent(item.key),title:'Formanı seç',detail:item.line.replace('_','…')}));
 const phrases=(root.SozPhraseBook?.entries()||[]).filter(entry=>entry.anchor===word&&entry.phrase!==word)
  .map(entry=>({route:'phrases/'+encodeURIComponent(entry.phrase),title:'İfadə kitabı',detail:entry.phrase}));
 return [...expressions,...forms,...(byWord.get(word)||[]),...phrases];
}
function render(host,word,openWord,navigate){
 const items=word?links(word):[];
 const old=host.querySelector('.usage-links');
 if(!items.length){old?.remove();return;}
 if(old?.dataset.word===word)return;
 old?.remove();
 const box=document.createElement('details');
 box.className='usage-links';box.dataset.word=word;
 const title=document.createElement('summary');
 title.textContent='İşlənməsi və məşq · '+items.length;
 box.append(title);
 for(const item of items){
  const button=document.createElement('button');button.type='button';
  const label=document.createElement('strong'),detail=document.createElement('span');
  label.textContent=item.title;detail.textContent=item.detail;detail.lang=item.lang||'az';
  button.append(label,detail);
  button.addEventListener('click',()=>item.target?openWord(item.target):navigate(item.route));
  box.append(button);
 }
 host.append(box);
}
root.SozLessonLinks={match,links,render,companions};
})(globalThis);
