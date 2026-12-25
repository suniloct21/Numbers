import test from 'node:test';
import assert from 'node:assert/strict';
import {pendingMistakes,retryQuestion} from '../dist/js/mistakes.js';
import {check} from '../dist/js/math.js';

const row=(id,changes={})=>({
  id,submittedAt:new Date(id).toISOString(),topic:'square',prompt:'17²',
  expected:289,correct:false,skipped:false,...changes
});

test('unique unresolved questions are ordered oldest first across modes',()=>{
  const other=row(2,{topic:'prime',prompt:'Is 13 prime?',expected:'yes'});
  const repeat=row(3,{mode:'mistakes'});
  assert.deepEqual(pendingMistakes([repeat,row(1),other,row(4,{skipped:true})]),[other,repeat]);
  assert.deepEqual(pendingMistakes([row(1,{skipped:true})]),[]);
});

test('a correct submission clears a mistake until the next wrong answer',()=>{
  const solved=row(2,{correct:true,submittedAt:row(1).submittedAt});
  assert.deepEqual(pendingMistakes([solved,row(1),row(3,{skipped:true})]),[]);
  assert.deepEqual(pendingMistakes([row(4),solved]),[row(4)]);
});

test('retry questions use the original answer type and input controls',()=>{
  const numeric=retryQuestion(row(1));
  assert.equal(numeric.choices,undefined);
  assert.ok(check(numeric,'289'));
  const prime=retryQuestion(row(2,{topic:'prime',expected:'yes',prompt:'Is 13 prime?'}));
  assert.deepEqual(prime.choices,['Yes','No']);
  assert.ok(check(prime,'Yes'));
  assert.ok(!check(prime,'No'));
});
