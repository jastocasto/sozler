const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');

const h=boot({reduced:true,atlasMotion:null,configureWindow(window){
 window.location=new URL('/?motion=reduced#w=g%C3%B6z%C9%99l','https://soz.test/');
 window.localStorage.setItem('soz-toxumasi:motion','reduced');
}});
const state=()=>h.window.SozApp.inspect();
assert(!h.$('motionPreference'));
assert(!h.$('studyMotion'));
assert.equal(h.$('map').dataset.motion,'full');
assert.equal(state().selected,'gözəl');
assert(state().cameraTravelling);
assert(state().particles.some(p=>p.waiting));
h.setReducedMotion(false);
h.setReducedMotion(true);
assert(state().cameraTravelling,'a device motion preference change preserves atlas motion');
h.runUntilIdle();
assert(state().settled);
assert(state().particles.every(p=>!p.waiting&&Math.hypot(p.x-p.targetX,p.y-p.targetY)<.01));
console.log('PASS atlas uses full motion even with legacy reduced-motion settings and links.');
