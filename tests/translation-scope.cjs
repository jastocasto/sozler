'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {modality}=await import('../dist/translator/modality.js');
 const {objectClause}=await import('../dist/translator/object-clauses.js');
 const {indirect}=await import('../dist/translator/indirect.js');
 const engine=await import('../dist/translator/engine.js');
 const rules=await import('../dist/translator/rule-engine.js');
 const pairs=[
  ['Sən sabah məşqə gəlməyə bilərsən.', 'You might not come to practice tomorrow.'],
  ['Mən sabah işə gedə bilməyəcəyəm.', "I won't be able to go to work tomorrow."],
  ['Həkim sabah gələ bilməz.', "The doctor can't come tomorrow."],
  ['Həkim sabah gəlməyə bilər.', 'The doctor might not come tomorrow.'],
  ['Həkim sabah gəlməməlidir.', 'The doctor must not come tomorrow.'],
  ['Sənəd bu gün göndərilməməlidir.', 'The document must not be sent today.'],
  ['Sənəd bu gün göndərilməlidir.', 'The document must be sent today.'],
  ['Sənəd bu gün göndərilməyə bilər.', 'The document might not be sent today.'],
  ['Sənəd bu gün göndərilə bilməz.', "The document can't be sent today."],
  ['Görüş ləğv olunmaya bilər.', 'The meeting might not be canceled.'],
  ['Məktəb sabah bağlı olmaya bilər.', 'The school might not be closed tomorrow.'],
  ['Biletlər əvvəlcədən alınmalıdır.', 'The tickets must be bought in advance.']
 ];
 for(const [az,en] of pairs){
  assert.equal(modality(az.slice(0,-1),'az','.')?.en,en,az);
  assert.equal(modality(en.slice(0,-1),'en','.')?.az,az,en);
 }
 const persons=[
  ['Mən','I','bilərəm','bilmərəm','getməməliyəm','deyiləm'],
  ['Sən','You','bilərsən','bilməzsən','getməməlisən','deyilsən'],
  ['Həkim','The doctor','bilər','bilməz','getməməlidir','deyil'],
  ['Biz','We','bilərik','bilmərik','getməməliyik','deyilik'],
  ['Siz','You','bilərsiniz','bilməzsiniz','getməməlisiniz','deyilsiniz'],
  ['Onlar','They','bilərlər','bilməzlər','getməməlidirlər','deyillər']
 ];
 for(const [az,en,maybe,cant,prohibited,free] of persons){
  const test=(form,modal)=>assert.equal(modality(az+' işə '+form,'az','.')?.en,
   en+' '+modal+' go to work.',form);
  test('getməyə '+maybe,'might not');
  test('gedə '+cant,"can't");
  test(prohibited,'must not');
  test('getməli '+free,az==='Həkim'?"doesn't have to":"don't have to");
 }
 for(const [lang,input,expected] of [
  ...pairs.flatMap(([az,en])=>[['az',az,en],['en',en,az]]),
  ['az','Həkimin sabah gəlməsinə ehtiyac yoxdur.',"The doctor doesn't need to come tomorrow."],
  ['az','Sənədi bu gün göndərməyə ehtiyac yoxdur.',"There's no need to send the document today."],
  ['en',"The doctor doesn't need to come tomorrow.",'Həkim sabah gəlməli deyil.'],
  ['az','Bu gün gələ bilməyəcəyəm, amma sabah boş ola bilərəm.',"I won't be able to come today, but I might be free tomorrow."],
  ['en','My friend might be free tomorrow.','Dostum sabah boş ola bilər.'],
  ['az','Həkim bu gün boş olmaya bilər.','The doctor might not be free today.'],
  ['az','Məncə, bu işi yenidən görməyə ehtiyac yoxdur.',"I don't think there's any need to do this work again."],
  ['en',"I don't think we need to do this work again.",'Məncə, bizim bu işi yenə görməyimizə ehtiyac yoxdur.'],
  ['az','Mənə göndərdiyin sənədi yenidən göndərə bilərsən? Açılmır.',"Could you resend the document you sent me? It won't open."],
  ['en',"Could you resend the document you sent me? It won't open.",'Mənə göndərdiyin sənədi yenidən göndərə bilərsən? Açılmır.'],
  ['az','Mənə göndərdiyiniz faylı təkrar göndərə bilərsinizmi?', 'Could you resend the file you sent me?'],
  ['en','The files won’t load.', 'Fayllar yüklənmir.'],
  ['az','Sənədlər yüklənmir.',"The documents won't load."],
  ['az','Mən gəlməyə bilərəm, amma oyun ləğv olunmaya bilər.', 'I might not come, but the game might not be canceled.'],
  ['az','Mənim dünən aldığım kitabı sən oxudun?', 'Did you read the book I bought yesterday?'],
  ['az','Dünən mənə göndərdiyin sənədi tapa bilmirəm.',"I can't find the document you sent me yesterday."],
  ['az','Dostumun göndərdiyi şəkli gördün?', 'Did you see the photo my friend sent?'],
  ['az','Göndərdiyim faylı aça bilmədin?', "Couldn't you open the file I sent?"],
  ['az','Ayselin mənə verdiyi kitabı Murada qaytardım.','I returned the book Aysel gave me to Murad.'],
  ['en','I returned the book Aysel gave me to Murad.','Mən Ayselin mənə verdiyi kitabı Murada qaytardım.'],
  ['en',"I couldn't open the file you sent me.",'Mən sənin mənə göndərdiyin faylı aça bilmədim.'],
  ['az','Menim ne dediyimi basha dushdun?', 'Did you understand what I said?'],
  ['az','Məşqçinin dediyini başa düşmədik.', "We didn't understand what the coach said."],
  ['az','Sənin mənə nə dediyini başa düşmədim.',"I didn't understand what you told me."],
  ['en','I didn’t understand what the teacher said.','Müəllimin nə dediyini başa düşmədim.'],
  ['en','Did you understand who the coach invited?','Məşqçinin kimi dəvət etdiyini başa düşdünmü?']
 ]){
  for(const api of [engine,rules]){
   const result=await api.translateDetailed(input,lang);
   assert.equal(result.text,expected,input);
   assert.equal(result.complete,true,input);
  }
 }
 for(const s of ["The driver might not have left","They may not enter","He must be joking",
  "We can't go if it rains","She might not need to come","The school must not close early",
  "The tickets might be free tomorrow", "The school won't open", "I don't think we must go"])
  assert.equal(modality(s,'en','.'),undefined,s);
 for(const s of ['Biz evə gedə bilməyəcəksən','Qapı mənə açıla bilər','O, mənim səhv etdiyimi bilir',
  'Qutu sabah boş ola bilər','Sabah yol açılmır','Qapı açılmır'])
  assert.equal(modality(s,'az','.'),undefined,s);
 for(const s of ['I returned the book she sent to him','She read the letter I wrote yesterday',
  "I couldn't open the box you found","You didn't see the photo he said I sent him"])
  assert.equal(objectClause(s,'en','.'),undefined,s);
 for(const s of ['Sənin dünən aldığım kitabı açdım','Onun yazdığı çox maraqlı məktubu oxudum',
  'Mən aldığın bileti qaytardın','Leylanın mənə verdiyi kitabı Murada qaytardım'])
  assert.equal(objectClause(s,'az','.'),undefined,s);
 for(const s of ['Sənin nə dediyini düşdüm.', 'Dediyini başa düşmədim.', 'Sənin hara getdiyini başa düşdüm.'])
  assert.equal(indirect(s,'az'),undefined,s);
 console.log('Modal scope, passive predicates, shared objects, participant roles and embedded questions passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
