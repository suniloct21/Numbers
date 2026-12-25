import test from 'node:test';
import assert from 'node:assert/strict';
import {planner,schedule} from '../dist/js/smart.js';
const day=n=>+new Date(2026,2,n);
const row=(n,extra={})=>({topic:'square',prompt:'17²',expected:289,level:0,
  submittedAt:new Date(day(n)).toISOString(),correct:true,responseMs:3000,...extra});

test('review intervals follow local days, ignoring early answers and skips',()=>{
  const state=schedule([row(2),row(1)]);
  const card=()=>[...state.cards.values()][0];
  assert.equal(card().due,day(5));
  state.record(row(3));
  state.record(row(4,{skipped:true,correct:false}));
  assert.equal(card().due,day(5));
  for(const [when,due] of [[5,12],[12,26],[26,56],[56,86]]){
    state.record(row(when));
    assert.equal(card().due,day(due));
  }
  state.record(row(57,{correct:false}));
  assert.equal(card().due,day(58));
  state.record(row(58));
  assert.equal(card().due,day(59));
});

test('five intervening submissions trigger the original retry, skips do not count',()=>{
  let n=1;
  const pick=planner(schedule([]),'square',{},()=>({topic:'square',prompt:String(n++),answer:1}));
  const history=[];
  for(let i=0;i<7;i++){
    const item=pick(history,day(1));
    assert.equal(item.label,'New question');
    history.push(row(1,{prompt:item.q.prompt,expected:1,correct:i>1,skipped:i===1}));
  }
  const retry=pick(history,day(1));
  assert.equal(retry.q.prompt,'1');
  assert.equal(retry.label,'Try again');
});

test('balanced ten-question round when all pools are available',()=>{
  const rows=Array.from({length:12},(_,i)=>row(1,{prompt:String(i),correct:i>=4,responseMs:i<8?12000:1000}));
  let n=20;
  const pick=planner(schedule(rows),'square',{},()=>({topic:'square',prompt:String(n++)}));
  const history=[],counts={};
  for(let i=0;i<10;i++){
    const item=pick(history,day(2));
    counts[item.label]=(counts[item.label]||0)+1;
    history.push(row(2,{prompt:item.q.prompt}));
  }
  assert.deepEqual(counts,{'Try again':4,'New question':3,'Fluency review':2,'Spaced review':1});
});

test('respect topic, saved level and exhausted pools without early review',()=>{
  const state=schedule([row(1),row(1,{topic:'cube',correct:false})]);
  const pick=planner(state,'square',{square:{level:2}},(topic,level)=>{
    assert.equal(level,2);
    return {topic,prompt:'17²'};
  });
  assert.equal(pick([],day(1)),null);
  assert.equal(pick([],day(2)).level,0);
});
