'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {parseHTML}=require('linkedom');
const asset=src=>fs.readFileSync('dist/'+src.split('?')[0]);
function png(path,size,opaque=false){
 const data=asset(path);
 assert.equal(data.toString('ascii',1,4),'PNG',path);
 for(const pos of [16,20])assert.equal(data.readUInt32BE(pos),size,path);
 if(opaque)assert.equal(data[25],2,'RGB icon required for '+path);
}
for(const page of ['index.html','verification-report.html','reading-link.html']){
 const {document}=parseHTML(asset(page).toString());
 for(const name of ['theme-color','apple-mobile-web-app-title'])assert(document.querySelector('meta[name="'+name+'"]').getAttribute('content'),page);
 for(const size of [152,167,180])png(document.querySelector('link[rel="apple-touch-icon"][sizes="'+size+'x'+size+'"]').getAttribute('href'),size,true);
 const favicon=format=>document.querySelector('link[rel="icon"][type="image/'+format+'"]').getAttribute('href');
 png(favicon('png'),32,true);
 assert.match(asset(favicon('svg+xml')).toString(),/<svg/u);
 const manifest=JSON.parse(asset(document.querySelector('link[rel="manifest"]').getAttribute('href')));
 assert.equal(manifest.display,'standalone');
 for(const field of ['name','short_name','theme_color','background_color'])assert(manifest[field]);
 for(const [size,purpose] of [[192,'any'],[512,'any'],[512,'maskable']]){
  const icon=manifest.icons.find(i=>i.sizes===size+'x'+size&&i.purpose===purpose);
  png(icon.src,size,purpose==='maskable');
 }
}
const ico=asset('favicon.ico');
assert.equal(ico.readUInt16LE(2),1);
assert.equal(ico.readUInt16LE(4),2);
assert.deepEqual([ico[6],ico[22]],[32,16]);
console.log('PASS desktop, iPhone, iPad and Android icon sizes and metadata on all HTML pages.');
