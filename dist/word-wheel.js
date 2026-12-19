/* Eight physical positions. Every spelling comes from the same headwords as Kainat. */
(function (root) {
'use strict';

// Common eight-letter words chosen for their short, playable subsets. Every
// set is checked against the dictionary (including both meanings) in the tests.
const seeds = `
sərnişin göyərçin sevinmək dondurma bağlantı nərdivan mehriban portağal
dizayner smartfon mühəndis mübadilə tamamilə müdaxilə mülahizə ultrasəs
sevilmək rəqəmsal dahiyanə vicdanlı rahatlıq göstəriş meydança xəbərsiz
görkəmli botanika baxılmaq saxlanma sonradan tapılmaq xəstəlik təşkilat
atmosfer verilmək doğrudan paylanma standart gündəlik piramida paylaşım
keçinmək müşahidə dəyərsiz asteroid bağırsaq qatılmaq bəxtiyar podratçı
labirint mutasiya həftəlik mühazirə aydınlıq dirçəliş oturacaq istehsal
yardımçı ədalətli bataqlıq teleqram yararsız yaxından yaşatmaq çəkinmək
yapışmaq tələsmək həbsxana ofisiant sahibkar yarımçıq faydasız fırlanma
qalereya dəyişkən funksiya bağlanış təhsilli pilotsuz tullamaq təsnifat
müşavirə təbliğat insanlıq görünməz toplantı çevrilmə tərəfdaş vəssalam
əfsanəvi vuruşmaq müstəqil sıçrayış təqribən müstəsna həvəskar ödənişli
əsasnamə konfrans mexanika terapiya parametr şöhrətli miniatür pilləkən
müharibə komandan davranış istifadə yığışmaq qabaqcıl tapşırıq hazırlıq
stansiya istiqraz yeyilmək qabarcıq başçılıq kəsişmək qapılmaq batareya
personaj tullanma yalandan evlənmək dağıtmaq yönəlmək şahmatçı dəhşətli
təşəkkür qüdrətli praktika bağlanma sistemli təsadüfi vaxtında vətəndaş
populyar qurutmaq mexanizm istiqlal vurulmaq qəhrəman qurultay qiymətli
istixana səsləmək tənqidçi hiyləgər atletika feminist minlərlə tədricən
nisbətən landşaft müxtəlif çəyirtkə zərərsiz mühafizə tamaşaçı istintaq
bölüşmək təfəkkür müvəkkil müşayiət arxeoloq ədviyyat diqqətlə inqilabi
köməklik dərindən öyrətmək ünsiyyət akvarium getdikcə toqquşma şiddətli
mahiyyət üzləşmək allergik çökəklik qurulmaq reportaj tərtibat şüalanma
yüklənmə zəifləmə öyrənmək insident inşaatçı məsləhət tərəfdar xəbərdar
mütəmadi inzibati təşviqat təşəkkül yığıncaq elektron vulkanik estetika
teleskop aqressiv atıcılıq bakalavr əvəzində gülüstan icraiyyə yuyulmaq
`.trim().split(/\s+/);

function shuffle(items) {
 const copy=Array.from(items);
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [copy[i],copy[j]]=[copy[j],copy[i]];
 }
 return copy;
}

function rearrange(letters) {
 const next=shuffle(letters);
 if(next.every((letter,i)=>letter===letters[i]))next.push(next.shift());
 return next;
}

function fits(word,letters) {
 if(word.length<3||word.length>letters.length)return false;
 for(const letter of word){
  const index=letters.indexOf(letter);
  if(index<0)return false;
  letters=letters.slice(0,index)+letters.slice(index+1);
 }
 return true;
}

function deal(seed,nodes) {
 const words=new Set();
 for(const node of nodes){
  if(!node.nameOnly&&fits(node.w,seed))words.add(node.w);
 }
 return {seed,words,letters:rearrange(seed),found:new Set(),score:0,longest:''};
}

function scoreWord(round,word) {
 if(word.length<3)return {error:'Ən azı 3 hərf seç'};
 if(!round.words.has(word))return {error:'Söz tapılmadı'};
 if(round.found.has(word))return {error:'Bu sözü tapmısan'};
 round.found.add(word);
 if(word.length>round.longest.length)round.longest=word;
 const points=word.length===8?16:word.length;
 round.score+=points;
 return {points};
}

// These units match the wheel viewBox. The distance from any straight
// centre-to-centre chord to a skipped tile is at least 43.9 units.
const centers=Array.from({length:8},(_,i)=>({
 x:200+150*Math.sin(i*Math.PI/4),y:200-150*Math.cos(i*Math.PI/4)
}));

function hit(point,radius=50) {
 return centers.findIndex(c=>Math.hypot(c.x-point.x,c.y-point.y)<=radius);
}

function step(path,index) {
 if(index===path.at(-1))return;
 if(index===path.at(-2))path.pop();
 else if(!path.includes(index))path.push(index);
}

// A fast stroke may jump over a letter between two events. Test the swept
// segment against each inner disc, in travel order. Undo requires a more
// deliberate return so brushing a selected letter doesn't erase the path.
function trace(path,from,to) {
 const dx=to.x-from.x,dy=to.y-from.y,length2=dx*dx+dy*dy;
 if(!length2)return;
 const hits=[];
 centers.forEach(({x,y},index)=>{
  const t=Math.min(1,((x-from.x)*dx+(y-from.y)*dy)/length2);
  if(t<=0)return;
  const distance=Math.hypot(from.x+t*dx-x,from.y+t*dy-y);
  if(distance<=34)hits.push({index,t,distance});
 });
 hits.sort((a,b)=>a.t-b.t);
 for(const {index,distance} of hits){
  if(index!==path.at(-2)||distance<=27)step(path,index);
 }
}

function spelling(letters,path) {
 return path.map(index=>letters[index]).join('');
}

root.SozWordWheel={seeds,shuffle,rearrange,fits,deal,scoreWord,centers,hit,step,trace,spelling};
})(typeof window!=='undefined'?window:globalThis);
