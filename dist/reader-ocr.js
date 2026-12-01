/* Recognize Azerbaijani print in a same-origin worker. Images stay in the browser. */
(function (root) {
'use strict';

let loading = null;
function engine(base) {
 if (root.Tesseract) return Promise.resolve(root.Tesseract);
 if (loading) return loading;
 loading = new Promise((resolve, reject) => {
  const script = root.document.createElement('script');
  script.src = new URL('tesseract.min.js', base);
  script.onload = () => root.Tesseract ? resolve(root.Tesseract) : fail();
  script.onerror = fail;
  function fail() { script.remove();reject(new Error('The scan tools could not load. Try again or paste the page text.')); }
  root.document.head.append(script);
 }).catch(error => { loading = null;throw error; });
 return loading;
}

function folioNumber(line) {
 return line.trim().match(/^[–—-]?\s*(\d{1,4})\s*[–—-]?$/u)?.[1]??'';
}

function parsePage(value,{title='',reflow=true,printedPage,folioInText,chapterHeading}={}) {
 const normalize=text=>text.trim().toLocaleLowerCase('az').replace(/[^\p{L}\p{N}]/gu,'').replace(/ə/g,'e');
 const lines=value.normalize('NFC').replace(/\r\n?/g,'\n').trim().split('\n').map(line=>line.trim());
 const headers=new Set(['Zaur Pənahov','Qaranlıq günəş',title].filter(Boolean).map(normalize));
 while (lines.length&&(!lines[0]||headers.has(normalize(lines[0])))) lines.shift();

 let page=printedPage??'',chapter;
 if (printedPage===undefined&&lines.length>1)page=folioNumber(lines.at(-1));
 if(page){
  const index=lines.findLastIndex(line=>folioNumber(line)===page);
  if(index>=0&&(folioInText||index===lines.length-1))lines.splice(index,folioInText?lines.length-index:1);
  while(lines.at(-1)==='')lines.pop();
 }
 if(chapterHeading?.raw&&chapterHeading.raw===lines[0])lines[0]=chapterHeading.number;
 const first=lines[0]||'';
 const prefix=first.match(/^fəs[iİ]l\s+(\d{1,3}|[IVXLCDM]{1,7})(?:[.\s:–—-]+(.+))?$/iu);
 const suffix=first.match(/^(\d{1,3})(?:-(?:cı|ci|cu|cü))?\s+fəs[iİ]l(?:[.\s:–—-]+(.+))?$/iu);
 const bare=first.match(/^(\d{1,3}|[IVXLCDM]{1,7})(?:[.\s:–—-]+(.+))?$/iu);
 const numbered=prefix||suffix||bare;
 if (numbered) {
  const after=lines.findIndex((line,i)=>i>0&&line);
  const heading=numbered[2]||lines[after]||'';
  const titleWords=heading.replace(/[^\p{L}]/gu,'');
  const uppercase=titleWords===titleWords.toLocaleUpperCase('az')&&titleWords!==titleWords.toLocaleLowerCase('az');
  const detected=chapterHeading?.number===numbered[1]?chapterHeading:null;
  const titled=titleWords.length>=2&&heading.length<=120&&(uppercase||detected?.title===heading||Boolean(numbered[2]&&(prefix||suffix))||
   Boolean((prefix||suffix)&&!/[.!?]$/u.test(heading)&&heading.split(/\s+/u).length<=5));
  const bodyStart=titled?(numbered[2]?1:after+1):1;
  if ((titled||prefix||suffix||detected)&&lines.slice(bodyStart).some(line=>/\p{L}/u.test(line))) {
   chapter={number:numbered[1],title:titled?heading:''};lines.splice(0,bodyStart);
  }
 }

 let text=lines.join('\n').trim().replace(/\n{3,}/gu,'\n\n');
 if (reflow) text=text.split(/\n\n+/u).map(block=>block
  .replace(/(\p{L}+)[-‐\u00ad]\n(\p{Ll}+)/gu,(_,left,right)=>left+(left===right?'-':'')+right)
  .replace(/\n/gu,' ')).join('\n\n');
 return {text,page,...(chapter?{chapter}:{})};
}

function lineItems(data) {
 return (data.blocks??[]).flatMap(block=>block.paragraphs??[]).flatMap(paragraph=>paragraph.lines??[])
  .filter(line=>line.bbox&&line.text?.trim()).map(line=>({...line,text:line.text.trim()}));
}

function percentile(values,fraction=.5) {
 if(!values.length)return 0;
 const sorted=values.slice().sort((a,b)=>a-b);
 return sorted[Math.floor((sorted.length-1)*fraction)];
}

const rowWords=line=>(line.words||[]).filter(word=>word.text?.trim()&&word.bbox);
const normalizeHeader=text=>text.toLocaleLowerCase('az').replace(/[^\p{L}]/gu,'').replace(/ə/g,'e');

function bookLines(lines,image,title,folio) {
 const w=image.width,h=image.height;
 // Use the broad lines on the main leaf to exclude slivers of the facing page and keyboard.
 const body=lines.filter(l=>rowWords(l).length>=3&&l.bbox.x1-l.bbox.x0>w*.32&&l.bbox.y1-l.bbox.y0<h*.10);
 if(body.length<3)return lines;
 const left=percentile(body.map(l=>l.bbox.x0),.12),right=percentile(body.map(l=>l.bbox.x1),.9);
 const headers=['Qaranlıq günəş','Zaur Pənahov',title].filter(Boolean).map(normalizeHeader);
 const isHeader=l=>{
  const name=normalizeHeader(l.text);
  return l.bbox.y0<h*.19&&name.length>=4&&headers.some(header=>header.includes(name)||(name.length<=header.length+2&&name.includes(header)));
 };
 const headerEnd=Math.max(0,...lines.filter(isHeader).map(l=>l.bbox.y1));
 const inside=lines.filter(l=>{
  const b=l.bbox;
  if(b.x1<left-w*.018||b.x0>right+w*.018)return false;
  if(folio&&folioNumber(l.text)===folio&&b.y0>h*.67)return false;
  return !isHeader(l)&&(!headerEnd||b.y1>headerEnd);
 });
 const yAt=(line,x)=>{
  const b=line.baseline||line.bbox,dx=b.x1-b.x0;
  return b.y0+(dx?(b.y1-b.y0)*(x-b.x0)/dx:0);
 };
 // Tesseract can read the halves of a curved line as separate blocks in unrelated order.
 const ordered=inside.slice().sort((a,b)=>a.bbox.y0-b.bbox.y0);
 const rows=[];
 const overlap=(a,b)=>Math.max(0,Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0))*Math.max(0,Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0));
 for(const line of ordered){
  const b=line.bbox;
  const adjacent=rows.slice(-3).find(row=>{
   const a=row.bbox, separated=b.x0>=a.x1-2||a.x0>=b.x1-2;
   const boundary=b.x0>=a.x1?(a.x1+b.x0)/2:(b.x1+a.x0)/2;
   if(separated)return Math.abs(yAt(row,boundary)-yAt(line,boundary))<Math.min(a.y1-a.y0,b.y1-b.y0)*.45;
   // Curved lines can also produce a thin duplicate strip through the same
   // letters. Retain its leading/trailing words outside the better segment.
   const [thin,full]=(a.y1-a.y0)<(b.y1-b.y0)?[row,line]:[line,row];
   return thin.confidence+15<full.confidence&&rowWords(thin).filter(w=>{
    const area=(w.bbox.x1-w.bbox.x0)*(w.bbox.y1-w.bbox.y0);
    return rowWords(full).some(other=>overlap(w.bbox,other.bbox)>area*.52);
   }).length>=2;
  });
  if(!adjacent){rows.push({...line});continue;}
  const all=[...rowWords(adjacent),...rowWords(line)];
  const sorted=all.filter(word=>{
   const b=word.bbox,area=(b.x1-b.x0)*(b.y1-b.y0);
   return !all.some(other=>other!==word&&other.confidence>word.confidence&&overlap(b,other.bbox)>area*.52);
  }).sort((a,b)=>a.bbox.x0-b.bbox.x0);
  const words=[];
  for(const word of sorted){
   const a=words.at(-1)?.bbox,b=word.bbox;
   if(a&&Math.abs(b.x0-a.x1)<=2&&/\p{Ll}/u.test(word.text[0])&&Math.min(a.y1,b.y1)>Math.max(a.y0,b.y0)){
    const previous=words.pop();
    words.push({...previous,text:previous.text+word.text,confidence:Math.min(65,previous.confidence,word.confidence),
     bbox:{x0:a.x0,x1:b.x1,y0:Math.min(a.y0,b.y0),y1:Math.max(a.y1,b.y1)},symbols:[]});
   }else words.push(word);
  }
  if(!words.length)continue;
  adjacent.text=words.map(w=>w.text).join(' ');adjacent.words=words;
  const a=adjacent.bbox;adjacent.bbox={x0:Math.min(a.x0,b.x0),y0:Math.min(a.y0,b.y0),x1:Math.max(a.x1,b.x1),y1:Math.max(a.y1,b.y1)};
 }
 return rows;
}

function styleRows(rows,imageTools,image) {
 const words=rows.flatMap(rowWords);
 if(!words.length)return;
 const slant=imageTools.measureSlant(image);
 const slopes=words.map(word=>slant(word.bbox));
 // Estimate the tilt of upright type on this photographed page. A whole page
 // can be set in italics, so limit the correction to ordinary camera skew.
 const baseline=Math.max(-.12,Math.min(.10,percentile(slopes.filter(Number.isFinite),.25)));
 const marks=slopes.map(value=>value!==null&&value>baseline+.14&&value<baseline+.58);
 for(let i=0;i<words.length;i++){
  const word=words[i],known=word.is_italic||/italic|oblique/i.test(word.font_name||'');
  const neighbors=marks[i-1]&&marks[i+1];
  const uncertain=slopes[i]===null||Math.abs(slopes[i]-baseline)>.55;
  word.italic=Boolean(known||(marks[i]&&(marks[i-1]||marks[i+1]||word.text.length>=5))||(neighbors&&uncertain));
 }
 // A short word with ambiguous stems often appears inside an otherwise
 // consistently slanted line. Keep isolated emphasized words on mixed lines.
 for(const row of rows){
  const run=rowWords(row);
  if(run.length>=3&&run.filter(w=>w.italic).length>=run.length*.77){
   for(const word of run)word.italic=true;
  }
 }
}

function formatRows(rows,chapter) {
 if(!rows.length)return {text:''};
 const bases=rows.map(l=>l.baseline?.y0??l.bbox.y1);
 const pitches=bases.slice(1).map((v,i)=>v-bases[i]).filter(v=>v>0);
 const pitch=percentile(pitches)||rows[0].bbox.y1-rows[0].bbox.y0;
 const slopes=[];
 for(let i=0;i<rows.length;i++){
  for(let j=i+1;j<rows.length;j++){
   const dy=bases[j]-bases[i];
   if(dy>pitch*6)slopes.push((rows[j].bbox.x0-rows[i].bbox.x0)/dy);
  }
 }
 const slope=percentile(slopes),intercept=percentile(rows.map((l,i)=>l.bbox.x0-bases[i]*slope),.16);
 let text='';const italics=[];
 const firstOffset=rows[0].bbox.x0-percentile(rows.slice(0,8).map(l=>l.bbox.x0),.15);
 for(const [i,line] of rows.entries()){
  const local=rows.slice(Math.max(0,i-3),i+5);
  const left=percentile(local.map(l=>l.bbox.x0),.14);
  const indent=line.bbox.x0-Math.min(left,intercept+slope*bases[i])>pitch*.64;
  const delta=bases[i]-bases[i-1],spaced=delta>pitch*1.65;
  let separator=i?(spaced?'\n\n\n':indent?'\n\n':' '):'';
  const words=rowWords(line);
  if(separator===' '&&/[\p{L}][-‐\u00ad]$/u.test(text)&&/^\p{Ll}/u.test(line.text)){
   const previous=text.match(/(\p{L}+)[-‐\u00ad]$/u)?.[1],next=line.text.match(/^\p{Ll}+/u)?.[0];
   if(previous!==next){
    text=text.slice(0,-1);
    if(italics.length)italics.at(-1)[1]=Math.min(text.length,italics.at(-1)[1]);
   }
   separator='';
  }
  for(const [j,word] of (words.length?words:[{text:line.text}]).entries()){
   const gap=j?' ':separator;
   const start=text.length+gap.length;
   text+=gap+word.text.trim().normalize('NFC');
   if(word.italic){
    const end=italics.at(-1)?.[1];
    if(end!==undefined&&end<=start&&!/\S|\n/u.test(text.slice(end,start)))italics.at(-1)[1]=text.length;
    else italics.push([start,text.length]);
   }
  }
 }
 // Fill short gaps inside a passage consistently printed in italics. For
 // quoted speech the punctuation supplies exact boundaries for both ends.
 const passages=[...text.matchAll(/“[^”\n]+”/gu),...text.matchAll(/[^\n]+/gu)];
 for(const match of passages){
  const a=match.index,b=a+match[0].length;
  const count=italics.reduce((n,[from,to])=>n+Math.max(0,Math.min(b,to)-Math.max(a,from)),0);
  const quoted=match[0].startsWith('“')&&match[0].endsWith('”');
  const uniform=match[0].length>45&&!/[“”]/u.test(match[0]);
  const threshold=quoted ? .70 : uniform ? .76 : .94;
  if(b-a>=5&&count>=(b-a)*threshold){
   let left=a,right=b;
   for(let i=italics.length-1;i>=0;i--){
    const [from,to]=italics[i];
    if(to<a||from>b)continue;
    left=Math.min(left,from);right=Math.max(right,to);italics.splice(i,1);
   }
   italics.push([left,right]);italics.sort((x,y)=>x[0]-y[0]);
  }
 }
 const continuation=!chapter&&firstOffset<pitch*.5&&/^\p{Ll}/u.test(text);
 return {text,...(italics.length?{italics}:{}),...(continuation?{continuation:true}:{})};
}

function readingQuality(data) {
 const words=(data.text.match(/[\p{L}\p{M}]+/gu)??[]).filter(word=>word.length>1);
 const alphabet=words.join('').length;
 const vowelNoise=words.filter(word=>word.length>3&&!/[aıouəeiöü]/iu.test(word)).length;
 const noise=words.length?vowelNoise/words.length:0;
 const confidence=(data.confidence||0)-noise*38;
 const score=confidence*.48+Math.log1p(words.length)*24-(alphabet<10?45:0);
 return {score,weak:confidence<76||alphabet<7,words:words.length};
}

function uprightText(data) {
 const lines=lineItems(data).filter(line=>/\p{L}{3}/u.test(line.text));
 const horizontal=lines.filter(({bbox})=>bbox.x1-bbox.x0>=bbox.y1-bbox.y0);
 if (horizontal.length*2<lines.length) return false;
 let down=0,up=0;
 for (let i=1;i<horizontal.length;i++) {
  const previous=horizontal[i-1].bbox,current=horizontal[i].bbox;
  if (current.y0>=previous.y1) down++;
  if (current.y1<=previous.y0) up++;
 }
 return up<=down||up<2;
}

function spreadSplit(data,image) {
 const w=image.width;
 if (w<image.height*1.05) return 0;
 const lines=lineItems(data).filter(line=>/\p{L}{3}/u.test(line.text)&&line.bbox.x1-line.bbox.x0>w*.085&&line.confidence>=39);
 let best=0,center=w/2;
 for(let offset=-.1;offset<=.102;offset+=.02){
  const x=w*(.5+offset),left=lines.filter(line=>line.bbox.x1<x),right=lines.filter(line=>line.bbox.x0>x);
  const crossing=lines.length-left.length-right.length;
  if(left.length<2||right.length<2||crossing>Math.floor(lines.length*.07))continue;
  if(Math.max(left.length,right.length)>5*Math.min(left.length,right.length))continue;
  const gap=Math.min(...right.map(line=>line.bbox.x0))-Math.max(...left.map(line=>line.bbox.x1));
  if(gap<w*.02)continue;
  const top=Math.max(Math.min(...left.map(l=>l.bbox.y0)),Math.min(...right.map(l=>l.bbox.y0)));
  const end=Math.min(Math.max(...left.map(l=>l.bbox.y1)),Math.max(...right.map(l=>l.bbox.y1)));
  if(end-top<image.height*.045)continue;
  const rating=gap/w+Math.min(left.length,right.length)*.08-Math.abs(offset);
  if(rating>best){best=rating;center=x;}
 }
 return best?center:0;
}

function printedFolio(data,image) {
 const lines=lineItems(data),h=image.height,w=image.width;
 const textLines=lines.filter(line=>(line.text.match(/\p{L}{2,}/gu)??[]).join('').length>=13&&line.confidence>=48);
 const lastBody=Math.max(h*.62,...textLines.map(line=>line.bbox.y1));
 const candidates=lines.filter(line=>{
  const {x0,x1,y0,y1}=line.bbox;
  if(!folioNumber(line.text)||y0<h*.67||y1-y0>h*.05||line.confidence<42||(x0+x1)/2<w*.1||(x0+x1)/2>w*.9)return false;
  return !textLines.some(body=>body.bbox.y1>y0-(y1-y0)*.28&&body.confidence>=57);
 });
 candidates.sort((a,b)=>b.confidence-a.confidence||b.bbox.y0-a.bbox.y0);
 return {page:candidates.length?folioNumber(candidates[0].text):'',lastBody,lines};
}

function isolatedChapter(lines,imageHeight) {
 const ordered=lines.slice().sort((a,b)=>a.bbox.y0-b.bbox.y0);
 const body=ordered.findIndex(line=>/^[\dIlİiı|!]{1,4}$/u.test(line.text));
 if (body<0) return null;
 const label=ordered[body],following=ordered[body+1],paragraph=ordered[body+2];
 if (!following||label.bbox.y1>imageHeight*.43||body>1) return null;
 const separation=following.bbox.y0-label.bbox.y1;
 const height=label.bbox.y1-label.bbox.y0;
 const title=paragraph&&/^[\p{Lu}][^.!?]{1,100}$/u.test(following.text)&&
  following.text.split(/\s+/u).length<=8&&paragraph.bbox.y0-following.bbox.y1>height*1.2?following.text:'';
 const number=folioNumber(label.text);
 if(number&&label.confidence>=50&&(separation>height*.8||title)){
  return label.confidence>=88?{number,title}:{number,title,raw:label.text,box:label.bbox};
 }
 if(title&&separation>=height*.25)return {raw:label.text,title,box:label.bbox};
 return null;
}

async function scan(files,{title,layout='auto',rotation='auto',signal,onProgress=()=>{}}={}) {
 const base=new URL('ocr/v6.0.1/',root.document.baseURI),imageTools=root.SozReaderScanImage;
 const pages=[];
 let worker,finished=false,timer,cancel,fail,restartDeadline,position=0,slot=0,skipped=0;
 const interrupt=new Promise((_,reject)=>{
  cancel=()=>reject(new DOMException('Scan canceled','AbortError'));
  fail=()=>reject(new Error('The scan could not finish. Try another photo or paste the page text.'));
  restartDeadline=()=>{
   clearTimeout(timer);
   timer=setTimeout(()=>reject(new Error('The scan is taking too long. Try a closer, well-lit photo.')),85000);
  };
  restartDeadline();signal?.addEventListener('abort',cancel,{once:true});
  if(signal?.aborted)cancel();
 });
 const work=async()=>{
  const lib=await engine(base);
  if(finished)return {pages,skipped};
  const ready=await lib.createWorker('aze',lib.OEM.LSTM_ONLY,{
   workerPath:new URL('worker.min.js',base).href,
   corePath:new URL('tesseract-core-lstm.wasm.js',base).href,
   langPath:base.href,workerBlobURL:false,cacheMethod:'none',errorHandler:fail
  });
  if(finished){await ready.terminate();return {pages,skipped};}
  worker=ready;
  let activeMode;
  async function read(image,mode=lib.PSM.AUTO,whitelist=''){
   if(finished)throw new DOMException('Scan canceled','AbortError');
   restartDeadline();
   const settings=mode+':'+whitelist;
   if(activeMode!==settings){
    await worker.setParameters({tessedit_pageseg_mode:mode,preserve_interword_spaces:'0',tessedit_char_whitelist:whitelist});
    activeMode=settings;
   }
   const {data}=await worker.recognize(image,{}, {text:true,blocks:true});
   return data;
  }
  async function orient(image){
   const automatic=rotation==='auto';
   const angles=automatic?(layout==='spread'&&image.width<image.height?[90,-90,0,180]:[0,90,-90,180]):[Number(rotation)||0];
   let best;
   for(const angle of angles){
    const canvas=imageTools.rotate(image,angle);
    if(layout==='spread'&&canvas.width<canvas.height)continue;
    const probe=imageTools.resize(canvas,layout==='single'?1650:1900);
    const data=await read(probe),quality=readingQuality(data);
    if (automatic&&!uprightText(data)) {quality.score-=65;quality.weak=true;}
    if(!best||quality.score>best.quality.score)best={canvas,probe,data,quality};
    if(!quality.weak&&quality.words>=5)break;
   }
   if(!best)throw new Error('This spread is sideways. Choose its rotation in Photo options.');
   return best;
  }
  async function readPage(canvas,existing){
   const working=imageTools.resize(canvas,2300);
   let image=working,data=existing??await read(working),quality=readingQuality(data);
   const original=data,enhanced=imageTools.enhance(working),flat=imageTools.flatten(enhanced);
   if(flat||quality.weak){
    const fixed=flat||imageTools.rotate(enhanced,imageTools.tilt(enhanced));
    const retry=await read(fixed),alternative=readingQuality(retry);
    if(alternative.score>quality.score+.4){image=fixed;data=retry;quality=alternative;}
    if(quality.weak){
     const block=await read(fixed,lib.PSM.SINGLE_BLOCK),last=readingQuality(block);
     if(last.score>quality.score+.6){image=fixed;data=block;quality=last;}
    }
   }
   const folio=printedFolio(data,image);
   let printedPage=folio.page||(original!==data?printedFolio(original,working).page:'');
   if(!printedPage&&quality.words>=3&&folio.lastBody<image.height*.94){
    const y=Math.max(Math.ceil(image.height*.77),Math.ceil(folio.lastBody+image.height*.008));
    const bottom=imageTools.crop(enhanced,Math.round(image.width*.14),y,Math.round(image.width*.72),Math.ceil(image.height*.97)-y);
    const footer=await read(bottom,lib.PSM.SPARSE_TEXT);
    const clean=folioNumber(footer.text);
    if(clean&&footer.confidence>=66)printedPage=clean;
    else {
     const isolated=await read(bottom,lib.PSM.SPARSE_TEXT,'0123456789');
     const digits=lineItems(isolated).filter(line=>folioNumber(line.text)&&line.confidence>=57&&line.bbox.y1-line.bbox.y0<image.height*.04);
     if(digits.length===1)printedPage=folioNumber(digits[0].text);
    }
   }
   let rows=bookLines(folio.lines,image,title,printedPage);
   // Sparse chapter numbers and small-caps titles are frequently omitted by
   // automatic paragraph segmentation. Read the uncrowded opening separately.
   const firstLong=rows.find(r=>r.bbox.x1-r.bbox.x0>image.width*.36&&rowWords(r).length>=3);
   if(firstLong&&firstLong.bbox.y0>image.height*.21&&firstLong.bbox.y0<image.height*.66){
    const left=Math.max(0,Math.floor(firstLong.bbox.x0-image.width*.13));
    const top=Math.floor(image.height*.03),bottom=Math.floor(firstLong.bbox.y0-image.height*.013);
    const width=Math.min(image.width-left,Math.ceil(image.width*.68));
    const header=imageTools.crop(image,left,top,width,bottom-top);
    const result=await read(header,lib.PSM.SPARSE_TEXT);
    const extra=lineItems(result).map(line=>({...line,bbox:{x0:left+line.bbox.x0,x1:left+line.bbox.x1,
     y0:top+line.bbox.y0,y1:top+line.bbox.y1}}));
    if(isolatedChapter([...extra,firstLong],image.height))rows=[...extra,...rows.filter(row=>row.bbox.y0>=firstLong.bbox.y0)];
   }
   let chapterHeading=isolatedChapter(rows,image.height);
   if(chapterHeading?.box){
    const {x0,y0,x1,y1}=chapterHeading.box, pad=Math.max(6,Math.round((y1-y0)*.36));
    const x=Math.max(0,x0-pad),y=Math.max(0,y0-pad);
    const numberImage=imageTools.crop(image,x,y,Math.min(image.width,x1+pad)-x,Math.min(image.height,y1+pad)-y);
    const digits=await read(numberImage,lib.PSM.SINGLE_LINE,'0123456789');
    const detected=folioNumber(digits.text);
    const unambiguous=/^[Ilİiı|!]{1,4}$/u.test(chapterHeading.raw)?imageTools.repeatedOnes(image,chapterHeading.box):'';
    let number=unambiguous||(detected&&digits.confidence>=62?detected:chapterHeading.number);
    if(!unambiguous){
     const letters=imageTools.digitGlyphs(image,chapterHeading.box);
     if(letters.length>(number||'').length){
      const parts=[];
      for(const letter of letters){
       if(letter.one){parts.push('1');continue;}
       const d=await read(letter.image,lib.PSM.SINGLE_CHAR,'0123456789');
       if(!/^\d$/u.test(d.text.trim())||d.confidence<40)break;
       parts.push(d.text.trim());
      }
      if(parts.length===letters.length)number=parts.join('');
      else if(number&&letters.length>number.length){
       const missing=letters.length-number.length;
       if(letters.slice(0,missing).every(letter=>letter.one)&&!letters[missing].one){
        number='1'.repeat(missing)+number;
       }
      }
     }
    }
    chapterHeading=number?{...chapterHeading,number}:null;
   }
   const page=parsePage(rows.length?rows.map(l=>l.text).join('\n'):data.text,{title,printedPage,folioInText:Boolean(folio.page),chapterHeading,reflow:false});
   const raw=page.text.split('\n').filter(Boolean);
   const first=rows.findIndex(l=>l.text===raw[0]);
   if(first>=0&&raw.length&&raw.length<=rows.length-first){
    const body=rows.slice(first,first+raw.length);
    styleRows(body,imageTools,image);
    const retryNeeded=body.flatMap(rowWords).some(word=>word.italic||word.confidence<65);
    const strip=retryNeeded&&imageTools.typesetScan(image,body);
    if(strip){
     const pass=await read(strip.image,lib.PSM.SINGLE_BLOCK);
     const candidates=lineItems(pass).flatMap(rowWords);
     for(const entry of strip.entries){
      const matches=candidates.filter(({bbox})=>{
       const x=(bbox.x0+bbox.x1)/2,y=(bbox.y0+bbox.y1)/2;
       return x>=entry.x&&x<entry.right&&y>=entry.y&&y<entry.bottom;
      });
      const word=entry.word;
      if(matches.length&&matches.every(w=>w.confidence>word.confidence+4)&&word.confidence<92){
       word.text=matches.map(w=>w.text).join(' ');word.confidence=Math.min(...matches.map(w=>w.confidence));
      }
     }
     for(const row of body){if(rowWords(row).length)row.text=row.words.map(w=>w.text).join(' ');}
    }
    Object.assign(page,formatRows(body,page.chapter));
   }else if(!rows.length){
    Object.assign(page,parsePage(data.text,{title,printedPage,folioInText:Boolean(folio.page),chapterHeading}));
   }
   if(!/\p{L}/u.test(page.text)){skipped++;return;}
   const photo=await imageTools.preview(canvas);
   const sentences=folio.lines.filter(line=>(line.text.match(/\p{L}/gu)?.length??0)>=12);
   const unclear=sentences.filter(line=>line.confidence<68).length;
   const doubtful=rows.flatMap(rowWords).filter(word=>word.confidence<55&&word.text.length>=3).length;
   pages.push({...page,photo,weak:quality.weak||doubtful>=3||unclear>=Math.max(2,sentences.length*.16),slot});
  }
  for(const file of files){
   if(finished)break;
   onProgress(position/files.length,position+1);
   restartDeadline();
   let photo;
   try {photo=await imageTools.fromFile(file);}
   catch(error){
    if(files.length===1)throw error;
    skipped++;slot++;position++;continue;
   }
   const best=await orient(photo);
   const full=best.canvas,w=full.width;
   let visual=layout!=='single'?imageTools.gutter(full):null;
   if(layout==='auto'&&w<full.height*1.05&&visual?.cut>w*.28&&visual.cut<w*.72)visual=null;
   const calculated=layout!=='single'?spreadSplit(best.data,best.probe)/best.probe.width*w:0;
   const cut=visual?.cut||Math.round(calculated)||(['spread','left','right'].includes(layout)?Math.round(w/2):0);
   let candidates=cut?imageTools.split(full,cut,visual):[full];
   if(cut&&(layout==='left'||layout==='auto'&&cut>w*.72))candidates=candidates.slice(0,1);
   if(cut&&(layout==='right'||layout==='auto'&&cut<w*.28))candidates=candidates.slice(1);
   for(const candidate of candidates){
    const cached=!cut&&best.canvas===best.probe?best.data:null;
    await readPage(candidate,cached);slot++;
   }
   position++;
  }
  onProgress(1,files.length);
  return {pages,skipped};
 };
 try{return await Promise.race([work(),interrupt]);}
 finally{
  finished=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);
  await worker?.terminate().catch(()=>{});
 }
}

root.SozReaderOCR={scan,parsePage,folioNumber,bookLines,formatRows};
})(typeof window!=='undefined'?window:globalThis);
