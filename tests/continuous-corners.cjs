'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync('dist/continuous-corners.js','utf8');
const css=fs.readFileSync('dist/app-shell.css','utf8');
for(const file of ['index','reading-link','verification-report']){
 const html=fs.readFileSync('dist/'+file+'.html','utf8');
 assert.match(html,/src="continuous-corners\.js/);
 assert.match(html,/href="app-shell\.css/);
}
assert.match(css,/--app-corner:squircle/);
assert.match(css,/corner-shape:var\(--app-corner\)/);
// Browsers with native support should never install a second renderer.
vm.runInNewContext(code,{window:{CSS:{supports:(k,v)=>k==='corner-shape'&&v==='squircle'}}});

let resize,mutate,frame;
class Element {
 constructor(radius='16px',tag='button'){
  this.tag=tag;this.offsetWidth=104;this.offsetHeight=44;this.isConnected=true;
  this.classList={contains:()=>false};
  this.style={setProperty:(_,value)=>{this.art=decodeURIComponent(value);},removeProperty:()=>{delete this.art;}};
  this.css={backgroundImage:'none',backgroundColor:'white',color:'black'};
  for(const c of ['TopLeft','TopRight','BottomRight','BottomLeft'])this.css['border'+c+'Radius']=radius;
  for(const s of ['Top','Right','Bottom','Left']){
   this.css['border'+s+'Color']='gray';this.css['border'+s+'Width']='1px';
  }
 }
 matches(q){return q==='.card'||q.startsWith(this.tag);}
 querySelectorAll(){return [];}
 getClientRects(){return [{}];}
 hasAttribute(){return !!this.layer;}
 removeAttribute(){delete this.layer;}
 setAttribute(key,value){assert.equal(key,'data-g2');this.layer=value;}
}
const body=new Element(),card=new Element(),circle=new Element('50%'),photo=new Element('8px','img');
body.querySelectorAll=q=>{assert.equal(q,'.card');return [card,circle,photo];};
const root={
 CSS:{supports:()=>false},matchMedia:()=>({matches:false}),HTMLElement:Element,getComputedStyle:el=>el.css,
 requestAnimationFrame:f=>{frame=f;return 1;},addEventListener(){},
 MutationObserver:class{constructor(fn){mutate=fn;}observe(){}},
 ResizeObserver:class{constructor(fn){resize=fn;}observe(){}unobserve(){}},
 document:{body,addEventListener(){},styleSheets:[{cssRules:[
  {selectorText:'.card',style:{borderRadius:'var(--corner-size)'}}
 ]}]}
};
vm.runInNewContext(code,{window:root});
frame();
assert.equal(circle.layer,undefined);
assert.equal(photo.layer,'mask');
assert.equal(card.layer,'face');
// Both controls of each cubic meet at the virtual corner. Check outer
// and inner paths so a border cannot silently revert to circular arcs.
assert.match(card.art,/M16 0H88C104 0 104 0 104 16V28C104 44 104 44 88 44/);
assert.match(card.art,/M16 1H88C103 1 103 1 103 16/);
assert.equal((card.art.match(/C[\d.]+ [\d.]+ /g)||[]).length,12);
card.css.backgroundColor='black';
mutate([{target:body,type:'attributes',attributeName:'data-soz-theme'}]);frame();
assert.match(card.art,/fill="black"/);
for(const width of [104,128]){
 card.offsetWidth=width;
 resize([{target:card,contentRect:{width,height:44}}]);
}
frame();assert.match(card.art,/H112C128 0 128 0 128 16/);
const select=new Element('999px','select');
mutate([{type:'childList',target:body,addedNodes:[select]}]);frame();
assert.match(select.art,/M22 0H82C104 0 104 0 104 22/);
assert.match(select.art,/stroke-linejoin="round"/);
console.log('PASS native and fallback corner routing, cubic borders, themes, resizing, dynamic controls and circles.');
