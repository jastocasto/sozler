'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,spelling}=await import('../dist/translator/engine.js');
 const {everyday,readMessage}=await import('../dist/translator/everyday.js');
 const passage=readMessage('Baglanti kesildi.  Yeniden cehd edin.','az');
 assert.equal(passage.en,'The connection dropped.  Please try again.');
 assert.deepEqual(passage.sentences.map(r=>r.word),['bağlantı','yenidən cəhd etmək']);
 assert.equal(await spelling('Sesim gelir?\nHesabdan chix.', 'az'),'Səsim gəlir?\nHesabdan çıx.');
 assert.equal(readMessage('Səsim gəlir? Bu nümunəni saxla. Yenidən cəhd et.','az'),undefined);
 assert.equal(readMessage('Can you hear me?  Please try again.','en').az,'Səsim gəlir?  Zəhmət olmasa, yenidən cəhd edin.');
 const cases=[
  ['Sesim gelir?', 'Can you hear me?'],
  ['Sesimiz gelir?', 'Can you hear us?'],
  ['Alo, sesiniz gelmir.', 'Hello, I can’t hear you.'],
  ['Sənin səsin kəsilir.', 'You’re breaking up.'],
  ['Səsin kəsildi.', 'You cut out.'],
  ['Sesi kes!', 'Mute the sound!'],
  ['Səsini kəs!', 'Shut up!'],
  ['Videonun səsini kəs!', 'Mute the video!'],
  ['Səsi qaldırma.', 'Don’t turn up the sound.'],
  ['Səsini qaldırma.', 'Don’t raise your voice.'],
  ['Xahis edirem, sesi azaldin.', 'Please turn down the volume.'],
  ['Səsi yoxla.', 'Check the sound.'],
  ['Mən musiqinin səsini azaltdım.', 'I turned down the music.'],
  ['Səsi bir az azalda bilərsiniz?', 'Can you turn down the volume a little?'],
  ['Sənədi gözdən keçirə bilərsən?', 'Can you review the document?'],
  ['Siz də bizə qoşula bilərsiniz?', 'Can you join us too?'],
  ['Mən sənə zəng edə bilmirəm.', 'I can’t call you.'],
  ['Dünən faylı yükləyə bilmədim.', 'I couldn’t download the file yesterday.'],
  ['Hesabıma daxil ola bilmədim.', 'I couldn’t log in to my account.'],
  ['Dünən hesabdan çıxdım.', 'I logged out yesterday.'],
  ['Oturumdan çıx.', 'Log out.'],
  ['Hesab neçədir?', 'What’s the score?'],
  ['Hesabı gətirin.', 'Please bring the bill.'],
  ['Görüşə qoşula bilməyəcəyəm.', 'I won’t be able to join the meeting.'],
  ['Webekeye qowula bilmedim.', 'I couldn’t connect to the network.'],
  ['Bu dəfə alınmadı.', 'It didn’t work out this time.'],
  ['Sözümdən alındı.', 'They took offence at what I said.'],
  ['Bağlantı uğursuz oldu. Yenidən cəhd edin.', 'The connection failed. Please try again.'],
  ['Sesim gelir?\nBeli. Sesin kesilir.', 'Can you hear me?\nYes. You’re breaking up.']
 ];
 const reverse=[
  ['Can you hear me now?', 'İndi səsim gəlir?'],
  ['I can’t hear you.', 'Səsin gəlmir.'],
  ["You're breaking up.", 'Səsin kəsilir.'],
  ['Could you please turn the sound down?', 'Səsi azalda bilərsiniz?'],
  ['Please mute the microphone.', 'Zəhmət olmasa, mikrofonun səsini kəsin.'],
  ['Please don’t log out.', 'Zəhmət olmasa, hesabdan çıxmayın.'],
  ['Can you call me?', 'Mənə zəng edə bilərsən?'],
  ['Could you send my regards to the teacher?', 'Müəllimə salamımı göndərə bilərsiniz?'],
  ['Did you sign in?', 'Sən hesaba daxil oldun?'],
  ['I signed out.', 'Mən hesabdan çıxdım.'],
  ['I can’t log in.', 'Mən hesaba daxil ola bilmirəm.'],
  ['We couldn’t connect to the internet.', 'Biz internetə qoşula bilmədik.'],
  ['I won’t be able to join the meeting.', 'Mən görüşə qoşula bilməyəcəyəm.'],
  ['This time it didn’t work out.', 'Bu dəfə alınmadı.'],
  ['The connection failed.', 'Bağlantı uğursuz oldu.'],
  ['Wireless', 'Simsiz'],
  ['System information', 'Sistem məlumatı']
 ];
 for(const [lang,rows] of [['az',cases],['en',reverse]])for(const [s,target] of rows){
  const result=await translateDetailed(s,lang);
  assert.equal(result.text,target,s);
  assert(result.complete,s);
 }
 for(const [raw,az] of [['Webekeye qowula bilmedim.','Şəbəkəyə qoşula bilmədim.'],['Hesabdan chix.','Hesabdan çıx.'],
   ['Sesim gelir?','Səsim gəlir?'],['Bir az sesi azalt.','Bir az səsi azalt.']]){
  assert.equal(await spelling(raw,'az'),az,raw);
 }
 for(const bad of ['Sən hesaba daxil ola bilmədim.', 'Bu dəfə alınmadı, amma çalışacağıq.', 'Səsim gəlir və gedir.', 'Dünən siz şəbəkəyə qoşula bilməyəcəksiniz.'])assert(!everyday(bad,'az'),bad);
 for(const bad of ['You are breaking up with him.', 'Can you joined the meeting?', 'I signed out and went home.', 'We can logged in.'])assert(!everyday(bad,'en'),bad);
 console.log((cases.length+reverse.length)+' call, account, ability and everyday translations plus spelling and boundary checks passed.');
})().catch(err=>{console.error(err);process.exitCode=1;});
