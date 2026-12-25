export const topics=[
 {id:'square',name:'Squares',icon:'x²',desc:'Find the power of two',color:'violet'},
 {id:'cube',name:'Cubes',icon:'x³',desc:'Think in three dimensions',color:'pink'},
 {id:'root',name:'Square roots',icon:'√',desc:'Reverse the square',color:'mint'},
 {id:'multiply',name:'Multiplication',icon:'×',desc:'Big numbers, quick minds',color:'blue'},
 {id:'divide',name:'Division',icon:'÷',desc:'Split and conquer',color:'orange'},
 {id:'prime',name:'Prime numbers',icon:'π',desc:'Spot the primes',color:'yellow'},
 {id:'add',name:'Addition',icon:'+',desc:'Add up the stars',color:'mint'},
 {id:'subtract',name:'Subtraction',icon:'−',desc:'Find the difference',color:'blue'},
 {id:'factors',name:'Factors',icon:'#',desc:'Find the missing factor',color:'violet'},
 {id:'mixed',name:'Mixed maths',icon:'✦',desc:'A little of everything',color:'pink'}
];
export const levels=['Explorer','Challenger','Master','Legend'];
export const ranges={square:[[2,99],[100,400],[401,999],[1000,9999]],cube:[[2,15],[16,50],[51,100],[101,200]],root:[[2,20],[21,100],[101,400],[401,999]],prime:[[2,50],[51,200],[201,1000],[1001,3000]],multiply:[[10,49],[10,99],[100,999],[1000,9999]],divide:[[2,12],[12,99],[100,999],[1000,9999]],add:[[10,99],[100,999],[1000,9999],[10000,99999]],subtract:[[10,99],[100,999],[1000,9999],[10000,99999]],factors:[[2,12],[13,50],[51,100],[101,300]]};
export function isPrime(n){if(!Number.isSafeInteger(n)||n<2)return false;if(n%2===0)return n===2;for(let i=3;i*i<=n;i+=2)if(n%i===0)return false;return true}
export function factors(n){let a=[];for(let i=1;i*i<=n;i++)if(n%i===0){a.push(i);if(i*i!==n)a.push(n/i)}return a.sort((x,y)=>x-y)}
export function question(topic,level=1,rng=Math.random){level=Math.max(0,Math.min(3,level));const pick=(a,b)=>a+Math.floor(rng()*(b-a+1));if(topic==='mixed')topic=topics[pick(0,8)].id;const [lo,hi]=ranges[topic][level];let n=pick(lo,hi),m=pick(lo,hi);let q={topic};
 switch(topic){
 case 'square':return {...q,prompt:n+'²',answer:n*n,explain:n+' × '+n+' = '+n*n};
 case 'cube':return {...q,prompt:n+'³',answer:n**3,explain:n+' × '+n+' × '+n+' = '+n**3};
 case 'root':return {...q,prompt:'√'+n*n,answer:n,explain:n+'² = '+n*n};
 case 'prime':return {...q,prompt:'Is '+n+' prime?',answer:isPrime(n)?'yes':'no',choices:['Yes','No'],explain:isPrime(n)?n+' has exactly two factors.':n+' has factors '+factors(n).join(', ')};
 case 'multiply':if(level===1)m=pick(100,999);return {...q,prompt:n+' × '+m,answer:n*m,explain:n+' × '+m+' = '+n*m};
 case 'divide':return {...q,prompt:n*m+' ÷ '+m,answer:n,explain:m+' × '+n+' = '+n*m};
 case 'add':return {...q,prompt:n+' + '+m,answer:n+m,explain:'The sum is '+(n+m)};
 case 'subtract':return {...q,prompt:Math.max(n,m)+' − '+Math.min(n,m),answer:Math.abs(n-m),explain:'The difference is '+Math.abs(n-m)};
 case 'factors':return {...q,prompt:m+' × ? = '+n*m,answer:n,explain:n*m+' ÷ '+m+' = '+n};
 }}
export function check(q,value){let s=String(value).trim().toLowerCase().replace(/,/g,'');return typeof q.answer==='string'?s===q.answer:/^[-+]?\d+$/.test(s)&&Number(s)===q.answer}
export function nextLevel(level,recent){if(recent.length<5)return level;const count=recent.slice(-5).filter(Boolean).length;return Math.max(0,Math.min(3,level+(count===5?1:count<=2?-1:0)))}
export function fibonacci(count){let a=0n,b=1n,out=[];for(let i=0;i<count;i++){out.push(a.toString());[a,b]=[b,a+b]}return out}
export function analyze(n){return {prime:isPrime(n),factors:factors(n),square:(BigInt(n)**2n).toString(),cube:(BigInt(n)**3n).toString(),root:Math.sqrt(n),parity:n%2?'Odd':'Even'}}
