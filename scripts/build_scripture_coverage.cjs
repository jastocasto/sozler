// Publish dictionary form links and the remaining source-only spellings after an audit.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const input=process.argv[2];
if(!input)throw Error('Provide the report from scripts/audit_scripture.cjs.');
const report=JSON.parse(fs.readFileSync(input,'utf8'));
if(report.books.length!==66)throw Error('The audit expects the full 66-book edition.');
const attested={};
for(const row of report.rows){
 if(!['ambiguous','unresolved','spelling_without_definition'].includes(row.status))continue;
 if(!row.lowercase)continue;
 attested[row.word]=row.reference;
}
const destination=(name)=>path.join(root,name);
fs.writeFileSync(destination('scripts/content/scripture/forms.json'),JSON.stringify(report.aliases,null,1)+'\n');
fs.writeFileSync(destination('dist/scripture-lookup.js'),'window.SozScriptureAttested='+JSON.stringify(attested)+';\n');
const counts=report.counts;
const matched=['headword','archived_form','existing_inflection','new_form_link'].reduce((sum,key)=>sum+(counts[key]||0),0);
const reportData={
 edition:'Azərbaycan dilində Müqəddəs Kitab (2008)',
 publisher:'Bible Society of Azerbaijan and Institute for Bible Translation',
 edition_url:'https://ebible.org/details.php?id=azb',
 corpus_url:'https://github.com/BibleNLP/ebible/blob/main/corpus/azb-azb.txt',
 books:report.books.length, verse_rows:report.verseRows, merged_verse_rows:report.mergedRows,
 unique_spellings:report.rows.length, counts, matched, verse_lookup_only:Object.keys(attested).length,
 method:'Counts are case-folded spellings. People and places are screened using capitalization and dictionary categories. Unclassified uppercase forms are held apart. Reviewed divine titles are retained. Form links use exact spellings and grammar rules. Source-only search results link to the verse for context.'
};
fs.writeFileSync(destination('dist/scripture-coverage.json'),JSON.stringify(reportData,null,2)+'\n');
console.log(JSON.stringify(reportData));
