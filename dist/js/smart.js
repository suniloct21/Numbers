import {question,topics} from './math.js';
import {readHistory} from './history.js';
import {retryQuestion} from './mistakes.js';

const intervals = [1,3,7,14,30];
const mix = ['miss','new','slow','miss','new','miss','review','slow','new','miss'];
const key = q => JSON.stringify([q.topic,q.prompt]);

function afterDays(time, days) {
  const d = new Date(time);
  return +new Date(d.getFullYear(),d.getMonth(),d.getDate()+days);
}

// Rebuild from saved attempts so backups, resets and other modes share one schedule.
export function schedule(rows) {
  const cards = new Map();
  let answered = 0;
  function record(row) {
    if (row.skipped) return;
    answered++;
    const id = key(row);
    const previous = cards.get(id);
    const time = Date.parse(row.submittedAt);
    if (row.correct && previous?.stage >= 0 && time < previous.due) return;
    const stage = row.correct ? Math.min((previous?.stage ?? -1)+1,intervals.length-1) : -1;
    const due = afterDays(time,intervals[stage] ?? 1);
    const kind = !row.correct ? 'miss' : row.responseMs>=10000 ? 'slow' : 'review';
    cards.set(id,{row,stage,due,kind,after:answered+5});
  }
  const ordered = [...rows].sort((a,b)=>Date.parse(a.submittedAt)-Date.parse(b.submittedAt)||a.id-b.id);
  ordered.forEach(record);
  function ready(card,now) {
    return card.due<=now || (card.kind==='miss' && answered>=card.after);
  }
  return {cards,record,ready};
}

export function planner(state,topic,skills,generate=question) {
  const used = new Set();
  const subjects = topics.filter(t=>t.id!=='mixed' && (topic==='mixed'||topic===t.id));
  let cursor = Math.floor(Math.random()*subjects.length);
  function fresh() {
    // Small ranges can be exhausted. Never fill a round with early reviews.
    for (let i=0;i<120;i++) {
      const id=subjects[cursor++ % subjects.length].id;
      const level=skills[id]?.level ?? 0;
      const q=generate(id,level);
      if (!state.cards.has(key(q)) && !used.has(key(q))) return {q,level,label:'New question'};
    }
  }
  function pick(history,now=Date.now()) {
    const last=history.at(-1);
    if (last) state.record(last);
    const due = [...state.cards.values()].filter(c=>
      (topic==='mixed'||c.row.topic===topic) && state.ready(c,now) && !used.has(key(c.row)));
    due.sort((a,b)=>a.due-b.due || Date.parse(a.row.submittedAt)-Date.parse(b.row.submittedAt));
    const target=mix[history.length%mix.length];
    const sameRound=due.find(c=>c.kind==='miss' && history.includes(c.row));
    const review=sameRound || due.find(c=>c.kind===target);
    let item;
    if (!review && (target==='new'||!due.length)) item=fresh();
    if (!item) {
      const card=review || due[0];
      if (!card) return null;
      item={q:retryQuestion(card.row), level:card.row.level,
        label:{miss:'Try again',slow:'Fluency review',review:'Spaced review'}[card.kind]};
    }
    used.add(key(item.q));
    return item;
  }
  return (history,now)=>{
    const last=history.at(-1);
    if (last && !last.skipped && !last.correct) used.delete(key(last));
    return pick(history,now);
  };
}

export async function setupSmart(root,skills,start) {
  root.textContent='Preparing your practice…';
  let state;
  try { state=schedule(await readHistory()); }
  catch {
    root.textContent='Answer history is unavailable. Check browser storage or try Mental math.';
    return;
  }
  root.innerHTML=`<h2>Your review plan</h2>
    <p class="space">Missed questions return after five more answers or tomorrow. Correct reviews unlock longer gaps.</p>
    <div class="fieldgrid"><label>Topic<select></select></label>
    <label>Round length<select><option>5</option><option selected>10</option><option>20</option></select></label></div>
    <p class="space" role="status"></p>
    <div class="answers"><button class="primary">Start smart practice</button></div>
    <small class="muted">New questions fill open spots. A round can finish early if no more questions are available.</small>`;
  const [topic,size]=root.querySelectorAll('select');
  topic.add(new Option('All topics','mixed'));
  for (const t of topics) if (t.id!=='mixed') topic.add(new Option(t.name,t.id));
  const status=root.querySelector('[role=status]');
  function update() {
    const now=Date.now();
    const cards=[...state.cards.values()].filter(c=>topic.value==='mixed'||c.row.topic===topic.value);
    const due=cards.filter(c=>state.ready(c,now));
    const next=cards.reduce((min,c)=>state.ready(c,now)?min:Math.min(min,c.due),Infinity);
    status.textContent=due.length+' ready for review · '+due.filter(c=>c.kind==='miss').length+' missed earlier'
      +(isFinite(next)?' · Next scheduled review '+new Date(next).toLocaleDateString():'');
  }
  topic.onchange=update;
  update();
  root.querySelector('button').onclick=()=>{
    const pick=planner(state,topic.value,skills);
    const first=pick([]);
    if (!first) {
      status.textContent='You’re caught up! Choose another topic or come back tomorrow.';
      return;
    }
    start(topic.value,Number(size.value),{first,pick});
  };
}
