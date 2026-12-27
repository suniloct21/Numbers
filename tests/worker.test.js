import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {APP_VERSION} from '../dist/js/version.js';

test('previous classic service workers can upgrade to the current login shell',()=>{
  const worker=readFileSync(new URL('../dist/sw.js',import.meta.url),'utf8');
  const events=[];
  const version=runInNewContext(worker+'\nAPP_VERSION', {
    self:{addEventListener:type=>events.push(type)}
  });
  assert.deepEqual(events,['install','activate','fetch']);
  assert.equal(version,APP_VERSION);
});
