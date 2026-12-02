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
 {name:'Sevgül', az:'Sev və gül sözləri ilə bağlı addır. “Sevilən gül” mənasını daşıyır.', en:'A beloved rose. The name brings together sev (“love”) and gül (“rose”).', words:['sevmək','gül'], source:azleks+'sevgul'},
 {name:'Sevinc', az:'Uşağın gəlişinin ailəyə gətirdiyi fərəhi ifadə edən addır.', en:'Joy, especially the joy a child brings to a family. Sevinc is also the ordinary word for joy.', words:['sevinc','sevinmək'], source:azleks+'sevinc-3'},
 {name:'Ulduz', az:'Bu qadın adı gecə göyündə görünən ulduzun adından gəlir.', en:'A star in the night sky. This name uses the celestial sense of ulduz.', words:['ulduz'], source:azleks+'ulduz-3'},
 {name:'Ülkər', az:'Bu ad Buğa bürcündəki Ülkər ulduz topasının adından gəlir.', en:'Named for the Pleiades, a cluster of stars in Taurus.', words:['ulduz','bürc'], source:azleks+'ulker-1'},
 {name:'Xurşid', az:'“Günəş” mənasını verən fars mənşəli addır. Klassik şeirdə sevgiliyə “xurşidim” deyə müraciət edilirdi.', en:'The sun. In classical poetry, xurşidim (“my sun”) was a way to address a beloved.', words:['xurşid','günəş'], source:azleks+'xursid-1'},
 {name:'Xurşidbanu', az:'Xurşid “günəş”, banu isə “xanım” deməkdir. Şairə Natəvanın adında hər iki söz yaşayır.', en:'Combines xurşid (“sun”) and banu (“lady”). The poet Natəvan bore this name.', words:['xurşid','günəş','banu'], source:'https://science.gov.az/az/news/open/24176'}
];
const key=text=>root.WordWeb.normalize(text.trim().normalize('NFC').toLocaleLowerCase('az'));
const indexed=entries.map(entry=>({entry,keys:[entry.name,...(entry.aliases||[])].map(key)}));
function exact(text){const query=key(text);return indexed.find(row=>row.keys.includes(query))?.entry;}
function matches(text){
 const query=key(text);
 return indexed.filter(row=>row.keys.includes(query)||query.length>=3&&row.keys.some(k=>k.startsWith(query)))
  .sort((a,b)=>Number(b.keys.includes(query))-Number(a.keys.includes(query))).slice(0,3).map(row=>row.entry);
}
function mount({dialog,list,html,model,select}){
 const cards=new Map();
 for(const entry of entries){
  const card=html('details','personal-name'),label=html('summary','',entry.name);
  card.append(label);
  if(entry.aliases)card.append(html('small','',entry.aliases.join(' · ')));
  const az=html('p','',entry.az),en=html('p','',entry.en);az.lang='az';en.lang='en';card.append(az,en);
  const links=html('div','name-words');
  for(const word of entry.words){
   const node=model.byWord.get(word);if(!node)continue;
   const link=html('button','',word);link.type='button';link.onclick=()=>{dialog.close();select(node);};links.append(link);
  }
  const source=html('a','name-source','Mənbə');source.href=entry.source;source.target='_blank';source.rel='noopener noreferrer';
  card.append(links,source);cards.set(entry,card);list.append(card);
 }
 return entry=>{
  for(const [item,card] of cards)card.open=item===entry;
  dialog.showModal();
  if(entry){const card=cards.get(entry);card.querySelector('summary').focus({preventScroll:true});card.scrollIntoView?.({block:'nearest'});}
  else dialog.scrollTop=0;
 };
}
root.SozPersonalNames={exact,matches,mount};
})(window);
