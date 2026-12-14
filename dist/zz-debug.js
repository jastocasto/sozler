(function(){
 var box=document.createElement('pre');box.id='zzdebug';box.setAttribute('role','log');
 box.style.cssText='position:fixed;left:0;top:0;right:0;max-height:40vh;overflow:auto;z-index:99999;background:#000c;color:#0f0;font:11px monospace;pointer-events:none;margin:0;white-space:pre-wrap';
 function log(s){box.textContent+=s+'\n';}
 document.addEventListener('DOMContentLoaded',function(){document.body.append(box);});
 window.addEventListener('error',function(e){log('ERR '+e.message+' '+(e.filename||'').split('/').pop()+':'+e.lineno);});
 window.addEventListener('unhandledrejection',function(e){log('REJ '+(e.reason&&e.reason.stack||e.reason));});
 document.addEventListener('click',function(e){var t=e.target;log('click '+(t.className&&t.className.baseVal===undefined?t.className:t.tagName)+' "'+(t.textContent||'').slice(0,12)+'"');},true);
 document.addEventListener('scroll',function(e){var t=e.target;if(t.classList&&t.classList.contains('bible-body'))log('scroll '+t.getAttribute('aria-label')+' '+Math.round(t.scrollTop));},true);
 new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.classList&&n.classList.contains('bible-lookup'))log('lookup+');});m.removedNodes.forEach(function(n){if(n.classList&&n.classList.contains('bible-lookup'))log('lookup- '+new Error().stack.split('\n').slice(2,5).join('|'));});});}).observe(document.documentElement,{childList:true,subtree:true});
})();
