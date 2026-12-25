import test from 'node:test';
import assert from 'node:assert/strict';
import {matches, csv, validBackup} from '../dist/js/review.js';
import {fresh} from '../dist/js/storage.js';

const row = {
  id:1, sessionId:'abc', sequence:1, submittedAt:new Date(2026,2,7,23,59,59,999).toISOString(),
  responseMs:900, mode:'practice', selectedTopic:'mixed', topic:'square', level:0,
  adaptive:true, prompt:'17²', given:'279', expected:289, correct:false, skipped:false
};

test('combine filters including the last millisecond of a local day', () => {
  const filters = {topic:'square',level:'0',query:'17',result:'Incorrect',mode:'practice',
    from:'2026-03-07',to:'2026-03-07'};
  assert.ok(matches(row,filters));
  for (const change of [{topic:'cube'},{level:'1'},{mode:'speed'},{prompt:'12²'},{skipped:true},{correct:true}])
    assert.ok(!matches({...row,...change},filters));
  assert.ok(!matches(row,{from:'2026-03-08'}));
  assert.ok(matches({...row,skipped:true},{result:'Skipped'}));
});

test('CSV escapes quotes and prevents spreadsheet formulas', () => {
  const data = csv([{...row,prompt:'a,"b"',given:'+123'}]);
  assert.ok(data.includes('"a,""b"""'));
  assert.ok(data.includes("\"'+123\""));
  assert.ok(data.includes('"Incorrect","900"'));
});

test('full backup validation rejects summary files, duplicate keys and unsafe scores', () => {
  const backup = {format:'NumberVerse/1',progress:fresh(),attempts:[row]};
  assert.ok(validBackup(backup));
  assert.ok(!validBackup(fresh()));
  assert.ok(!validBackup({...backup,attempts:[row,row]}));
  assert.ok(!validBackup({...backup,attempts:[{...row,responseMs:-1}]}));
  assert.ok(!validBackup({...backup,progress:{...fresh(),xp:'bad'}}));
});
