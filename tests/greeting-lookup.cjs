'use strict';
const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const {model,window,$,input,errors}=boot({hash:'#kainat',reduced:true});
model.ensureText();
const find=(q,word,reading)=>{
 input('search',q);
 const [first,second]=$('searchResults').children;
 console.log(q,first?.dataset.word,first?.textContent.slice(0,95));
 assert.equal(first?.dataset.word,word,q);
 first.click();
 assert.match($('meaningEnglish').textContent,reading,q);
 return second;
};
const second=find('esenlikler','əsənlik',/Hello!/);
assert.match(second.textContent,/əsənliklər/i);
assert.match($('meaningExample').textContent,/Hello, friends/);
assert.match(model.byWord.get('əsənlik').en,/well-being/);
find('əsənlik','əsənlik',/well-being/);
find('Əsənliklər!','əsənlik',/Hello!/);
find('əsən külək','əsən',/blowing/);
find('əsən əllər','əsən',/trembling|shaking/);
find('salamimi almadi','salamını almaq',/greeting|hello back/);
find('salam verdim','salam vermək',/hello|greet/);
assert.equal(window.SozPhraseBook.find('esenlikler').sense,'greeting');
for(const [word,frame] of [['salam vermək','dat'],['salamını almaq','owner+acc'],['salam göndərmək','dat'],['salam-kalamı olmaq','with'],['salamlamaq','acc'],['salamlaşmaq','with'],['əsmək','abl']]){
 const entry=window.SozVerbCases.forWord(model.byWord.get(word));
 assert(entry.frames.includes(frame),word);
}
assert.match(model.byWord.get('san').en,/reputation/);
assert.deepEqual(errors,[]);
console.log('Search, phrase senses, case frames and unmodified primary meanings passed.');
