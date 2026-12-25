// Keep detailed attempts separate from the small synchronous progress summary.
let connection;

function openHistory() {
  if (!connection) {
    connection = new Promise((resolve, reject) => {
      const request = indexedDB.open('numberverse-history', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('attempts', {keyPath: 'id', autoIncrement: true});
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          connection = undefined;
        };
        db.onclose = () => { connection = undefined; };
        resolve(db);
      };
    }).catch(error => {
      connection = undefined;
      throw error;
    });
  }
  return connection;
}

async function write(change) {
  const db = await openHistory();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('attempts', 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    change(tx.objectStore('attempts'));
  });
}

export const clearHistory = () => write(store => store.clear());

export function captureAttempt(game, given, correct, skipped = false) {
  const attempt = {
    sessionId: game.sessionId,
    sequence: game.history.length + 1,
    submittedAt: new Date().toISOString(),
    responseMs: Math.round(performance.now() - game.questionStarted),
    mode: game.mode,
    selectedTopic: game.topic,
    topic: game.q.topic,
    level: game.level,
    adaptive: game.adaptive,
    prompt: game.q.prompt,
    expected: game.q.answer,
    given,
    correct,
    skipped
  };
  game.history.push(attempt);
  return write(store => store.add(attempt));
}

export async function readHistory() {
  const db = await openHistory();
  return new Promise((resolve, reject) => {
    const request = db.transaction('attempts').objectStore('attempts').getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Queue replacement in one transaction so a failed insert preserves the old rows.
export function replaceHistory(rows) {
  return write(store => {
    try {
      store.clear();
      for (const row of rows) store.add(row);
    } catch (error) {
      store.transaction.abort();
      throw error;
    }
  });
}
