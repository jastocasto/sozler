/* Azerbaijani typed in another script or with another keyboard's habits.
   These rules only propose spellings. The dictionary, word frequencies and the
   surrounding words decide between them (translator/keyboard.js for sentences,
   model.js for the atlas search). docs/typed-azerbaijani.md explains each rule. */
(function(root){
'use strict';
// Azerbaijani Cyrillic (1958-1991): every letter has one Latin equivalent.
const CYRILLIC={'а':'a','б':'b','в':'v','г':'q','ғ':'ğ','д':'d','е':'e','ә':'ə','ж':'j','з':'z','и':'i','ы':'ı',
 'ј':'y','к':'k','ҝ':'g','л':'l','м':'m','н':'n','о':'o','ө':'ö','п':'p','р':'r','с':'s','т':'t','у':'u','ү':'ü',
 'ф':'f','х':'x','һ':'h','ч':'ç','ҹ':'c','ш':'ş','й':'y','ю':'yu','я':'ya','ё':'yo','э':'e','ц':'s','щ':'şç',
 'ъ':'','ь':'','і':'i','ӛ':'ə','ҕ':'ğ','ӧ':'ö','ӱ':'ü','ҳ':'h','џ':'c'};
// Letters only the Azerbaijani Cyrillic alphabet has. A text that uses any of them
// is written in that alphabet, so its е, г, к, о, у, х and ч are unambiguous.
const PROPER=/[әғҝҹөүһјӛҕӧӱҳџ]/iu;
const HAS_CYRILLIC=/[Ѐ-ӿ]/u;
// What a writer on a Russian keyboard types for each missing letter. The Latin
// value is written as a plain keyboard would supply it: e also stands for ə,
// o for ö, u for ü, i for ı, c for ç, g for ğ. Branches stay small: at most
// sixteen spellings per word.
const RUSSIAN_KEYBOARD={'г':['q','g'],'к':['k','g'],'х':['x','h'],'я':['ya','ye'],'ч':['c'],'е':['e'],'э':['e'],'о':['o'],'у':['u'],'и':['i']};

const lower=word=>/^[A-Z]+$/u.test(word)?word.toLowerCase():word.normalize('NFC').toLocaleLowerCase('az');
function hasCyrillic(text){return HAS_CYRILLIC.test(text);}
function properCyrillic(text){return PROPER.test(text);}

// The standard 1:1 transliteration of the Azerbaijani Cyrillic alphabet.
function cyrillicToLatin(text){
 return text.normalize('NFC').replace(/[Ѐ-ӿ]/gu,c=>{
  const low=c.toLocaleLowerCase('ru'),latin=CYRILLIC[low];
  if(latin===undefined)return c;
  return c===low||!latin?latin:latin[0].toLocaleUpperCase('az')+latin.slice(1);
 });
}

// Keyboard spellings for one Cyrillic word. With the proper alphabet there is one;
// typed on a Russian keyboard, г, к and х each have two readings.
function cyrillicForms(word,proper=properCyrillic(word)){
 const low=lower(word);
 // Writers who have the Azerbaijani letters still sometimes type х for һ or г
 // for ғ; the standard reading comes first and the others only follow it.
 const standard=proper?cyrillicToLatin(low):null;
 let forms=[''];
 const letters=[...low];
 for(let i=0;i<letters.length;i++){
  const c=letters[i],next=letters[i+1];
  let options;
  if(c==='я'){
   // Vowel harmony: я after a front vowel is yə (“евдеям”, evdəyəm).
   const before=letters.slice(0,i).reverse().find(l=>/[аэеиыоуәөүяю]/u.test(l));
   options=before&&/[эеиәөү]/u.test(before)?['ye','ya']:['ya','ye'];
  }
  else if(c==='д'&&next==='ж'){options=['c'];i++;}
  else if(c==='г'&&next==='ъ'){options=['g'];i++;}
  else options=RUSSIAN_KEYBOARD[c]||[CYRILLIC[c]??c];
  const grown=[];
  for(const form of forms)for(const option of options)grown.push(form+option);
  forms=grown.length>16?forms.map(form=>form+options[0]):grown;
 }
 return [...new Set(standard?[standard,...forms]:forms)];
}

// Latin spellings that differ from the standard alphabet. Each proposal carries a
// cost: 0 for a rule with one possible reading, 0.5 for a widespread texting habit,
// 1 for a letter swap that a real word could also contain. Only one costly swap
// is made per word, and every proposal must still match a known word to be used.
const DIGRAPHS=[[/dzh|dj/gu,'c'],[/gh/gu,'ğ'],[/kh/gu,'x'],[/zh/gu,'j'],[/sh/gu,'ş'],[/ch/gu,'ç'],[/w/gu,'ş'],[/(?<=\p{L})4(?=\p{L})|^4(?=\p{L})/gu,'ç'],[/(?<=\p{L})6(?=\p{L})|^6(?=\p{L})/gu,'ş']];
// j as in English “javab” (cavab); g and k where Turkish and Russian spelling
// have no q (“gardaş”, “kalmak”); h where Turkish has h for x (“hoş”).
const SWAPS=[['j','c'],['g','q'],['k','q'],['h','x']];
function latinForms(word){
 let base=lower(word).replace(/ä/gu,'ə').replace(/['’`]/gu,'');
 const proposals=new Map();
 const add=(form,cost)=>{if(form&&form!==word&&(!proposals.has(form)||proposals.get(form)>cost))proposals.set(form,cost);};
 if(base!==lower(word))add(base,0);
 let digraph=base;
 for(const [pattern,letter] of DIGRAPHS)digraph=digraph.replace(pattern,letter);
 if(digraph!==base)add(digraph,0.5);
 // Letters drawn out for emphasis: “çoooox”, “salaaam”.
 const stretched=/(\p{L})\1\1+/u.test(digraph);
 const shapes=stretched?[digraph.replace(/(\p{L})\1\1+/gu,'$1'),digraph.replace(/(\p{L})\1\1+/gu,'$1$1')]:[digraph];
 for(const shape of shapes){
  if(stretched)add(shape,0.5);
  const start=stretched||digraph!==base?0.5:0;
  for(const [from,to] of SWAPS){
   for(let i=shape.indexOf(from);i>=0;i=shape.indexOf(from,i+1))add(shape.slice(0,i)+to+shape.slice(i+1),start+1);
  }
 }
 return [...proposals].map(([form,cost])=>({form,cost}));
}

// A particle joined to the word before it, as it is spoken: “atmışığa” for
// atmışıq a (the final q voiced before the vowel), “bilirsənki” for bilirsən ki.
// The caller confirms that the first part is a finite verb.
function joinedParticles(word){
 const w=lower(word),out=[];
 const voiced=/^(.{3,})(?:ğ|g)(a|ə|e)$/u.exec(w);
 if(voiced)out.push({base:voiced[1]+'q',particle:'a',cost:0.5});
 const plain=/^(.{3,}?[^aəeıioöuü])(a|ə)$/u.exec(w);
 if(plain&&!voiced)out.push({base:plain[1],particle:'a',cost:1});
 const ki=/^(.{4,})ki$/u.exec(w);
 if(ki)out.push({base:ki[1],particle:'ki',cost:0.5});
 return out;
}

// Search keys for the atlas: the folded spelling of each proposal.
function searchForms(query){
 const text=query.trim();
 if(!text)return [];
 const words=text.split(/\s+/u);
 const proper=properCyrillic(text);
 const options=words.map(word=>{
  if(hasCyrillic(word))return cyrillicForms(word,proper);
  return [lower(word),...latinForms(word).filter(p=>p.cost<1).map(p=>p.form)];
 });
 let forms=[''];
 for(const list of options){
  const grown=[];
  for(const form of forms)for(const option of list.slice(0,8))grown.push(form?form+' '+option:option);
  forms=grown.slice(0,32);
 }
 return [...new Set(forms)];
}

const api={cyrillicToLatin,cyrillicForms,latinForms,joinedParticles,searchForms,hasCyrillic,properCyrillic};
if(typeof module==='object'&&module.exports)module.exports=api;else root.SozTypedAzerbaijani=api;
})(typeof window==='undefined'?globalThis:window);
