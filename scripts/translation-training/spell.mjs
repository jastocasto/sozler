import path from 'node:path';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const url=pathToFileURL(path.resolve(process.argv[2],'translator','engine.js'));
const {spelling}=await import(url.href);
const answers=[];
for(const text of JSON.parse(fs.readFileSync(0,'utf8'))){
 answers.push(await spelling(text,'az'));
}
console.log(JSON.stringify(answers));
