const assert=require('node:assert/strict');
(async()=>{
 const {clarify,restoreTerms}=await import('../dist/translator/context.js');
 const {repairWord}=await import('../dist/translator/typos.js');
 const {spelling}=await import('../dist/translator/text-normalization.js');
 // Real words are never typos: a one-letter neighbour must not replace them.
 for(const word of ['bizim','sənin','lakin','kimsə','həmin','onları','məndən','olursa','yayırsa','birini','hardan'])
  assert.equal(repairWord(word,'az'),word,word);
 assert.equal(await spelling('Bu bizim evimizdir, pulu çoxdur, lakin vaxtı yoxdur.','az'),'Bu bizim evimizdir, pulu çoxdur, lakin vaxtı yoxdur.');
 assert.equal(await spelling('Bu kitab sənin üçündür.','az'),'Bu kitab sənin üçündür.');
 // Spoken first-person futures keep the person.
 assert.equal(repairWord('olacam','az'),'olacağam');
 assert.equal(repairWord('öyrənəcəm','az'),'öyrənəcəyəm');
 assert.equal(repairWord('ayrılacayıq','az'),'ayrılacağıq');
 // Real typos are still repaired.
 assert.equal(repairWord('mpvcud','az'),'mövcud');
 assert.equal(repairWord('kitabxna','az'),'kitabxana');

 // Spoken and news-style wording before the model.
 assert.equal(clarify('Yaman yorulmuşam.','az'),'Çox yorulmuşam.');
 assert.equal(clarify('Yaman adamdır.','az'),'Yaman adamdır.');
 assert.equal(clarify('Oyun öncəsi sükut elan olunacaq.','az'),'Oyundan əvvəl sükut elan olunacaq.');
 assert.equal(clarify('Bayram öncəsi alış-veriş.','az'),'Bayramdan əvvəl alış-veriş.');
 assert.equal(clarify('Biz həftəsonu dağa gedəcəyik.','az'),'Biz həftə sonu dağa gedəcəyik.');
 // Place names stand in as well-known cities with the same endings, and come back after.
 assert.equal(clarify('Qardaşım Gəncədədir.','az'),'Qardaşım Cenevrədədir.');
 assert.equal(clarify('Qubaya gedirəm.','az'),'Ankaraya gedirəm.');
 assert.equal(clarify('Naxçıvandan gəldim.','az'),'Tehrandan gəldim.');
 assert.equal(clarify('Bakıya gedirəm.','az'),'Bakıya gedirəm.');
 assert.equal(restoreTerms('Qardaşım Gəncədədir.','My brother is in Geneva.','az'),'My brother is in Ganja.');
 assert.equal(restoreTerms('Naxçıvandan gəldim.','I came from Tehran.','az'),'I came from Nakhchivan.');
 assert.equal(restoreTerms('Cenevrəyə gedirəm.','I am going to Geneva.','az'),'I am going to Geneva.');

 // Kinship: baba is a grandfather, and ata with baba keeps the source order.
 assert.equal(restoreTerms('Babam bağda işləyir.','My father works in the garden.','az'),'My grandfather works in the garden.');
 assert.equal(restoreTerms('Atam və babam gəldi.','My father and father came.','az'),'My father and grandfather came.');
 assert.equal(restoreTerms('Babam atamdan yaşlıdır.','My father is older than my father.','az'),'My grandfather is older than my father.');
 assert.equal(restoreTerms('Atam evdədir.','My father is at home.','az'),'My father is at home.');
 assert.equal(restoreTerms('Bibim müəllimdir.','Bibi is a teacher.','az'),'My aunt is a teacher.');
 assert.equal(restoreTerms('Dayım Bakıda yaşayır.','My uncle lives in Bangkok.','az'),'My uncle lives in Baku.');
 // Sabah alone is tomorrow; sabah with səhər keeps the morning.
 assert.equal(restoreTerms('Onun ad günü sabahdır.','His birthday is in the morning.','az'),'His birthday is tomorrow.');
 assert.equal(restoreTerms('Sabahınız xeyir.','Good morning.','az'),'Good morning.');
 // Dogs bark, and a named dish stays in the sentence.
 assert.equal(restoreTerms('İt bütün gecə hürdü.','The dog was barmed all night.','az'),'The dog barked all night.');
 assert.equal(restoreTerms('Nənəm bizə dolma bişirdi.','My grandmother used to cook for us.','az'),'My grandmother cooked dolma for us.');
 assert.equal(restoreTerms('Nənəm plov bişirdi.','My grandmother cooked a pilaf.','az'),'My grandmother cooked a pilaf.');
 console.log('translation-az-repairs: ok');
})().catch(error=>{console.error(error);process.exit(1);});
