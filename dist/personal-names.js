/* Personal-name senses are separate from ordinary headwords with the same spelling. */
(function(root){
'use strict';
const azleks='https://azleks.az/en/dictionary/';
const entries=[
 {name:'Arzu', az:'Həm ad, həm də “istək, dilək” mənasında işlənən sözdür.', en:'A wish or desire. The everyday noun arzu is also used as a given name.', words:['arzu','dilək'], source:azleks+'arzu-1'},
 {name:'Aydın', az:'Ad kimi “işıqlı, nurlu” mənasını daşıyır. Gündəlik dildə “anlaşılan” mənası da var.', en:'Bright or radiant. In everyday speech the adjective can also mean clear or easy to understand.', words:['aydın','işıqlı'], source:azleks+'aydin-2'},
 {name:'Aydınbəy', az:'Aydın adına tarixi bəy titulu artırılıb. Köhnə kişi adıdır.', en:'A historical male name combining Aydın (“bright”) with bəy, a title of rank.', words:['aydın','bəy'], source:azleks+'aydinbey'},
 {name:'Aydınxan', az:'Aydın adı ilə hökmdar titulu olan xan sözündən yaranıb.', en:'The name Aydın (“bright”) combined with xan, the title of a ruler.', words:['aydın','xan'], source:azleks+'aydinxan'},
 {name:'Gündüz', az:'Gecənin qarşılığı olan gündüz sözündən yaranmış kişi adıdır.', en:'Daytime, the light part of the day. The same word is used as a male given name.', words:['gündüz','gün'], source:azleks+'gunduz-3'},
 {name:'Lamiyə', aliases:['Lamiə'], az:'Lamiə adının bir formasıdır. Şəxs adları lüğəti iki ayrı ərəb kökü göstərir. Biri “parıldayan”, digəri “dodaqları tünd olan” mənasını verir.', en:'A form of Lamiə. The name dictionary traces it to two distinct Arabic roots. One means “shining” or “radiant.” The other describes a woman with dark lips.', words:['parıldamaq','dodaq'], source:azleks+'lamie'},
 {name:'Nəsib', az:'Nəsib sözü birinə düşən payı, qisməti bildirir. Kişi adı kimi həm “pay, qismət”, həm də “soylu, nəcabətli” yozumları qeydə alınıb.', en:'As a noun, nəsib is someone’s share, portion, or lot. The male name has two recorded readings: “share or destiny” and “of noble descent.”', words:['nəsib','pay','qismət'], source:'https://e-book.adpu.edu.az/rrs-web/db/MEDIA/2d4c7c65-3389-4d83-9e88-551d150e5678#page=651'},
 {name:'Nəsibə', az:'Ərəb mənşəli bu adın iki yozumu var. Biri «əsilli, soylu, nəcabətli», digəri «qisməti, payı, bəhrəsi olan» deməkdir.', en:'An Arabic name with two recorded readings. One means “of noble descent.” The other describes someone blessed with a share or portion of good fortune.', words:['nəsib','qismət','pay','nəcib'], source:'https://e-book.adpu.edu.az/rrs-web/db/MEDIA/2d4c7c65-3389-4d83-9e88-551d150e5678#page=651'},
 {name:'Nəsibulla', az:'Nəsib və Allah sözlərindən yaranan kişi adıdır. “Allahın verdiyi pay” mənasını bildirir.', en:'A male name meaning “the share granted by God,” from nəsib (“allotted share”) and Allah.', words:['nəsib','pay','Allah'], source:'https://www.afadqurbanov.az/books/AZERBAYCAN%20SEXS%20ADLARI_izahli%20luget.pdf#page=513'},
 {name:'Sevgül', az:'Sev və gül sözləri ilə bağlı addır. “Sevilən gül” mənasını daşıyır.', en:'A beloved rose. The name brings together sev (“love”) and gül (“rose”).', words:['sevmək','gül'], source:azleks+'sevgul'},
 {name:'Sevinc', az:'Uşağın gəlişinin ailəyə gətirdiyi fərəhi ifadə edən addır.', en:'Joy, especially the joy a child brings to a family. Sevinc is also the ordinary word for joy.', words:['sevinc','sevinmək'], source:azleks+'sevinc-3'},
 {name:'Ulduz', az:'Bu qadın adı gecə göyündə görünən ulduzun adından gəlir.', en:'A star in the night sky. This name uses the celestial sense of ulduz.', words:['ulduz'], source:azleks+'ulduz-3'},
 {name:'Ülkər', az:'Bu ad Buğa bürcündəki Ülkər ulduz topasının adından gəlir.', en:'Named for the Pleiades, a cluster of stars in Taurus.', words:['ulduz','bürc'], source:azleks+'ulker-1'},
 {name:'Xurşid', az:'“Günəş” mənasını verən fars mənşəli addır. Klassik şeirdə sevgiliyə “xurşidim” deyə müraciət edilirdi.', en:'The sun. In classical poetry, xurşidim (“my sun”) was a way to address a beloved.', words:['xurşid','günəş'], source:azleks+'xursid-1'},
 {name:'Xurşidbanu', az:'Xurşid “günəş”, banu isə “xanım” deməkdir. Şairə Natəvanın adında hər iki söz yaşayır.', en:'Combines xurşid (“sun”) and banu (“lady”). The poet Natəvan bore this name.', words:['xurşid','günəş','banu'], source:'https://science.gov.az/az/news/open/24176'}
];
const sourceIndex='https://github.com/aznlp/names/tree/29abcf0865a99283500d87b5b7d7a607858a61de';
const strict=text=>text.trim().normalize('NFC').toLocaleLowerCase('az');
const fold=text=>root.WordWeb.normalize(strict(text));
const bySpelling=new Map(), catalog=new Set(entries);
for(const entry of entries)for(const spelling of [entry.name,...(entry.aliases||[])])bySpelling.set(strict(spelling),entry);
for(const [group,list] of Object.entries(root.SozNameSpellings)){
 for(const spelling of list.split(' ')){
  const key=strict(spelling);
  const entry=bySpelling.get(key)||{name:spelling,source:sourceIndex};
  entry[group]=true;bySpelling.set(key,entry);catalog.add(entry);
 }
}
const nameSources=['https://opendata.az/en/%40azerbaycan-respublikasi-edliyye-nazirliyi/azerbaycan-adlari','https://e-book.adpu.edu.az/rrs-web/db/MEDIA/2d4c7c65-3389-4d83-9e88-551d150e5678'];
for(const [spelling,[az,en,source,words]] of Object.entries(root.SozNameMeanings||{})){
 const entry=bySpelling.get(strict(spelling));
 if(entry&&!entry.az){entry.az=az;entry.en=en;entry.source=nameSources[source];if(words?.length)entry.words=words;}
}
const collator=new Intl.Collator('az');
const sorted=[...catalog].sort((a,b)=>collator.compare(a.name,b.name));
const forms=sorted.map(entry=>({entry,keys:[entry.name,...(entry.aliases||[])].map(fold)}));
const exact=text=>bySpelling.get(strict(text));
// In Latin transcriptions ə can also be written a. Keep those suggestions apart from identity.
const alternativeSpellings=new Map();
for(const [spelling,entry] of bySpelling){
 if(!spelling.includes('ə'))continue;
 const key=fold(spelling.replaceAll('ə','a'));
 if(!alternativeSpellings.has(key))alternativeSpellings.set(key,new Set());
 alternativeSpellings.get(key).add(entry);
}
const alternatives=text=>/^[a-z]+$/i.test(text.trim())?alternativeSpellings.get(fold(text)):undefined;
function matches(text,limit=3){
 const q=fold(text),literal=exact(text),hits=new Set(literal?[literal]:[]);

 for(const {entry,keys} of forms)if(keys.includes(q))hits.add(entry);
 for(const entry of alternatives(text)||[])hits.add(entry);
 if(q.length>=3||limit===sorted.length)for(const {entry,keys} of forms){
  if(hits.size>=limit)break;
  if(keys.some(k=>k.startsWith(q)))hits.add(entry);
 }
 return [...hits].slice(0,limit);
}
function usage(entry){
 return [entry.az||'Adın yazılışı qeydə alınıb. Mənası hələ dəqiqləşdirilməyib.',
  entry.en||(entry.az?'An English gloss for this meaning is still pending.':'This spelling is documented. Its meaning has yet to be verified.')];
}
// Recurring images in name-dictionary glosses. Match complete phrases, including
// their recorded possessives. A string inside the name itself is no evidence.
const images=[
 ['ay',/(?:^| )(?:ay kimi|ay işığı|ay haləsi|günəş və ay)(?= |$)/u],
 ['işıq',/(?:^| )(?:işığı|işıq haləsi|ay işığının)(?= |$)/u],
 ['nur',/(?:^| )(?:elin nuru|dinin nuru|günəşin nuru)(?= |$)/u],
 ['günəş',/(?:^| )(?:günəş kimi|günəş və ay|günəşin nuru|günəş övladı)(?= |$)/u],
 ['gül',/(?:^| )(?:gül kimi|gülün|gül ətri|qırmızı gül|ağ gül)(?= |$)/u],
 ['qızıl',/(?:^| )(?:qızıl kimi|qızıl tac|qızıldan)(?= |$)/u],
 ['mirvari',/(?:^| )(?:mirvari kimi|mirvariyə bənzər)(?= |$)/u],
 ['inci',/(?:^| )inci kimi(?= |$)/u],
 ['din',/^dinin /u],
];
function attach(model){
 if(model.nameMembers)return;
 const dictionary=new Map(model.nodes.map(n=>[strict(n.w),n]));
 const members=new Map();
 let nextId=0;for(const node of model.allByWord.values())nextId=Math.max(nextId,node.id);
 for(const entry of sorted){
  let node=dictionary.get(strict(entry.name));
  if(!node){
   const id=++nextId,[az,en]=usage(entry);
   node={id,w:entry.name,pos:'name',quality:'indexed',lower:strict(entry.name),key:fold(entry.name),
    az:entry.az||az,en:entry.en||en,english:entry.en?fold(entry.en):'',azerbaijani:entry.az?fold(entry.az):'',nameOnly:true};
   model.nodes.push(node);model.byWord.set(node.w,node);model.byId.set(id,node);model.allByWord.set(node.w,node);
   model.alphabetical.push(node);
  }
  node.personalName=entry;members.set(entry,node);
 }
 // Whole glosses can identify a word in their own right. For a list, require
 // all the items to be dictionary-shaped glosses before treating any as a link.
 for(const [entry,node] of members){
  if(!entry.az||!entry.en)continue;
  const glosses=entry.az.replace(/[.!]$/u,'').split(/[,;]/u).map(w=>w.trim());
  const literal=entry.words||((glosses.length===1||glosses.every(w=>/^\p{L}+$/u.test(w)))?glosses:[]);
  const gloss=strict(entry.az).replace(/[.,;:«»!?]+/gu,' ').replace(/ +/g,' ').trim();
  const targets=new Set(literal);
  for(const [word,pattern] of images)if(pattern.test(gloss))targets.add(word);
  const proof={from:entry.name,senseAz:entry.az,senseEn:entry.en,refs:[{title:'Şəxs adları lüğəti',url:entry.source}]};
  for(const w of targets){
   const target=dictionary.get(strict(w));
   if(target)model.addNameMeaningEdge(node,target,proof);
  }
 }
 model.alphabetical.sort((a,b)=>collator.compare(a.w,b.w));
 model.nameMembers=members;
 const resolve=model.resolveWord;model.resolveWord=w=>resolve(w)||members.get(exact(w));
}
function mount({dialog,list,html,model,select}){
 const input=dialog.querySelector('input'),more=dialog.querySelector('.names-more'),total=dialog.querySelector('.names-count');
 let active=null,limit=40;
 function render(){
  const q=fold(input.value),filtered=active?[active]:q?matches(input.value,sorted.length):sorted;
  total.textContent=filtered.length.toLocaleString('az')+' ad';list.replaceChildren();
  for(const entry of filtered.slice(0,limit)){
   const card=html('details','personal-name');card.open=entry===active;
   card.append(html('summary','',entry.name));
   if(entry.aliases)card.append(html('small','',entry.aliases.join(' · ')));
   const [az,en]=usage(entry);
   const a=html('p','',entry.az||az),b=html('p','',entry.en||en);a.lang='az';b.lang='en';card.append(a,b);
   const links=html('div','name-words'),node=model.nameMembers.get(entry);
   if(!node.nameOnly){
    const meaning=html('div','name-word-sense');
    const fill=()=>{
     if(node.az||node.en){
      meaning.replaceChildren(html('small','','Söz kimi · '+node.w));
      for(const lang of ['az','en'])if(node[lang]){const line=html('p','',node[lang]);line.lang=lang;meaning.append(line);}
     }
    };
    function load(){if(card.open)Promise.resolve(model.ensurePrimary(node)).then(fill,()=>{});}
    card.addEventListener('toggle',load);fill();if(card.open)load();
    card.append(meaning);
   }
   for(const target of new Set([node,...(entry.words||[]).map(w=>model.byWord.get(w)).filter(Boolean)])){
    const link=html('button','',target===node?'Kainatda aç':target.w);link.type='button';
    link.onclick=()=>{dialog.close();select(target,target===node?entry:null);};links.append(link);
   }
   const src=html('a','name-source','Mənbə');src.href=entry.source;src.target='_blank';src.rel='noopener noreferrer';
   card.append(links,src);list.append(card);
  }
  more.hidden=filtered.length<=limit;
 }
 input.oninput=()=>{active=null;limit=40;render();};
 more.onclick=()=>{limit+=40;render();};
 return entry=>{active=entry||null;limit=40;input.value=entry?.name||'';render();dialog.showModal();dialog.scrollTop=0;};
}
root.SozPersonalNames={exact,matches,alternatives,attach,mount,usage};
})(window);
