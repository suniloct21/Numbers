import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeHistory} from '../dist/js/insights.js';

const now = new Date(2026,2,10,12);
const row = (day,fields={}) => ({
  submittedAt:new Date(2026,2,day).toISOString(),mode:'practice',topic:'square',
  selectedTopic:'mixed',prompt:'17²',correct:false,responseMs:1200,...fields
});

test('compare adjacent local calendar weeks and exclude skips from timing',()=>{
  const rows=[row(-4),row(-3),row(3),row(4),row(10,{correct:true}),
    row(7,{skipped:true,responseMs:9000}),row(5,{mode:'speed'}),row(11)];
  const r=analyzeHistory(rows,7,'practice',now);
  assert.deepEqual(r.current,{answered:2,correct:1,skipped:1,ms:2400});
  assert.equal(r.previous.answered,2);
  assert.equal(r.days.length,3);
  assert.equal(r.ranking[0][0],'square');
  assert.equal(analyzeHistory(rows,0,'',now).current.answered,6);
});

test('group by question and topic and retain latest incorrect response',()=>{
  const rows=[row(9,{given:'279'}),row(5),row(10,{correct:true}),row(6,{topic:'cube'})];
  const {mistakes,ranking}=analyzeHistory(rows,30,'',now);
  assert.equal(mistakes.length,2);
  assert.equal(mistakes[0].lastMiss.given,'279');
  assert.equal(mistakes[0].answered,3);
  assert.equal(ranking[0][0],'square');
});

test('empty and skipped sessions create no mistakes',()=>{
  assert.equal(analyzeHistory([]).ranking.length,0);
  assert.equal(analyzeHistory([row(8,{skipped:true})],7,'',now).mistakes.length,0);
});
