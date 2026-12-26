const key='numberverse.lab.v1';
const preference=key+'.enabled';

export function sizeBand(value) {
  const length=value.replace(/^-/,'').split('.')[0].length;
  return length===1?'1 digit':length<=3?'2–3 digits':length<=6?'4–6 digits':'7+ digits';
}

export function observations(events) {
  const operations=new Map(), sizes=new Map();
  const add=(map,name)=>map.set(name,(map.get(name)||0)+1);
  let squares=0,cubes=0,retries=0;
  for (const e of events) {
    if (e.type!=='completed') continue;
    add(operations,e.op);
    for (const size of e.sizes) add(sizes,size);
    if (e.pair==='square') squares++;
    if (e.pair==='cube') cubes++;
    if (e.retry) retries++;
  }
  return {operations:Object.fromEntries(operations),sizes:Object.fromEntries(sizes),squares,cubes,retries};
}

export function labLog(storage,changed) {
  let active=false, failed=false, previous='', retry=false;
  const read=()=>JSON.parse(storage.getItem(key)||'[]');
  function fail() {
    active=false;
    failed=true;
    changed();
  }
  function event(type,details={}) {
    if (!active) return;
    try {
      if (storage.getItem(preference)!=='yes') {active=false;changed();return;}
      const events=read();
      events.push({type,at:new Date().toISOString(),...details});
      storage.setItem(key,JSON.stringify(events.slice(-2000)));
      changed();
    } catch { fail(); }
  }
  function boundary(type) {
    previous='';
    retry=false;
    event(type);
  }
  function toggle() {
    try {
      if (active) boundary('end');
      const enable=!active && !failed;
      storage.setItem(preference,enable?'yes':'no');
      active=enable;
      failed=false;
      if (active) boundary('start');
      changed();
    } catch { fail(); }
  }
  return {
    get active(){return active;},
    get failed(){return failed;},
    summary(){try{return observations(read());}catch{return null;}},
    open(){
      try {
        active=storage.getItem(preference)==='yes';
        if (active) boundary('start');
      } catch { fail(); }
      changed();
    },
    close(){boundary('end');active=false;},
    toggle,
    clear(){
      try {
        storage.removeItem(key);
        storage.removeItem(preference);
        active=failed=retry=false;
        previous='';
        changed();
      } catch { fail(); }
    },
    operation(op){event('operation',{op});},
    edit(type){
      previous='';
      if (type==='correction'||type==='error') retry=true;
      if (type==='clear') retry=false;
      event(type);
    },
    fresh(){previous='';},
    complete(op,values){
      if (!active) return;
      const pair=previous==='x²' && op==='√'?'square':previous==='x³' && op==='∛'?'cube':'';
      event('completed',{op,sizes:values.map(sizeBand),pair,retry});
      previous=op;
      retry=false;
    }
  };
}
