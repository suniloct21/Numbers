import {readHistory} from './history.js';
import {topics} from './math.js';

// A skip leaves the most recent submitted answer in effect.
export function pendingMistakes(rows) {
  const latest = new Map();
  for (const row of rows) {
    if (row.skipped) continue;
    const key = JSON.stringify([row.topic,row.prompt]);
    const previous = latest.get(key);
    const delta = previous ? Date.parse(row.submittedAt)-Date.parse(previous.submittedAt) : 1;
    if (delta>0 || (delta===0 && row.id>=previous.id)) latest.set(key,row);
  }
  return [...latest.values()].filter(row => !row.correct)
    .sort((a,b)=>Date.parse(a.submittedAt)-Date.parse(b.submittedAt) || a.id-b.id);
}

export function retryQuestion(row) {
  return {
    topic:row.topic, prompt:row.prompt, answer:row.expected,
    choices:row.topic==='prime' ? ['Yes','No'] : undefined,
    explain:'The correct answer is '+row.expected+'.'
  };
}

export async function setupMistakes(root,begin) {
  root.textContent='Checking saved answers…';
  let pending;
  try {
    pending=pendingMistakes(await readHistory());
  } catch {
    root.textContent='Could not load your mistakes. Check browser storage and try again.';
    return;
  }
  if (!pending.length) {
    root.innerHTML='<h2>No mistakes waiting</h2><p>Questions you get wrong will appear here until you solve them.</p><div class="answers"><button class="primary" data-page="arena">Start a practice mission</button></div>';
    return;
  }
  root.innerHTML=`<h2>Choose your round</h2>
    <p class="space">Untimed · Oldest mistakes first · Each question appears once per round.</p>
    <div class="fieldgrid"><label>Topic<select id="retryTopic"></select></label>
    <label>Questions<select id="retrySize"></select></label></div>
    <div class="answers"><button class="primary">Start practice</button></div>`;
  const [topic,size]=root.querySelectorAll('select');
  topic.add(new Option('All topics ('+pending.length+')','mixed'));
  for (const t of topics) {
    const count=pending.filter(row=>row.topic===t.id).length;
    if (count) topic.add(new Option(t.name+' ('+count+')',t.id));
  }
  let pool;
  function update() {
    pool=pending.filter(row=>topic.value==='mixed'||row.topic===topic.value);
    size.replaceChildren();
    for (const n of [5,10,20]) if (n<pool.length) size.add(new Option(n,n));
    size.add(new Option('All ('+pool.length+')',pool.length));
    size.value=Math.min(10,pool.length);
  }
  topic.onchange=update;
  update();
  root.querySelector('button').onclick=()=>begin(pool.slice(0,Number(size.value)),topic.value);
}
