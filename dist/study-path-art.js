/* Original inline illustrations. Labels and controls remain ordinary HTML. */
(function(root){
'use strict';
const pictures={
 su:'<path fill="#d1edf7" d="M22 15h56l-6 65q-.5 8-12 8H40q-11 0-12-8Z"/><path fill="#64bddd" d="M28 42q12-6 23-1t21-1l-4 37q-1 6-8 6H40q-7 0-8-6Z"/><ellipse cx="50" cy="15" rx="28" ry="5" fill="#95cad7"/><ellipse cx="50" cy="15" rx="23" ry="3" fill="#fff"/><path d="M34 26l4 41" stroke="white" stroke-width="4" stroke-linecap="round"/><g fill="#c5f3fa"><circle cx="58" cy="55" r="4"/><circle cx="52" cy="67" r="2.5"/><circle cx="63" cy="48" r="2"/></g>',
 çay:'<ellipse cx="50" cy="84" rx="38" ry="8" fill="#eac48b"/><ellipse cx="50" cy="82" rx="34" ry="6" fill="#fff1d3"/><path fill="#c9e3df" d="M25 22h50C59 54 92 78 64 85H36C8 78 41 54 25 22"/><path fill="#a64323" d="M33 33h34c-5 18 14 43-4 47H37c-18-4 1-29-4-47"/><path fill="#d57024" d="M33 33h34c-2 7-1 15 0 20Q45 57 32 73c-5-8 5-27 1-40"/><ellipse cx="50" cy="33" rx="17" ry="3" fill="#f5ab4a"/><path d="M37 38c4 14-5 21-2 29M41 15q-6-4-1-10m14 11c5-7-4-7 1-14" stroke="#fff9e4" stroke-opacity=".85" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M26 22h48" stroke="#80acb4" stroke-width="3" stroke-linecap="round"/>',
 süd:'<path fill="#accedf" d="M35 19h30v12c1 7 9 9 9 19v30q0 9-10 9H36q-10 0-10-9V50c0-10 8-12 9-19Z"/><path fill="#fffef7" d="M36 37Q45 40 64 37L70 50v29q0 6-6 6H36q-6 0-6-6V50Z"/><rect x="32" y="9" width="36" height="13" rx="5" fill="#4477af"/><path fill="#578ccc" d="M26 53h48v22H26Z"/><path fill="#fff" d="M50 55q15 16 0 18-15-2 0-18"/>',
 çörək:'<g transform="rotate(-32 50 50)"><rect x="3" y="24" width="94" height="54" rx="27" fill="#b76229"/><rect x="4" y="21" width="92" height="50" rx="25" fill="#e59b40"/><path stroke="#ffda91" stroke-linecap="round" stroke-width="8" d="M27 28l5 11m13-13 7 15m13-15 7 15"/></g>',
 alma:'<path d="M49 36q2-16-7-24" stroke="#775133" stroke-width="6" stroke-linecap="round"/><path fill="#50985c" d="M50 27Q52 3 78 9 72 30 50 27"/><path fill="#cf4842" d="M50 33C-1 10 12 97 43 87Q50 84 57 87C88 97 101 10 50 33"/><path fill="#ec6456" d="M50 33C16 16 9 56 31 77 59 81 76 62 70 30Q62 27 50 33"/><path stroke="#ffb5a2" stroke-width="6" fill="none" d="M28 52q1-8 8-10" stroke-linecap="round"/>',
 pendir:'<path fill="#e49932" d="M10 48l62-26q20 12 18 29v26L10 84Z"/><path fill="#ffe088" d="M10 48l55-30q23 5 25 33Z"/><path fill="#fac254" d="M10 48l80 3-16 10v21l-64 2Z"/><g fill="#cf832d"><circle cx="29" cy="68" r="6"/><circle cx="50" cy="58" r="4"/><circle cx="63" cy="74" r="6"/><ellipse cx="61" cy="36" rx="8" ry="4"/></g>',
 kitab:'<path fill="#34557a" d="M19 13h60q4 0 4 5v68H24q-8 0-8-8V20Z"/><path fill="#fff3d2" d="M23 73h56v9H23q-8-5 0-9"/><rect x="16" y="10" width="67" height="63" rx="6" fill="#5a89bd"/><path fill="#3e6390" d="M24 10h5v63h-5Z"/><path fill="#f5c264" d="M55 73h12v18l-6-5-6 5zM39 29h33v5H39zm0 10h22v4H39z"/>',
 qələm:'<g transform="rotate(38 50 50)"><path fill="#224861" d="M41 10h18v59l-9 25-9-25Z"/><path d="M50 72v15" stroke="#efbb67" stroke-width="8"/><path fill="#569ca4" d="M41 25h18v44H41z"/><rect x="38" y="7" width="24" height="32" rx="5" fill="#376582"/><rect x="42" y="11" width="4" height="29" rx="2" fill="#fff6d3"/></g>',
 çanta:'<path d="M39 28V17q11-16 22 0v11" fill="none" stroke="#844427" stroke-width="6"/><rect x="18" y="20" width="64" height="67" rx="19" fill="#be6031"/><rect x="18" y="20" width="61" height="60" rx="19" fill="#ea9153"/><rect x="28" y="52" width="44" height="27" rx="7" fill="#ad522a"/><path stroke="#ffda8c" d="M32 58h36M59 58v8" stroke-width="3"/><path fill="#ffe7aa" d="M50 28l9 8-9 8-9-8Z"/>',
 ev:'<path fill="#f2cd94" d="M17 39l33-26 33 26v47H17Z"/><path fill="#bf5740" d="M5 43L50 6l45 37-7 8-38-31-38 31Z"/><path fill="#47788b" d="M30 50h18v36H30zm26 0h17v17H56Z"/>',
 məktəb:'<path fill="#e2ad71" d="M7 39h86v47H7Z"/><path fill="#fadcad" d="M28 34l22-19 22 19v52H28Z"/><path fill="#af4839" d="M19 36l31-25 31 25H19Z"/><path fill="#3b6873" d="M40 61h20v25H40zM13 49h10v14H13zm64 0h10v14H77Z"/><circle cx="50" cy="46" r="10" fill="#fff"/><path d="M50 39v7h5" stroke="#624e40" stroke-width="3" fill="none"/>',
 park:'<path stroke="#966039" stroke-width="6" d="M26 50v35m43-34v34"/><g fill="#4d9663"><circle cx="26" cy="46" r="23"/><circle cx="70" cy="36" r="26"/></g><path fill="#8abd5e" d="M6 85q35-17 88-3v8H6Z"/><path d="M36 69h25m-25 5h25" stroke="#ca8847" stroke-width="5"/>'
};
for(const [k,color] of [['qırmızı','#d84646'],['yaşıl','#349a62'],['sarı','#f6c73a']])pictures[k]='<circle cx="50" cy="49" r="34" fill="'+color+'"/>';
for(const [k,n] of ['bir','iki','üç','dörd','beş','altı'].entries())pictures[n]='<text fill="currentColor" x="50" y="77" text-anchor="middle" font-size="78" font-weight="650">'+(k+1)+'</text>';
const icons={
 next:'M5 12h14m-6-6 6 6-6 6',
 book:'M12 6Q7 2 2 5v14q5-3 10 1 5-4 10-1V5q-5-3-10 1v14',
 done:'M4 13l5 5L20 6',
 lock:'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5zM12 14v3',
 star:'M12 2l3 6.6 7 .9-5 4.9 1.2 7L12 18l-6.2 3.4 1.2-7-5-4.9 7-.9Z',
 finish:'M6 22V3q5-3 11 1h3v10q-3 1-7-1t-7 0',
 voice:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 streak:'M14 2c1 7-4 6-3 12-3-1-4-4-4-6-7 9 0 14 5 14 10 0 9-12 2-20Z',
 points:'M14 2 4 14h7l-1 8 10-13h-7Z',
 close:'M6 6l12 12m0-12L6 18',
 list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13'
};
root.SozPathArt={
 has:word=>Object.hasOwn(pictures,word),
 picture:word=>'<svg aria-hidden="true" viewBox="0 0 100 100"><ellipse cx="50" cy="88" rx="36" ry="5" fill="currentColor" opacity=".08"/>'+pictures[word]+'</svg>',
 icon:key=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg>'
};
})(window);
