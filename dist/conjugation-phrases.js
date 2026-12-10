/* Reviewed agreement for idioms whose possessive can vary with the learner's person. */
(function(root){
'use strict';

// The possessed noun or a third-party stimulus supplies the implicit subject.
const experiencers={
 'xoşu gəlmək':['xoş','dat','like it'],
 'xoşuna gəlmək':['xoş','dat','like it'],
 'başına gəlmək':['baş','dat','experience it'],
 'başına hava gəlmək':['baş','dat','lose one’s mind'],
 'yadına gəlmək':['yad','dat','remember it'],
 'yadından çıxmaq':['yad','abl','forget it'],
 'ağlına gəlmək':['ağıl','dat','think of it','drop'],
 'yadında düşmək':['yad','dat','remember it'],
 'yadında olmaq':['yad','loc','remember it'],
 'yazığı gəlmək':['yazıq','nom','feel sorry for them','soft'],
 'ürəyi bulanmaq':['ürək','nom','feel nauseous','soft'],
 'ürəyi getmək':['ürək','nom','faint','soft'],
 'üreyi sıxılmaq':['ürək','nom','feel overwhelmed','soft'],
 'ürəyinə dammaq':['ürək','dat','have a feeling about it','soft'],
 'ürəyinə dəymək':['ürək','dat','feel hurt','soft'],
 'huşu getmək':['huş','nom','faint'],
 'xətrinə dəymək':['xətir','dat','feel offended','drop'],
 'xətrinə toxunmaq':['xətir','dat','feel offended','drop'],
 'qəlbinə dəymək':['qəlb','dat','feel hurt'],
 'qəlbində qalmaq':['qəlb','loc','have an unfulfilled wish'],
 'könlünə dəymək':['könül','dat','feel hurt','drop'],
 'könlü olmaq':['könül','nom','want it','drop'],
 'könlündən keçmək':['könül','abl','want it','drop'],
 'başı ağrımaq':['baş','nom','have a headache'],
 'başı çıxmaq':['baş','nom','understand it'],
 'başı qaçmaq':['baş','nom','lose one’s mind'],
 'başı qarışıq olmaq':['baş','nom','be preoccupied'],
 'başı qarışmaq':['baş','nom','get busy'],
 'arası dəymək':['ara','nom','fall out'],
 'ağlı kəsməmək':['ağıl','nom','understand it','drop'],
 'bəxti gətirmək':['bəxt','nom','get lucky'],
 'gözü düşmək':['göz','nom','take a liking to it'],
 'gözü su içməmək':['göz','nom','trust it'],
 'götünü qurd basmaq':['göt','acc','feel restless'],
 'götündə qurd olmaq':['göt','loc','feel restless'],
 'götü yerə dəyməmək':['göt','nom','stay put'],
 'canı çıxmaq':['can','nom','die'],
 'kefi pozulmaq':['kef','nom','get upset'],
 'qanı qaralmaq':['qan','nom','get upset'],
 'səsi çıxmamaq':['səs','nom','make a sound'],
 'adı çıxmaq':['ad','nom','get a reputation'],
 'adı batmaq':['ad','nom','get a bad name'],
 'izi batmaq':['iz','nom','disappear without a trace'],
 'nəsli kəsilmək':['nəsil','nom','see one’s line die out','drop'],
 'qulağına çatmaq':['qulaq','dat','hear about it','soft'],
 'nəzərindən qaçmaq':['nəzər','abl','overlook it'],
 'əlindən gəlmək':['əl','abl','manage it'],
 'əlindən bir iş gəlməmək':['əl','abl','manage anything'],
 'əyninə biçilmək':['əyin','dat','find it fits','drop'],
 'qarnı burmaq':['qarın','nom','have a stomachache','drop'],
 'zəhləsi getmək':['zəhlə','nom','hate it'],
 'vecinə olmaq':['vec','dat','care about it'],
 'əti tökülmək':['ət','nom','cringe'],
 'bağrı bişmək':['bağır','nom','feel very hot','drop'],
 'bağrı çatlamaq':['bağır','nom','be scared to death','drop'],
 'bağrı qana dönmək':['bağır','nom','feel deep distress','drop'],
 'bağrı yarılmaq':['bağır','nom','be terrified','drop'],
 'burnunun ucu göynəmək':['burun','gen','yearn for it','drop'],
 'əsər-əlaməti qalmamaq':['əsər-əlamət','nom','leave a trace'],
 'ruhu canından çıxmaq':['ruh','nom','die'],
 'səsi götünə girmək':['səs','nom','fall completely silent'],
 'əməli azmaq':['əməl','nom','go astray'],
 'zibili çıxmaq':['zibil','nom','be ruined'],
 'poxu çıxmaq':['pox','nom','be ruined']
};

// These expressions share the possessor with the subject that the verb agrees with.
const subjectPossession={
 'açarını itirmək':['açar','acc','lose one’s key'],
 'huşunu itirmək':['huş','acc','lose consciousness'],
 'başını tərpətmək':['baş','acc','nod one’s head'],
 'başını yelləmək':['baş','acc','shake one’s head'],
 'başını yerə qoymaq':['baş','acc','lay one’s head down'],
 'canını tapşırmaq':['can','acc','die'],
 'ruhunu təslim etmək':['ruh','acc','give up the ghost'],
 'üzünü qırxmaq':['üz','acc','shave one’s face'],
 'arxasını çevirmək':['arxa','acc','turn one’s back'],
 'yadında saxlamaq':['yad','loc','keep it in mind'],
 'vecinə almaq':['vec','dat','care about it'],
 'vecinə almamaq':['vec','dat','care about it'],
 'fikrindən daşınmaq':['fikir','abl','change one’s mind','drop'],
 'əlindən gələni etmək':['əl','abl','do everything one can'],
 'sözünün üstündə durmaq':['söz','gen','keep one’s word'],
 'minnətdarlığını bildirmək':['minnətdarlıq','acc','express one’s gratitude','soft'],
 'yerində saymaq':['yer','loc','stand still'],
 'yoluna davam etmək':['yol','dat','continue on one’s way'],
 'yolunu azmaq':['yol','acc','lose one’s way'],
 'özünü aparmaq':['öz','acc','behave'],
 'özünə gəlmək':['öz','dat','come to'],
 'özünü dartmaq':['öz','acc','brag'],
 'özünü yığışdırmaq':['öz','acc','pull oneself together'],
 'özünü təcrid etmək':['öz','acc','isolate oneself'],
 'özünü vurmaq':['öz','acc','pretend'],
 'özünü qoymaq':['öz','acc','pretend'],
 'özündən çıxmaq':['öz','abl','lose one’s temper'],
 'özündən getmək':['öz','abl','faint'],
 'özündən düzəltmək':['öz','abl','make it up'],
 'özündən toxumaq':['öz','abl','make it up'],
 'özündən Amerika kəşf etmək':['öz','abl','reinvent the wheel'],
 'əlinə almaq':['əl','dat','take hold of it'],
 'boynuna torba salmaq':['boyun','dat','go begging','drop'],
 'əyninə çəkmək':['əyin','dat','put it on','drop']
};

const fixedNegative=new Set(['gözü su içməmək','əlindən bir iş gəlməmək','götü yerə dəyməmək']);
const secondPossessor={'ruhu canından çıxmaq':['can','abl'],'səsi götünə girmək':['göt','dat']};
const own=(record,word)=>Object.hasOwn(record,word)?record[word]:null;
function review(word,declension,tailProfiles){
 const possessor=own(experiencers,word);
 const entry=possessor||own(subjectPossession,word);
 if(!entry)return null;
 const words=word.split(' '),infinitive=words.pop(),negative=/(?:mamaq|məmək)$/.test(infinitive);
 const tail=negative?infinitive.slice(0,-5)+infinitive.slice(-3):infinitive;
 const stem=tail.slice(0,-3),tailProfile=tailProfiles[tail];
 const [noun,kase,english,shape]=entry,other=own(secondPossessor,word);
 const inflect=(lemma,form,change)=>declension(lemma,change).slice(1).map(({rows},person)=>{
  const item=rows.find(row=>row.id===form);
  return person===5?item.plural:item.singular;
 });
 const second=other&&inflect(...other);
 const prefixes=inflect(noun,kase,shape).map((first,person)=>
  [first,second?.[person]||words[1],...words.slice(2)].filter(Boolean).join(' '));
 return {
  prefixes,possessor:Boolean(possessor),english:{base:english},
  negative,negativeOnly:fixedNegative.has(word),
  verb:{stem:tailProfile?.stem||stem,vowelStem:tailProfile?.vowelStem||stem}
 };
}
const api={review};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ConjugationPhrases=api;
})(typeof window!=='undefined'?window:globalThis);
