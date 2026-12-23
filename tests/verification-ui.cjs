const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),{parseHTML}=require('linkedom'),{boot}=require('./galaxy-harness.cjs');
(async()=>{
 const h=boot({width:390,height:844}),{window,$}=h;window.SozApp.selectWord('polyak');assert($('meaningEnglish').textContent.includes('Polish'));assert($('meaningDefinition').textContent.includes('Polşa'));assert($('meaningSource').querySelector('a[href^="https://"]'));assert($('meaningSource').querySelector('a[href^="verification-report.html#w="]'));window.SozApp.selectWord('bürünc');$('sheetToggle').click();
 assert.match($('meaningEnglish').textContent,/copper alloy/);
 assert.doesNotMatch($('meaningSource').textContent,/Some senses still need review/);
 assert.match($('senseList').textContent,/Sense under review/);
 window.SozApp.selectWord('bunlu');
 assert($('meaningSource').textContent.includes('Some senses still need review'));assert.equal(h.errors.length,0);
 const text=fs.readFileSync('dist/verification-report.html','utf8'),{window:report}=parseHTML(text),data=JSON.parse(fs.readFileSync('dist/verification-attribution.json')),context=vm.createContext({window:report,document:report.document,location:{hash:'#w=polyak'},URLSearchParams,URL,fetch:async()=>({ok:true,json:async()=>data})});for(const script of report.document.querySelectorAll('script')){
  const src=script.getAttribute('src');
  if(src){
   assert.match(src,/^(?:study-theme|continuous-corners)\.js(?:\?v=[a-f0-9]+)?$/);
   vm.runInContext(fs.readFileSync('dist/'+src.split('?')[0],'utf8'),context);
   context.SozTheme=report.SozTheme;
  }else vm.runInContext(script.textContent,context);
 }
 await new Promise(r=>setImmediate(r));assert.equal(report.document.querySelector('#entries h2').textContent,'polyak');assert(report.document.querySelector('#entries').textContent.includes('Polish'));assert.equal(report.document.querySelectorAll('#stats .stat').length,6);
 const core=JSON.parse(fs.readFileSync('dist/soz-core.json'));
 const {cols}=JSON.parse(fs.readFileSync('dist/'+core.text.file));
 const missing=cols.az.values.filter((az,i)=>!az?.trim()||!cols.en.values[i]?.trim()).length;
 const count=field=>Number(report.document.querySelector('[data-coverage="'+field+'"]').textContent.replace(/\s/g,''));
 assert.equal(count('missing'),missing);
 assert.equal(count('relationships'),core.edges.flat.length/4);
 assert(report.document.querySelector('header .study-theme-toggle'));
 report.document.getElementById('search').value='';report.document.getElementById('uncertain').click();assert(report.document.getElementById('entries').textContent.includes('dəqiqləşdirilir'));assert(report.document.querySelectorAll('#entries article').length<=50);for(const a of report.document.querySelectorAll('a'))assert(!a.getAttribute('href')?.startsWith('javascript:'));
 console.log('PASS corrected mobile word card, actual source links, visible uncertainty, word-specific audit report, comparison counts and paginated unresolved cases.');
})();
