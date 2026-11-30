const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const html = read('index.html');
const directory = JSON.parse(html.match(/id="restroomData">(.*?)<\/script>/s)[1]);
const context = vm.createContext({places:directory.facilities});
for (const file of ['phrasebook.js','facility-translations.js']) vm.runInContext(read(file),context);
const {codes, phrases, copy, facilities, common} = vm.runInContext(
  '({ ...Phrasebook, ...FacilityTranslations })', context);
const foreign = codes.filter(code=>code!=='ko');
const hangul = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/u;
function check(text, lang, label) {
  assert(typeof text==='string' && text.trim() && !text.includes('\uFFFD'), label);
  if(lang!=='ko')assert(!hangul.test(text),label);
}
assert.equal(new Set(directory.facilities.map(p=>p.id)).size,directory.facilities.length);
assert.deepEqual(Object.keys(facilities).sort(), directory.facilities.map(p=>p.id).sort());
const languageNames = vm.runInContext('('+html.match(/const languageNames=(\{[^\n]+\});/)[1]+')',context);
assert.deepEqual(Array.from(Object.keys(languageNames)),Array.from(codes));
assert.deepEqual(Array.from(html.matchAll(/<button data-lang="([^"]+)" lang="\1">/g), match=>match[1]),Array.from(codes));
assert.equal(phrases.length, 10);
assert.equal(new Set(phrases.map(phrase=>phrase.id)).size, 10);
for (const lang of codes) {
  assert.equal(copy[lang].length,11);
  for (const label of copy[lang]) check(label,lang,'Phrasebook UI');
  for (const phrase of phrases) {
    const {label,sentence}=phrase.translations[lang];
    check(label,lang,phrase.id);
    check(sentence,lang,phrase.id);
    assert.equal(phrase.korean,phrase.translations.ko.sentence);
  }
}
for (const p of directory.facilities) {
  for(const lang of foreign) {
    for (const key of ['name','address',...(p.detail?['detail']:[])]) {
      check(facilities[p.id][lang][key],lang,p.id+' '+key);
    }
    const commonKeys=[...p.sources,p.accessNote,p.hours&&!/^(?:\d{1,2}:\d{2}~\d{1,2}:\d{2}|24시간)$/.test(p.hours)?p.hours:null];
    for (const key of commonKeys.filter(Boolean)) check(common[key]?.[lang],lang,key);
  }
}
for (const name of ['languages','mapCopy','flowCopy','extraCopy','placeCopy','uiCopy']) {
  const literal = html.match(new RegExp('const '+name+'=({[\\s\\S]*?\\n});'))?.[1];
  assert(literal,name);
  const labels=vm.runInContext('('+literal+')',context);
  for (const lang of codes) {
    assert.equal(labels[lang].length,labels.ko.length,name+' '+lang);
    for(const label of labels[lang])check(label,lang,name);
  }
}
const searchCode=html.match(/const normalizeSearch=[\s\S]*?(?=function refreshConnection)/)[0];
vm.runInContext(searchCode,context);
const find=vm.runInContext('findFacilities',context);
for(const p of directory.facilities) {
  for(const fields of [p,...Object.values(facilities[p.id])]){
    for(const key of ['name','address'])assert(find(fields[key]).some(x=>x.id===p.id),p.id);
  }
}
assert(find('ＳＨＩＮＳＥＧＡＥ　ＭＡＩＮ　ＳＴＯＲＥ').some(p=>p.id==='store-shinsegae-main'));
const mapTextCode=html.match(/const mapLocales=[\s\S]*?(?=byId\('placeSearchForm'\)\.onsubmit)/)[0];
vm.runInContext(mapTextCode,context);
for(const name of ['placeAliases','mapTerms']){
  for(const [original,...translations] of vm.runInContext(name,context)){
    assert.equal(translations.length,foreign.length,name+' '+original);
    for(const [index,lang] of foreign.entries())check(translations[index],lang,name+' '+original);
  }
}
const recommended=vm.runInContext('Phrasebook.recommendations',context);
const expected=['permission','password','fee','purchase','floor','accessible','changing','family'];
const actual=recommended({name:'test',staffRequired:true,passwordRequired:true,paid:true,purchaseRequired:true,accessible:true,babyChanging:true,familyRestroom:true}).map(p=>p.id);
assert.equal(actual.join(','),expected.join(','));
assert(!recommended({name:'test',floor:1}).some(p=>p.id==='floor'));
console.log(directory.facilities.length+' facilities, '+codes.length+' languages, '+phrases.length+' phrases, all translation and search checks passed');
