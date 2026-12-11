/* A reading shelf for built-in, scanned, and pasted pages. */
(function (root) {
'use strict';

const bookTitle = 'Qaranlıq günəş';
const bookEdition = 'qacis-162-169';
const shelfKey = 'soz-toxumasi:reader:v1';
const placeKey = 'soz-toxumasi:reader-place';
const idPattern = /^[a-z0-9-]{1,80}$/;
const maxPageLength = 20000;
const pageOrder = new Intl.Collator('az', {numeric:true});
function readingSpelling(value) {
 return value.toLocaleLowerCase('az').normalize('NFC').trim().replace(/\s+/g,' ').replace(/,\s*/g,', ').replace(/[‐‑]/g,'-');
}

function label(value, limit) {
 return typeof value === 'string' && value.length <= limit && !/[\u0000-\u001f\u007f]/u.test(value);
}
function validatePages(input) {
 if (!Array.isArray(input)) throw Error('The reading shelf in this backup is invalid.');
 return input.map(value => {
  if (!value || typeof value !== 'object') throw Error('This backup contains an invalid reading page.');
  const {id, title, page, text, updated, chapter} = value;
  if (typeof id !== 'string' || !idPattern.test(id) || !label(title, 140) || !title.trim() || !label(page, 20) ||
      typeof text !== 'string' || !text.trim() || text.length > maxPageLength || !Number.isSafeInteger(updated) || updated < 0 || updated > 253402300799999) {
   throw Error('This backup contains an invalid reading page.');
  }
  const record = {id,title,page,text,updated};
  if (value.edition!==undefined) {
   if (!label(value.edition,80)) throw Error('This reading page has an invalid edition.');
   record.edition=value.edition;
  }
  if (value.italics !== undefined) {
   let previousEnd=0;
   if (!Array.isArray(value.italics) || !value.italics.every(range=>{
    if (!Array.isArray(range)||range.length!==2) return false;
    const [start,end]=range;
    if (!Number.isInteger(start)||!Number.isInteger(end)||start<previousEnd||start>=end||end>text.length) return false;
    previousEnd=end;return true;
   })) throw Error('This reading page has invalid italic text ranges.');
   if (value.italics.length) record.italics=value.italics.map(range=>[...range]);
  }
  if (value.continuation===true) record.continuation=true;
  if (chapter !== undefined) {
   if (!chapter || !label(chapter.number,16) || !chapter.number.trim() || !label(chapter.title,120)) {
    throw Error('This reading page has an invalid chapter heading.');
   }
   record.chapter = {number:chapter.number,title:chapter.title};
  }
  return record;
 });
}
function readingFilePages(data) {
 if (data?.format!=='sozler-personal-study' || data.version!==1) throw Error('Choose a Sozler reading-pages file.');
 const records=validatePages(data.readingPages);
 if (!records.length) throw Error('This file contains no reading pages.');
 return records;
}
function mergePages(pages, records) {
 let added=0;
 for (const page of records) {
  const old=pages.get(page.id);
  if (!old || page.updated>old.updated) { pages.set(page.id,page);if (!old) added++; }
 }
 return added;
}
function storedPages(storage) {
 const raw=storage.getItem(shelfKey);
 return raw ? validatePages(JSON.parse(raw)) : [];
}
function firstPage(records) {
 return records.slice().sort((a,b)=>pageOrder.compare(a.page,b.page))[0];
}
function numericFolio(value) {
 const number=/^\d+$/.test(value)?Number(value):0;
 return Number.isSafeInteger(number)&&number>0?number:null;
}
function samePage(a,b) {
 return a===b||Boolean(numericFolio(a)&&numericFolio(a)===numericFolio(b));
}
function chapterFor(records,title,page) {
 const target=numericFolio(page),book=readingSpelling(title);
 if (!target) return null;
 let start=null, first=0;
 for (const record of records) {
  const number=numericFolio(record.page);
  if (!record.chapter||!number||number>target||number<first||readingSpelling(record.title)!==book) continue;
  if (number>first||!start||record.updated>start.updated) { start=record;first=number; }
 }
 return start;
}
function inferredFolio(slot,anchors) {
 let before,after;
 for (const anchor of anchors) {
  const page=numericFolio(anchor.page);
  if (!page) continue;
  if (anchor.slot<slot&&(!before||anchor.slot>before.slot)) before={page,slot:anchor.slot};
  if (anchor.slot>slot&&(!after||anchor.slot<after.slot)) after={page,slot:anchor.slot};
 }
 const earlier=before&&before.page+slot-before.slot;
 const later=after&&after.page+slot-after.slot;
 if (before&&after) return earlier===later&&earlier>0?String(earlier):'';
 const nearest=before||after, estimate=earlier??later;
 return nearest&&Math.abs(nearest.slot-slot)===1&&estimate>0?String(estimate):'';
}
function chapterLabel(chapter) {
 return 'Chapter '+chapter.number+(chapter.title?' · '+chapter.title:'');
}
function bookmark() {
 try { return validatePlace(root.localStorage.getItem(placeKey)); } catch { return null; }
}
function validatePlace(id) {
 if(id==null)return null;
 if(typeof id!=='string'||!idPattern.test(id))throw Error('This backup contains an invalid reading place.');
 return id;
}
function savePlace(id) {
 try {
  if(root.localStorage.getItem(placeKey)!==id){
   root.localStorage.setItem(placeKey,id);root.dispatchEvent?.(new Event('soz-private-field'));
  }
  return true;
 } catch { return false; }
}
function resumeFrom(records) {
 const last=bookmark();
 return records.find(page=>page.id===last) || firstPage(records);
}
async function openPrivateLink(status,retry) {
 const link=root.location.hash.match(/^#([a-f0-9]{20})\.([A-Za-z0-9_-]{43})$/);
 if (!link) { root.location.replace('/#study/read');return; }
 if (link[1]==='a6b7d7df61995c7128e5') { root.location.replace('/#study/read/cover');return; }
 if (retry) retry.hidden=true;
 status.textContent='Opening your book…';
 try {
  const decode=value=>Uint8Array.from(root.atob(value.replace(/-/g,'+').replace(/_/g,'/')),ch=>ch.charCodeAt(0));
  const response=await root.fetch('/reader-bundles/'+link[1]+'.json');
  if (!response.ok) throw Error('Book request failed');
  const {sealed}=await response.json(), bytes=decode(sealed);
  const key=await root.crypto.subtle.importKey('raw',decode(link[2]),'AES-GCM',false,['decrypt']);
  const plaintext=await root.crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12)},key,bytes.subarray(12));
  const records=readingFilePages(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plaintext)));
  const storage=root.localStorage, pages=new Map(storedPages(storage).map(page=>[page.id,page]));
  mergePages(pages,records);
  storage.setItem(shelfKey,JSON.stringify([...pages.values()]));
  root.location.replace('/#study/read/'+resumeFrom(records).id);
 } catch {
  status.textContent='The book could not open in this browser. Try again or open this link in your usual browser.';
  if (retry) retry.hidden=false;
 }
}
function wordsOnPage(text, model, matchName, singleWords=false) {
 const words = [...text.matchAll(/\d+(?:[-‐‑](?:cı|ci|cu|cü)(?![\p{L}\p{M}]))?|[\p{L}\p{M}]+(?:['’‐‑-][\p{L}\p{M}]+)*/gu)];
 const parts = [];
 let cursor = 0;
 for (let i = 0; i < words.length; i++) {
  const first = words[i], start = first.index;
  let last = first, matched = i, name=matchName?.(first[0]);
  if (start > cursor) parts.push(text.slice(cursor,start));
  // Prefer attested multiword entries within a sentence. Keep the original spacing on the page.
  for (let j = i+1; !singleWords && j < Math.min(i+4,words.length); j++) {
   const previous = words[j-1], after = words[j];
   const gap = text.slice(previous.index+previous[0].length,after.index);
   if (!/^(?:\s+|,\s*)$/.test(gap) || /\n\s*\n/.test(gap)) break;
   const query = text.slice(start,after.index+after[0].length), fullName=matchName?.(query);
   if (fullName||!name&&!matchName?.(after[0])&&model.resolveWord(readingSpelling(query))) {
    last=after;matched=j;name=fullName;
   }
  }
  const end = last.index + last[0].length;
  parts.push({text:text.slice(start,end), start, end});
  i = matched;cursor = end;
 }
 if (cursor < text.length) parts.push(text.slice(cursor));
 return parts;
}
// Keep the selected letters styled when the review textarea is corrected.
function reviseItalics(ranges,oldText,newText) {
 if (!ranges.length||oldText===newText) return ranges;
 let start=0,oldEnd=oldText.length,newEnd=newText.length;
 while (start<oldEnd&&start<newEnd&&oldText[start]===newText[start]) start++;
 while (oldEnd>start&&newEnd>start&&oldText[oldEnd-1]===newText[newEnd-1]) {oldEnd--;newEnd--;}
 const delta=newEnd-oldEnd;
 return ranges.flatMap(([a,b])=>{
  if (b<=start) return [[a,b]];
  if (a>=oldEnd) return [[a+delta,b+delta]];
  // Replacing styled text, including a whole italic phrase, preserves its style.
  const from=a<=start?a:newEnd, to=b>=oldEnd?b+delta:start;
  return from<to?[[from,to]]:[];
 });
}
function changeItalicSelection(ranges,start,end) {
 if (start>=end) return ranges;
 if (ranges.some(([a,b])=>a<=start&&b>=end)) {
  return ranges.flatMap(([a,b])=>b<=start||a>=end?[[a,b]]:[[a,start],[end,b]].filter(([x,y])=>x<y));
 }
 const merged=[];
 for (const next of [...ranges,[start,end]].sort((a,b)=>a[0]-b[0])) {
  const last=merged.at(-1);
  if (last&&last[1]>=next[0]) last[1]=Math.max(last[1],next[1]);
  else merged.push([...next]);
 }
 return merged;
}
// A monotonic cursor supports prose, punctuation and the contents of a word button alike.
function styledAppender(document,ranges=[]) {
 let index=0;
 return (element,text,start)=>{
  const end=start+text.length;
  let pos=start;
  while (pos<end) {
   while (index<ranges.length&&ranges[index][1]<=pos) index++;
   const range=ranges[index], italic=range&&range[0]<=pos;
   const stop=range?Math.min(end,italic?range[1]:range[0]):end;
   const part=document.createTextNode(text.slice(pos-start,stop-start));
   if (italic) {const em=document.createElement('em');em.append(part);element.append(em);}
   else element.append(part);
   pos=stop;
  }
 };
}
// A folio keeps the printed halves. Lookup uses a whole word only across consecutive pages.
function pageBreakWord(left,right) {
 if (!left || !right || !numericFolio(left.page) || numericFolio(right.page)!==Number(left.page)+1 ||
     readingSpelling(left.title)!==readingSpelling(right.title) || right.chapter) return null;
 const tail=left.text.match(/([\p{L}\p{M}]+)[-\u00ad]$/u);
 const head=right.text.match(/^([\p{Ll}][\p{L}\p{M}]*)/u);
 if (!tail || !head) return null;
 const hyphen=readingSpelling(tail[1])===readingSpelling(head[0])?'-':'';
 return {start:tail.index,end:head[0].length,word:tail[1]+hyphen+head[0]};
}
function bookMatches(volume,query) {
 const needle=query.trim().normalize('NFC').toLocaleLowerCase('az');
 if (!needle) return [];
 const results=[];
 for (let i=0;i<volume.length;i++) {
  const page=volume[i],join=pageBreakWord(page,volume[i+1]);
  const text=join?page.text.slice(0,join.start)+join.word:page.text;
  const folded=text.toLocaleLowerCase('az');
  let start=0;
  while ((start=folded.indexOf(needle,start))!==-1) {
   if (start>=page.text.length-(join?1:0)) break;
   const end=start+needle.length;
   results.push({id:page.id,page:page.page,start,end:Math.min(end,page.text.length),
    snippet:text.slice(Math.max(0,start-28),Math.min(text.length,end+38)).replace(/\s+/gu,' ').trim()});
   start=end;
  }
 }
 return results;
}
// Require evidence throughout the leaf. A matching footer or a repeated paragraph
// alone cannot identify a particular printing of a page.
function proofreadMatch(scan,title,edition) {
 const words=text=>text.normalize('NFC').toLocaleLowerCase('az').match(/[\p{L}\p{N}]+/gu)||[];
 const scanned=words(scan.text);
 if (scanned.length<45) return null;
 const pairs=new Set(scanned.slice(1).map((word,index)=>scanned[index]+' '+word));
 let match=null;
 for (const page of edition) {
  if (readingSpelling(page.title)!==readingSpelling(title) || scan.page&&!samePage(page.page,scan.page)) continue;
  const printed=words(page.text);
  if (printed.length<45||scanned.length<printed.length*.75||scanned.length>printed.length*1.4) continue;
  const coverage=[0,1,2].map(third=>{
   const start=Math.floor(printed.length*third/3),end=Math.floor(printed.length*(third+1)/3);
   let found=0;
   for (let j=start+1;j<end;j++) if (pairs.has(printed[j-1]+' '+printed[j])) found++;
   return found/(end-start-1);
  });
  if (Math.min(...coverage)<.53 || coverage.reduce((sum,n)=>sum+n,0)/3<.70) continue;
  if (match) return null;
  match=page;
 }
 return match;
}
function excerpt(text, start, end) {
 const breaks = /[.!?\n…]/u;
 let before = start, after = end;
 while (before > Math.max(0,start-275) && !breaks.test(text[before-1])) before--;
 while (after < Math.min(text.length,end+275) && !breaks.test(text[after])) after++;
 if (after < text.length && /[.!?…]/u.test(text[after])) after++;
 return text.slice(before,after).trim().slice(0,600);
}

function mount({host, study, model, analyze, navigate, openWord, onChange}) {
 const document = host.ownerDocument, levels = root.SozStudyLibrary.levels;
 const wide = root.matchMedia?.('(min-width: 900px)');
 const scroll=document.getElementById('studyPage');
 const shelfBack=document.getElementById('readerShelfBack'),toolsButton=document.getElementById('readerTools');
 function showShelfBack(poetry=false) {
  const label=poetry?'Şeirlərə qayıt':'Kitab rəfinə qayıt';
  shelfBack.href=poetry?'#study/read/poetry':'#study/read';
  shelfBack.setAttribute('aria-label',label);shelfBack.title=label;shelfBack.hidden=false;
 }
 function hideTools() {
  toolsButton.hidden=true;toolsButton.onclick=null;toolsButton.setAttribute('aria-expanded','false');
 }
 const positions=new Map(), passages=new WeakMap();
 const book=root.SozReaderBook;
 const names=root.SozReaderNames.create(book?.names??[],root.SozMorphology,readingSpelling);
 const bookPages=new Map(validatePages(root.SozReaderBookPages ?? []).map(page=>[page.id,page]));
 const poems=new Map((root.SozPoems||[]).map(poem=>[poem.id,poem]));
 const poeticForms=new Map();
 for(const [word,term] of Object.entries(root.SozPoetryGlosses||{})){
  for(const form of [word,...term.forms])poeticForms.set(form,{...term,word});
 }
 const printedFolios=new Map([...bookPages.values()].map(page=>[numericFolio(page.page),page]));
 const lexicon=new Map();
 for (const entry of book?.glossary ?? []) {
  const spell=entry.word[0]===entry.word[0].toLocaleLowerCase('az')?readingSpelling:value=>value;
  for (const key of [entry.word,...entry.forms]) lexicon.set(spell(key),entry);
  if (spell===readingSpelling) {
   for (const {singular,plural} of root.SozMorphology.declension(entry.word)[0].rows) {
    lexicon.set(spell(singular),entry);lexicon.set(spell(plural),entry);
   }
  }
 }
 const pages=new Map();
 let current=null, scanJob=null, bubble=null, draft=null, fields=null, shelfStatus='',photoURL=null;
 let highlighted=[], selectionTimer, touch=null, quietUntil=0;
 let findTarget=null, openVolume=[];
 let fontSize=0;
 try { fontSize=Math.max(-2,Math.min(3,Number(root.localStorage.getItem('soz-toxumasi:reader-font'))||0)); } catch {}
 function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
 }
 function button(text, className, action) {
  const el = node('button', className, text);el.type = 'button';if (action) el.addEventListener('click',action);return el;
 }
 function readShelf() {
  try {
   mergePages(pages,storedPages(root.localStorage));
   return true;
  } catch {
   shelfStatus = 'The saved reading shelf could not be opened. A backup can keep a copy of new pages.';
   return false;
  }
 }
 function storeShelf() {
  if (!readShelf()) return false;
  try { root.localStorage.setItem(shelfKey,JSON.stringify([...pages.values()]));shelfStatus='';root.dispatchEvent?.(new Event('soz-reading-changed'));return true; }
  catch { shelfStatus='This browser could not save the page. It is available in this session and in a backup.';return false; }
 }
 function savedPages() { readShelf();return [...pages.values()].sort((a,b) => b.updated-a.updated); }
 // Personal scans stay in backups. Where the new edition supplies the same
 // folio, open its proofread text until the reader explicitly edits it again.
 function replacement(page) {
  if (!page||page.edition===bookEdition||readingSpelling(page.title)!==readingSpelling(bookTitle)) return null;
  const folio=numericFolio(page.page);
  return printedFolios.get(folio) || (folio>=158&&folio<=161 ? printedFolios.get(162) : null);
 }
 function retiredId(id) { return /^qaranliq-gunes-(158|159|160|161)$/.test(id); }
 function currentId(id) {
  const personal=pages.get(id);
  return replacement(personal)?.id || (!personal&&retiredId(id) ? printedFolios.get(162)?.id : id);
 }
 function resumeReading(records) {
  const id=currentId(bookmark());
  return records.find(page=>page.id===id) || firstPage(records);
 }
 function libraryPages() {
  readShelf();
  const visible=new Map(bookPages);
  for (const page of pages.values()) if (!replacement(page)) visible.set(page.id,page);
  return [...visible.values()].sort((a,b)=>b.updated-a.updated||pageOrder.compare(a.page,b.page));
 }
 function restore(records,place=null) {
  readShelf();
  const added=mergePages(pages,records),saved=!records.length||storeShelf();
  const previous=currentId(bookmark()),next=currentId(place);
  if(saved&&next&&(bookPages.has(next)||pages.has(next))&&!bookPages.has(previous)&&!pages.has(previous)){
   return {added,saved:savePlace(next)};
  }
  return {added,saved};
 }
 function readerMode(active,controls=false) {
  document.documentElement.classList.toggle('book-reader-open',active);
  document.documentElement.classList.toggle('book-controls-open',active&&controls);
 }
 function closeLookup() {
  bubble?.remove();bubble=null;
  for (const word of highlighted) word.removeAttribute('data-reader-active');
  highlighted=[];
 }
 function inRange(passage,start,end){
  return [...passage.querySelectorAll('.reader-word,.reader-token')].filter(word=>{
   const a=Number(word.dataset.start),b=Number(word.dataset.end);
   return word.dataset.compound?start<=a&&b<=end:a<end&&b>start;
  });
 }
 function mark(passage,start,end) {
  for (const word of highlighted) word.removeAttribute('data-reader-active');
  highlighted=inRange(passage,start,end);
  for (const word of highlighted) word.setAttribute('data-reader-active','');
 }
 function releasePhoto() {
  if (photoURL) root.URL.revokeObjectURL(photoURL);
  photoURL=null;
 }
 function close() {
  if (fields && !current) draft = {title:fields.title.value,page:fields.page.value,text:fields.text.value,chapter:readChapter(fields),italics:fields.italics,continuation:fields.continuation,batch:fields.batch};
  if (current&&!fields&&scroll) positions.set(current.id,scroll.scrollTop);
  clearTimeout(selectionTimer);clearTimeout(touch?.timer);touch=null;
  shelfBack.hidden=true;hideTools();
  scanJob?.abort();scanJob=null;releasePhoto();closeLookup();current=null;fields=null;readerMode(false);host.replaceChildren();
 }
 function coverArt() {
  const img=node('img','reader-jacket-art');
  img.src=book.cover;img.alt=[bookTitle,book.subtitle,book.author].join(' · ');
  return img;
 }
 function bookPagesIn(entries) { return entries.filter(page=>page.title===bookTitle); }
 function readingShortcut() {
  const entry=resumeReading(libraryPages());
  if (!entry) return null;
  const continuing=currentId(bookmark())===entry.id;
  const route=book&&entry.title===bookTitle&&!continuing?'read/cover':'read/'+entry.id;
  return {route,title:entry.title,label:(continuing?'Continue ':'Open ')+entry.title};
 }
 function showCover(entries) {
  const entry=resumeReading(bookPagesIn(entries));
  if (!entry) return;
  readerMode(true);
  const frame=node('section','reader-front');
  showShelfBack();
  const action=button('','reader-cover-action',swingOpen);
  const board=node('span','reader-cover-board'),jacket=node('span','reader-jacket');
  const caption=node('span','reader-cover-caption','Open book · '+pageLabel(entry));
  jacket.append(coverArt());board.append(jacket);action.append(board,caption);
  action.setAttribute('aria-label',caption.textContent);
  const glossary=button('Book glossary','study-text-link',()=>navigate('read/glossary'));
  frame.append(action,glossary);
  host.replaceChildren(frame);
  if (scroll) scroll.scrollTop=0;
  function swingOpen() {
   if (action.disabled) return;
   const finish=()=>{if(host.contains(frame)) navigate('read/'+entry.id);};
   if (!jacket.animate || root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {finish();return;}
   action.disabled=true;
   jacket.animate([{transform:'rotateY(0deg)'},{transform:'rotateY(-102deg)'}],
    {duration:460,easing:'cubic-bezier(.38,.03,.25,1)',fill:'forwards'}).finished.then(finish,finish);
  }
 }
 function showGlossary(entries, directory=false) {
  const panel=node('section','reader-glossary study-section');
  const backTo=resumeReading(bookPagesIn(entries));
  const actions=node('div','reader-actions');
  const back=button(backTo?'Back to '+pageLabel(backTo).toLowerCase():'Reading desk','study-button',
   ()=>navigate(backTo?'read/'+backTo.id:'read'));
  actions.append(back,button(directory?'Book glossary':'Names and places','study-text-link',
   ()=>navigate(directory?'read/glossary':'read/names')));
  panel.append(actions);
  if (directory) {
   for (const [kind,heading] of Object.entries(root.SozReaderNames.kinds)) {
    const group=book.names.filter(entry=>entry.kind===kind);
    const list=node('dl','reader-glossary-terms');
    for (const entry of group) {
     const name=node('dt','',entry.word);name.lang='az';
     const description=node('dd','');
     if (entry.english) description.append(node('p','reader-english',entry.english));
     description.append(node('p','study-note',entry.description));
     list.append(name,description);
    }
    panel.append(node('h2','reader-name-group',heading),list);
   }
  } else {
   const terms=node('dl','reader-glossary-terms');
   for (const term of book.glossary) {
    const heading=node('dt','',term.word);heading.lang='az';
    const senses=node('dd',''), az=node('p','',term.az);az.lang='az';
    senses.append(az,node('p','study-note',term.en));terms.append(heading,senses);
   }
   const stress=node('p','reader-glossary-stress',book.stress);stress.lang='az';
   panel.append(terms,stress,node('p','study-note','In most of the names in the book, the stress falls on the first syllable.'));
  }
  host.replaceChildren(panel);
 }
 function bibliographicCard(entries) {
  const card = node('section','study-section reader-book'), title = node('h2','',bookTitle);title.lang='az';
  const source = node('a','reader-source','Library record');source.href='https://www.preslib.az/az/book/8MbPRIFKDQlXWDF';source.target='_blank';source.rel='noopener noreferrer';
  const details=node('div','reader-book-details');
  details.append(title,node('p','study-note',book?.author ?? 'Zaur Pənahov'));
  const volume=bookPagesIn(entries).sort((a,b)=>pageOrder.compare(a.page,b.page));
  const start=resumeReading(volume);
  if (start) {
   const first=volume[0].page,last=volume.at(-1).page;
   const range=first&&last&&first!==last?' · '+first+'–'+last:'';
   details.append(node('p','reader-book-count',volume.length+(volume.length===1?' page':' pages')+range),
    button('Open book · '+pageLabel(start),'study-cta',()=>navigate('read/'+start.id)));
   if (book) {
    card.classList.add('reader-book-with-cover');
    const thumbnail=button('','reader-shelf-cover',()=>navigate('read/cover'));
    thumbnail.setAttribute('aria-label','View cover of '+bookTitle);
    thumbnail.append(coverArt());card.append(thumbnail);
    details.append(button('Book glossary','study-text-link',()=>navigate('read/glossary')));
   }
  } else details.append(node('p','study-note','The book pages are unavailable. Reopen Sozler while connected to load them.'));
  details.append(source);card.append(details);return card;
 }
 function importCard() {
  const card = node('section','study-section reader-import'), status = node('p','reader-status');
  status.setAttribute('role','status');
  const control = node('label','study-button reader-file','Import pages'), input = node('input');
  input.type='file';input.accept='.json,application/json';control.append(input);
  input.addEventListener('change',async () => {
   const file=input.files?.[0];input.value='';if (!file) return;
   try {
    const data=JSON.parse(await file.text());
    if (!host.contains(card)) return;
    const records=readingFilePages(data);
    restore(records);
    navigate('read/'+firstPage(records).id);
   } catch (error) { status.textContent=error.message; }
  });
  card.append(node('h2','','Book pages'),control,status);
  return card;
 }
 function pageLabel(page) { return page.page ? 'Page '+page.page : page.text.replace(/\s+/g,' ').slice(0,30)+'…'; }
 function shelf(entries) {
  if (!entries.length) return null;
  const wrap = node('section','study-section reader-shelf'), title = node('h2','','Browse pages');
  const list = node('select','study-input');list.setAttribute('aria-label','Browse pages');
  const placeholder = node('option','','Choose a page');placeholder.value='';list.append(placeholder);
  for (const page of entries) {
   const option = node('option','',pageLabel(page)+' · '+page.title);option.value=page.id;
   if (page.id === current?.id) option.selected=true;
   list.append(option);
  }
  list.addEventListener('change',() => { if (list.value) navigate('read/'+list.value); });
  wrap.append(title,list);return wrap;
 }
 function field(labelText, control) {
  const el = node('label','reader-field');el.append(node('span','',labelText),control);return el;
 }
 function filePicker(labelText,{camera=false,multiple=false},onFiles) {
  const input=node('input');input.type='file';input.accept='image/*';input.multiple=multiple;
  if (camera) input.setAttribute('capture','environment');
  input.addEventListener('change',()=>{
   const files=[...input.files];input.value='';if(files.length)onFiles(files);
  });
  const label=node('label','study-button reader-file');label.append(labelText,input);return label;
 }
 function readChapter({chapterNumber,chapterTitle}) {
  const number=chapterNumber.value.trim(),title=chapterTitle.value.trim();
  return number||title?{number,title}:null;
 }
 function editor(entry, notice = '') {
  const panel=node('section','study-section reader-editor'), title=node('input'), page=node('input');
  const text=node('textarea'),toolbar=node('div','reader-actions'),status=node('p','reader-status',notice||shelfStatus);
  status.setAttribute('role','status');
  const chapterFields=node('details','reader-chapter-fields'),chapterNumber=node('input'),chapterTitle=node('input');
  chapterNumber.maxLength=16;chapterTitle.maxLength=120;
  function setChapter(chapter) {
   chapterNumber.value=chapter?.number||'';chapterTitle.value=chapter?.title||'';
   chapterFields.open=Boolean(chapter);
  }
  const chapterControls=node('div','reader-chapter-controls');
  chapterControls.append(field('Chapter number',chapterNumber),field('Chapter title',chapterTitle));
  chapterFields.append(node('summary','','Chapter heading'),chapterControls);
  setChapter(entry?.chapter ?? (!entry?draft?.chapter:null));

  title.maxLength=140;title.value=entry?.title||draft?.title||bookTitle;title.required=true;
  page.maxLength=20;page.value=entry?.page??draft?.page??'';page.inputMode='numeric';
  text.maxLength=maxPageLength;text.rows=7;text.lang='az';text.spellcheck=false;text.value=entry?.text??draft?.text??'';
  text.placeholder='Paste Azerbaijani text or scan a page.';
  const initial=entry||draft;
  fields={title,page,text,chapterNumber,chapterTitle,batch:entry?null:draft?.batch,
   italics:initial?.italics||[],continuation:initial?.continuation===true};
  let previousText=text.value;
  const proof=node('details','reader-proof'), sample=node('div','reader-proof-text');
  sample.lang='az';
  const format=button('Italic','reader-tool reader-italic',()=>{
   const start=text.selectionStart,end=text.selectionEnd;
   if (!(start<end)) {text.focus();status.textContent='Select the words in Page text to change their italics.';return;}
   fields.italics=changeItalicSelection(fields.italics,start,end);text.focus();text.setSelectionRange(start,end);
   proof.open=true;updateProof();
  });
  function updateProof() {
   if (!proof.open) return;
   sample.replaceChildren();
   styledAppender(document,fields.italics)(sample,text.value,0);
  }
  const carry=node('input');carry.type='checkbox';carry.checked=fields.continuation;
  carry.addEventListener('change',()=>{fields.continuation=carry.checked;});
  const carryLabel=node('label','reader-continue-option');carryLabel.append(carry,'First paragraph continues the previous page');
  proof.append(node('summary','','Check typesetting'),carryLabel,sample);
  proof.addEventListener('toggle',updateProof);
  text.addEventListener('input',()=>{
   fields.italics=reviseItalics(fields.italics,previousText,text.value);previousText=text.value;updateProof();
  });
  const photoOptions=node('details','reader-photo-options'), layout=node('select','study-input'),rotation=node('select','study-input');
  const preview=node('details','reader-photo-preview'),photo=node('img'),pageNote=node('p','reader-status');
  const chapterNote=node('p','reader-status'),reviewNote=node('p','reader-status reader-scan-note');
  const replace=node('div','reader-replace');replace.hidden=true;
  const rawScan=button('Use raw scan','study-text-link',()=>{
   const batch=fields.batch;
   if (batch?.active?.original) review(batch.active.original);
  });
  rawScan.hidden=true;
  preview.hidden=true;photo.alt='Page photo for comparing with the scan';
  preview.append(node('summary','','Compare with photo'),photo);
  page.setAttribute('aria-describedby','reader-folio-note');pageNote.id='reader-folio-note';
  function option(label,value) {const item=node('option','',label);item.value=value;return item;}
  if (!entry) layout.append(option('Detect automatically','auto'));
  layout.append(option('One page','single'));
  if (!entry) layout.append(option('Two facing pages','spread'));
  layout.append(option('Only the left page','left'),option('Only the right page','right'));
  rotation.append(option('Auto rotate','auto'),option('As photographed','0'),option('Turn right','90'),option('Turn left','-90'),option('Turn upside down','180'));
  photoOptions.append(node('summary','','Photo options'),field('Photo layout',layout),field('Photo rotation',rotation));
  const open=button('Open page','study-cta',()=>save()),cancel=button('Cancel scan','study-button',()=>{
   scanJob?.abort();scanJob=null;setScanning(false);status.textContent='Scan canceled.';
  });
  const skip=button('Skip this page','study-button',()=>advance());
  cancel.hidden=true;
  skip.hidden=!fields.batch||fields.batch.total===1;
  function setScanning(active) { open.disabled=active;skip.disabled=active;cancel.hidden=!active; }
  function clearReplacement() { replace.hidden=true;replace.replaceChildren(); }
  function metadata() {
   const actual=page.value.trim(),scan=fields.batch?.active;
   if (scan) {
    if (actual&&samePage(actual,scan.page)) pageNote.textContent='Read from the printed page.';
    else if (actual&&actual===fields.batch.estimate) pageNote.textContent='Estimated from photo order. Check it against the book.';
    else pageNote.textContent=actual?'Page number entered manually.':'Page number unclear. Enter it if you can see it in the book.';
   } else pageNote.textContent='';
   const heading=readChapter(fields),start=chapterFor(libraryPages(),title.value,actual);
   chapterNote.textContent=heading?.number?chapterLabel(heading)+' starts here.':
    start&&!(entry?.id===start.id||samePage(start.page,actual))?chapterLabel(start.chapter)+' · from page '+start.page+'.':'';
  }
  function reviewStatus() {
   const {remaining,total,skipped}=fields.batch;
   skip.hidden=total===1;
   open.textContent=remaining.length?'Save and review next page':'Open page';
   const progress=total>1?'Review page '+(total-remaining.length)+' of '+total+'. ':'';
   const missing=skipped?' '+skipped+(skipped===1?' page could':' pages could')+' not be read.':'';
   status.textContent=(progress||missing)?progress+'Check the text and page number.'+missing:'Check the scan for typos, then open the page.';
  }
  function showPhoto() {
   releasePhoto();photo.removeAttribute('src');
   const scan=fields.batch?.active;
   rawScan.hidden=!scan?.original;
   reviewNote.textContent=scan?.original?'Matched the proofread text and formatting for page '+scan.page+'.':scan?.weak?'Some text may be unclear. Compare the scan with the photo before saving.':'';
   if (scan?.photo&&root.URL?.createObjectURL) photoURL=root.URL.createObjectURL(scan.photo);
   preview.hidden=!photoURL;
   if (photoURL) photo.src=photoURL;
   preview.open=Boolean(scan?.weak&&photoURL);
  }
  function review(result,first=false) {
   const batch=fields.batch;
   batch.active=result;
   batch.estimate=(!result.page&&inferredFolio(result.slot,[...batch.confirmed,...batch.remaining]))||'';
   const manual=first?page.value.trim():'';
   text.value=result.text.slice(0,maxPageLength);previousText=text.value;
   fields.italics=(result.italics||[]).filter(([start])=>start<text.value.length).map(([start,end])=>[start,Math.min(end,text.value.length)]);
   fields.continuation=result.continuation===true;carry.checked=fields.continuation;updateProof();
   page.value=result.page||manual||batch.estimate;
   if (result.chapter||!first||!samePage(manual,page.value)) setChapter(result.chapter);
   clearReplacement();showPhoto();metadata();reviewStatus();
  }
  for (const input of [page,title,chapterNumber,chapterTitle,text]) input.addEventListener('input',()=>{
   clearReplacement();rawScan.hidden=true;if(input!==text)metadata();
  });
  metadata();
  if (fields.batch) { showPhoto();reviewStatus(); }
  async function scan(files) {
   scanJob?.abort();const job=new AbortController();scanJob=job;
   clearReplacement();
   setScanning(true);status.textContent='Reading '+files.length+(files.length===1?' photo':' photos')+' on this device…';
   try {
    const {pages:recognized,skipped}=await root.SozReaderOCR.scan(files,{title:title.value,layout:layout.value,
     rotation:rotation.value,signal:job.signal,onProgress:(_,position)=>{
      if (scanJob===job) status.textContent='Reading photo '+position+' of '+files.length+'…';
     }});
    if (scanJob!==job) return;
    const scans=recognized.map(scan=>{
     const proof=proofreadMatch(scan,title.value,bookPages.values());
     return proof?{...scan,text:proof.text,page:proof.page,chapter:proof.chapter,italics:proof.italics,
      continuation:proof.continuation,weak:false,original:scan}:scan;
    });
    if (!scans.length) {status.textContent='No text was found. Try a closer photo of a page.';return;}
    const keepManualPage=!fields.batch;
    fields.batch={remaining:scans.slice(1),total:scans.length,skipped,saved:new Set(),first:null,confirmed:[],active:null,estimate:''};
    review(scans[0],keepManualPage);
   } catch (error) {
    if (scanJob===job) status.textContent=error.message||'The scan could not finish.';
   } finally {
    if (scanJob===job) {scanJob=null;setScanning(false);}
   }
  }
  function advance(record,kept=false) {
   const batch=fields.batch;
   if (batch&&record) {
    batch.first ||= record.id;
    if (!kept) batch.saved.add(record.id);
    if (numericFolio(record.page)) batch.confirmed.push({slot:batch.active.slot,page:record.page});
   }
   if (batch?.remaining.length) {
    review(batch.remaining.shift());status.tabIndex=-1;status.focus();return;
   }
   draft=null;fields=null;
   if (entry) showPage(record||entry);
   else if (batch?.first||record) navigate('read/'+(batch?.first||record.id));
   else openDesk();
  }
  function save(approved) {
   if (scanJob) return;
   const titleText=title.value.trim(),raw=text.value.replace(/\r\n?/g,'\n').normalize('NFC').trim();
   const batch=fields.batch;
   const parsed=entry||batch?{text:raw}:root.SozReaderOCR.parsePage(raw,{title:titleText,reflow:false});
   const body=parsed.text,pageNumber=page.value.trim()||parsed.page||'';
   const all=libraryPages(),sameFolio=all.find(item=>item.id!==entry?.id&&readingSpelling(item.title)===readingSpelling(titleText)&&samePage(item.page,pageNumber)&&(pageNumber||item.text===body));
   const existing=entry?all.find(item=>item.id===entry.id)||entry:sameFolio;
   const chapter=readChapter(fields)||parsed.chapter||(!entry&&existing?.chapter);
   if (!label(titleText,140)||!titleText||!label(pageNumber,20)) {status.textContent='Enter a book title and optional page number.';return;}
   if (chapter&&(!label(chapter.number,16)||!chapter.number||!label(chapter.title,120))) {
    status.textContent='Enter the chapter number, or clear the heading fields.';chapterFields.open=true;return;
   }
   if (!body||body.length>maxPageLength) {status.textContent='Add text from one page to start reading.';text.focus();return;}
   if (batch?.saved.has(existing?.id)) {
    status.textContent='That page number was already saved in this batch. Check the number on this photo.';page.focus();return;
   }
   if (entry&&sameFolio&&pageNumber) {
    status.textContent='There is already a saved page with that number.';page.focus();return;
   }
   if (existing&&((!entry&&body!==existing.text)||(batch&&entry&&body!==existing.text))&&
     (approved?.id!==existing.id||approved.updated!==existing.updated)) {
    status.textContent=pageLabel(existing)+' already has saved text.';
    const confirm=button('Replace '+pageLabel(existing).toLocaleLowerCase('en'),'study-button',()=>save(existing));
    replace.replaceChildren(confirm,button('Keep saved text','study-button',()=>advance(existing,true)));
    replace.hidden=false;confirm.focus();return;
   }
   const id=existing?.id||root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
   const updated=Math.max(Date.now(),(existing?.updated??0)+1);
   const record={id,title:titleText,page:pageNumber,text:body,updated};
   if (readingSpelling(titleText)===readingSpelling(bookTitle)) record.edition=bookEdition;
   const source=text.value.replace(/\r\n?/g,'\n');
   // Trimming and NFC normalization can change offsets even when the user only edited a title.
   const normalized=source.normalize('NFC'), bodyAt=normalized.indexOf(body);
   if (bodyAt>=0&&fields.italics.length) {
    const ranges=[],mappedOffset=normalized===source?pos=>pos:pos=>source.slice(0,pos).normalize('NFC').length;
    for (const [a,b] of fields.italics) {
     const start=Math.max(0,mappedOffset(a)-bodyAt);
     const end=Math.min(body.length,mappedOffset(b)-bodyAt);
     if (start<end) ranges.push([start,end]);
    }
    if (ranges.length) record.italics=ranges;
   }
   if (fields.continuation) record.continuation=true;
   if (chapter) record.chapter=chapter;
   pages.set(id,record);storeShelf();
   advance(record);
  }
  toolbar.append(filePicker('Take photo',{camera:true},scan),filePicker(entry?'Choose photo':'Choose photos',{multiple:!entry},scan),cancel);
  const actions=node('div','reader-actions');actions.append(open,skip);
  panel.append(node('h2','',entry?'Edit page':'Add a page'),
   node('p','study-note','Choose one or more page photos, or paste text. Review each page before saving.'),
   field('Book title',title),toolbar,photoOptions,status,field('Page number (optional)',page),pageNote,chapterNote,chapterFields,
   reviewNote,rawScan,preview,field('Page text',text),format,proof,actions,replace);
  if (entry) panel.append(button('Back to page','study-text-link reader-back',()=>showPage(entry)));
  return panel;
 }
 function showPage(entry) {
  const poem=poems.get(entry.id);
  const all=poem?[poem]:libraryPages();
  entry=all.find(page=>page.id===entry.id)||entry;
  scanJob?.abort();scanJob=null;releasePhoto();fields=null;current=entry;
  readerMode(true);
  if(!poem)savePlace(entry.id);
  const volume=all.filter(page=>readingSpelling(page.title)===readingSpelling(entry.title)).sort((a,b)=>pageOrder.compare(a.page,b.page));
  openVolume=volume;
  let start=volume.findIndex(page=>page.id===entry.id), end=start;
  const pair=(a,b)=>a?.page && b?.page && /^\d+$/.test(a.page) && /^\d+$/.test(b.page) &&
   Number(a.page)%2===0 && Number(b.page)===Number(a.page)+1;
  if (wide?.matches) {
   if (pair(volume[start-1],entry)) start--;
   if (pair(volume[start],volume[start+1])) end=start+1;
  }
  const frame=node('section','reader-volume'), header=node('header','reader-volume-header'), scene=node('div','reader-book-scene');
  frame.style.setProperty('--reader-font-step',String(fontSize));
  header.id='reader-toolbar';header.hidden=true;
  showShelfBack(Boolean(poem));
  toolsButton.hidden=false;toolsButton.onclick=()=>setControls(header.hidden);
  function setControls(show) {
   header.hidden=!show;toolsButton.setAttribute('aria-expanded',String(show));
   readerMode(true,show);
  }
  setControls(false);
  const tools=node('div','reader-actions reader-volume-tools');
  function resizeText(delta) {
   fontSize=Math.max(-2,Math.min(3,fontSize+delta));
   frame.style.setProperty('--reader-font-step',String(fontSize));
   try { root.localStorage.setItem('soz-toxumasi:reader-font',String(fontSize));root.dispatchEvent?.(new Event('soz-private-field')); } catch {}
  }
  const smaller=button('A−','reader-tool',()=>resizeText(-1));smaller.setAttribute('aria-label','Smaller text');
  const larger=button('A+','reader-tool',()=>resizeText(1));larger.setAttribute('aria-label','Larger text');
  if(poem)tools.append(smaller,larger);
  else tools.append(button('Practice','reader-tool',()=>navigate('reading-practice')),smaller,larger,
   button('Edit','reader-tool',()=>{
   if (scroll) positions.set(entry.id,scroll.scrollTop);
   hideTools();readerMode(false);closeLookup();
   frame.replaceChildren(editor(entry));
  }));
  const navigation=node('nav','reader-pager');navigation.setAttribute('aria-label','Book pages');
  const jump=node('select','study-input reader-page-jump');jump.setAttribute('aria-label','Go to page');
  for (const page of volume) {
   const option=node('option','',pageLabel(page));option.value=page.id;option.selected=page.id===entry.id;jump.append(option);
  }
  jump.addEventListener('change',()=>{ if(jump.value)navigate('read/'+jump.value); });
  function turn(label,target) {
   const control=button(label,'study-button reader-turn',()=>{ if(target)navigate('read/'+target.id); });
   control.disabled=!target;return control;
  }
  navigation.append(turn('← Previous',volume[start-1]),jump,turn('Next →',volume[end+1]));
  if (book && entry.title===bookTitle) {
   tools.append(button('Book glossary','reader-tool',()=>navigate('read/glossary')),
    button('Cover','reader-tool',()=>navigate('read/cover')));
  }
  const finder=node('div','reader-find');finder.hidden=true;
  const search=node('input','study-input');search.type='search';search.placeholder='Find in book';
  search.setAttribute('aria-label','Find a word or phrase in this book');
  const hits=node('div','reader-find-hits'),summary=node('small','reader-find-summary');
  summary.setAttribute('role','status');
  const findButton=button('Find','reader-tool',()=>{
   finder.hidden=!finder.hidden;
   findButton.setAttribute('aria-expanded',String(!finder.hidden));
   if (!finder.hidden) search.focus();
  });
  findButton.setAttribute('aria-expanded','false');tools.append(findButton);
  function goToMatch(hit) {
   findTarget=hit;
   if (hit.id===entry.id) {closeLookup();showPage(entry);}
   else navigate('read/'+hit.id);
  }
  search.addEventListener('input',()=>{
   hits.replaceChildren();
   const matches=bookMatches(volume,search.value);
   summary.textContent=search.value.trim()?matches.length+(matches.length===1?' match':' matches'):'';
   let shown=0;
   function more() {
    const batch=matches.slice(shown,shown+16);
    for (const hit of batch) {
     const jump=button('','reader-find-hit',()=>goToMatch(hit));
     jump.append(node('b','',hit.page?'p. '+hit.page:'Page'),node('span','',hit.snippet));hits.append(jump);
    }
    shown+=batch.length;
    if (shown<matches.length) {
     const next=button('More matches','reader-tool',()=>{next.remove();more();});hits.append(next);
    }
   }
   more();
  });
  finder.append(search,summary,hits);
  header.append(tools);if(!poem)header.append(navigation);header.append(finder);
  if (end>start) scene.classList.add('reader-spread');
  const visible=volume.slice(start,end+1);
  for (const page of visible) scene.append(leaf(page,chapterFor(volume,page.title,page.page)?.chapter));
  if (shelfStatus) header.append(node('p','study-note',shelfStatus));
  const bottom=node('nav','reader-bottom');bottom.setAttribute('aria-label','Turn pages');
  if (volume[start-1]) bottom.append(turn('← Previous',volume[start-1]));
  if (volume[end+1]) bottom.append(turn('Next →',volume[end+1]));
  frame.append(header,scene,bottom);
  host.replaceChildren(frame);
  if (scroll) scroll.scrollTop=positions.get(entry.id)||0;
  if (findTarget?.id===entry.id) {
   const passage=scene.querySelectorAll('.reader-passage')[visible.findIndex(page=>page.id===entry.id)];
   mark(passage,findTarget.start,findTarget.end);
   const first=highlighted[0];first?.scrollIntoView?.({block:'center'});
   first?.focus?.({preventScroll:true});findTarget=null;
  }
 }
 function leaf(page,activeChapter) {
  const paper=node('article','reader-paper reader-leaf'), passage=node('div','reader-passage');
  paper.lang='az';paper.setAttribute('aria-label',page.page?'Page '+page.page:page.title);
  if(poems.has(page.id)){
   paper.classList.add('poem-leaf');
   const title=node('header','poem-heading');
   title.append(node('p','',page.author),node('h2','',page.title));
   if(page.note)title.append(node('small','',page.note));
   paper.append(title);
  }
  if (page.chapter) {
   const chapter=node('header','reader-chapter');
   if (page.chapter.title) chapter.append(node('span','reader-chapter-number',page.chapter.number));
   chapter.append(node('h3','',page.chapter.title||chapterLabel(page.chapter)));
   paper.append(chapter);
  }
  const appendStyled=styledAppender(document,page.italics);
  let offset=0, largeBreak=false;
  const matchName=page.title===bookTitle?names.match:null;
  for (const segment of page.text.split(/(\n{2,})/)) {
   if (!segment) continue;
   if (segment.startsWith('\n\n')) {
    passage.append(document.createTextNode(segment));largeBreak=segment.length>2;offset+=segment.length;continue;
   }
   const block=node('p','reader-paragraph');
   if (!offset&&page.continuation) block.classList.add('reader-continuation');
   if (largeBreak) block.classList.add('reader-paragraph-separated');
   let local=0;
   for (const part of wordsOnPage(segment,model,matchName,poems.has(page.id))) {
    if (typeof part==='string') {appendStyled(block,part,offset+local);local+=part.length;continue;}
    const word=node('span','reader-word');
    const absolute=offset+part.start;
    if(/\s/u.test(part.text)){
     word.dataset.compound='true';let cursor=absolute;
     for(const token of wordsOnPage(part.text,model,null,true)){
      if(typeof token==='string'){appendStyled(word,token,cursor);cursor+=token.length;continue;}
      const span=node('span','reader-token');span.dataset.start=absolute+token.start;span.dataset.end=absolute+token.end;
      appendStyled(span,token.text,absolute+token.start);word.append(span);cursor=absolute+token.end;
     }
    }else appendStyled(word,part.text,absolute);
    local=part.end;
    word.setAttribute('role','button');word.tabIndex=0;
    word.dataset.start=String(offset+part.start);word.dataset.end=String(offset+part.end);
    block.append(word);
   }
   passage.append(block);offset+=segment.length;
  }
  passages.set(passage,page);
  wireSelection(passage,page);
  paper.append(passage);
  if(poems.has(page.id)){
   if(page.original){
    const details=node('details','poem-original'),original=node('p','',page.original);
    original.lang=page.originalLang;original.dir=page.originalLang==='fa'?'rtl':'ltr';
    details.append(node('summary','',page.originalLang==='fa'?'Farsca əsli':'Anadolu türkcəsində əsli'),original);paper.append(details);
   }
   const foot=node('footer','poem-footer'),source=node('a','',page.credit);
   source.href=page.source;source.target='_blank';source.rel='noopener noreferrer';foot.append(source);
   if(page.credit==='Vikimənbə'){
    const license=node('a','','CC BY-SA');license.href='https://creativecommons.org/licenses/by-sa/4.0/';foot.append(license);
   }
   foot.append(button('Şeirlərə qayıt','reader-tool',()=>navigate('read/poetry')));paper.append(foot);
  }
  if (page.page) {
   const footer=node('footer','reader-folio',page.page);
   if (!page.chapter&&activeChapter) {
    const end=node('div','reader-leaf-end');end.append(node('div','reader-current-chapter',chapterLabel(activeChapter)),footer);paper.append(end);
   } else paper.append(footer);
  }
  return paper;
 }
 function position(word) {
  return {start:Number(word.dataset.start),end:Number(word.dataset.end),text:word.textContent};
 }
 function choose(page,passage,a,b,word=false) {
  const start=Math.min(a.start,b.start),end=Math.max(a.end,b.end),text=page.text.slice(start,end);
  if (!text.trim()) return;
  closeLookup();mark(passage,start,end);
  if (word||!/\s/u.test(text.trim())||page.title===bookTitle&&names.match(text)) lookup(page,{start,end,text});
  else translateSelection(page,start,end);
 }
 // Use printed-text offsets on both leaves so running headers, chapter titles
 // and folios never get into a translation when a selection crosses the gutter.
 function across(passage,a,lastPassage,b,finish){
  if(passage===lastPassage){
   if(finish)choose(passages.get(passage),passage,a,b);
   else mark(passage,Math.min(a.start,b.start),Math.max(a.end,b.end));
   return;
  }
  const leaves=[...host.querySelectorAll('.reader-passage')];
  let first=leaves.indexOf(passage),last=leaves.indexOf(lastPassage);
  if(first<0||last<0)return;
  if(first>last){[first,last]=[last,first];[a,b]=[b,a];}
  const ranges=leaves.slice(first,last+1).map((el,i,list)=>{
   const page=passages.get(el);
   return {el,page,start:i===0?a.start:0,end:i===list.length-1?b.end:page.text.length};
  });
  closeLookup();
  let text='',previous=null;
  for(const {el,page,start,end} of ranges){
   const words=inRange(el,start,end);
   for(const w of words)w.setAttribute('data-reader-active','');
   highlighted.push(...words);
   const join=pageBreakWord(previous,page),fragment=page.text.slice(start,end);
   if(join&&text.endsWith(previous.text.slice(join.start))&&end>=join.end)
    text=text.slice(0,-(previous.text.length-join.start))+join.word+fragment.slice(join.end);
   else text+=(previous?' ':'')+fragment;
   previous=page;
  }
  if(finish&&text.trim())translateSelection({...ranges[0].page,id:'reader-spread-selection',text},0,text.length);
 }
 function wireSelection(passage,page) {
  const wordAt=event=>event.target.closest?.('.reader-token,.reader-word');
  passage.addEventListener('click',event=>{
   const word=wordAt(event);
   if (!word || Date.now()<quietUntil || document.getSelection?.()?.toString().trim()) return;
   const point=position(word);
   choose(page,passage,point,point,true);
  });
  passage.addEventListener('keydown',event=>{
   const word=wordAt(event);
   if (!word || !['Enter',' '].includes(event.key)) return;
   event.preventDefault();
   const point=position(word);
   choose(page,passage,point,point,true);
   bubble?.focus({preventScroll:true});
  });
  passage.addEventListener('contextmenu',event=>{ if(touch?.held||Date.now()<quietUntil)event.preventDefault(); });
  passage.addEventListener('touchstart',event=>{
   const word=wordAt(event), finger=event.touches[0];
   if (!word || event.touches.length!==1) return;
   clearTimeout(touch?.timer);
   const start=position(word);
   const press={passage,start,end:start,x:finger.clientX,y:finger.clientY,held:false};
   press.timer=setTimeout(()=>{
    if (touch!==press) return;
    press.held=true;closeLookup();document.getSelection?.()?.removeAllRanges();mark(passage,start.start,start.end);
   },330);
   touch=press;
  },{passive:true});
  passage.addEventListener('touchmove',event=>{
   if (touch?.passage!==passage) return;
   if (event.touches.length!==1) { clearTimeout(touch.timer);touch=null;closeLookup();return; }
   const finger=event.touches[0];
   if (!touch.held) {
    if (Math.hypot(finger.clientX-touch.x,finger.clientY-touch.y)>10) {
     clearTimeout(touch.timer);touch=null;
    }
    return;
   }
   event.preventDefault();
   const word=document.elementFromPoint(finger.clientX,finger.clientY)?.closest('.reader-token,.reader-word');
   const leaf=word?.closest('.reader-passage');
   if (leaf&&passages.has(leaf)&&host.contains(leaf)) {touch.end=position(word);touch.lastPassage=leaf;}
   across(passage,touch.start,touch.lastPassage||passage,touch.end,false);
  },{passive:false});
  passage.addEventListener('touchend',event=>{
   if (touch?.passage!==passage) return;
   const press=touch;clearTimeout(press.timer);touch=null;
   if (!press.held) return;
   event.preventDefault();quietUntil=Date.now()+360;
   document.getSelection?.()?.removeAllRanges();
   across(passage,press.start,press.lastPassage||passage,press.end,true);
  },{passive:false});
  passage.addEventListener('touchcancel',()=>{
   if (touch?.passage!==passage) return;
   clearTimeout(touch.timer);touch=null;closeLookup();
  });
 }
 document.addEventListener('selectionchange',()=>{
  if (!current || fields || touch || Date.now()<quietUntil) return;
  clearTimeout(selectionTimer);
  selectionTimer=setTimeout(()=>{
   if (!current || fields || touch) return;
   const selected=document.getSelection?.();
   if (!selected?.rangeCount || selected.isCollapsed) return;
   const range=selected.getRangeAt(0), first=range.startContainer;
   const passage=(first.nodeType===1?first:first.parentElement)?.closest('.reader-passage');
   const stop=range.endContainer;
   const last=(stop.nodeType===1?stop:stop.parentElement)?.closest('.reader-passage');
   const page=passages.get(passage);
   if (!page||!passages.get(last)||!host.contains(passage)||!host.contains(last))return;
   const prefix=document.createRange();prefix.selectNodeContents(passage);
   prefix.setEnd(first,range.startOffset);const start=prefix.toString().length;
   prefix.selectNodeContents(last);prefix.setEnd(stop,range.endOffset);
   const end=Math.min(prefix.toString().length,passages.get(last).text.length);
   if (passage===last&&!page.text.slice(start,end).trim())return;
   across(passage,{start,end:start},last,{start:end,end},true);
  },170);
 });
 document.addEventListener('keydown',event=>{
  if (event.key!=='Escape'||!current) return;
  if (bubble) closeLookup();
  else if (document.documentElement.classList.contains('book-controls-open')) toolsButton.click();
 });
 host.addEventListener('click',event=>{
  if (bubble&&!bubble.contains(event.target)&&!event.target.closest?.('.reader-word')&&!document.getSelection?.()?.toString().trim()) closeLookup();
 });
 function makeBubble(label,title,lang) {
  const box=node('aside','reader-lookup');bubble=box;box.tabIndex=-1;
  box.setAttribute('role','dialog');box.setAttribute('aria-label',label);
  const head=node('header','reader-lookup-header'), heading=node('h2','',title);
  heading.lang=lang;
  const close=button('×','reader-close',()=>{
   const word=highlighted[0];document.getSelection?.()?.removeAllRanges();closeLookup();word?.focus({preventScroll:true});
  });
  close.setAttribute('aria-label','Close');
  const result=node('div','reader-result');result.setAttribute('aria-live','polite');
  head.append(heading,close);box.append(head,result);host.append(box);
  return {box,result};
 }
 function keepSelectionVisible() {
  const selected=highlighted.at(-1)?.getBoundingClientRect(), panel=bubble?.getBoundingClientRect();
  if (selected?.height&&panel?.height&&selected.bottom>panel.top-14&&selected.top<root.innerHeight&&scroll) {
   scroll.scrollTop+=selected.bottom-panel.top+14;
  }
 }
 function tryConstruction(spelling) {
  const match=spelling.match(/^([^ ]+m[aə][ğy][aə]) (çalış[^ ]+)$/u);
  if (!match) return null;
  const rows=root.ConjugationEngine.rows;
  const action=analyze(match[1]).find(form=>form.kind==='verb'&&!form.loose&&rows[form.grammar.tense].id==='inf_dative');
  const attempt=analyze(match[2]).find(form=>form.kind==='verb'&&!form.loose&&form.word==='çalışmaq');
  if (!action||!attempt) return null;
  const {tense,person,negative}=attempt.grammar,dative=action.english;
  if (!dative?.match(/^to /i)) return null;
  const english=root.ConjugationEnglish.describe({base:'try'},rows[tense].id,person,negative).text+' '+dative.replace(/^To /,'to ');
  return {english,note:'-mağa / -məyə çalışmaq means “to try to do something.”'};
 }
 function renderInflection(form,gloss) {
  const {tense,person,negative}=form.grammar;
  const row=root.ConjugationEngine.rows[tense];
  const rendered=root.ConjugationEnglish.describe({gloss},row.id,person,negative);
  return rendered.pattern?null:rendered.text.replace(/^He \/ she \/ it /u,'');
 }
 function originPhrase(spelling) {
  const [source,surface,extra]=spelling.split(' ');
  if (!surface?.startsWith('götürül')||extra) return null;
  const origins={
   sözdən:'a word',sözündən:'the word',ifadədən:'an expression',ifadəsindən:'the expression',
   addan:'a name',adından:'the name',kökündən:'the root',dildən:'a language',dilindən:'the language',
   əsərindən:'the work',mənbədən:'the source',mənbəyindən:'the source'
  };
  if (!Object.hasOwn(origins,source)) return null;
  const form=analyze(surface).find(item=>item.kind==='verb'&&!item.loose&&item.word==='götürülmək');
  if (!form) return null;
  const taken=['əsərindən','mənbədən','mənbəyindən'].includes(source)?'taken':'derived';
  const origin=taken+' from '+origins[source];
  const text=/^götürül(?:müşdür|üb)$/u.test(surface)?'is '+origin:renderInflection(form,'to be '+origin);
  if (!text) return null;
  return {english:text,headword:'sözündən götürülmək'};
 }
 function phraseVerbForms(spelling,atClauseEnd) {
  const forms=analyze(spelling).filter(item=>item.kind==='verb'&&!item.loose&&item.node);
  if (!atClauseEnd) return forms;
  const finite=item=>['tense','mood'].includes(root.ConjugationEngine.rows[item.grammar.tense]?.group);
  return forms.sort((a,b)=>Number(finite(b))-Number(finite(a)));
 }
 async function dictionaryPhrase(query,inBook,atClauseEnd) {
  const place=inBook&&names.placePhrase(query);
  if (place) return place;
  const spelling=readingSpelling(query);
  if (!spelling.includes(' ')) return null;
  const origin=originPhrase(spelling);
  if (origin) return origin;
  let entry=model.resolveWord(spelling),form=null;
  if (entry?.w.split(' ').length!==spelling.split(' ').length) entry=null;
  if (!entry) {
   const construction=tryConstruction(spelling);
   if (construction) return construction;
   form=phraseVerbForms(spelling,atClauseEnd).find(item=>item.word.includes(' '));
   entry=form?.node;
  }
  if (!entry) {
   const last=spelling.lastIndexOf(' ');
   for (const item of phraseVerbForms(spelling.slice(last+1),atClauseEnd)) {
    const candidate=model.byWord.get(spelling.slice(0,last+1)+item.word);
    if (candidate) {entry=candidate;form=item;break;}
   }
  }
  if (!entry) return null;
  try {
   await model.ensurePrimary(entry);
   const english=form&&(renderInflection(form,entry.en)||form.english)||entry.en;
   return english?{english,headword:entry.w}:null;
  } catch { return null; }
 }
 function kainatLink(word,page,label='Kainat') {
  const link=node('a','reader-tool',label);link.href='#w='+encodeURIComponent(word);
  link.addEventListener('click',event=>{
   if (event.metaKey||event.ctrlKey||event.shiftKey||event.altKey) return;
   event.preventDefault();if(scroll)positions.set(page.id,scroll.scrollTop);
   openWord(word,page.id);
  });
  return link;
 }
 function translateSelection(page,start,end) {
  const selected=page.text.slice(start,end).trim(),inBook=page.title===bookTitle;
  const verse=poems.get(page.id)?.phrases?.[readingSpelling(selected).replace(/[.,!?]+$/u,'')];
  if(verse){
   const {result}=makeBubble('Verse translation',selected,'az');
   result.append(node('p','reader-english',verse));keepSelectionVisible();return;
  }
  const atClauseEnd=/^[.!?;…»”]|^$/u.test(page.text.slice(end).trimStart())||/[.!?;…]$/u.test(selected);
  const {box,result}=makeBubble('Selected text translation',selected,'az');
  result.append(node('p','reader-status','Looking up selection…'));
  const active=()=>bubble===box;
  const progress=message=>{if(active())result.textContent=message;};
  function run(){
   progress('Looking up selection…');
   root.SozReaderStudy.translate(page,start,end,{dictionary:query=>dictionaryPhrase(query,inBook,atClauseEnd),progress,active}).then(output=>{
   if (bubble!==box) return;
   const parts=[];
   if (output?.english) {
    const gloss=node('p','reader-english',output.english);gloss.lang='en';parts.push(gloss);
    if (output.note) parts.push(node('small','reader-selection-note',output.note));
    if (output.headword&&model.byWord.has(output.headword)) {
     parts.push(kainatLink(output.headword,page,'Kainat · '+output.headword));
    } else if (output.headword) parts.push(node('small','reader-selection-note','Dictionary form · '+output.headword));
    if (output.machine) parts.push(node('small','reader-selection-note','On-device translation'));
   } else {
    parts.push(node('p','study-note',output?.error||'A translation is unavailable for this selection.'),button('Retry translation','reader-tool',run));
    if (output?.part) {
     const match=node('p','reader-selection-part'),label=node('strong','',output.part.text);label.lang='az';
     match.append(label,document.createTextNode(' · '+output.part.english));parts.push(match);
     if (output.part.headword&&model.byWord.has(output.part.headword)) {
      parts.push(kainatLink(output.part.headword,page,'Kainat · '+output.part.headword));
     }
    }
   }
   if (output?.sentence) {
    const more=node('details','reader-lookup-more reader-sentence-context');
    const source=node('p','reader-az',output.sentence.text);source.lang='az';
    const english=node('p','reader-english',output.sentence.english);english.lang='en';
    more.append(node('summary','','Show sentence translation'),source,english);parts.push(more);
   }
   result.replaceChildren(...parts);keepSelectionVisible();
  },()=>{
   if (active()) result.replaceChildren(node('p','study-note','The translation could not load.'),button('Retry translation','reader-tool',run));
   });
  }
  run();
 }
 function showName(form,surface) {
  const {entry,english,note}=form;
  const {result}=makeBubble('Book name',entry.word,'az');
  result.append(node('p','reader-name-kind study-note',entry.kind));
  if (surface!==entry.word||english!==entry.word) {
   const wording=node('p','reader-english');
   if (surface!==entry.word) {
    const written=node('span','',surface);written.lang='az';
    wording.append(written,document.createTextNode(' → '));
   }
   wording.append(document.createTextNode(english));result.append(wording);
  }
  if (note) result.append(node('p','study-note',note));
  result.append(node('p','reader-name-description',entry.description));
  const printed=lexicon.get(entry.word);
  if (printed) {
   const az=node('p','reader-az',printed.az);az.lang='az';result.append(az);
  }
  result.append(button('Names and places','reader-tool',()=>navigate('read/names')));
  keepSelectionVisible();
 }
 function lookup(page,part) {
  const index=openVolume.findIndex(record=>record.id===page.id);
  const before=pageBreakWord(openVolume[index-1],page),after=pageBreakWord(page,openVolume[index+1]);
  if (before && part.start===0 && part.end===before.end) part={...part,text:before.word};
  if (after && part.start===after.start && part.end===page.text.length-1) part={...part,text:after.word};
  const numeral=part.text.match(/^(\d+)(?:[-‐‑](cı|ci|cu|cü))?$/u);
  if (numeral) {
   const digits=numeral[1],lastTwo=Number(digits.slice(-2));
   const suffix=lastTwo>=11&&lastTwo<=13?'th':({1:'st',2:'nd',3:'rd'}[digits.slice(-1)]||'th');
   const {result}=makeBubble('Number',part.text,'az');
   result.append(node('p','reader-english',digits+(numeral[2]?suffix:'')));
   if (numeral[2]) result.append(node('p','study-note','Ordinal number'));
   return;
  }
  const quote=excerpt(page.text,part.start,part.end);
  if (page.title===bookTitle) {
   const name=names.match(part.text);
   if (name) {showName(name,part.text);return;}
   let term=lexicon.get(part.text)||lexicon.get(readingSpelling(part.text));
   if (!term&&page.page==='158'&&part.text==='kölgə'&&/sonuncu\s+$/u.test(page.text.slice(0,part.start))) term=lexicon.get('Kölgə');
   if (term) {
    const {result}=makeBubble('Book glossary entry',term.word,'az');
    const az=node('p','reader-az',term.az);az.lang='az';
    result.append(node('p','reader-english',term.en),az,
     button('Book glossary','reader-tool',()=>navigate('read/glossary')));
    keepSelectionVisible();return;
   }
  }
  const {box,result}=makeBubble('Reading dictionary',part.text,'az');
  const details=node('details','reader-lookup-more'), more=node('summary','','More');
  const extra=node('div','reader-lookup-extra');
  const form=node('form','reader-actions reader-search'), input=node('input','study-input');
  input.type='search';input.required=true;input.setAttribute('aria-label','Find a different headword');input.placeholder='Find another headword';
  const submit=node('button','study-button','Look up');submit.type='submit';form.append(input,submit);
  form.addEventListener('submit',event=>{event.preventDefault();find(input.value,true);});
  details.append(more,extra,form);box.append(details);
  function translateWord(target,text){
   const active=()=>bubble===box&&box.contains(target);
   const run=async()=>{
    target.textContent='Looking up word…';
    try {
     const output=await root.SozReaderStudy.translate({id:'reader-word',text},0,text.length,{
      active,progress:message=>{if(active())target.textContent=message;}
     });
     if(!active())return;
     if(!output?.english)throw Error(output?.error||'A translation is unavailable for this selection.');
     const english=node('p','reader-english',output.english);english.lang='en';
     target.replaceChildren(english,node('small','reader-selection-note','On-device translation'));
    } catch(error){
     if(active())target.replaceChildren(node('p','study-note',error.message),button('Retry translation','reader-tool',run));
    }
   };
   run();
  }
  function selectWord(candidate) {
   const word=candidate.node;
   const body=node('div','reader-result-entry'), definitions=node('div','reader-definitions');
   if (readingSpelling(part.text)!==word.w) {
    const lemma=node('h3','reader-lemma',word.w);lemma.lang='az';body.append(lemma);
   }
   body.append(definitions);
   const actions=node('div','reader-actions reader-quick-actions'), status=node('p','reader-status');status.setAttribute('role','status');
   const keep=button('Save to my words','reader-tool',()=>save(null));
   const see=kainatLink(word.w,page);
   actions.append(keep,see);body.append(actions,status);result.replaceChildren(body);
   function save(level) {
    study.setReading(word.w,{title:page.title,page:page.page,pageId:page.id,excerpt:quote});
    if (level!==null) study.rateWord(word.w,level);
    onChange();status.textContent=word.w+' saved'+(level===null?'.':' · '+levels[level]);
   }
   const ratings=node('div','vocab-ratings reader-ratings');
   for (const [level,label] of levels.entries()) {
    const control=button(label,'vocab-rate',()=>save(level));control.dataset.rating=String(level);ratings.append(control);
   }
   extra.replaceChildren(ratings);
   if (candidate.parts?.length) extra.prepend(node('p','study-note',candidate.parts.map(p=>p.az).join(' · ')));
   function paint() {
    if (!result.contains(body)) return;
    definitions.replaceChildren();
    const context=candidate.context;
    if (context?.en||candidate.english&&!candidate.loose||word.en) { const meaning=node('p','reader-english',context?.en||(!candidate.loose&&candidate.english)||word.en);meaning.lang='en';definitions.append(meaning); }
    if (context ? context.az : word.az) { const meaning=node('p','reader-az',context?.az||word.az);meaning.lang='az';definitions.append(meaning); }
    if (!context?.en&&!word.en&&(!candidate.english||candidate.loose)) {
     const slot=node('div','reader-word-translation');definitions.prepend(slot);translateWord(slot,part.text);
    }
    keepSelectionVisible();
   }
   if (candidate.context||model.primaryReady(word)) paint();
   else {
    definitions.textContent='Loading definition…';
    Promise.resolve(model.ensurePrimary(word)).then(paint,()=>{ if (result.contains(body)) definitions.textContent='The definition could not load.'; });
   }
  }
  function find(query, allowSearch) {
   if (allowSearch) box.setAttribute('aria-label','Reading dictionary');
   const spelling=readingSpelling(query), exact=model.resolveWord(spelling);
   if(poems.has(page.id)&&!allowSearch){
    const term=poeticForms.get(spelling), gloss=page.glosses?.[spelling];
    const word=term&&model.byWord.get(term.word);
    if(word){selectWord({node:word,context:{az:term.az,en:gloss||term.en}});return;}
    if(gloss){
     const base=model.byWord.get(window.SozPoemIndex?.[page.id]?.[spelling]);
     if(base)selectWord({node:base,context:{en:gloss}});
     else {result.replaceChildren(node('p','reader-english',gloss));keepSelectionVisible();}
     return;
    }
   }
   if (exact) {
    const inflected=exact.w.toLocaleLowerCase('az')!==spelling&&analyze(spelling).find(x=>x.node===exact&&!x.loose);
    selectWord(inflected||{node:exact});return;
   }
   const variants=analyze(spelling).filter((item,index,items)=>item.node&&items.findIndex(x=>x.node===item.node)===index);
   const candidates=variants.length?variants:allowSearch?model.search(spelling,5).map(node=>({node})):[];
   if (!candidates.length) {
    if (!allowSearch&&page.title===bookTitle) {
     const next=page.text.slice(part.end).match(/^[ \t]+([\p{L}\p{M}]+)/u);
     const place=next&&names.placePhrase(part.text+' '+next[1]);
     if (place||names.possible(part.text,page.text,part.start)) {
      box.setAttribute('aria-label',place?'Place in the passage':'Possible name');
      const context=node('p','reader-az',quote);context.lang='az';
      result.replaceChildren(node('p',place?'reader-english':'study-note',place?.english??'Possible name in this passage'),context);
      if(!place){const slot=node('div','reader-word-translation');result.prepend(slot);translateWord(slot,part.text);}
      keepSelectionVisible();return;
     }
    }
    translateWord(result,allowSearch?query:part.text);
    return;
   }
   selectWord(candidates[0]);
   if (candidates.length>1) {
    const choices=node('div','reader-actions');
    for (const candidate of candidates) choices.append(button(candidate.node.w,'reader-tool',()=>selectWord(candidate)));
    extra.prepend(node('p','study-note','Other possible headwords'),choices);
   }
  }
  find(part.text,false);
 }
 async function openPractice() {
  const entries=libraryPages(),entry=resumeReading(bookPagesIn(entries))||resumeReading(entries);
  const panel=node('section','reader-practice study-section'),back=button('Back to Daily Study','study-text-link',()=>navigate('grammar'));
  const book=button('Open reading desk','study-button',()=>navigate('read'));
  host.replaceChildren(panel);
  panel.append(back,node('p','reader-status','Finding excerpts…'));
  const volume=entries.filter(page=>page.title===entry?.title).sort((a,b)=>pageOrder.compare(a.page,b.page));
  const tasks=await root.SozReaderStudy.exercises(volume,study.day());
  if (!host.contains(panel)) return;
  if (!tasks.length) {
   panel.replaceChildren(back,node('h2','','Practice with your book'),
    node('p','',volume.length?'Reviewed practice is unavailable for this book.':'Open your saved copy of Qaranlıq günəş to practice with its excerpts.'),book);
   return;
  }
  let i=0;
  function drill(focus=false) {
   if (i===tasks.length) {
    const complete=node('h2','','Reading practice complete');complete.tabIndex=-1;
    panel.replaceChildren(complete,node('p','','You compared '+tasks.length+' translations.'),back,
     button('Return to the book','study-button',()=>navigate('read/'+entry.id)));
    complete.focus();return;
   }
   const task=tasks[i],label=node('p','reader-practice-location',
    task.page.title+' · '+pageLabel(task.page)+' · '+(i+1)+' / '+tasks.length);
   const prompt=node('h2','','Translate the '+task.kind);prompt.tabIndex=-1;
   const source=node('blockquote','reader-practice-passage');source.lang='az';
   if (task.context) source.append(document.createTextNode(task.context.before),node('mark','',task.text),document.createTextNode(task.context.after));
   else source.textContent=task.text;
   const form=node('form','reader-practice-form'),input=node('textarea','study-input');
   input.lang='en';input.rows=3;input.maxLength=2500;input.required=true;
   const compare=button('Check my translation','study-cta');compare.type='submit';compare.disabled=true;
   const result=node('section','reader-practice-result');result.hidden=true;result.setAttribute('aria-live','polite');
   const next=button(i+1===tasks.length?'Finish practice':'Next excerpt','study-button',()=>{i++;drill(true);});
   input.addEventListener('input',()=>{compare.disabled=!input.value.trim();});
   form.addEventListener('submit',event=>{
    event.preventDefault();if (!input.value.trim()||!result.hidden) return;
    const heading=node('h3','','English reference');heading.tabIndex=-1;
    const answer=node('p','reader-english',task.english);answer.lang='en';
    const notes=node('ul','reader-practice-notes');
    const labels={matched:'Wording found',reversed:'Meaning reversed',check:'Check this detail'};
    for (const {note,state} of root.SozReaderStudy.compare(input.value,task.checks)) {
     const row=node('li','');
     row.append(node('strong','reader-feedback-tag',labels[state]),document.createTextNode(' '+note));
     row.dataset.feedback=state;notes.append(row);
    }
    result.append(heading,answer);
    if (task.note) result.append(node('p','study-note',task.note));
    result.append(node('h3','','Compare with your version'),notes,
     node('p','study-note','Other phrasings may be valid. Compare the meaning, tense, and tone with the reference.'),next);
    result.hidden=false;input.readOnly=true;compare.hidden=true;heading.focus();result.scrollIntoView?.({block:'nearest'});
   });
   form.append(field('Your English translation',input),compare);
   panel.replaceChildren(back,prompt,label,source,form,result);
   if (focus) {if (scroll) scroll.scrollTop=0;prompt.focus({preventScroll:true});}
  }
  drill();
 }
 function poetryShelf(withHeading=true){
  const section=node('section','poetry-shelf'),grid=node('div','poetry-grid');
  if(withHeading)section.append(node('h2','','Şeirlər'));
  const label=node('label','poetry-filter','Şeir seç'),filter=node('select','');
  const all=node('option','','Bütün şeirlər');all.value='';filter.append(all);
  label.append(filter);section.append(label);
  for(const poem of poems.values()){
   const option=node('option','',poem.title+' · '+poem.author);option.value=poem.id;filter.append(option);
   const card=node('a','poetry-card'),route='read/'+poem.id;
   card.href='#study/'+route;card.lang='az';card.dataset.poem=poem.id;
   card.append(node('strong','',poem.title),node('small','',poem.author));
   card.addEventListener('click',event=>{
    if(event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    event.preventDefault();navigate(route);
   });
   grid.append(card);
  }
  filter.addEventListener('change',()=>{
   for(const card of grid.children)card.hidden=Boolean(filter.value&&card.dataset.poem!==filter.value);
  });
  section.append(grid);return section;
 }
 function openDesk(id) {
  close();const entries=libraryPages();
  if(id==='poetry'){showShelfBack();host.replaceChildren(poetryShelf(false));return 'Şeirlər';}
  if(poems.has(id)){const poem=poems.get(id);showPage(poem);return poem.title;}
  const resolved=currentId(id);
  const entry = id && entries.find(page=>page.id===resolved);
  if (entry) { showPage(entry);return entry.title; }
  if (book&&(id==='glossary'||id==='names')) { showShelfBack();showGlossary(entries,id==='names');return id==='names'?'Adlar və yerlər':'Kitabın sözlüyü'; }
  if (book&&id==='cover'&&bookPagesIn(entries).length) { showCover(entries);return bookTitle; }
  const frame = node('div','reader-layout reader-start'), create = editor(null,id?'This page is available after restoring its reading shelf.':'');
  const sidebar=node('div','reader-sidebar');
  sidebar.append(bibliographicCard(entries),poetryShelf());const saved=shelf(entries);if(saved)sidebar.append(saved);
  sidebar.append(importCard());frame.append(sidebar,create);host.replaceChildren(frame);return 'Kitabım';
 }
 wide?.addEventListener?.('change',()=>{
  if (!current||fields) return;
  if(scroll)positions.set(current.id,scroll.scrollTop);
  closeLookup();showPage(current);
 });
 return {open:openDesk,openPractice,close,exportPages:savedPages,exportPlace:bookmark,restore,readingShortcut};
}

root.SozStudyReader = {mount,storedPages,validatePages,validatePlace,wordsOnPage,bookMatches,pageBreakWord,proofreadMatch,openPrivateLink,chapterFor,inferredFolio};
})(typeof window !== 'undefined' ? window : globalThis);
