// Match only the listed expressions, never transliterate an arbitrary
// Azerbaijani word. Keep the original phrase in the editable spelling line.
const expressions=[
 ['ümumiyyətlə','voobşe vobşe voobşçe'],
 ['bir sözlə','koroçe karoçe v_obşem v_obşçem'],
 ['bir az sonra','çut_pozje çut_pojje'],
 ['elə indi','pryamo_seyças pryamo_seyças_je'],
 ['dəqiq','toçno toçna'],
 ['hələlik','poka_çto'],
 ['yenə də','vse_taki vsyo_taki vso_taki'],
 ['hər halda','v_lyubom_sluçae v_lyubom_sluçaye v_lubom_sluçae v_lubom_sluçaye po_lyubomu po_lubomu'],
 ['ehtiyat üçün','na_vsyakiy_sluçay na_vsyaki_sluçay na_vsaki_sluçay na_vsyakiy_sluçai'],
 ['birdən bir şey olsa','esli_çto yesli_çto esli_şto'],
 ['açığı','çestno_govorya çestno_govora çestno_qovorya'],
 ['təəssüf ki','k_sojaleniyu k_sojaleniu'],
 ['məncə','po_moemu po_moyemu'],
 ['hətta','daje'],
 ['mütləq','obyazatelno obazatelno obezatelno'],
 ['hələ də','do_six_por do_sih_por'],
 ['məhz','kak_raz'],
 ['heç vaxt','ni_razu'],
 ['şükür Allaha','slava_bogu slava_boqu'],
 ['həmişəki kimi','kak_obiçno kak_obiçna'],
 ['prinsipcə','v_printsipe v_principe v_prinsipe'],
 ['məntiqə görə','po_idee po_ideye'],
 ['elə bil ki','kak_budto kak_budto_by'],
 ['nəhayət','nakonets nakonets_to nakonec'],
 ['bir dəqiqə','odnu_minutu minutoçku'],
 ['dəqiq bilmirəm','toçno_ne_znayu toçno_ne_znaiu'],
 ['zəhmət olmasa','pojaluysta pojaluista'],
 ['heç bir problem yoxdur','nikakix_problem nikakih_problem'],
 ['vaxtım yoxdur','u_menya_net_vremeni'],
 ['çox sağ ol','bolşoe_spasibo bolşoye_spasibo'],
 ['bir saniyə','odnu_sekundu'],
 ['əlbəttə','koneçno koneşno kaneşna']
];
const fold=s=>s.replace(/shch|sh|ch|zh|kh|w|y|c/gu,m=>({
 shch:'şç',sh:'ş',ch:'ç',zh:'j',kh:'x',w:'ş',y:'i',c:'ç'
})[m]);
const readings=new Map();
for(const [value,forms] of expressions){
 for(const form of forms.split(' '))readings.set(fold(form.replaceAll('_',' ')),value);
}
const regardless=new Set(['vse ravno','vsyo ravno','vso ravno','vsə ravno'].map(fold));
export function mixedReading(phrase,text,index){
 const key=fold(phrase);
 if(regardless.has(key)){
  // Dative experiencer: mənə, sənə, ona ... Outside that construction
  // it can qualify a whole action, as in “we'll go anyway”.
  const prefix=text.slice(0,index).trimEnd().toLocaleLowerCase('az');
  if(/(?:^|\s)(?:mənə|mene|sənə|sene|ona|bizə|bize|sizə|size|onlara)$/u.test(prefix))return 'fərq etmir';
  if(!prefix&&!/\p{L}/u.test(text.slice(index+phrase.length)))return 'fərqi yoxdur';
  return 'onsuz da';
 }
 return readings.get(key);
}

// Translate the main clause with its own subject and tense. Keep clause-level
// adverbs outside that translation so they cannot become subjects or names.
const openers=new Map([
 ['ehtiyat üçün','Just in case,'],['birdən bir şey olsa','If anything comes up,'],
 ['açığı','To be honest,'],['təəssüf ki','Unfortunately,'],['məncə','I think'],
 ['hər halda','In any case,'],['həmişəki kimi','As usual,'],['məntiqə görə','In theory,'],
 ['prinsipcə','In principle,'],['şükür allaha','Thank God,'],['yeri gəlmişkən','By the way,'],
 ['bir sözlə','In short,'],['hələlik','For now,']
]);
const people=new Map([['mənə','me'],['sənə','you'],['ona','them'],['bizə','us'],['sizə','you'],['onlara','them']]);
function lowerStart(answer,input){
 if(/^\p{Lu}/u.test(input)&&!/^(?:Mən|Sən|O|Biz|Siz|Onlar|Bu|Həmin|Sabah|Dünən|İndi|Hamı)(?=\s|,|$)/u.test(input))return answer;
 return answer.replace(/^[A-Z][a-z]*(?=\s|['’,.?!]|$)/u,word=>word==='I'?word:word.toLowerCase());
}
export function speechFrame(text){
 const end=text.match(/[.!?…]+$/u)?.[0]||'',body=text.slice(0,text.length-end.length).trim();
 const lower=body.toLocaleLowerCase('az');
 const matter=/^(?:(mənə|sənə|ona|bizə|sizə|onlara) )?fərq(?:i yoxdur| etmir| etməz)$/u.exec(lower);
 if(matter){
  const suffix=matter[1]?' to '+people.get(matter[1]):'';
  return {answer:(end.includes('?')?"Doesn't it matter":"It doesn't matter")+suffix+end};
 }
 // Confirmation of an action, distinct from dəqiq as “precise”.
 const confirm=/^(?:(sən|siz|onlar|biz) )?dəqiq (gəlir|gedir|qayıdır|oynayır|işləyir|qalır)(sən|sınız|siniz|lər|lar|ıq|ik|san)$/u.exec(lower);
 if(confirm&&end.includes('?')){
  const [,explicit,verb,tail]=confirm;
  const actor={sən:'sən',san:'sən',sınız:'siz',siniz:'siz',lər:'onlar',lar:'onlar',ıq:'biz',ik:'biz'}[tail];
  if(actor&&(!explicit||explicit===actor)){
   const who={sən:'you',siz:'you',onlar:'they',biz:'we'}[actor];
   const action={gəlir:'coming',gedir:'going',qayıdır:'coming back',oynayır:'playing',işləyir:'working',qalır:'staying'}[verb];
   return {answer:'Are '+who+' definitely '+action+end};
  }
 }
 const urge=/^(?:(bu gün|sabah|bu axşam|indi) )?mütləq (gəl|gəlin|get|gedin|yaz|yazın|zəng et|zəng edin|xəbər ver|xəbər verin)$/u.exec(lower);
 if(urge&&!end.includes('?')){
  const action=urge[2].replace(/in$|ın$/u,'').replace('ged','get').replace('zəng ed','zəng et');
  const when={'bu gün':'today',sabah:'tomorrow','bu axşam':'tonight',indi:'now'}[urge[1]];
  const translation={gəl:'come',get:'go',yaz:'write','zəng et':'call','xəbər ver':'let me know'}[action];
  if(translation)return {answer:'Make sure you '+translation+(when?' '+when:'')+end};
 }
 const opening=body.match(/^([^,]+),\s*(\p{L}.*)$/u);
 if(opening){
  const intro=openers.get(opening[1].toLocaleLowerCase('az'));
  if(intro)return {input:opening[2]+end,render:answer=>intro+' '+lowerStart(answer,opening[2])};
 }
 const final=body.match(/^(.+),\s*birdən bir şey olsa$/iu);
 if(final)return {input:final[1]+end,render:answer=>answer.replace(/[.?!…]*$/u,' if anything comes up'+end)};
 const adverb=body.match(/^(?:(.+?)\s+)?onsuz da\s+(.+)$/iu);
 if(adverb&&!/[,;:]/u.test(body)&&!end.includes('?')){
  const input=(adverb[1]?adverb[1]+' ':'')+adverb[2]+end;
  return {input,render:answer=>/\banyway\b/iu.test(answer)?answer:answer.replace(/[.?!…]*$/u,' anyway'+end)};
 }
 // With an explicit subject, hətta scopes over that participant.
 if(/^hətta (?:mən|sən|o|biz|siz|onlar|hamı|uşaqlar|anam|atam|qardaşım|bacım|müəllim) .+/u.test(lower)&&!end.includes('?')){
  const input=body.slice(6)+end;
  return {input,render:answer=>'Even '+lowerStart(answer,input)};
 }
}
