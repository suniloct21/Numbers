import {showLab} from './lab.js';
let leaveLab;
import {setupSmart} from './smart.js';
import {setupMistakes,retryQuestion} from './mistakes.js';
import {showInsights} from "./insights.js";
import {showHistory, setupBackup} from './review.js';
import {captureAttempt, clearHistory} from './history.js';
import {topics,levels,question,check,analyze,isPrime,fibonacci,ranges} from './math.js';
import {load,save,record,finish,badges,fresh} from './storage.js';
const $=s=>document.querySelector(s), content=$('#content');
let playing=false, progress, page='home', game=null, timer=null, selected='square', deferredInstall=null, persistOK=true;
const names={lab:'Number Lab',smart:'Smart practice',mistakes:'Practice my mistakes',insights:'Learning dashboard',history:'Answer history',home:'Mission control',arena:'Mental math',speed:'Speed challenge',explore:'Number explorer',progress:'Achievements',settings:'Settings'};
const topicName=id=>topics.find(t=>t.id===id)?.name??'Mixed maths';
const fmt=n=>Number(n).toLocaleString('en-IN');
const accuracy=(c,t)=>t?Math.round(100*c/t):0;
const persist=()=>{persistOK=save(progress);top()};
function top(){$('#topXP').textContent=fmt(progress.xp);$('#topStreak').textContent=progress.bestStreak}
function intro(title,desc){return '<div class="pageIntro"><h1>'+title+'</h1><p>'+desc+'</p></div>'}
function stats(){return '<div class="stats"><div class="stat"><span>Stars earned</span><strong>'+fmt(progress.xp)+' XP</strong></div><div class="stat"><span>Correct answers</span><strong>'+fmt(progress.correct)+'</strong></div><div class="stat"><span>Accuracy</span><strong>'+accuracy(progress.correct,progress.total)+'%</strong></div></div>'}
function topicGrid(){return '<div class="topicGrid">'+topics.map(t=>'<button class="topic '+t.color+'" data-topic="'+t.id+'"><span class="topicIcon">'+t.icon+'</span><span><h3>'+t.name+'</h3><p>'+t.desc+'</p></span></button>').join('')+'</div>'}
function home(){content.innerHTML='<div class="hero"><div class="starfield"></div><div class="planet"></div><div class="hero-copy"><h1>Ready, <span>space explorer?</span></h1><p>Every number is a new discovery. Pick a mission and see where your curiosity takes you!</p><button class="primary" data-page="arena">✦ Start exploring</button></div></div>'+stats()+'<div class="sectionHead"><h2>Choose your mission</h2><p>10 maths worlds</p></div>'+topicGrid()+'<div class="sectionHead"><h2>More discoveries</h2></div><div class="topicGrid"><button class="topic mint" data-page="lab"><span class="topicIcon">±</span><span><h3>Number Lab</h3><p>Explore freely without scores</p></span></button><button class="topic violet" data-page="smart"><span class="topicIcon">✧</span><span><h3>Smart practice</h3><p>New questions and spaced reviews</p></span></button><button class="topic mint" data-page="mistakes"><span class="topicIcon">↻</span><span><h3>Practice my mistakes</h3><p>Try missed questions again</p></span></button><button class="topic orange" data-page="speed"><span class="topicIcon">⚡</span><span><h3>Speed challenge</h3><p>Race your own best</p></span></button><button class="topic blue" data-page="explore"><span class="topicIcon">◎</span><span><h3>Number explorer</h3><p>Discover hidden patterns</p></span></button><button class="topic yellow" data-page="progress"><span class="topicIcon">♜</span><span><h3>Achievements</h3><p>See your discoveries</p></span></button></div>'}
function selectOptions(){return topics.map(t=>'<option value="'+t.id+'" '+(selected===t.id?'selected':'')+'>'+t.name+'</option>').join('')}
function setup(speed){let learned=progress.skills[selected]?.level??1;content.innerHTML=intro(speed?'Speed challenge':'Mental math arena',speed?'Race against the clock — or try to beat your own personal best.':'Pick a topic and a challenge level. No time pressure, just discovery.')+'<form class="panel game" id="setup"><h2>Choose a mission</h2><div class="fieldgrid"><label class="field">Maths world<select id="topic">'+selectOptions()+'</select></label><label class="field">Difficulty<select id="level">'+levels.map((l,i)=>'<option value="'+i+'" '+(i===learned?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'+ (speed?'<label class="field">Time limit<select id="duration"><option>30</option><option selected>60</option><option>120</option></select> seconds</label>':'<label class="field">Questions<select id="duration"><option>5</option><option selected>10</option><option>20</option></select></label>')+'</div><p id="range"></p><label class="toggle"><input type="checkbox" id="adaptive" '+(speed?'':'checked')+'> Adapt difficulty to my answers</label><button class="primary" type="submit">Launch mission ✦</button></form><div class="sectionHead"><h2>Jump to a maths world</h2></div>'+topicGrid();
const update=()=>{let id=$('#topic').value,l=Number($('#level').value),r=ranges[id]?.[l];$('#range').textContent=r?(id==='root'?'Square roots with answers ':id==='multiply'?'First factor ':'Number range ')+r[0]+'–'+r[1]+(id==='multiply'&&l===1?' · second factor 100–999':''):'A rotating mix of all topics.'};
$('#topic').onchange=()=>{selected=$('#topic').value;$('#level').value=progress.skills[selected]?.level??1;update()};$('#level').onchange=update;update();$('#setup').onsubmit=e=>{e.preventDefault();start(speed)}}
function historyWarning(){
  $('#historyWarning').hidden=false;
}
function smart(){
  content.innerHTML=intro('Smart practice','An untimed mix of new questions and reviews from your saved answers.')+'<section class="panel" id="smartSetup"></section>';
  setupSmart($('#smartSetup'),progress.skills,(topic,size,plan)=>begin(false,topic,plan.first.level,size,false,null,plan));
}
function mistakes(){
  content.innerHTML=intro('Practice my mistakes','Solve a question to remove it from the list. Skipping keeps it for later.')+'<section class="panel" id="retrySetup"></section>';
  setupMistakes($('#retrySetup'),(queue,topic)=>begin(false,topic,queue[0].level,queue.length,false,queue));
}
function start(speed){
  selected=$('#topic').value;
  begin(speed,selected,Number($('#level').value),Number($('#duration').value),$('#adaptive').checked);
}
function begin(speed,topic,level,duration,adaptive,queue=null,plan=null){
  game={sessionId:crypto.getRandomValues(new Uint32Array(4)).join('-'),plan,mode:plan?'smart':queue?'mistakes':speed?'speed':'practice',queue,topic,level,initialLevel:level,duration,adaptive,correct:0,attempts:0,streak:0,skips:0,recent:[],q:null,answered:false,history:[],started:Date.now(),deadline:speed?Date.now()+duration*1000:null};next();if(speed){timer=setInterval(tick,100);tick()}}
function tick(){if(!game||game.mode!=='speed')return;let rem=Math.max(0,game.deadline-Date.now());if($('#clock'))$('#clock').textContent=Math.ceil(rem/1000)+'s';if($('#timebar'))$('#timebar').style.width=100*rem/(game.duration*1000)+'%';if(rem<=0)endGame()}
function next(){if(!game)return;if(game.mode!=='speed'&&game.attempts+game.skips>=game.duration){endGame();return}if(game.mode==='speed'&&Date.now()>=game.deadline){endGame();return}if(game.plan){
  const item=game.history.length ? game.plan.pick(game.history) : game.plan.first;
  if(!item){game.duration=game.history.length;endGame();return}
  game.level=item.level;
  game.q=item.q;
  game.label=item.label;
}else if(game.queue){
  const row=game.queue[game.attempts+game.skips];
  game.level=row.level;
  game.q=retryQuestion(row);
}else{
  let prev=game.q?.prompt;for(let i=0;i<8;i++){game.q=question(game.topic,game.level);if(game.q.prompt!==prev)break}}game.answered=false;renderQuestion();game.questionStarted=performance.now()}
function renderQuestion(){let g=game;content.innerHTML='<div class="game"><div class="gameTop"><button class="secondary" id="quit">End mission</button><strong>'+topicName(g.topic)+' · '+levels[g.level]+'</strong><strong id="clock">'+(g.mode==='speed'?g.duration+'s':(g.attempts+g.skips+1)+' / '+g.duration)+'</strong></div>'+(g.mode==='speed'?'<div class="timer"><div id="timebar" style="width:100%"></div></div>':'')+'<div class="panel"><p>'+topicName(g.q.topic)+(g.label?' · '+g.label:'')+'</p><div class="question"></div>'+(g.q.choices?'<div class="answers">'+g.q.choices.map(c=>'<button class="primary choice" data-value="'+c+'">'+c+'</button>').join('')+'</div>':'<form id="answerForm"><input class="answer" id="answer" inputmode="none" autocomplete="off" aria-label="Your answer" placeholder="Your answer" maxlength="20"><div class="keypad">'+['7','8','9','4','5','6','1','2','3','⌫','0','Clear'].map(k=>'<button type="button" data-key="'+k+'">'+k+'</button>').join('')+'</div><button class="primary" type="submit">Check answer</button></form>')+'<div id="feedback" class="feedback" role="status" aria-live="polite"></div><div class="answers"><button class="secondary" id="skip">Skip</button><button class="primary" id="next" hidden>Next question</button></div></div><div class="stats"><div class="stat"><span>Correct</span><strong>'+g.correct+'</strong></div><div class="stat"><span>Streak</span><strong>'+g.streak+'</strong></div><div class="stat"><span>Accuracy</span><strong>'+accuracy(g.correct,g.attempts)+'%</strong></div></div></div>';
$('.question').textContent=g.q.prompt;
$('#quit').onclick=endGame;$('#skip').onclick=()=>{if(!game||game.answered)return;game.skips++;game.streak=0;captureAttempt(game,null,false,true).catch(historyWarning);next()};$('#next').onclick=next;
if($('#answerForm')){$('#answerForm').onsubmit=e=>{e.preventDefault();if(game?.answered){next();return}submit($('#answer').value)};if(matchMedia('(pointer: coarse)').matches)$('#answer').readOnly=true;document.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{const el=$('#answer');if(el.disabled)return;const k=b.dataset.key;el.value=k==='⌫'?el.value.slice(0,-1):k==='Clear'?'':(el.value+k).slice(0,20);el.focus()});if(matchMedia('(pointer:fine)').matches)$('#answer').focus()}document.querySelectorAll('.choice').forEach(b=>b.onclick=()=>submit(b.dataset.value));if(g.mode==='speed')tick()}
function submit(value){let g=game;if(!g||g.answered||String(value).trim()==='')return;if(g.mode==='speed'&&Date.now()>=g.deadline){endGame();return}if(!g.q.choices&&!/^[+-]?\d+$/.test(String(value).replace(/,/g,'').trim())){$('#feedback').textContent='Enter a whole number.';return}let ok=check(g.q,value);g.answered=true;g.attempts++;g.streak=ok?g.streak+1:0;if(ok)g.correct++;captureAttempt(g,value,ok).catch(historyWarning);let changed=record(progress,g.q.topic,ok,g.streak,g.adaptive,g.level);if(g.adaptive&&g.topic!=='mixed')g.level=changed;else if(g.adaptive){g.recent.push(ok);if(g.recent.length===5){let score=g.recent.filter(Boolean).length;g.level=Math.max(0,Math.min(3,g.level+(score===5?1:score<=2?-1:0)));g.recent=[]}}persist();let fb=$('#feedback');fb.className='feedback '+(ok?'good':'wrong');fb.textContent=ok?'Brilliant! +10 XP ✦':'Good try! '+g.q.explain;document.querySelectorAll('#answerForm input,#answerForm button,.choice').forEach(b=>b.disabled=true);if(matchMedia('(pointer: coarse)').matches && $('#answerForm')){
  $('#answerForm .keypad').hidden=true;
  $('#answerForm [type=submit]').hidden=true;
}
$('#skip').hidden=true;$('#next').hidden=false;$('#next').focus();let values=document.querySelectorAll('.game .stat strong');values[0].textContent=g.correct;values[1].textContent=g.streak;values[2].textContent=accuracy(g.correct,g.attempts)+'%'}
function endGame(){if(!game)return;clearInterval(timer);timer=null;let g=game;game=null;let s={sessionId:g.sessionId,mode:g.mode,topic:g.topic,level:g.initialLevel,duration:g.duration,adaptive:g.adaptive,correct:g.correct,attempts:g.attempts,skips:g.skips,seconds:Math.round((Date.now()-g.started)/1000),completed:g.mode!=='speed'||Date.now()>=g.deadline,date:new Date().toISOString()};if(g.attempts||g.skips||g.mode==='speed'){finish(progress,s);persist()}content.innerHTML='<div class="game panel"><span style="font-size:54px;color:var(--yellow)">✦</span><h1>Mission complete!</h1><p>Every attempt helps you discover something new.</p><div class="stats"><div class="stat"><span>Correct</span><strong>'+g.correct+'/'+g.attempts+'</strong></div><div class="stat"><span>Accuracy</span><strong>'+accuracy(g.correct,g.attempts)+'%</strong></div><div class="stat"><span>XP earned</span><strong>+'+g.correct*10+'</strong></div></div><p class="space">'+g.skips+' skipped · '+s.seconds+' seconds</p><div class="answers"><button class="primary" id="again">Play again</button>'+(!g.queue&&g.attempts>g.correct?'<button class="secondary" data-page="mistakes">Practice my mistakes</button>':'')+'<button class="secondary" data-page="progress">Achievements</button></div></div><div class="sectionHead"><h2>Mission review</h2></div><div class="panel" id="review"></div>';let review=$('#review');if(!g.history.length)review.textContent='No questions answered yet.';g.history.forEach(r=>{let row=document.createElement('div');row.className='session';let a=document.createElement('span'),b=document.createElement('span');a.textContent=r.prompt+' = '+r.expected;b.textContent=r.skipped?'Skipped':r.correct?'Correct ✦':'Your answer: '+r.given;row.append(a,b);review.append(row)});if(g.plan){
  $('#again').textContent='See review plan';
  $('#again').onclick=smart;
  $('.game h1').textContent='Smart practice complete';
}else if(g.queue){
  $('#again').textContent='Check remaining mistakes';
  $('.game h1').textContent=g.correct+' of '+g.duration+' solved';
  $('#again').onclick=mistakes;
}else $('#again').onclick=()=>setup(g.mode==='speed')}
function explore(){content.innerHTML=intro('Number explorer','Pick a number and discover its hidden properties. Just for fun — no scores.')+'<div class="exploreGrid"><div class="panel"><h2>Number laboratory</h2><form id="inspect" class="fieldgrid"><label class="field">Number (1–1,000,000)<input id="number" type="number" inputmode="numeric" enterkeyhint="done" min="1" max="1000000" step="1" value="127" required></label><button class="primary" type="submit">Discover</button></form><div id="facts" class="factList"></div></div><div class="panel"><h2>Prime constellation</h2><p>Green numbers are prime. Tap any number to inspect it.</p><div class="numberGrid">'+Array.from({length:100},(_,i)=>'<button data-num="'+(i+1)+'" class="'+(isPrime(i+1)?'prime':'')+'">'+(i+1)+'</button>').join('')+'</div></div><div class="panel"><h2>Fibonacci galaxy</h2><p>Each number is the sum of the previous two.</p><div class="sequence" id="fib"></div><button class="secondary" id="moreFib">Show more</button></div><div class="panel"><h2>Universe of big numbers</h2><p>Jump through powers of ten.</p><label class="field space">Power of ten <input id="power" type="range" min="0" max="100" value="6"></label><div id="big" class="question" style="font-size:1.55rem"></div><p id="bigName"></p></div></div>';
function inspect(n){if(!Number.isInteger(n)||n<1||n>1000000)return;let a=analyze(n);$('#facts').innerHTML=[['Prime?',a.prime?'Yes':'No'],['Parity',a.parity],['Square',a.square],['Cube',a.cube],['Square root',Number.isInteger(a.root)?a.root:a.root.toFixed(5)+' ≈'],['Factors',a.factors.join(', ')]].map(([k,v])=>'<div class="fact"><small>'+k+'</small><strong>'+v+'</strong></div>').join('');document.querySelectorAll('[data-num]').forEach(b=>b.classList.toggle('selected',Number(b.dataset.num)===n))}
$('#inspect').onsubmit=e=>{e.preventDefault();const input=$('#number');
  inspect(input.valueAsNumber);
  if(matchMedia('(pointer: coarse)').matches)input.blur();
};document.querySelectorAll('[data-num]').forEach(b=>b.onclick=()=>{$('#number').value=b.dataset.num;inspect(Number(b.dataset.num))});inspect(127);
let count=12;function fib(){$('#fib').innerHTML=fibonacci(count).map(n=>'<span>'+n+'</span>').join('');$('#moreFib').disabled=count===60}$('#moreFib').onclick=()=>{count=Math.min(60,count+8);fib()};fib();function big(){let n=Number($('#power').value),map={0:'One',1:'Ten',2:'Hundred',3:'Thousand',5:'Lakh',6:'Million',7:'Crore',9:'Billion',12:'Trillion',15:'Quadrillion',18:'Quintillion',21:'Sextillion',100:'Googol'};$('#big').textContent=10n**BigInt(n);$('#bigName').textContent='10 to the power '+n+' · '+(map[n]??n+' zeros')}$('#power').oninput=big;big()}
function achievements(){content.innerHTML=intro('Your achievements','Celebrate your own progress, one discovery at a time.')+stats()+'<div class="sectionHead"><h2>Mission badges</h2><p>'+badges(progress).filter(b=>b.earned).length+' of 6 earned</p></div><div class="badges">'+badges(progress).map(b=>'<div class="badge '+(b.earned?'':'locked')+'"><span class="medal">'+b.icon+'</span><h3>'+b.name+'</h3><p>'+b.desc+'</p><p>'+(b.earned?'Unlocked':'Not yet unlocked')+'</p></div>').join('')+'</div><div class="sectionHead"><h2>Maths world progress</h2></div><div class="panel">'+topics.filter(t=>t.id!=='mixed').map(t=>{let s=progress.skills[t.id],a=s?accuracy(s.correct,s.total):0;return '<div class="skillrow"><span>'+t.name+'<br><small class="muted">'+(s?levels[s.level]+' · '+s.correct+'/'+s.total:'Not played')+'</small></span><div class="bar"><div style="width:'+a+'%"></div></div><span>'+a+'%</span></div>'}).join('')+'</div><div class="sectionHead"><h2>Speed personal bests</h2></div><div class="panel">'+(Object.entries(progress.bests).length?Object.entries(progress.bests).map(([k,v])=>{let [t,d,l,a]=k.split('-');return '<div class="session"><span>'+topicName(t)+' · '+d+'s · '+levels[l]+' · '+a+'</span><strong>'+v+' correct</strong></div>'}).join(''):'<p>Finish a speed challenge to set your first personal best.</p>')+'</div><div class="sectionHead"><h2>Recent missions</h2></div><div class="panel">'+(progress.sessions.length?progress.sessions.slice(0,10).map(s=>'<div class="session"><span>'+topicName(s.topic)+' · '+(s.mode==='speed'?'Speed':s.mode==='smart'?'Smart practice':s.mode==='mistakes'?'Mistakes':'Practice')+'<br><small class="muted">'+new Date(s.date).toLocaleDateString()+'</small></span><span>'+s.correct+'/'+s.attempts+' correct · '+s.seconds+'s</span></div>').join(''):'<p>Your missions will appear here once you play.</p>')+'</div>'}
function settings(){content.innerHTML=intro('Settings','Your playground stays on this device.')+'<div class="panel"><h2>Progress and privacy</h2><p class="space">Google sign-in controls family access. Everyone using this browser shares its local progress. This browser saves scores, questions, answers, skips and response times locally. Export progress includes scores and session summaries only. Reset clears progress and challenge answers. Number Lab has separate history controls.</p><div class="answers"><button class="secondary" data-page="history">Answer history</button><button class="secondary" id="export">Export progress</button><button class="secondary danger" id="reset">Reset progress</button></div><p id="settingsStatus" role="status">'+(persistOK?'':'Browser storage is unavailable; progress may not survive a reload.')+'</p></div><div class="panel space"><h2>Backup and restore</h2><p>Save all scores and answer history in one JSON file. Restore replaces the data on this device.</p><div class="answers"><button class="primary" id="backup">Download backup</button><button class="secondary" id="restore">Restore backup</button><input hidden type="file" id="restoreFile" accept=".json,application/json"></div><p role="status" id="backupStatus"></p></div><div class="panel space"><h2>Offline play</h2><p class="space">Sign in online first. Offline play needs a saved session and cached files. On iPhone or iPad, use Safari Share → Add to Home Screen. On compatible desktop or Android browsers, use the browser install menu.</p></div>';setupBackup($('#backup').closest('.panel'),()=>progress,p=>{
  progress=p;
  persistOK=true;
  top();
  $('#settingsStatus').textContent='';
});
$('#export').onclick=()=>{let blob=new Blob([JSON.stringify(progress,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='numberverse-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};$('#reset').onclick=async()=>{
  if(!confirm('Reset all progress and answer history on this device?'))return;
  const status=$('#settingsStatus');
  progress=fresh();
  persist();
  const saved=persistOK;
  try{
    await clearHistory();
    status.textContent=saved?'Progress and answer history reset.':'Answer history cleared. Could not save progress reset.';
  }catch{
    status.textContent=saved?'Progress reset. Could not clear answer history.':'Could not reset progress or answer history.';
  }
}}
function navigate(p){if(!playing)return;if(!names[p])p='home';if(game){if(!confirm('Leave this mission? Answered questions stay saved.'))return;clearInterval(timer);timer=null;game=null}leaveLab?.();
  leaveLab=undefined;
  document.body.classList.toggle('lab-open',p==='lab');
  page=p;$('#breadcrumb').textContent=names[p];document.querySelectorAll('nav button').forEach(b=>{b.classList.toggle('active',b.dataset.page===p);if(b.dataset.page===p)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});if(p==='home')home();else if(p==='arena'||p==='speed')setup(p==='speed');else if(p==='lab')leaveLab=showLab(content);else if(p==='explore')explore();else if(p==='smart')smart();else if(p==='mistakes')mistakes();else if(p==='insights'){
  content.innerHTML=intro('Learning dashboard','Based on saved answers. Average time includes pauses. Skips are excluded from accuracy and timing.')+'<div id="insights"></div>';
  showInsights($('#insights'));
}else if(p==='history'){
  content.innerHTML=intro('Answer history','Newest first · Local time · Full backups are available in Settings.')+'<div id="reviewHistory"></div>';
  showHistory($('#reviewHistory'));
}else if(p==='progress')achievements();else settings();content.focus({preventScroll:true});window.scrollTo(0,0)}
document.addEventListener('click',e=>{if(!playing)return;let b=e.target.closest('[data-page],[data-topic]');if(!b)return;if(b.dataset.topic){selected=b.dataset.topic;navigate(page==='speed'?'speed':'arena')}else navigate(b.dataset.page)});$('.brand').onclick=e=>{e.preventDefault();navigate('home')};window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;$('#install').hidden=false});$('#install').onclick=async()=>{if(deferredInstall){await deferredInstall.prompt();deferredInstall=null;$('#install').hidden=true}};if('serviceWorker'in navigator&&['http:','https:'].includes(location.protocol))navigator.serviceWorker.register('./sw.js',{type:'module',updateViaCache:'none'}).catch(()=>{});
export function startPlay(){
  progress=load();
  persistOK=true;
  playing=true;
  top();
  navigate('home');
}

export function stopPlay(){
  playing=false;
  clearInterval(timer);
  timer=game=progress=null;
  leaveLab?.();
  leaveLab=undefined;
  selected='square';
  document.body.classList.remove('lab-open');
  content.replaceChildren();
  $('#historyWarning').hidden=true;
  $('#topXP').textContent=$('#topStreak').textContent='0';
}
