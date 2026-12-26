import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate} from '../dist/js/lab-math.js';
import {labLog} from '../dist/js/lab-log.js';

test('exact arithmetic, decimals and large powers',()=>{
  const big='9007199254740993';
  for (const [a,op,b,answer] of [
    ['0.1','+','0.2','0.3'],['4','−','10','-6'],['-3','×','0.25','-0.75'],
    ['9','÷','2','4.5'],[big,'+','1','9007199254740994'],
    [big,'×','10',big+'0'],[big,'÷','3','3002399751580331'],
    ['12','x²',null,'144'],['12','x³',null,'1728'],
    ['0.008','∛',null,'0.2'],['-27','∛',null,'-3'],['2.25','√',null,'1.5']
  ]) {
    const result=calculate(a,op,b);
    assert.equal(result.value,answer);
    assert.equal(result.approximate,false);
  }
  for (const [power,root] of [['x²','√'],['x³','∛']]) {
    const n='9'.repeat(100);
    assert.equal(calculate(calculate(n,power).value,root).value,n);
  }
});

test('rounded results are flagged and invalid operations fail explicitly',()=>{
  assert.equal(calculate('2','√').approximate,true);
  assert.equal(calculate('1','÷','3').approximate,true);
  assert.throws(()=>calculate('1','÷','0'));
  assert.throws(()=>calculate('-1','√'));
  assert.throws(()=>calculate('9'.repeat(102),'x³'));
});

test('Lab history is opt-in, anonymous, pausable and independently erasable',()=>{
  const data=new Map([['numberverse-v1','unchanged']]);
  const log=labLog({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},()=>{});
  log.open();
  log.complete('x²',['5']);
  assert.equal(data.size,1);
  log.toggle();
  log.operation('x²');
  log.complete('x²',['98765432109876543210']);
  log.complete('√',['25']);
  log.edit('correction');
  log.complete('x³',['3']);
  log.complete('∛',['27']);
  log.toggle();
  const raw=data.get('numberverse.lab.v1');
  assert.equal(raw.includes('98765432109876543210'),false);
  assert.equal(JSON.parse(raw).at(-1).type,'end');
  log.edit('clear');
  assert.equal(data.get('numberverse.lab.v1'),raw);
  const summary=log.summary();
  assert.equal(summary.squares,1);
  assert.equal(summary.cubes,1);
  assert.equal(summary.retries,1);
  log.clear();
  assert.equal(data.size,1);
  assert.equal(data.get('numberverse-v1'),'unchanged');
});
