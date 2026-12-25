import {readHistory} from './history.js';
import {topics} from './math.js';

const names = new Map(topics.map(t => [t.id,t.name]));
const empty = () => ({answered:0, correct:0, skipped:0, ms:0});
function add(group, row) {
  if (row.skipped) group.skipped++;
  else {
    group.answered++;
    if (row.correct) group.correct++;
    group.ms += row.responseMs;
  }
}
function bucket(map,key) {
  if (!map.has(key)) map.set(key,empty());
  return map.get(key);
}
const rate = g => g.correct/g.answered;
const seconds = g => g.ms/g.answered/1000;
const accuracy = g => g.answered ? Math.round(100*rate(g))+'%' : '—';
const speed = g => g.answered ? seconds(g).toFixed(1)+' s' : '—';
const misses = g => g.answered-g.correct;
function midnight(date,offset=0) {
  return +new Date(date.getFullYear(),date.getMonth(),date.getDate()+offset);
}

export function analyzeHistory(rows,days=7,mode='',now=new Date()) {
  const start = days ? midnight(now,1-days) : -Infinity;
  const before = days ? midnight(now,1-2*days) : -Infinity;
  const current=empty(), previous=empty(), subjects=new Map(), daily=new Map(), questions=new Map();
  for (const row of rows) {
    if (mode && row.mode!==mode) continue;
    const date = new Date(row.submittedAt);
    if (+date<before || +date>+now) continue;
    if (+date<start) {
      add(previous,row);
      continue;
    }
    add(current,row);
    add(bucket(subjects,row.topic),row);
    add(bucket(daily,midnight(date)),row);
    if (row.skipped) continue;
    const q = bucket(questions,JSON.stringify([row.topic,row.prompt]));
    add(q,row);
    if (!row.correct && (!q.lastMiss || +date>=Date.parse(q.lastMiss.submittedAt))) q.lastMiss=row;
  }
  const mistakes = [...questions.values()].filter(q=>q.lastMiss)
    .sort((a,b)=>misses(b)-misses(a) || Date.parse(b.lastMiss.submittedAt)-Date.parse(a.lastMiss.submittedAt));
  const ranking = [...subjects].sort(([,a],[,b])=>misses(b)-misses(a) || b.skipped-a.skipped);
  return {current,previous,ranking,mistakes,days:[...daily].sort(([a],[b])=>b-a)};
}

function comparison(current,previous,days) {
  if (!days) return 'All saved answer history';
  if (!current.answered || !previous.answered) return 'A comparison needs answers in both periods.';
  const signed = n => (n>0?'+':'')+n;
  const points = Math.round((rate(current)-rate(previous))*100);
  const time = Number((seconds(current)-seconds(previous)).toFixed(1));
  return 'Compared with the previous '+days+' days · Accuracy '+signed(points)+' percentage points · Average time '+signed(time)+' s';
}

function performanceRow(label,g) {
  return `<div class="performance"><strong>${label}</strong><b>${accuracy(g)}</b>
    <div class="bar"><div style="width:${g.answered?accuracy(g):'0%'}"></div></div>
    <small>${g.correct} of ${g.answered} correct · ${g.skipped} skipped · ${speed(g)} avg</small></div>`;
}

function render(root,report,days) {
  const {current:g,previous,ranking,mistakes}=report;
  if (!ranking.length) {
    root.innerHTML='<div class="panel space">No saved questions for this selection. Try another period or play a mission.</div>';
    return;
  }
  const [topic,focus]=ranking[0];
  const reason = misses(focus) ? misses(focus)+' incorrect out of '+focus.answered+' answered'
    : focus.skipped ? focus.skipped+' skipped' : '';
  root.innerHTML = `
    <div class="stats">
      <div class="stat"><span>Accuracy</span><strong>${accuracy(g)}</strong><small>${g.correct} of ${g.answered} correct</small></div>
      <div class="stat"><span>Avg time</span><strong>${speed(g)}</strong><small>Per answer</small></div>
      <div class="stat"><span>Skipped</span><strong>${g.skipped}</strong><small>Counted separately</small></div>
    </div>
    <p class="muted space">${comparison(g,previous,days)}</p>
    <section class="panel suggestion">
      <div><h2>${reason?'Try '+names.get(topic)+' next':'Every answer was correct!'}</h2>
      <p>${reason || 'Try a new topic or increase the difficulty.'}</p></div>
      <button class="primary" ${reason?'data-topic="'+topic+'"':'data-page="arena"'}>Choose practice</button>
    </section>
    <div class="breakdowns">
      <section class="panel"><h2>By topic</h2>${ranking.map(([id,s])=>performanceRow(names.get(id),s)).join('')}</section>
      <section class="panel"><h2>Daily progress</h2><div class="daily" tabindex="0">${report.days.map(([day,s])=>performanceRow(new Date(day).toLocaleDateString(),s)).join('')}</div></section>
    </div>
    <div class="historyBar"><h2>Questions to revisit</h2><button class="primary" data-page="mistakes">Practice my mistakes</button><button class="secondary" data-page="history">Answer history</button></div>
    <section class="panel mistakes"></section>`;
  const list=root.querySelector('.mistakes');
  if (!mistakes.length) list.textContent='No incorrect answers in this selection.';
  else {
    const note=document.createElement('p');
    note.textContent='Up to 10 questions, most mistakes first. Each shows the last incorrect answer.';
    list.append(note);
  }
  for (const q of mistakes.slice(0,10)) {
    const a=q.lastMiss;
    const item=document.createElement('article');
    item.className='attempt';
    item.innerHTML='<small></small><strong></strong><span></span><b class="Incorrect"></b>';
    const [meta,prompt,answer,badge]=item.children;
    meta.textContent=names.get(a.topic)+' · '+q.answered+' answered · '+accuracy(q)+' correct';
    prompt.textContent=a.prompt;
    answer.textContent='Last incorrect answer  '+a.given+'  ·  Correct answer  '+a.expected;
    badge.textContent=misses(q)+' incorrect';
    list.append(item);
  }
}

export async function showInsights(root) {
  root.innerHTML=`<div class="filters panel">
    <label>Period<select><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="0">All time</option></select></label>
    <label>Mode<select><option value="">All modes</option><option value="practice">Practice</option><option value="speed">Speed</option><option value="mistakes">Mistakes</option><option value="smart">Smart practice</option></select></label>
    </div><div class="report">Loading history…</div>`;
  const [period,mode]=root.querySelectorAll('select');
  const report=root.querySelector('.report');
  let rows;
  try { rows=await readHistory(); }
  catch { report.textContent='Unable to load answer history. Check browser storage and try again.'; return; }
  function refresh() {
    const days=Number(period.value);
    render(report,analyzeHistory(rows,days,mode.value),days);
  }
  period.onchange=mode.onchange=refresh;
  refresh();
}
