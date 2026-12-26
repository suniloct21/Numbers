// Decimal text stays exact through BigInt arithmetic. Irrational roots and
// non-terminating quotients are visibly approximate and cannot feed another step.
function decimal(value) {
  if (!/^-?\d+\.?\d*$/.test(value) || value.length > 305) throw Error('Enter a shorter number.');
  const [integer, fraction=''] = value.split('.');
  return [BigInt(integer+fraction), fraction.length];
}

function format(n, scale, approximate=false) {
  const digits = (n<0n ? -n : n).toString().padStart(scale+1,'0');
  let value = scale ? (digits.slice(0,-scale)+'.'+digits.slice(-scale)).replace(/\.?0+$/,'') : digits;
  if (value.length>302) throw Error('Result too long. Try smaller numbers.');
  if (approximate && !n) throw Error('Too small to display accurately.');
  if (n<0n) value='-'+value;
  return {value, approximate};
}

const ten = n => 10n**BigInt(n);
function root(n, scale, power) {
  if (n<0n && power===2) throw Error('A negative number has no real square root.');
  const places=Math.max(16,Math.ceil(scale/power));
  const target=(n<0n?-n:n)*ten(places*power-scale);
  const exponent=BigInt(power);
  let lo=0n, hi=target+1n;
  while (hi-lo>1n) {
    const mid=(lo+hi)/2n;
    if (mid**exponent<=target) lo=mid;
    else hi=mid;
  }
  const exact=lo**exponent===target;
  if ((2n*lo+1n)**exponent<=target*2n**exponent) lo++;
  return format(n<0n?-lo:lo,places,!exact);
}

export function calculate(a,op,b) {
  const [x,i]=decimal(a);
  if (op==='x²') return format(x*x,i*2);
  if (op==='x³') return format(x*x*x,i*3);
  if (op==='√' || op==='∛') return root(x,i,op==='√'?2:3);
  const [y,j]=decimal(b);
  const scale=Math.max(i,j);
  const left=x*ten(scale-i), right=y*ten(scale-j);
  if (op==='+') return format(left+right,scale);
  if (op==='−') return format(left-right,scale);
  if (op==='×') return format(x*y,i+j);
  if (op!=='÷') throw Error('Choose an operation.');
  if (!right) throw Error('Cannot divide by zero.');
  const sign=left*right<0n?-1n:1n;
  const numerator=left<0n?-left:left, denominator=right<0n?-right:right;
  let places=0, scaled=numerator;
  while (scaled%denominator && places<302) { scaled*=10n; places++; }
  if (scaled%denominator===0n) return format(sign*(scaled/denominator),places);
  return format(sign*((numerator*ten(16)+denominator/2n)/denominator),16,true);
}
