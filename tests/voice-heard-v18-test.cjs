const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const h=fs.readFileSync(path.join(__dirname,'..','remote.html'),'utf8');
function grab(name){const i=h.indexOf('function '+name+'(');let d=0,j=h.indexOf('{',i);for(let k=j;k<h.length;k++){if(h[k]==='{')d++;else if(h[k]==='}'){d--;if(!d)return h.slice(i,k+1)}}}
const hv=h.slice(h.indexOf('const HEARD_VERBS'),h.indexOf('\n',h.indexOf('const HEARD_VERBS')));
const ctx={};vm.createContext(ctx);vm.runInContext([hv,...['heardFix','cleanCommand','stripPolite','voiceEditDistance','explicitNewTabSearch','voiceModeFromPhrase','extractSearch','splitSearchSite'].map(grab)].join('\n'),ctx);
const run=e=>vm.runInContext(e,ctx),J=JSON.stringify;
assert.equal(run('voiceModeFromPhrase(cleanCommand('+J('select in page mood')+'))'),'page');
assert.equal(run('voiceModeFromPhrase(cleanCommand('+J('select in pace mode')+'))'),'page');
assert.equal(run('cleanCommand('+J('such about mr indian hacker')+')'),'search about mr indian hacker');
assert.equal(run('cleanCommand('+J('search about mood board')+')'),'search about mood board');
assert.equal(run('explicitNewTabSearch('+J('search in new tap about mr indian hacker')+')'),'mr indian hacker');
assert.equal(run('explicitNewTabSearch('+J('new tab me search karo mr indian hacker')+')'),'mr indian hacker');
assert.equal(run('explicitNewTabSearch('+J('search about mr indian hacker')+')'),null);
assert.equal(run('splitSearchSite('+J('mr indian hacker on youtube')+').site'),'youtube');
console.log('PASS voice-heard v18');
