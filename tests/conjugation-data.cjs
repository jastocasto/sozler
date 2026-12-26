const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync('dist/conjugation-data.js','utf8'),ctx);const d=ctx.window.WORD_CONJUGATIONS,E=require('../dist/conjugation-engine.js').create(d);
assert.equal(d.order.length,2638);assert.equal(E.rows.length,48);
assert.deepEqual(E.rows.slice(45).map(r=>r.id),['as_soon_as','until','by_doing']);
const eligible=require('../scripts/export_conjugation_verbs.cjs');assert.deepEqual([...d.order].sort(),Array.from(eligible,x=>x.w).sort(),'Gate must equal eligible dictionary entries');
for(const word of ['','blorbmaq','otaq','constructor','__proto__','toString',null]){assert.equal(E.get(word),null);assert.equal(E.form(word,1,0,false),null);}assert(E.get('imək').blocked);assert.equal(E.form('imək',1,0,false),null);
const row=id=>E.rows.findIndex(r=>r.id===id),form=(v,id,p=0,n=false,q=false)=>E.form(v,row(id),p,n,q).full,seq=(v,id,n=false)=>Array.from({length:6},(_,p)=>form(v,id,p,n)).join(',');
for(const [word,soon,until] of [['çatmaq','çatan kimi','çatana qədər'],['getmək','gedən kimi','gedənə qədər'],['oxumaq','oxuyan kimi','oxuyana qədər'],['kömək etmək','kömək edən kimi','kömək edənə qədər']]){
 assert.equal(form(word,'as_soon_as'),soon);assert.equal(form(word,'until'),until);
}
assert.equal(seq('qaçmaq','present'),'qaçıram,qaçırsan,qaçır,qaçırıq,qaçırsınız,qaçırlar');assert.equal(seq('qaçmaq','past'),'qaçdım,qaçdın,qaçdı,qaçdıq,qaçdınız,qaçdılar');assert.equal(seq('qaçmaq','past',true),'qaçmadım,qaçmadın,qaçmadı,qaçmadıq,qaçmadınız,qaçmadılar');assert.equal(seq('qaçmaq','aorist',true),'qaçmaram,qaçmazsan,qaçmaz,qaçmarıq,qaçmazsınız,qaçmazlar');assert.equal(seq('yazmaq','imperative'),'yazım,yaz,yazsın,yazaq,yazın,yazsınlar');assert.equal(seq('yazmaq','imperative',true),'yazmayım,yazma,yazmasın,yazmayaq,yazmayın,yazmasınlar');
for(const [verb,present,future,negative]of [['getmək','gedirəm','gedəcəyəm','getmirəm'],['etmək','edirəm','edəcəyəm','etmirəm'],['oxumaq','oxuyuram','oxuyacağam','oxumuram'],['gəlmək','gəlirəm','gələcəyəm','gəlmirəm'],['görmək','görürəm','görəcəyəm','görmürəm'],['durmaq','dururam','duracağam','durmuram'],['demək','deyirəm','deyəcəyəm','demirəm'],['yemək','yeyirəm','yeyəcəyəm','yemirəm'],['qırağa atmaq','qırağa atıram','qırağa atacağam','qırağa atmıram'],['kömək etmək','kömək edirəm','kömək edəcəyəm','kömək etmirəm'],['ağartmaq','ağardıram','ağardacağam','ağartmıram']]){assert.equal(form(verb,'present'),present);assert.equal(form(verb,'future'),future);assert.equal(form(verb,'present',0,true),negative);}
assert.equal(form('yazmaq','by_doing'),'yazmaqla');
assert.equal(form('yazmaq','by_doing',2,true),'yazmamaqla');
assert.equal(form('gəlmək','by_doing'),'gəlməklə');
assert.equal(form('gəlmək','by_doing',4,true),'gəlməməklə');
const expected={infinitive:'qaçmaq',past_continuous:'qaçırdım',past_perfect:'qaçmışdım',perfect:'qaçmışam',necessity:'qaçmalıyam',past_necessity:'qaçmalıydım',conditional:'qaçsam',optative:'qaçam',hortative:'qaçasıyam',past_conditional:'qaçsaydım',future_past:'qaçacaqdım',aorist_past:'qaçardım',evidential_present:'qaçırmışam',evidential_past:'qaçıbmışam',ability_present:'qaça bilirəm',ability_past:'qaça bildim',ability_future:'qaça biləcəyəm',participle_present:'qaçan',participle_past:'qaçmış',participle_future:'qaçacaq',converb_ip:'qaçıb',converb_araq:'qaçaraq',when:'qaçanda',while:'qaçarkən',as:'qaçdıqca',without:'qaçmadan',verbal_noun:'qaçma',inf_genitive:'qaçmağın',inf_dative:'qaçmağa',inf_accusative:'qaçmağı',inf_locative:'qaçmaqda',inf_ablative:'qaçmaqdan',possessive_past:'qaçdığım',possessive_future:'qaçacağım'};
for(const[id,value]of Object.entries(expected))assert.equal(form('qaçmaq',id),value,id);
assert.equal(form('gəlmək','inf_dative'),'gəlməyə');assert.equal(form('qaçmaq','ability_present',0,true),'qaça bilmirəm');assert.equal(form('qaçmaq','ability_future',0,true),'qaça bilməyəcəyəm');assert.equal(form('yazmaq','present',1,false,true),'yazırsanmı?');assert.equal(form('görmək','present',2,true,true),'görmürmü?');assert.equal(form('qaçmaq','infinitive',2,false,true),'qaçmaq');
assert.equal(seq('qaçmaq','owned_inf_nom'),'qaçmağım,qaçmağın,qaçmağı,qaçmağımız,qaçmağınız,qaçmaqları');
assert.equal(form('gəlmək','owned_inf_acc',4),'gəlməyinizi');
assert.equal(form('gəlmək','owned_inf_loc',2),'gəlməyində');
assert.equal(form('gəlmək','owned_inf_abl',5),'gəlməklərindən');
assert.equal(form('görmək','owned_inf_gen',3,true),'görməməyimizin');
assert.equal(form('yazmaq','owned_inf_dat',0,false,true),'yazmağıma');
assert(E.form('qaçmaq',1,0,false).documented);assert(!E.form('qaçmaq',row('ability_present'),0,false).documented);assert(!E.form('qaçmaq',1,0,false,true).documented);assert(!E.form('qırağa atmaq',1,0,false).documented);
const compound=E.form('kömək etmək',1,0,false);assert.equal(compound.prefix,'kömək');assert.equal(compound.stem,'ed');assert.equal(compound.suffix,'irəm');assert(compound.altered);
let count=0;for(const word of d.order){const entry=E.get(word);if(entry.blocked)continue;if(!entry.phrase)assert.equal(entry.forms[0][0][0],word);for(const [i,r]of E.rows.entries())for(let n=0;n<2;n++){const forms=entry.forms[i][n];assert.equal(forms.length,6);for(const f of forms){assert(f&&f!=='-'&&!/undefined|NaN|[а-яА-Я]/.test(f),`${word}: ${f}`);count++;}if(!r.personal&&!entry.phrase)assert.equal(new Set(forms).size,1);}}
console.log(`PASS: ${d.order.length} dictionary verbs; ${E.rows.length} families; ${count} generated cells; harmony, irregular stems, compounds, six persons, negation, cases, evidence labels and strict dictionary gate.`);
