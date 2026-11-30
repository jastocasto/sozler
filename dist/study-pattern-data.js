/* Sentence frames are reviewed together so changing a verb keeps the whole example idiomatic. */
(function (root) {
'use strict';

const converbs = {
 title:'S. Hüseynov · Azərbaycan dili və nitq mədəniyyəti',
 url:'https://adpuquba.edu.az/wp-content/uploads/2020/12/Az%C9%99rbaycan-dili-v%C9%99-nitq-m%C9%99d%C9%99niyy%C9%99ti-S.Huseynov.pdf'
};
const grammar = {
 title:'J. Garibova and S. Aliyeva · A Grammar of Contemporary Azerbaijani',
 url:'https://www.academia.edu/129901902/JALA_GARIBOVA_and_SABINA_ALIYEVA_2024_A_GRAMMAR_OF_CONTEMPORARY_AZERBAIJANI'
};

const patterns = [
 {
  id:'while-doing', form:'-a-a / -ə-ə', title:'Two actions at once', row:'optative', source:converbs,
  explanation:'Repeat the verb form in -a or -ə with a hyphen. Here it shows what someone is doing at the same time as the main action. In other contexts, the repetition can emphasize an ongoing or repeated action.',
  examples:[
   {side:'getmək',sideEn:'walk',main:'oxumaq',mainAz:'kitab',mainEn:'read a book'},
   {side:'danışmaq',sideAz:'telefonda',sideEn:'talk on the phone',main:'getmək',mainAz:'evə',mainEn:'walk home'},
   {side:'gülmək',sideEn:'laugh',main:'girmək',mainAz:'otağa',mainEn:'enter the room'},
   {side:'qaçmaq',sideEn:'run',main:'qayıtmaq',mainAz:'evə',mainEn:'return home'}
  ],
  check:{
   az:'Danışa-danışa evə getdik.', choices:['We talked after we got home.','We talked while walking home.'], answer:1,
   explanation:'Danışa-danışa tells you what was happening during the walk. Getdik carries the past tense and the subject “we.”'
  }
 },
 {
  id:'whether', form:'olub-olmadığı', title:'Whether something is true', source:grammar, person:2,
  explanation:'Pair the affirmative -ıb form with a negative form of the same verb. The ending on the negative half tells you whose action or situation it is. The whole pair expresses an embedded yes-or-no question.',
  examples:[
   {label:'olmaq + yoxlamaq',side:'olmaq',sideAz:'evdə',sideEn:'be at home',main:'yoxlamaq',mainEn:'check'},
   {label:'olmaq + məlum deyil',side:'olmaq',sideAz:'evdə',sideEn:'be at home',subject:true},
   {label:'gəlmək + soruşmaq',side:'gəlmək',sideAz:'dərsə',sideEn:'come to class',main:'soruşmaq',mainEn:'ask',past:true},
   {label:'gəlmək + soruşmaq · future',side:'gəlmək',sideAz:'dərsə',sideEn:'come to class',main:'soruşmaq',mainEn:'ask',future:true},
   {label:'bitirmək + yoxlamaq',side:'bitirmək',sideAz:'tapşırığı',sideEn:'finish the assignment',main:'yoxlamaq',mainEn:'check',past:true}
  ],
  check:{
   az:'Onun evdə olub-olmadığını bilmirəm.', choices:['I don’t know whether he is at home.','I know that he is away from home.'], answer:0,
   explanation:'The two halves leave both possibilities open. Bilmirəm says the speaker doesn’t know the answer.'
  }
 },
 {
  id:'when', form:'-anda / -əndə', title:'When something happens', row:'when', source:converbs,
  explanation:'This ending sets the time of the main action. The main verb tells you whether the sentence is about the past, present, or future.',
  examples:[
   {side:'çatmaq',sideAz:'evə',sideEn:'get home',main:'açmaq',mainAz:'qapını',mainEn:'open the door'},
   {side:'gəlmək',sideAz:'işə',sideEn:'come to work',main:'içmək',mainAz:'çay',mainEn:'drink tea'},
   {side:'oyanmaq',sideEn:'wake up',main:'açmaq',mainAz:'pəncərəni',mainEn:'open the window'}
  ],
  check:{
   az:'Evə çatanda qapını açacağam.', choices:['I opened the door before I got home.','I’ll open the door when I get home.'], answer:1,
   explanation:'Çatanda sets the time. Açacağam puts the main action in the future.'
  }
 },
 {
  id:'without', form:'-madan / -mədən', title:'Without doing something', row:'without', source:converbs,
  explanation:'This negative converb says which action is skipped. The main action still takes place.',
  examples:[
   {side:'yemək',sideAz:'səhər yeməyi',sideEn:'eat breakfast',main:'çıxmaq',mainAz:'evdən',mainEn:'leave the house'},
   {side:'bağlamaq',sideAz:'qapını',sideEn:'close the door',main:'getmək',mainEn:'leave'},
   {side:'baxmaq',sideAz:'xəritəyə',sideEn:'look at the map',main:'tapmaq',mainAz:'yolu',mainEn:'find the way'}
  ],
  check:{
   az:'Qapını bağlamadan getdim.', choices:['I left without closing the door.','I closed the door before leaving.'], answer:0,
   explanation:'Bağlamadan says that closing the door was the action left undone. Getdim means “I left.”'
  }
 },
 {
  id:'as-more', form:'-dıqca / -dikcə', title:'As something continues', row:'as', source:converbs,
  explanation:'This ending shows that something happens or changes as another action continues. Vowel harmony gives -dıqca, -dikcə, -duqca or -dükcə. With daha, it can mean “the more …, the more …”.',
  examples:[
   {side:'oxumaq',sideEn:'read',main:'öyrənmək',mainAz:'daha çox söz',mainEn:'learn more words'},
   {side:'yazmaq',sideEn:'write',main:'öyrənmək',mainAz:'daha çox',mainEn:'learn more'}
  ],
  check:{
   az:'Oxuduqca daha çox söz öyrənirəm.', choices:['I learn more words without reading.','The more I read, the more words I learn.'], answer:1,
   explanation:'Oxuduqca links continued reading to the result. Daha çox means “more.”'
  }
 },
 {
  id:'by-doing', form:'-araq / -ərək', title:'How the action happens', row:'converb_araq', source:converbs,
  explanation:'This ending can show the manner or means of the main action. In these examples it answers “how?” and is often translated with “by” or an English -ing clause.',
  examples:[
   {side:'baxmaq',sideAz:'xəritəyə',sideEn:'look at the map',main:'tapmaq',mainAz:'yolu',mainEn:'find the way'},
   {side:'gülmək',sideEn:'laugh',main:'girmək',mainAz:'otağa',mainEn:'enter the room',manner:true}
  ],
  check:{
   az:'Xəritəyə baxaraq yolu tapdım.', choices:['I found the way by looking at the map.','I looked at the map after finding the way.'], answer:0,
   explanation:'Baxaraq tells you the method used to find the way.'
  }
 },
 {
  id:'the-thing-i-did', form:'-dığım / -diyin', title:'The thing someone did', source:grammar,
  explanation:'A form in -dıq plus a possessive ending can describe a noun. It goes before that noun. The possessive ending tells you who performed the action.',
  examples:[
   {side:'oxumaq',sideEn:'read',noun:'kitabı',nounEn:'book',main:'bəyənmək',mainEn:'like'},
   {side:'yazmaq',sideEn:'write',noun:'hekayəni',nounEn:'story',main:'bəyənmək',mainEn:'like'},
   {side:'çəkmək',sideEn:'take',noun:'şəkli',nounEn:'photo',main:'bəyənmək',mainEn:'like'}
  ],
  check:{
   az:'Aysel mənim yazdığım hekayəni bəyəndi.', choices:['Aysel wrote a story that I liked.','Aysel liked the story I wrote.'], answer:1,
   explanation:'Mənim yazdığım modifies hekayəni and identifies who wrote it. Aysel is the subject of bəyəndi.'
  }
 }
];

if (typeof module !== 'undefined' && module.exports) module.exports = patterns;
else root.SozStudyPatternData = patterns;
})(typeof window === 'undefined' ? globalThis : window);
