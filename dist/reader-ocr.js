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
  if(index>=0&&(folioInText||index===lines.length-1))lines.splice(index,1);
  while(lines.at(-1)==='')lines.pop();
 }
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

function readingQuality(data) {
 const words=(data.text.match(/[\p{L}\p{M}]+/gu)??[]).filter(word=>word.length>1);
 const alphabet=words.join('').length;
 const vowelNoise=words.filter(word=>word.length>3&&!/[aıouəeiöü]/iu.test(word)).length;
 const score=(data.confidence||0)+Math.min(14,words.length*.38)-
  (words.length?vowelNoise/words.length*28:0)-(alphabet<10?45:0);
 return {score,weak:score<79,words:words.length};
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
 const lines=lineItems(data),h=image.height;
 const textLines=lines.filter(line=>/\p{L}{2}/u.test(line.text)&&line.confidence>=48);
 const lastBody=Math.max(h*.62,...textLines.map(line=>line.bbox.y1));
 const candidates=lines.filter(line=>folioNumber(line.text)&&line.bbox.y0>Math.max(h*.65,lastBody-2)&&line.confidence>=42);
 candidates.sort((a,b)=>b.confidence-a.confidence||b.bbox.y0-a.bbox.y0);
 return {page:candidates.length?folioNumber(candidates[0].text):'',lastBody,lines};
}

function isolatedChapter(lines,imageHeight) {
 const ordered=lines.slice().sort((a,b)=>a.bbox.y0-b.bbox.y0);
 const body=ordered.findIndex(line=>/^[–—-]?\s*\d{1,3}\s*$/u.test(line.text)&&line.confidence>=68);
 if (body<0) return null;
 const label=ordered[body],following=ordered[body+1],paragraph=ordered[body+2];
 if (!following||label.bbox.y1>imageHeight*.43||body>1) return null;
 const separation=following.bbox.y0-label.bbox.y1;
 const height=label.bbox.y1-label.bbox.y0;
 const title=paragraph&&/^[\p{Lu}][^.!?]{1,100}$/u.test(following.text)&&
  following.text.split(/\s+/u).length<=8&&paragraph.bbox.y0-following.bbox.y1>height*1.2?following.text:'';
 return separation>height*.8||title?{number:folioNumber(label.text),title}:null;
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
  async function read(image,mode=lib.PSM.AUTO){
   if(finished)throw new DOMException('Scan canceled','AbortError');
   restartDeadline();
   if(activeMode!==mode){
    await worker.setParameters({tessedit_pageseg_mode:mode,preserve_interword_spaces:'0'});
    activeMode=mode;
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
    if (automatic&&!uprightText(data)) {quality.score-=45;quality.weak=true;}
    if(!best||quality.score>best.quality.score)best={canvas,probe,data,quality};
    if(!quality.weak&&quality.words>=5)break;
   }
   if(!best)throw new Error('This spread is sideways. Choose its rotation in Photo options.');
   return best;
  }
  async function readPage(canvas,existing){
   let image=canvas,data=existing??await read(canvas),quality=readingQuality(data);
   if(quality.weak){
    const enhanced=imageTools.enhance(canvas),fixed=imageTools.rotate(enhanced,imageTools.tilt(enhanced));
    const retry=await read(fixed,lib.PSM.SINGLE_BLOCK),alternative=readingQuality(retry);
    if(alternative.score>quality.score+1){image=fixed;data=retry;quality=alternative;}
   }
   const folio=printedFolio(data,image);
   let printedPage=folio.page;
   if(!printedPage&&quality.words>=3&&folio.lastBody<image.height*.93){
    const y=Math.max(Math.ceil(image.height*.67),Math.ceil(folio.lastBody+image.height*.008));
    const bottom=imageTools.crop(image,0,y,image.width,image.height-y);
    const footer=await read(bottom,lib.PSM.SPARSE_TEXT);
    const digits=lineItems(footer).filter(line=>folioNumber(line.text)&&line.confidence>=50);
    if(digits.length===1)printedPage=folioNumber(digits[0].text);
    else {
     const only=folioNumber(footer.text);
     if(only&&footer.confidence>=60)printedPage=only;
    }
   }
   const chapterHeading=isolatedChapter(folio.lines,image.height);
   const page=parsePage(data.text,{title,printedPage,folioInText:Boolean(folio.page),chapterHeading});
   if(!/\p{L}/u.test(page.text)){skipped++;return;}
   const photo=await imageTools.preview(canvas);
   pages.push({...page,photo,weak:quality.weak,slot});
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
   const cut=layout==='spread'?spreadSplit(best.data,best.probe)||best.probe.width/2:
    layout==='auto'?spreadSplit(best.data,best.probe):0;
   const candidates=cut?imageTools.split(best.canvas,Math.round(cut/best.probe.width*best.canvas.width)):[best.canvas];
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

root.SozReaderOCR={scan,parsePage,folioNumber};
})(typeof window!=='undefined'?window:globalThis);
