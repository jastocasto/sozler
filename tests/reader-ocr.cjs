const assert=require('node:assert/strict');
require('../dist/reader-ocr.js');
const {parsePage}=global.SozReaderOCR;

assert.deepEqual(parsePage('ZAUR PƏNAHOV\n\nKülək dünənki kimi\nəsirdi.\n\nMüəllim qayıtdı.\n\n163'),{
 page:'163',text:'Külək dünənki kimi əsirdi.\n\nMüəllim qayıtdı.'
});
assert.deepEqual(parsePage('QARANLIQ GÜNƏŞ\n\n11\nQAÇIŞ\n\nGünəş artıq bat-\nmışdı.\n\n162'),{
 page:'162',chapter:{number:'11',title:'QAÇIŞ'},text:'Günəş artıq batmışdı.'
});
assert.deepEqual(parsePage('FƏSİL IV\nYeni başlanğıc\n\nUzaqda bir işıq göründü.'),{
 page:'',chapter:{number:'IV',title:'Yeni başlanğıc'},text:'Uzaqda bir işıq göründü.'
});
assert.deepEqual(parsePage('ZAUR PƏNAHOV\nSöhbət bununla bitdi.\n\n\n  161'),{
 page:'161',text:'Söhbət bununla bitdi.'
});
assert.deepEqual(parsePage('Bir şeir\nikinci sətir\n\n164',{reflow:false}),{
 page:'164',text:'Bir şeir\nikinci sətir'
});
assert.deepEqual(parsePage('18\nYeni başlanğıc\n\nSöhbət burada bitdi.',{
 printedPage:'18',chapterHeading:{number:'18',title:'Yeni başlanğıc'}
}),{page:'18',chapter:{number:'18',title:'Yeni başlanğıc'},text:'Söhbət burada bitdi.'});
assert.deepEqual(parsePage('Başqa sətirlər də var.\n\n18',{printedPage:''}),{
 page:'',text:'Başqa sətirlər də var.\n\n18'
});
assert.deepEqual(parsePage('QARANLIQ GÜNƏŞ\n\nıl\nQAÇIŞ\n\nGünəş artıq batmışdı.\n\n162\n\nrx 4 nm',{
 printedPage:'162',folioInText:true,chapterHeading:{raw:'ıl',number:'11',title:'QAÇIŞ'}
}),{page:'162',chapter:{number:'11',title:'QAÇIŞ'},text:'Günəş artıq batmışdı.'});

require('../dist/study-reader.js');
const {chapterFor,inferredFolio,validatePages}=global.SozStudyReader;
const title='Qaranlıq günəş';
const eighteen={id:'eighteen',title,page:'165',text:'Söhbət burada başladı.',updated:1,chapter:{number:'18',title:''}};
const nineteen={id:'nineteen',title,page:'179',text:'Söhbət davam etdi.',updated:1,chapter:{number:'19',title:'Yol'}};
assert.deepEqual(validatePages([eighteen,nineteen]),[eighteen,nineteen]);
assert.equal(chapterFor([nineteen,eighteen],title,'164'),null);
assert.equal(chapterFor([nineteen,eighteen],title,'166'),eighteen);
assert.equal(chapterFor([nineteen,eighteen],title,'178'),eighteen);
assert.equal(chapterFor([nineteen,eighteen],title,'179'),nineteen);
assert.equal(chapterFor([nineteen,eighteen],title.toLocaleUpperCase('az'),'180'),nineteen);
assert.equal(chapterFor([nineteen,eighteen],'Another book','180'),null);
assert.equal(inferredFolio(1,[{slot:0,page:'165'},{slot:2,page:'167'}]),'166');
assert.equal(inferredFolio(1,[{slot:0,page:'165'},{slot:2,page:'179'}]),'');
assert.equal(inferredFolio(2,[{slot:0,page:'165'}]),'');
assert.equal(inferredFolio(2,[{slot:0,page:'165'},{slot:1,page:'166'}]),'167');

// A photographed page can contain a portion of the facing page. The last
// dialogue line may also be split between two Tesseract blocks in reverse order.
const {bookLines,formatRows}=global.SozReaderOCR;
function row(text,x,y,{width=450,italic=false}={}){
 const parts=text.split(' '),step=width/parts.length;
 const words=parts.map((text,i)=>({text,italic,confidence:95,
  bbox:{x0:x+step*i,y0:y,x1:x+step*(i+1)-4,y1:y+18}}));
 return {text,words,confidence:95,bbox:{x0:x,y0:y,x1:x+width,y1:y+18},baseline:{x0:x,y0:y+16,x1:x+width,y1:y+16}};
}
const mock=[
 row('qarışıq sətir',2,140,{width:60}),row('ZAUR PƏNAHOV',330,55,{width:170}),
 row('Günəş artıq çoxdan batmışdı.',192,120),row('Şəhərə sakitlik çökmüşdü.',150,149),
 row('“Bəlkə bir az',192,178,{width:210}),row('gözləyək?”',405,175,{width:135}),
 row('Bu sözlər yada',192,255,{italic:true}),row('düşdü.',150,282,{italic:true,width:120}),
 row('169',380,820,{width:38})
];
const reconstructed=bookLines(mock,{width:790,height:890},'Qaranlıq günəş','169');
assert.equal(reconstructed.length,5);
const formatted=formatRows(reconstructed);
assert.equal(formatted.text,'Günəş artıq çoxdan batmışdı. Şəhərə sakitlik çökmüşdü.\n\n“Bəlkə bir az gözləyək?”\n\n\nBu sözlər yada düşdü.');
assert.deepEqual(formatted.italics.map(([start,end])=>formatted.text.slice(start,end)),['Bu sözlər yada düşdü.']);
const fragment=formatRows([row('ardığı bu uzun yol-',100,50),row('lardan idi.',100,80)]);
assert.equal(fragment.text,'ardığı bu uzun yollardan idi.');
assert.equal(fragment.continuation,true);
