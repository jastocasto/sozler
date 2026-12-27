// Shared by the atlas, the offline reader and both translation paths.
// The fields are the local spelling, its sense, English meaning, dictionary
// links and (where applicable) a conventional English equivalent.
// Sources and scope are recorded in docs/acronyms.md.
(function(root){
'use strict';
if(root.SozAcronyms)return;
const terms=`VÖEN|vergi ödəyicisinin eyniləşdirmə nömrəsi|taxpayer identification number|vergi ödəyici nömrə|TIN
FİN|fərdi identifikasiya nömrəsi|personal identification number on an Azerbaijani ID|şəxsiyyət vəsiqə nömrə
ƏDV|əlavə dəyər vergisi|value-added tax|vergi dəyər|VAT
MMC|məhdud məsuliyyətli cəmiyyət|limited liability company|cəmiyyət məsuliyyət şirkət|LLC
ASC|açıq səhmdar cəmiyyəti|open joint-stock company|səhmdar səhm cəmiyyət|OJSC
QSC|qapalı səhmdar cəmiyyəti|closed joint-stock company|səhmdar səhm cəmiyyət|CJSC
QHT|qeyri-hökumət təşkilatı|non-governmental organization|təşkilat hökumət|NGO
KOB|kiçik və orta biznes|small and medium-sized business|biznes sahibkar|SME
KOBİA|Kiçik və Orta Biznesin İnkişafı Agentliyi|Small and Medium Business Development Agency|biznes inkişaf agentlik
DVX|Dövlət Vergi Xidməti|State Tax Service|vergi xidmət dövlət
AMB|Azərbaycan Mərkəzi Bankı|Central Bank of Azerbaijan|bank pul
ARDNF|Azərbaycan Respublikası Dövlət Neft Fondu|State Oil Fund of Azerbaijan|neft fond|SOFAZ
ARDNŞ|Azərbaycan Respublikası Dövlət Neft Şirkəti|State Oil Company of the Azerbaijan Republic|neft şirkət|SOCAR
ÜDM|ümumi daxili məhsul|gross domestic product|məhsul iqtisadiyyat|GDP
AZN|Azərbaycan manatının beynəlxalq valyuta kodu|Azerbaijani manat|manat pul valyuta
DSMF|Dövlət Sosial Müdafiə Fondu|State Social Protection Fund|pensiya fond müdafiə
DOST|Dayanıqlı və Operativ Sosial Təminat|Sustainable and Operative Social Provision (DOST social services)|təminat xidmət
ƏƏSMN|Əmək və Əhalinin Sosial Müdafiəsi Nazirliyi|Ministry of Labour and Social Protection of the Population|əmək əhali nazirlik
TƏBİB|Tibbi Ərazi Bölmələrini İdarəetmə Birliyi|Management Union of Medical Territorial Units|xəstəxana tibb birlik
İTS|icbari tibbi sığorta|compulsory health insurance|sığorta sağlamlıq
MRT|maqnit rezonans tomoqrafiyası|magnetic resonance imaging|tibb maqnit|MRI
DNT|dezoksiribonuklein turşusu|deoxyribonucleic acid|gen irsiyyət|DNA
AQTA|Azərbaycan Qida Təhlükəsizliyi Agentliyi|Food Safety Agency of Azerbaijan|qida təhlükəsizlik
DİN|Daxili İşlər Nazirliyi|Ministry of Internal Affairs|polis nazirlik
XİN|Xarici İşlər Nazirliyi|Ministry of Foreign Affairs|diplomat nazirlik
FHN|Fövqəladə Hallar Nazirliyi|Ministry of Emergency Situations|yanğın nazirlik
DTX|Dövlət Təhlükəsizliyi Xidməti|State Security Service|təhlükəsizlik xidmət
DSX|Dövlət Sərhəd Xidməti|State Border Service|sərhəd xidmət
DGK|Dövlət Gömrük Komitəsi|State Customs Committee|gömrük komitə
DMX|Dövlət Miqrasiya Xidməti|State Migration Service|miqrasiya xidmət
DSK|Dövlət Statistika Komitəsi|State Statistical Committee|statistika komitə
BŞİH|Bakı Şəhər İcra Hakimiyyəti|Baku City Executive Authority|şəhər hakimiyyət
DYP|Dövlət Yol Polisi|State Traffic Police|polis yol
BDYPİ|Baş Dövlət Yol Polisi İdarəsi|Main State Traffic Police Department|polis yol idarə
AYNA|Azərbaycan Yerüstü Nəqliyyat Agentliyi|Azerbaijan Land Transport Agency|nəqliyyat avtobus
ADY|Azərbaycan Dəmir Yolları|Azerbaijan Railways|qatar dəmir yol
AZAL|Azərbaycan Hava Yolları|Azerbaijan Airlines|təyyarə hava uçuş
PUA|pilotsuz uçuş aparatı|unmanned aerial vehicle|uçuş təyyarə|UAV
DİM|Dövlət İmtahan Mərkəzi|State Examination Center|imtahan qəbul mərkəz
ETN|Elm və Təhsil Nazirliyi|Ministry of Science and Education|elm təhsil nazirlik
AMEA|Azərbaycan Milli Elmlər Akademiyası|Azerbaijan National Academy of Sciences|elm akademiya|ANAS
BDU|Bakı Dövlət Universiteti|Baku State University|universitet təhsil
ADU|Azərbaycan Dillər Universiteti|Azerbaijan University of Languages|universitet dil
ADNSU|Azərbaycan Dövlət Neft və Sənaye Universiteti|Azerbaijan State Oil and Industry University|universitet sənaye neft
ADPU|Azərbaycan Dövlət Pedaqoji Universiteti|Azerbaijan State Pedagogical University|universitet müəllim
AzTU|Azərbaycan Texniki Universiteti|Azerbaijan Technical University|universitet texnika
ATU|Azərbaycan Tibb Universiteti|Azerbaijan Medical University|universitet tibb
UNEC|Azərbaycan Dövlət İqtisad Universiteti|Azerbaijan State University of Economics|universitet iqtisadiyyat
KİV|kütləvi informasiya vasitələri|mass media|informasiya mətbuat
İKT|informasiya və kommunikasiya texnologiyaları|information and communication technologies|informasiya texnologiya|ICT
BMT|Birləşmiş Millətlər Təşkilatı|United Nations|təşkilat millət|UN
ATƏT|Avropada Təhlükəsizlik və Əməkdaşlıq Təşkilatı|Organization for Security and Co-operation in Europe|əməkdaşlıq təhlükəsizlik|OSCE
ÜST|Ümumdünya Səhiyyə Təşkilatı|World Health Organization|səhiyyə təşkilat|WHO
ÜTT|Ümumdünya Ticarət Təşkilatı|World Trade Organization|ticarət təşkilat|WTO
BVF|Beynəlxalq Valyuta Fondu|International Monetary Fund|valyuta fond|IMF
Aİ|Avropa İttifaqı|European Union|ittifaq birlik|EU
ABŞ|Amerika Birləşmiş Ştatları|United States of America|ştat ölkə|USA
MDB|Müstəqil Dövlətlər Birliyi|Commonwealth of Independent States|dövlət birlik|CIS
SSRİ|Sovet Sosialist Respublikaları İttifaqı|Union of Soviet Socialist Republics|ittifaq respublika|USSR
AFFA|Azərbaycan Futbol Federasiyaları Assosiasiyası|Association of Football Federations of Azerbaijan|futbol idman
İTV|İctimai Televiziya|Public Television of Azerbaijan|televiziya veriliş
AzTV|Azərbaycan Televiziyası|Azerbaijan Television|televiziya veriliş
AZƏRTAC|Azərbaycan Dövlət İnformasiya Agentliyi|Azerbaijan State News Agency|xəbər informasiya
NATO|Şimali Atlantika Müqaviləsi Təşkilatı|North Atlantic Treaty Organization|müqavilə təşkilat
UNESCO|BMT-nin Təhsil, Elm və Mədəniyyət Təşkilatı|United Nations Educational, Scientific and Cultural Organization|elm təhsil mədəniyyət
UNICEF|BMT-nin Uşaq Fondu|United Nations Children's Fund|uşaq fond
ƏMAS|Əmək və Məşğulluq altsistemi|Labour and Employment subsystem|əmək məşğulluq
MTK|mənzil-tikinti kooperativi|housing construction cooperative|mənzil tikinti
AAYDA|Azərbaycan Avtomobil Yolları Dövlət Agentliyi|State Agency of Azerbaijan Automobile Roads|avtomobil yol
ASAN|“ASAN xidmət” — dövlət xidmətlərinin bir mərkəzdə göstərilməsi sistemi|Azerbaijan Service and Assessment Network|dövlət xidmət mərkəz
AR|Azərbaycan Respublikası|Republic of Azerbaijan|respublika ölkə
NMR|Naxçıvan Muxtar Respublikası|Nakhchivan Autonomous Republic|muxtar respublika
NK|Nazirlər Kabineti|Cabinet of Ministers|hökumət nazir
MN|Müdafiə Nazirliyi|Ministry of Defence|müdafiə nazirlik
İH|icra hakimiyyəti|executive authority|hakimiyyət rayon
BŞBPİ|Bakı Şəhər Baş Polis İdarəsi|Baku City Main Police Department|polis idarə şəhər
TQDK|Tələbə Qəbulu üzrə Dövlət Komissiyası (keçmiş qurum)|State Student Admission Commission (former body)|qəbul imtahan tələbə
İTSDA|İcbari Tibbi Sığorta üzrə Dövlət Agentliyi|State Agency for Mandatory Health Insurance|sığorta səhiyyə
İİV|insanın immunçatışmazlığı virusu|human immunodeficiency virus|virus infeksiya|HIV
QİÇS|qazanılmış immun çatışmazlığı sindromu|acquired immunodeficiency syndrome|immunitet xəstəlik|AIDS
IBAN|beynəlxalq bank hesabı nömrəsi|international bank account number|hesab bank nömrə
SMS|qısa mesaj xidməti|short message service|qısa mesaj telefon
ATM|bankomat — nağd pul çıxarmaq üçün avtomat|automated teller machine|bank pul nağd
POS|satış nöqtəsi (POS-terminalda kartla ödəniş qəbul edilir)|point of sale|satış kart ödəniş`.trim().split('\n').map(row=>{
 const [word,az,en,links,short]=row.split('|');
 return {word,az,en,links:links.split(' '),short};
});
const fold=s=>s.normalize('NFC').toLocaleLowerCase('az').replace(/ı/g,'i')
 .replace(/[əöüğşç]/g,c=>({ə:'e',ö:'o',ü:'u',ğ:'g',ş:'s',ç:'c'})[c]).replace(/\s+/gu,' ').trim();
const local=new Map(),english=new Map(),expanded=new Map();
for(const t of terms){
 local.set(fold(t.word),t);
 expanded.set(fold(t.az),t);
 english.set(fold(t.en),t);
 if(t.short)english.set(fold(t.short),t);
}
const byCode=w=>local.get(fold(w));
const aliases=rows=>new Map(rows.map(([key,code])=>[fold(key),byCode(code)]));
const azAliases=aliases([
 ['ASAN xidmət','ASAN'],['POS-terminal','POS'],['IBAN kodu','IBAN'],['vergi nömrəsi','VÖEN'],
 ['fin kod','FİN'],['fərdi identifikasiya kodu','FİN']
]);
const enAliases=aliases([
 ['ASAN service','ASAN'],['tax identification number','VÖEN'],['tax id','VÖEN'],['taxpayer id','VÖEN'],
 ['personal identification number','FİN'],['value added tax','ƏDV'],
 ['united states','ABŞ'],['soviet union','SSRİ'],['azerbaijani manat','AZN']
]);
// Possession and case can sit on the label instead of the initials.
// Match the whole label before reducing it to a form the same rules know.
const labelEndings=new Map([
 ['kodu',''],['kodum','im'],['kodumu','imi'],['kodunuz','iniz'],['kodunuzu','inizi'],
 ['kodumuz','imiz'],['kodumuzu','imizi'],['kodun','in'],['kodunu','ini'],
 ['nomresi',''],['nomrem','im'],['nomremi','imi'],['nomreniz','iniz'],['nomrenizi','inizi'],
 ['nomremiz','imiz'],['nomremizi','imizi'],['nomren','in'],['nomreni','ini']
]);
function reduceLabels(s){
 return s.replace(/(?<![\p{L}\p{N}_-])(v[oö]en|f[iİ]n)[ \t]+(kod\p{L}+|n[oö]mr\p{L}+)(?![\p{L}\p{N}_-])/giu,(all,word,label)=>{
  const ending=labelEndings.get(fold(label));
  return ending==null?all:byCode(word).word+(ending?'-'+ending:'');
 });
}
// Common words, names or other initialisms when written in lower case.
// Never interpret English "who" or "tin", or Azerbaijani "üst", "din" or
// "dost", as an institution just because the folded key agrees.
const ambiguous=new Set('DOST AYNA ÜST TƏBİB DİN Aİ FİN AZAL DİM KOB İTS AMB ATU ADU AFFA ETN ASAN AR NMR NK MN İH ATM POS'.split(' '));
const caps=s=>/^\p{Lu}[\p{Lu}\d]*$/u.test(s);
const suffix=/^([\p{L}]+)(?:[-‐‑–](n?[ıiuü]n?|n?[ıiuü]z|[ıiuü]m(?:[ıiuü]z)?|[ıiuü]n[ıiuü]z|[ıiuü](?:m|n|m[ıiuü]z|n[ıiuü]z)[ıiuü]|[ıiuü]m[ıiuü]n|[ıiuü]n[ıiuü]n|[yn]?[aəe]|d[aəe]n?|l[aəe]|l[ıiuü]|s[ıiuü]z|l[aəe]r(?:[ıiuü]n?)?))?$/iu;
function parse(s){
 // High-confidence keyboard shortcuts. Do not split arbitrary words
 // starting with ordinary nouns such as dost and üst.
 const raw=s.trim(),key=fold(raw);
 const code=key.startsWith('voen')?4:key.startsWith('edv')?3:0;
 const m=suffix.exec(code&&/^\p{L}+$/u.test(raw)&&raw.length>code?
  raw.slice(0,code)+'-'+raw.slice(code):raw);
 if(!m)return;
 const t=byCode(m[1]);
 if(!t||m[1]==='AI'||(ambiguous.has(t.word)&&!caps(m[1])&&m[1]!==t.word))return;
 return {t,ending:fold(m[2]||'')};
}
function lookup(text,lang){
 const q=text.trim(),key=fold(q);
 if(lang!=='en'){
  const code=parse(reduceLabels(q))?.t||expanded.get(key)||azAliases.get(key);
  if(code)return code;
 }
 if(lang!=='az'){
  if(q==='US')return byCode('ABŞ');
  if(/^(?:AZN|NATO|UNESCO|UNICEF|UNEC|AZAL|IBAN|SMS|ATM|POS|ASAN)$/u.test(q))return byCode(q);
  const t=english.get(key)||enAliases.get(key);
  if(t&&(key!==fold(t.short||'')||caps(q)||!['TIN','WHO','UN','ANAS','CIS','AIDS'].includes(t.short)))return t;
 }
 if(key==='socar')return byCode('ARDNŞ');
}
const gloss=t=>t.en+(t.short?' ('+t.short+')':'');
function attach(model,normalize){
 if(model.acronyms)return;
 const byTerm=new Map(),added=[];
 let id=0;
 for(const n of model.allByWord.values())id=Math.max(id,n.id);
 for(const t of terms){
  let n=model.byWord.get(t.word);
  if(!n){
   const az=t.az+'.',en=gloss(t);
   n={id:++id,w:t.word,pos:'noun',quality:'curated',az,en,lower:t.word.toLocaleLowerCase('az'),
    key:normalize(t.word),english:normalize(en),azerbaijani:normalize(az),acronymOnly:true};
   model.nodes.push(n);model.alphabetical.push(n);
   model.byId.set(n.id,n);model.byWord.set(n.w,n);model.allByWord.set(n.w,n);
   added.push(n);
  }
  n.acronym=true;
  byTerm.set(t,n);
  for(const key of t.links){
   const word=model.byWord.get(key);
   if(word)model.addMeaningEdge(n,word,{abbreviation:true,from:t.word,senseAz:t.az,senseEn:gloss(t)});
  }
 }
 model.acronyms=added;
 const order=new Intl.Collator('az');
 model.alphabetical.sort((a,b)=>order.compare(a.w,b.w));
 const exact=q=>typeof q==='string'&&q?byTerm.get(lookup(q)):undefined;
 const rows=[...byTerm].sort((a,b)=>order.compare(a[0].word,b[0].word));
 model.acronymFor=exact;
 model.acronymList=q=>{
  const key=fold(q),hit=exact(q);
  const list=rows.filter(([t,n])=>hit===n||[t.word,t.az,t.en,t.short||''].some(s=>fold(s).includes(key))).map(([,n])=>n);
  return hit?[hit,...list.filter(n=>n!==hit)]:list;
 };
 const {resolveWord,search}=model;
 model.resolveWord=(q,...rest)=>exact(q)||resolveWord(q,...rest);
 model.search=(q,limit=10,accept=null,hints=null)=>{
  const results=search(q,limit,accept,hints);
  const hit=exact(q)||(local.has(fold(q))?model.byWord.get(q.trim()):null);
  if(!hit||limit<=0||accept&&!accept(hit))return results;
  return [hit,...results.filter(n=>n!==hit)].slice(0,limit);
 };
}
// Expand only complete tokens in prose. A final possessed noun takes
// -n- before a case suffix (universiteti -> universitetində). Collective
// plurals such as Nazirliyi/İşləri also keep their own final vowel.
const expandInProse=new Set('VÖEN FİN ƏDV BDU ADU ADNSU ADPU AzTU ATU UNEC DİN XİN FHN DİM ETN AMEA DSX DTX DVX DSMF DMX DGK DSK AMB DYP'.split(' '));
const protectedText=/(?:https?:\/\/|www\.|@|[#/<>]|[.]az\b|[.]com\b)/iu;
const token=/(?<![\p{L}\p{N}_-])(\p{L}{2,7}(?:[-‐‑–]\p{L}{1,6})?)(?![\p{L}\p{N}_-])/gu;
function expand(text,lang){
 if(protectedText.test(text))return text;
 if(lang==='en')return text.replace(/\b(?:VAT|TIN|LLC|NGO|GDP)\b/gu,(short,index)=>
  text.slice(0,index).endsWith('(')||text[index+short.length]==='-'?short:english.get(fold(short)).en);
 return text.replace(token,(raw,word,index)=>{
  const match=parse(word);
  if(!match||!expandInProse.has(match.t.word))return raw;
  const {t,ending}=match;
  if(!caps(word.split(/[-‐‑–]/u)[0])&&!['VÖEN','ƏDV','AzTU'].includes(t.word))return raw;
  if(text[index-1]==='('||/^ kod/iu.test(text.slice(index+word.length)))return raw;
  let value=t.az;
  if(ids.has(t.word)&&/^(?:im|imi|imin|imiz|imizi|iniz|inizi)$/u.test(ending)){
   value=value.slice(0,-2)+ending.slice(1);
  }else if(ending){
   const back=value.endsWith('ı'),i=back?'ı':'i',a=back?'a':'ə';
   const affix={de:'nd'+a,da:'nd'+a,den:'nd'+a+'n',dan:'nd'+a+'n',
    e:'n'+a,a:'n'+a,ye:'n'+a,ya:'n'+a,ne:'n'+a,na:'n'+a,
    i:'n'+i,ni:'n'+i,u:'n'+i,nu:'n'+i,in:'n'+i+'n',nin:'n'+i+'n',un:'n'+i+'n',nun:'n'+i+'n',le:' ilə',la:' ilə'}[ending];
   if(!affix)return raw;
   value+=affix;
  }
  return index===0?value[0].toLocaleUpperCase('az')+value.slice(1):value;
 });
}
function canonical(text){
 if(protectedText.test(text))return text;
 return text.replace(token,raw=>{
  const m=parse(raw);
  if(!m||!['VÖEN','ƏDV'].includes(m.t.word))return raw;
  const ending=raw.slice(m.t.word.length).replace(/^[-‐‑–]/u,'');
  return m.t.word+(ending?'-'+ending:'');
 });
}
// Form labels and requests in tax, registration and university contexts.
const actionAz=/^(?:(zehmet olmasa|xahis edirem),? )?((?:voen|fin)(?:[-‐‑–]?[a-z]+)?(?: ve (?:voen|fin)(?:[-‐‑–]?[a-z]+)?)?) (daxil edin|daxil et|gosterin|yazin|yaz|yoxla|yoxlayin|gonderin|gonder)$/u;
function requestAz(body,key){
 const a=actionAz.exec(key);
 if(!a||key.includes('fin')&&!/(?:\bFIN|FİN)/u.test(body))return;
 const labels=a[2].split(' ve ');
 const nouns=[];
 for(const label of labels){
  const m=/^(voen|fin)(?:[-‐‑–]?(i|im|imi|inizi|ini|imizi))?$/u.exec(label);
  if(!m)return;
  const who=ownership[m[2]];
  nouns.push({who,name:idName(byCode(m[1]))});
 }
 const subjects=new Set(nouns.map(n=>n.who).filter(Boolean));
 if(subjects.size>1)return;
 const verb=({daxil:'enter',yazin:'enter',yaz:'write down',yoxla:'check',yoxlayin:'check',gonderin:'send',gonder:'send',gosterin:'show'})[a[3].split(' ')[0]];
 return (a[1]?'Please '+verb:verb[0].toUpperCase()+verb.slice(1))+' '+([...subjects][0]||'the')+' '+nouns.map(n=>n.name).join(' and ');
}
function taxAz(key){
 if(/^(?:men )?voen[-‐‑–]?imi nece (?:oyrene|tapa) bilerem$/u.test(key))return 'How can I find my tax ID';
 if(/^(?:menim )?voen[-‐‑–]?im yoxdur?$/u.test(key))return "I don't have a tax ID";
 if(/^(?:men )?voen almaq isteyirem$/u.test(key))return 'I want to get a tax ID';
 if(/^mene voen lazimdir$/u.test(key))return 'I need a tax ID';
 if(/^(?:men )?edv odemeliyem(?:mi)?$/u.test(key))return key.endsWith('mi')?'Do I have to pay VAT':'I have to pay VAT';
 if(/^(?:bu )?qiymete edv daxildir(?:mi)?$/u.test(key))return (key.endsWith('mi')?'Is VAT included':'VAT is included')+' in '+(key.startsWith('bu ')?'this':'the')+' price';
 if(/^(?:bu )?qiymete edv daxil deyil$/u.test(key))return 'VAT is not included in '+(key.startsWith('bu ')?'this':'the')+' price';
}
function taxEn(key,body){
 if(/^i need a (?:tax id|taxpayer identification number)$/u.test(key))return 'Mənə VÖEN lazımdır';
 if(/^i (?:don't|don’t|do not) have a (?:tax id|taxpayer identification number)$/u.test(key))return 'Mənim VÖEN-im yoxdur';
 if(/^i want to get a (?:tax id|taxpayer identification number)$/u.test(key))return 'VÖEN almaq istəyirəm';
 if(/^do i (?:have|need) to pay vat$/u.test(key))return 'Mən ƏDV ödəməliyəmmi';
 if(/^does (?:the|this) price include vat$/u.test(key))return (key.includes('this')?'Bu qiymətə':'Qiymətə')+' ƏDV daxildirmi';
 if(/^(?:the|this) price includes vat$/u.test(key))return (key.startsWith('this')?'Bu qiymətə':'Qiymətə')+' ƏDV daxildir';
 if(/^please (?:enter|check|send|show) /u.test(key)){
  const phrase=readEn(body.slice(7),key.slice(7));
  if(phrase)return 'Zəhmət olmasa, '+phrase;
 }
}
// Keep the abbreviation visible on its own, but use the natural short form
// in a sentence. The case ending belongs to the abbreviation as a whole.
const locations=new Map([['de','in'],['da','in'],['dan','from'],['den','from'],
 ['e','to'],['a','to'],['ya','to'],['ye','to'],['na','to'],['ne','to'],
 ['la','with'],['le','with'],['in','of'],['nin','of'],['un','of'],['nun','of']]);
const ownership={im:'my',imi:'my',imiz:'our',imizi:'our',in:'your',ini:'your',iniz:'your',inizi:'your'};
const ids=new Set(['VÖEN','FİN']);
const idName=t=>t.word==='VÖEN'?'tax ID':'personal identification number';
function inflected({t,ending}){
 if(!ending)return gloss(t);
 if(t.word==='ƏDV'&&['siz','li'].includes(ending))return ending==='siz'?'excluding VAT':'including VAT';
 if(t.word==='VÖEN'&&['li','siz'].includes(ending))return (ending==='li'?'with':'without')+' a tax ID';
 if(ids.has(t.word)){
  if(ownership[ending]&&!['in','ini'].includes(ending))return ownership[ending]+' '+idName(t);
  if(ending==='i')return 'the '+idName(t);
  if(ending==='in')return 'of the '+idName(t);
  if(ending==='ini')return 'your '+idName(t);
 }
 const prep=locations.get(ending);
 const name=t.word==='ABŞ'?'US':t.short||t.en;
 const the=/^(?:ABŞ|BMT|Aİ|ÜST|SSRİ|BVF|ATƏT|MDB|ÜTT|DİN|XİN|FHN|DSX|DTX|DSMF|DİM)$/u.test(t.word);
 if(prep)return prep+' '+(the?'the ':'')+name;
 if(/^(?:n?[iu])$/u.test(ending))return (the?'the ':'')+name;
}
const companies={MMC:'LLC',ASC:'OJSC',QSC:'CJSC'};
function readAz(body,key,question){
 const term=parse(body);
 if(term)return inflected(term);
 const m=/^([\p{L}]+(?:[-‐‑–]\p{L}+)?)\s+(.+)$/u.exec(body);
 const head=m&&parse(m[1]);
 if(head){
  const {t,ending}=head,rest=fold(m[2]);
  if(!ending&&/^(?:ne demekdir|ne demekdi)$/u.test(rest))return 'What does '+t.word+' mean';
  if(!ending&&/^(?:nedir|nedi)$/u.test(rest))return 'What is '+(ids.has(t.word)?'a '+idName(t):gloss(t));
  if(ids.has(t.word)){
   const who=ownership[ending],noun=(who||'the')+' '+idName(t);
   if(who&&/^(?:nedir|nedi|necedir)$/u.test(rest))return 'What is '+noun;
   if(who&&/^(?:var|vardir|varmi|yoxdur?|yoxdurmu)$/u.test(rest)){
    const person=who==='my'?'I':who==='our'?'we':'you';
    const no=rest.startsWith('yox'),ask=question||rest.endsWith('mi')||rest.endsWith('mu');
    const subject=ask?(no?"Don't ":"Do ")+person:
     person[0].toUpperCase()+person.slice(1)+(no?" don't":'');
    return subject+' have a '+idName(t);
   }
   if(!ending&&/^(?:lazimdir|lazimdir mi|lazimdirmi|teleb olunur|teleb olunurmu)$/u.test(rest)){
    const ask=question||/m[iu]$/u.test(rest);
    return (ask?'Is a ':'A ')+idName(t)+(ask?' required':' is required');
   }
   if(/^(?:haradan|hardan|harada|harda) tapa bilerem$/u.test(rest))return 'Where can I find '+noun;
  }
 }
 if(/^edv (?:qiymete )?daxil(dir)?$/u.test(key))return 'VAT is included';
 if(/^edv (?:qiymete )?daxil deyil(dir)?$/u.test(key))return 'VAT is not included';
 if(/^edv (?:qiymete )?daxildir(mi)?$/u.test(key)&&key.endsWith('mi'))return 'Is VAT included';
 const pct=/^(\d+(?:[.,]\d+)?)\s*%\s*edv$/u.exec(key);
 if(pct)return pct[1].replace(',','.')+'% VAT';
 const amount=/^(\d+(?:[.,]\d+)?)\s*azn$/u.exec(key);
 if(amount)return amount[1].replace(',','.')+' Azerbaijani manat'+(Number(amount[1].replace(',','.'))===1?'':'s');
 const company=/^([«“"]?[\p{Lu}\d][\p{L}\d& .'-]{0,58}[»”"]?) (MMC|ASC|QSC)$/u.exec(body);
 if(company)return company[1]+' '+companies[company[2]];
}
function readEn(body,key){
 const asking=/^what does ([A-ZƏÖÜÇİŞĞ]{2,8}) (?:mean|stand for)$/iu.exec(body);
 if(asking&&caps(asking[1])){
  const code=lookup(asking[1],'en')||parse(asking[1])?.t;
  if(code)return code.word+' nə deməkdir';
 }
 const has=/^(do (?:i|we|you) have|(?:i|we|you) have) a (tax id|taxpayer identification number|personal identification number)$/u.exec(key);
 if(has){
  const ending=/\bi\b/u.test(has[1])?'im':/\bwe\b/u.test(has[1])?'imiz':'iniz';
  return (has[2]==='personal identification number'?'FİN':'VÖEN')+'-'+ending+' var'+(has[1].startsWith('do ')?'mı':'');
 }
 const m=/^(what is|what's|where can i find|enter|check|send|show|write down) (my|your|our|the|a) (tax id|taxpayer id|taxpayer identification number|tax identification number|tin|personal identification number)$/u.exec(key);
 if(m){
  if(m[3]==='tin'&&!body.endsWith('TIN'))return;
  const word=m[3]==='personal identification number'?'FİN':'VÖEN';
  const owner={my:'im',your:'iniz',our:'imiz'}[m[2]]||'';
  if(m[1].startsWith('what'))return word+(owner?'-'+owner:'')+' nədir';
  const action={'where can i find':'haradan tapa bilərəm',enter:'daxil edin',check:'yoxlayın',send:'göndərin',show:'göstərin','write down':'yazın'}[m[1]];
  return word+'-'+owner+'i '+action;
 }
 if(/^is vat included(?: in the price)?$/u.test(key))return 'ƏDV qiymətə daxildirmi';
 if(/^vat (?:is )?(?:not )?included(?: in the price)?$/u.test(key))return 'ƏDV qiymətə '+(key.includes('not ')?'daxil deyil':'daxildir');
 if(/^(?:excluding|without) vat$/u.test(key))return 'ƏDV-siz';
 if(/^(?:including|with) vat$/u.test(key))return 'ƏDV daxil';
 const pct=/^(\d+(?:[.,]\d+)?)\s*%\s*vat$/u.exec(key);
 if(pct)return pct[1].replace('.',',')+'% ƏDV';
 const company=/^([«“"]?[\p{Lu}\d][\p{L}\d& .'-]{0,58}[»”"]?) (LLC|OJSC|CJSC)$/u.exec(body);
 if(company)return company[1]+' '+english.get(fold(company[2])).word;
}
function translate(text,lang){
 if(!text||text.length>160)return;
 const original=text.trim(),end=original.match(/[?!…]+$|\.$/u)?.[0]||'';
 const raw=original.slice(0,original.length-end.length);
 const body=lang==='az'?reduceLabels(raw):raw,key=fold(body);
 const id=/^([\p{L} -]+)\s*:\s*([A-Z0-9-]+)$/u.exec(body);
 if(id){
  const t=lookup(id[1],lang);
  if(t&&ids.has(t.word)){
   const who=lang==='az'&&ownership[parse(id[1])?.ending];
   return (who?who+' ':'')+(lang==='az'?idName(t):t.word)+': '+id[2]+end;
  }
 }
 let answer=lang==='az'?requestAz(body,key)||readAz(body,key,end.includes('?'))||taxAz(key):taxEn(key,body)||readEn(body,key);
 if(answer&&end.includes('?'))answer=answer.replace(/^VAT is included/u,'Is VAT included').replace(/^I have to pay VAT$/u,'Do I have to pay VAT');
 if(!answer){
  const t=lookup(body,lang);
  if(t&&!(lang==='az'&&parse(body)?.ending))answer=lang==='az'?gloss(t):t.word+' ('+t.az+')';
 }
 if(answer)return answer+end;
}
root.SozAcronyms={terms,attach,lookup,translate,expand,canonical};
})(typeof window==='undefined'?globalThis:window);
