import {calculate} from './lab-math.js';
import {labLog} from './lab-log.js';

const labels={'x²':'Square','x³':'Cube','√':'Square root','∛':'Cube root',
  '+':'Add','−':'Subtract','×':'Multiply','÷':'Divide','⌫':'Backspace','=':'Equals','.':'Decimal point'};
function keys(values,style) {
  return '<div class="lab-row '+style+'">'+values.map(k=>
    '<button type="button" data-key="'+k+'" aria-label="'+(labels[k]||k)+'">'+k+'</button>'
  ).join('')+'</div>';
}

export function showLab(root) {
  root.innerHTML=`<section class="lab" aria-label="Number Lab">
    <div class="lab-screen">
      <button class="lab-status" aria-controls="lab-toggle"></button>
      <div class="lab-expression" tabindex="0"></div>
      <output aria-label="Result" tabindex="0">0</output>
      <div class="lab-error" role="alert"></div>
    </div>
    ${keys(['x²','x³','√','∛'],'powers')}
    ${keys(['+','−','×','÷'],'operators')}
    ${keys(['Clear','⌫'],'utility')}
    ${keys(['7','8','9','4','5','6','1','2','3','0','.','='],'digits')}
    <aside class="panel lab-privacy">
      <p role="status"></p>
      <button class="secondary" id="lab-toggle"></button>
      <button class="secondary" id="lab-delete">Clear Lab history</button>
      <details><summary>Parent observations</summary>
        <p>These observations describe play, not ability. Sizes count digits before the decimal. A retry is a calculation completed after a correction or error.</p>
        <div id="lab-summary"></div>
        <button class="secondary" id="lab-export">Export observations</button>
      </details>
    </aside>
  </section>`;
  const lab=root.querySelector('.lab');
  const find=s=>lab.querySelector(s);
  const screen=find('output'), expression=find('.lab-expression'), error=find('.lab-error');
  const toggle=find('#lab-toggle'), summary=find('#lab-summary');
  find('.lab-status').onclick=()=>toggle.focus();
  let storage;
  try {storage=window.localStorage;} catch {}
  const log=labLog(storage,refresh);
  function refresh(){
    find('[role=status]').textContent=log.failed?'History unavailable. You can keep playing.':
      log.active?'History on. This device remembers maths steps, number sizes, edits and when you play. It forgets old steps after 2,000 events.':
      'History off. Turn it on to save maths steps, number sizes, edits and play times here. Your exact numbers stay out of history.';
    find('.lab-status').textContent=log.active?'● History on':'History off';
    toggle.textContent=log.active?'Pause history':'Turn on history';
    const data=log.summary();
    find('#lab-export').disabled=!data;
    summary.replaceChildren();
    if (!data) { summary.textContent='History unavailable.'; return; }
    const entries=map=>Object.entries(map).map(([k,n])=>k+' × '+n).join(' · ')||'None yet';
    for (const line of ['Operations used in calculations — '+entries(data.operations),
      'Input sizes — '+entries(data.sizes),'Square then square root — '+data.squares,
      'Cube then cube root — '+data.cubes,'Retries — '+data.retries]) {
      const p=document.createElement('p');
      p.textContent=line;
      summary.append(p);
    }
  }
  toggle.onclick=log.toggle;
  find('#lab-delete').onclick=()=>{
    if (confirm('Delete all Number Lab history on this device and turn history off?')) log.clear();
  };
  find('#lab-export').onclick=()=>{
    const data=log.summary();
    if (!data) return;
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify({observations:data},null,2)],{type:'application/json'}));
    link.download='number-lab-observations.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),10000);
  };
  let entry='',left='',pending='',done=false,approx=false,line='';
  function paint(){
    expression.textContent=pending?left+' '+pending:line;
    screen.textContent=(approx?'≈ ':'')+(entry||left||'0');
    screen.scrollLeft=screen.scrollWidth;
    expression.scrollLeft=expression.scrollWidth;
  }
  function solve(op,args){
    const result=calculate(args[0],op,args[1]);
    log.complete(op,args);
    entry=result.value;
    approx=result.approximate;
    done=true;
  }
  function press(k) {
    error.textContent='';
    try {
      if (k==='Clear') {
        entry=left=pending=line='';
        done=approx=false;
        log.edit('clear');
      } else if (k==='⌫') {
        if (!entry && pending) {entry=left;left=pending='';}
        else entry=approx?'':entry.slice(0,-1);
        if (entry==='-') entry='';
        done=approx=false;
        line='';
        log.edit('correction');
      } else if (/^[0-9.]$/.test(k)) {
        if (done) {entry=line='';done=approx=false;log.fresh();}
        if (entry.length>=100) throw Error('Up to 100 characters per entry.');
        if (k==='.' && entry.includes('.')) throw Error('One decimal point per number.');
        entry=k==='.'&&!entry?'0.':entry==='0'&&k!=='.'?k:entry+k;
      } else {
        if (approx) throw Error('Rounded result. Enter a new number.');
        if (k==='=' && !pending) return;
        if (k!=='=') log.operation(k);
        if (['x²','x³','√','∛'].includes(k)) {
          if (pending && !entry) throw Error('Enter the second number first.');
          const value=entry||'0';
          solve(k,[value]);
          line=(k==='x²'||k==='x³'?'('+value+')'+k.slice(1):k+value)+' =';
        } else {
          if (pending && !entry) {
            if (k==='=') throw Error('Enter the second number first.');
            pending=k;
            log.edit('correction');
          } else {
            if (pending) {
              const rhs=entry;
              solve(pending,[left,rhs]);
              line=left+' '+pending+' '+rhs+' =';
              left=pending='';
            }
            if (k!=='=' && !approx) {
              left=entry||'0';
              pending=k;
              entry=line='';
              done=false;
              log.fresh();
            }
          }
        }
      }
    } catch (e) {
      error.textContent=e.message;
      log.edit('error');
    }
    paint();
  }
  lab.onclick=e=>{if (e.target.dataset.key) press(e.target.dataset.key);};
  function keyboard(e) {
    if (e.ctrlKey||e.altKey||e.metaKey||e.target.closest('.lab-privacy')) return;
    if (e.key==='Enter' && e.target.closest('button')) return;
    const k=({Enter:'=',Escape:'Clear',Backspace:'⌫','*':'×','/':'÷','-':'−'})[e.key]||e.key;
    if (/^[0-9.+−×÷=]$/.test(k)||k==='Clear'||k==='⌫') {e.preventDefault();press(k);}
  }
  const onHide=()=>log.close(), onShow=e=>{if(e.persisted)log.open();};
  window.addEventListener('pagehide',onHide);
  window.addEventListener('pageshow',onShow);
  root.addEventListener('keydown',keyboard);
  log.open();
  return ()=>{
    log.close();
    root.removeEventListener('keydown',keyboard);
    window.removeEventListener('pagehide',onHide);
    window.removeEventListener('pageshow',onShow);
  };
}
