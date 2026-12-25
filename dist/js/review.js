import {topics, levels} from './math.js';
import {readHistory, replaceHistory} from './history.js';
import {KEY} from './storage.js';

const names = new Map(topics.map(t => [t.id, t.name]));
const modes = new Map([['practice','Practice'], ['speed','Speed'], ['mistakes','Mistakes'], ['smart','Smart practice']]);
const result = a => a.skipped ? 'Skipped' : a.correct ? 'Correct' : 'Incorrect';
const version = 'NumberVerse/1';

export function matches(a, filters) {
  return (!filters.topic || a.topic === filters.topic)
    && (!filters.mode || a.mode === filters.mode)
    && (!filters.result || result(a) === filters.result)
    && (!filters.level || String(a.level) === filters.level)
    && (!filters.query || a.prompt.toLowerCase().includes(filters.query.trim().toLowerCase()))
    && (!filters.from || Date.parse(a.submittedAt) >= +new Date(filters.from+'T00:00:00'))
    && (!filters.to || Date.parse(a.submittedAt) <= +new Date(filters.to+'T23:59:59.999'));
}

function cell(value) {
  let s = String(value ?? '');
  if (/^\s*[=+@-]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"','""') + '"';
}

export function csv(rows) {
  const header = ['Submitted (UTC)','Topic','Level','Mode','Question','Submitted answer',
    'Correct answer','Result','Time (ms)','Session','Sequence','Selected topic','Adaptive'];
  return '\uFEFF' + [header, ...rows.map(a => [a.submittedAt,names.get(a.topic),levels[a.level],
    modes.get(a.mode),a.prompt,a.given,a.expected,result(a),a.responseMs,a.sessionId,
    a.sequence,names.get(a.selectedTopic),a.adaptive])]
    .map(row => row.map(cell).join(',')).join('\r\n');
}

function download(name, type, data) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], {type}));
  link.download = 'numberverse-' + name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

export function validBackup(data) {
  const count = n => Number.isSafeInteger(n) && n >= 0;
  const bool = b => typeof b === 'boolean';
  const date = d => typeof d === 'string' && Number.isFinite(Date.parse(d));
  const dict = o => o && typeof o === 'object' && !Array.isArray(o);
  const level = n => count(n) && n < levels.length;
  const common = a => a && names.has(a.topic) && modes.has(a.mode) && level(a.level) && bool(a.adaptive);
  const totals = p => p && count(p.total) && count(p.correct) && p.correct <= p.total;
  const p = data?.progress;
  const ids = new Set();
  return Boolean(data?.format === version && totals(p) && count(p.bestStreak) && count(p.xp)
    && dict(p.skills) && Object.entries(p.skills).every(([key,s]) => names.has(key)
      && totals(s) && level(s.level) && Array.isArray(s.recent) && s.recent.every(bool))
    && dict(p.bests) && Object.entries(p.bests).every(([key,n]) =>
      names.has(key.split('-')[0]) && /^[a-zA-Z]+-\d+-[0-3]-(fixed|adaptive)$/.test(key) && count(n))
    && Array.isArray(p.sessions) && p.sessions.every(s => common(s) && date(s.date)
      && [s.correct,s.attempts,s.skips,s.seconds,s.duration].every(count) && bool(s.completed))
    && Array.isArray(data.attempts) && data.attempts.every(a => common(a)
      && count(a.id) && !ids.has(a.id) && ids.add(a.id) && date(a.submittedAt)
      && typeof a.sessionId === 'string' && names.has(a.selectedTopic)
      && count(a.sequence) && count(a.responseMs) && typeof a.prompt === 'string'
      && (Number.isFinite(a.expected) || ['yes','no'].includes(a.expected))
      && bool(a.correct) && bool(a.skipped)
      && (a.skipped ? a.given === null && !a.correct : typeof a.given === 'string')));
}

export function setupBackup(root, getProgress, restored) {
  const status = root.querySelector('#backupStatus');
  const input = root.querySelector('#restoreFile');
  root.querySelector('#backup').onclick = async () => {
    try {
      const attempts = await readHistory();
      download('backup.json','application/json', JSON.stringify({format:version,progress:getProgress(),attempts}));
      status.textContent = 'Backup prepared with ' + attempts.length + ' history records.';
    } catch {
      status.textContent = 'Could not read answer history. Backup cancelled.';
    }
  };
  root.querySelector('#restore').onclick = () => input.click();
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    input.value = '';
    let data;
    try {
      data = JSON.parse(await file.text());
      if (!validBackup(data)) throw new Error();
    } catch {
      status.textContent = 'Choose a complete NumberVerse backup JSON file. Nothing changed.';
      return;
    }
    if (!root.isConnected || !confirm('Replace all local scores and answers with this backup of '+data.attempts.length+' records? This cannot be undone.')) return;
    document.querySelector('.shell').inert = true;
    try {
      // Undo the summary write if IndexedDB aborts.
      const old = localStorage.getItem(KEY);
      localStorage.setItem(KEY,JSON.stringify(data.progress));
      try {
        await replaceHistory(data.attempts);
      } catch (error) {
        if (old === null) localStorage.removeItem(KEY);
        else localStorage.setItem(KEY,old);
        throw error;
      }
      restored(data.progress);
      status.textContent = 'Restored progress and '+data.attempts.length+' history records.';
    } catch {
      status.textContent = 'Restore failed. Check available browser storage.';
    } finally {
      document.querySelector('.shell').inert = false;
    }
  };
}

function card(a) {
  const item = document.createElement('article');
  item.className = 'attempt';
  item.innerHTML = '<small></small><strong></strong><span></span><b></b>';
  const [meta, prompt, answer, badge] = item.children;
  meta.textContent = [new Date(a.submittedAt).toLocaleString(), names.get(a.topic),
    levels[a.level], modes.get(a.mode)].join(' · ');
  prompt.textContent = a.prompt;
  answer.textContent = (a.skipped ? '' : 'Your answer  '+a.given+'   ·   ')+'Correct answer  '+a.expected;
  badge.className = result(a);
  badge.textContent = result(a)+' · '+(a.responseMs/1000).toFixed(2)+' s';
  return item;
}

export async function showHistory(root) {
  root.innerHTML = `
    <form class="panel filters">
      <label>Question<input name="query" type="search" placeholder="Search questions"></label>
      <label>Topic<select name="topic"><option value="">All topics</option></select></label>
      <label>Result<select name="result"><option value="">All results</option><option>Correct</option><option>Incorrect</option><option>Skipped</option></select></label>
      <label>Mode<select name="mode"><option value="">All modes</option></select></label>
      <label>Difficulty<select name="level"><option value="">All levels</option></select></label>
      <label>From<input type="date" name="from"></label>
      <label>Through<input type="date" name="to"></label>
      <button type="reset" class="secondary">Clear filters</button>
    </form>
    <div class="historyBar"><strong role="status">Loading history…</strong>
    <button class="primary" disabled>Export filtered CSV</button></div>
    <div class="panel records"></div>
    <div class="answers" hidden><button class="secondary">Previous</button><span></span><button class="secondary">Next</button></div>`;
  const form = root.querySelector('form');
  const status = root.querySelector('[role=status]');
  const list = root.querySelector('.records');
  const pager = root.querySelector('.answers');
  const [prev, label, next] = pager.children;
  const button = root.querySelector('.primary');
  for (const [id,name] of names) if (id !== 'mixed') form.elements.topic.add(new Option(name,id));
  modes.forEach((name,id) => form.elements.mode.add(new Option(name,id)));
  levels.forEach((name,id) => form.elements.level.add(new Option(name,id)));
  form.onsubmit = e => e.preventDefault();
  let all, filtered, page;
  const size = 20;
  function display(index) {
    page = index;
    list.replaceChildren(...filtered.slice(page*size,(page+1)*size).map(card));
    if (!filtered.length) list.textContent = all.length ? 'No matches. Try clearing the filters.' : 'Play a mission to see your answers here.';
    pager.hidden = filtered.length <= size;
    prev.disabled = page === 0;
    next.disabled = (page+1)*size >= filtered.length;
    label.textContent = (page+1)+' / '+Math.ceil(filtered.length/size);
  }
  function filter() {
    const filters = Object.fromEntries(new FormData(form));
    filtered = all.filter(a => matches(a,filters));
    status.textContent = filtered.length+' of '+all.length+' records';
    button.disabled = !filtered.length;
    display(0);
  }
  try {
    all = (await readHistory()).reverse();
  } catch {
    status.textContent = 'Could not load history. Check browser storage and try again.';
    return;
  }
  form.oninput = filter;
  form.onreset = () => queueMicrotask(filter);
  button.onclick = () => download('answers.csv','text/csv;charset=utf-8',csv(filtered));
  prev.onclick = () => {display(page-1); status.scrollIntoView()};
  next.onclick = () => {display(page+1); status.scrollIntoView()};
  filter();
}
