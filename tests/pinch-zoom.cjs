const assert=require('node:assert/strict'),{boot}=require('./galaxy-harness.cjs'),geometry=require('./assert-web-geometry.cjs');
for(const[width,height,reduced]of[[390,844,false],[844,390,false],[1440,900,false],[390,844,true]]){
 const h=boot({width,height,reduced}),{$,window,pointer,runFrames}=h,s=()=>window.SozApp.inspect();window.SozApp.selectWord('zorakılıq');runFrames(90);const original=s(),bubble=window.document.querySelector('.word-node.selected'),body=original.particles.find(p=>p.word===original.selected),painted=h.counts.frames,count=$('bubbles').children.length;
 pointer('pointerdown',1,body.x,body.y,bubble);pointer('pointerdown',2,body.x+100,body.y);for(const delta of [20,40,60,80])pointer('pointermove',2,body.x+100+delta,body.y+10);
 assert(s().pinching);assert($('viewport').hasAttribute('transform'));assert.equal(window.document.querySelector('.word-node.selected'),bubble,'Pinching does not replace the touched word DOM');assert.equal($('bubbles').children.length,count);assert.equal(h.counts.frames,painted,'No full atlas redraw or physics rebuild on pointer movement');runFrames(8);assert.equal(h.counts.frames,painted);const preview=s().pinchPreview;pointer('pointerup',2,body.x+180,body.y+10);pointer('pointerup',1,body.x,body.y);assert.equal(h.captures.size,0);assert(!$('viewport').hasAttribute('transform'));assert.equal(s().selected,'zorakılıq');assert(s().detailScale>1.7);const after=s().particles.find(p=>p.word==='zorakılıq');assert(Math.abs(after.x-(body.x*preview.ratio+preview.x))<.01);assert(Math.abs(after.y-(body.y*preview.ratio+preview.y))<.01);runFrames(60,()=>geometry(s()));
 $('fitButton').click();runFrames(60);
 const fitted=s(),hash=window.location.hash,bubbleWords=fitted.particles.map(p=>p.word);
 const highlighted=state=>state.lines.filter(e=>e.highlighted).map(e=>e.id).sort((a,b)=>a-b);
 function sameSelection(){
  const state=s();
  assert.equal(state.view,'word');assert.equal(state.selected,'zorakılıq');
  assert.equal($('meaningWord').textContent,'zorakılıq');assert.equal(window.location.hash,hash);
  assert.deepEqual(state.particles.map(p=>p.word),bubbleWords);
  assert.deepEqual(highlighted(state),highlighted(fitted));
 }
 pointer('pointerdown',3,100,250);pointer('pointerdown',4,260,250);
 pointer('pointermove',4,160,250);
 const shrink=s().pinchPreview;assert(shrink.ratio<1);
 pointer('pointerup',4,160,250);
 sameSelection();assert(s().camera.zoom<fitted.camera.zoom);assert(s().detailScale<fitted.detailScale);
 const smaller=s(),center=smaller.particles[0];
 assert(Math.abs(center.x-(fitted.particles[0].x*shrink.ratio+shrink.x))<.01);
 assert(Math.abs(center.y-(fitted.particles[0].y*shrink.ratio+shrink.y))<.01);
 // The remaining thumb can continue the pan without selecting a bubble.
 pointer('pointermove',3,135,272);pointer('pointerup',3,135,272);
 sameSelection();assert(Math.abs(s().focusCenter.x-smaller.focusCenter.x-35)<.01);
 assert(Math.abs(s().focusCenter.y-smaller.focusCenter.y-22)<.01);
 const wheel=new window.Event('wheel',{bubbles:true,cancelable:true});
 Object.assign(wheel,{deltaY:4000,clientX:width/2,clientY:height/2});
 $('graph').dispatchEvent(wheel);sameSelection();const floor=s().detailScale;
 h.zoom(-1);h.zoom(-1);sameSelection();assert.equal(s().detailScale,floor);
 h.zoom(1);sameSelection();assert(s().detailScale>floor);
 $('universeButton').click();runFrames(120);
 assert.equal(s().view,'universe','The globe explicitly returns to the full atlas');
 assert.equal(s().particles.length,0);assert.equal(s().points,require('../dist/word-count.json').headwords);
 const mid={x:150,y:250},beforeCamera=s().camera,world=window.WordGalaxy.unproject(mid,beforeCamera,width,height);pointer('pointerdown',5,100,250);pointer('pointerdown',6,200,250);pointer('pointermove',5,80,270);pointer('pointermove',6,240,270);pointer('pointerup',6,240,270);pointer('pointerup',5,80,270);const at=window.WordGalaxy.unproject({x:160,y:270},s().camera,width,height);assert(Math.hypot(world.x-at.x,world.y-at.y)<1e-5,'Atlas zoom stays anchored between the fingers');assert(s().camera.zoom>beforeCamera.zoom);
 pointer('pointerdown',7,100,250);pointer('pointerdown',8,220,250);pointer('pointermove',8,270,250);pointer('pointercancel',8,270,250);pointer('pointerup',7,100,250);assert.equal(h.captures.size,0);assert(!$('viewport').hasAttribute('transform'));assert.equal(s().pinching,false);
 pointer('pointerdown',9,100,250);pointer('pointerdown',10,220,250);pointer('pointermove',10,270,250);$('grammarTab').click();assert.equal(h.captures.size,0);assert(!$('viewport').hasAttribute('transform'));assert(s().paused);$('conjugationBack').click();assert(!s().paused);assert.equal(h.errors.length,0);console.log(`PASS: pinch ${width}×${height}${reduced?' reduced motion':''}: bubble-start gestures, cheap continuous preview, stable finger anchor, zoom both ways and pan with the selection intact, explicit globe reset, cancellation and page cleanup.`);
}
