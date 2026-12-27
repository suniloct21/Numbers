import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../dist/'+path,import.meta.url),'utf8');
const index = read('index.html');
for (const [path,title] of [['privacy.html','Privacy Policy'],['terms.html','Terms of Service']]) {
  test(title+' is public and linked before and after sign-in',()=>{
    const page=read(path);
    assert.ok(page.includes('<h1>'+title+'</h1>'));
    assert.doesNotMatch(page,/<script\b/i);
    const link='href="./'+path+'"';
    const [login,shell]=index.split('<div class="shell"');
    assert.ok(login.includes(link) && shell.includes(link));
    assert.ok(read('sw.js').includes("'./"+path+"'"));
  });
}
