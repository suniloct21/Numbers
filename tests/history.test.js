import test from 'node:test';
import assert from 'node:assert/strict';
import {captureAttempt} from '../dist/js/history.js';

test('review keeps the original difficulty and timing even without IndexedDB', async () => {
  const game = {
    sessionId: 'example', mode: 'practice', topic: 'mixed', adaptive: true,
    level: 1, q: {topic: 'square', prompt: '17²', answer: '289'},
    questionStarted: performance.now() - 500, history: []
  };
  const result = captureAttempt(game, '289', true);
  game.level++;
  await assert.rejects(result, /indexedDB/);
  const [attempt] = game.history;
  assert.equal(attempt.level, 1);
  assert.equal(attempt.topic, 'square');
  assert.equal(attempt.selectedTopic, 'mixed');
  assert.equal(attempt.given, '289');
  assert.equal(attempt.correct, true);
  assert.ok(attempt.responseMs >= 500);
  await assert.rejects(captureAttempt(game, null, false, true), /indexedDB/);
  assert.equal(game.history[1].sequence, 2);
  assert.equal(game.history[1].skipped, true);
});
