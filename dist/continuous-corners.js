/* Older engines don't implement corner-shape. Draw the same continuous edge
   in the element's own border layer so menus, focus rings and rating dots can
   extend past its bounds. No wrappers, extra hit targets or layout changes. */
(function(root){
'use strict';
if(!root.CSS||root.CSS.supports('corner-shape','squircle')||!root.ResizeObserver||
 root.matchMedia('(forced-colors: active)').matches)return;
const doc=root.document;
const px=value=>parseFloat(value)||0;
const sides=['Top','Right','Bottom','Left'];
const corners=['TopLeft','TopRight','BottomRight','BottomLeft'];

// Each cubic's control points coincide at the virtual square corner.
// At either join its first two derivatives are parallel to the straight
// edge, giving zero curvature there. The four radii can be different.
function contour(x,y,right,bottom,[a,b,c,d]){
 return 'M'+(x+a)+' '+y+'H'+(right-b)+'C'+right+' '+y+' '+right+' '+y+' '+right+' '+(y+b)+
  'V'+(bottom-c)+'C'+right+' '+bottom+' '+right+' '+bottom+' '+(right-c)+' '+bottom+
  'H'+(x+d)+'C'+x+' '+bottom+' '+x+' '+bottom+' '+x+' '+(bottom-d)+
  'V'+(y+a)+'C'+x+' '+y+' '+x+' '+y+' '+(x+a)+' '+y+'Z';
}
function image(w,h,paths){
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'+paths+'</svg>';
 return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
}
function surface(el){
 if(!el.getClientRects().length)return;
 const style=root.getComputedStyle(el);
 const raw=corners.map(c=>style['border'+c+'Radius']);
 if(raw.some(r=>r.includes('%'))||!raw.some(px))return;
 const w=el.offsetWidth,h=el.offsetHeight;
 if(!w||!h)return;
 const radii=raw.map(r=>Math.min(px(r),w/2,h/2));
 const edge=contour(0,0,w,h,radii);
 const mask=el.matches('img,progress')||style.backgroundImage!=='none';
 const fill=style.backgroundColor;
 const widths=sides.map(s=>px(style['border'+s+'Width']));
 const [t,r,b,l]=widths;
 const stroke=style.borderTopColor;
 const uniform=t&&widths.every(width=>width===t)&&sides.every(s=>style['border'+s+'Color']===stroke);
 const transparent=fill==='rgba(0, 0, 0, 0)'||fill==='transparent';
 // Keep the browser's image or gradient. Ordinary solid panels don't need
 // a mask, including the search control whose results extend outside it.
 if(mask||(!uniform&&widths.some(Boolean)))return {mask:image(w,h,'<path d="'+edge+'"/>')};
 const dropdown=el.matches('select:not([multiple])');
 if(!uniform&&transparent&&!dropdown)return;
 let paths='<path d="'+edge+'" fill="'+fill+'"/>';
 if(uniform){
  const inner=contour(l,t,w-r,h-b,radii.map(n=>Math.max(0,n-t)));
  paths+='<path d="'+edge+inner+'" fill-rule="evenodd" fill="'+stroke+'"/>';
 }
 // The border layer also covers the native arrow on a closed select.
 if(dropdown){
  const x=style.direction==='rtl'?10:w-18;
  paths+='<path d="M'+x+' '+(h/2-2)+'l4 4 4-4" fill="none" stroke="'+style.color+'" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';
 }
 return {face:image(w,h,paths)};
}

// Read the site's own selectors, including media queries and inline page
// styles. A new rounded button automatically participates in the fallback.
const selectors=new Set();
function collect(rules){
 for(const rule of rules){
  if(rule.cssRules)collect(rule.cssRules);
  if(!rule.selectorText||!rule.style||rule.selectorText.includes('::'))continue;
  if(rule.style.borderRadius||corners.some(c=>rule.style['border'+c+'Radius']))selectors.add(rule.selectorText);
 }
}
for(const sheet of doc.styleSheets){
 if(sheet.href&&new URL(sheet.href).origin!==root.location.origin)continue;
 try{collect(sheet.cssRules);}catch(e){if(e.name!=='SecurityError')throw e;}
}
if(!selectors.size)return;
const selector=Array.from(selectors).join(',');
const pending=new Set();
let frame;
function queue(el){
 if(!(el instanceof root.HTMLElement)||el.classList.contains('is-circle'))return;
 pending.add(el);
 frame??=root.requestAnimationFrame(update);
}
function scan(el){
 if(!(el instanceof root.HTMLElement))return;
 if(el.matches(selector))queue(el);
 for(const child of el.querySelectorAll(selector))queue(child);
}
const measured=new WeakMap();
const sizes=new root.ResizeObserver(entries=>{
 for(const {target,contentRect} of entries){
  const key=contentRect.width+'x'+contentRect.height;
  if(measured.has(target)&&measured.get(target)!==key)queue(target);
  measured.set(target,key);
 }
});
function update(){
 frame=null;
 const list=Array.from(pending).filter(el=>el.isConnected);
 pending.clear();
 // Batch writes and layout reads. Restore the authored colors first so that
 // theme, hover, focus and validation changes use the current palette.
 for(const el of list)el.removeAttribute('data-g2');
 const faces=list.map(surface);
 list.forEach((el,i)=>{
  const result=faces[i];
  if(!result){el.style.removeProperty('--g2-art');sizes.unobserve(el);measured.delete(el);return;}
  el.style.setProperty('--g2-art',result.face||result.mask);
  el.setAttribute('data-g2',result.face?'face':'mask');
  if(!measured.has(el))sizes.observe(el);
 });
}
new root.MutationObserver(changes=>{
 for(const change of changes){
  const el=change.target;
  if(!(el instanceof root.HTMLElement))continue;
  if(change.type==='childList'){
   for(const child of change.addedNodes)scan(child);
  }else if(change.attributeName==='class'&&el.classList.contains('atlas-label'))continue;
  else{
   if(el.hasAttribute('data-g2'))queue(el);
   scan(el);
  }
 }
}).observe(doc.documentElement,{subtree:true,childList:true,attributes:true,
 attributeFilter:['class','hidden','open','aria-current','aria-pressed','aria-selected','data-soz-theme','data-rated','data-current','data-expanded','data-rating','data-map-view','disabled']});
function interaction(e){
 for(let el=e.target;el&&el!==doc.body;el=el.parentElement){
  if(el instanceof root.HTMLElement&&(el.hasAttribute('data-g2')||el.matches(selector)))queue(el);
 }
}
for(const name of ['focusin','focusout'])doc.addEventListener(name,interaction,true);
if(root.matchMedia('(any-hover:hover)').matches){
 for(const name of ['pointerover','pointerout'])doc.addEventListener(name,interaction,true);
}
root.addEventListener('resize',()=>scan(doc.body));
scan(doc.body);
})(window);
