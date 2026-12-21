/* The solver always uses V, kΩ, mA and mA/V². Keep its full-precision
   values independent of the digits used for input and display. */
const Units=(()=>{
  const powers={
    V:{mV:3,V:0},
    'kΩ':{'Ω':3,'kΩ':0,'MΩ':-3},
    mA:{'µA':3,mA:0,A:-3},
    'mA/V²':{'µA/V²':3,'mA/V²':0,'A/V²':-3}
  };
  const choices=new Map();
  const base=key=>key==='k'?'mA/V²':key.startsWith('r')?'kΩ':key.startsWith('i')?'mA':'V';
  // Both voltage readouts, the node tags and horizontal axes share one scale.
  const group=key=>key==='vdsq'?'vgsq':key;
  const unit=key=>choices.get(group(key))??base(key);
  const power=key=>powers[base(key)][unit(key)];
  function select(key,value) {
    if(!Object.hasOwn(powers[base(key)],value)) throw new RangeError('Unsupported unit');
    choices.set(group(key),value);
  }
  // Decimal exponent shifts also handle scientific notation and avoid
  // introducing e.g. 2.1999999999999997 for a user entry of 2200 Ω.
  function shift(value,places){
    if(!Number.isFinite(value)||!places||!value)return value;
    const [n,e='0']=String(value).split('e');
    return Number(n+'e'+(Number(e)+places));
  }
  const display=(key,n)=>shift(n,power(key));
  const canonical=(key,n)=>shift(n,-power(key));
  // Input annotations should reflect the entry, including off-grid values.
  const parameter=(key,n)=>String(display(key,n)).replace('-','−')+' '+unit(key);
  // Increase precision only when normal rounding would hide which side of
  // a physical boundary the result lies on. Use the same resolution in mV.
  function voltageDigits(r){
    let places=3;
    for(const [x,y] of [[r.nodes?.vgs,r.t],[r.b,r.t],[r.trialVds??r.q?.vds,r.required]]){
      if(!Number.isFinite(x)||!Number.isFinite(y)||x===y)continue;
      while(places<17 && x.toFixed(places)===y.toFixed(places))places++;
    }
    return places;
  }
  function number(key,n,digits=3,padded=false) {
    if(!Number.isFinite(n))return '—';
    const v=display(key,n);
    const decimals=Math.max(digits>=3?3:0,digits-power(key));
    const precision=v===0||Math.abs(v)>=.1?decimals:
      Math.max(decimals,2-Math.floor(Math.log10(Math.abs(v))));
    if((precision>7&&Math.abs(v)<1e-5&&v!==0)||Math.abs(v)>=1e7)return v.toExponential(3);
    const fixed=v.toFixed(precision);
    if(!padded||power(key)!==0)return String(Number(fixed));
    return fixed.replace(/(\.\d{3}\d*?)0+$/,'$1');
  }
  function label(key,n,digits){
    return number(key,n,digits).replace('-','−')+' '+unit(key);
  }
  return {base,unit,select,display,canonical,number,label,parameter,voltageDigits,
    options:key=>Object.keys(powers[base(key)]), reset:()=>choices.clear()};
})();
if(typeof module!=='undefined')module.exports=Units;
