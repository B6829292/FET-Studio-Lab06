/* ENG29 2121 • DC only. V, mA, kΩ. Same units and JFET convention as jfet/model.py.
   No DOM dependencies. Both the offline page and the test suite use this file. */
const FET = (() => {
  'use strict';
  const shockley = {idss:8, vp:-4};
  const common = {vdd:15, rd:2};
  const divider = {r1:400, r2:100};
  function circuit(device, bias, values) {
    return {device, bias, values:{...common, ...values}};
  }
  const cases = {
    EE01: circuit('JFET', 'Fixed Bias', {...shockley, vg:-2, rg:1000}),
    EE02: circuit('JFET', 'Self-Bias', {...shockley, rs:1, rg:1000}),
    EE03: circuit('JFET', 'Voltage Divider', {...shockley, rd:1, rs:1, ...divider}),
    EE04: circuit('d-MOSFET', 'Fixed Bias', {...shockley, rd:.5, vg:1, rg:1000}),
    EE05: circuit('d-MOSFET', 'Self-Bias', {...shockley, rd:.5, rs:1, rg:1000}),
    EE06: circuit('d-MOSFET', 'Voltage Divider', {...shockley, rd:.5, rs:.2, ...divider}),
    EE07: circuit('e-MOSFET', 'Fixed Bias', {vt:2, k:1, vg:4, rg:1000}),
    EE08: circuit('e-MOSFET', 'Voltage Divider', {vt:2, k:.5, rs:.5, r1:200, r2:100}),
    EE09: circuit('e-MOSFET', 'Drain Feedback', {vdd:12, vt:2, k:1, rg:1000})
  };
  // Practical teaching ranges keep extreme IEEE-754 inputs out of scaled SVG plots.
  const ranges = {
    vdd:[.01,100], rd:[.001,1000], rs:[.001,1000], rg:[.001,10000],
    r1:[.001,10000], r2:[.001,10000], vg:[-100,100],
    idss:[.001,1000], vp:[-100,-.01], vt:[.01,100], k:[.001,1000]
  };
  function bounds(code,key) {
    if(key==='rs' && cases[code].bias==='Voltage Divider') return [0,1000];
    return ranges[key];
  }
  // VGS = b - m ID. The source, drain feedback and fixed circuits have
  // different slopes, even though the same intersection method works for all.
  function analyze(code, values) {
    const invalid = key => ({code,status:'invalid',key,q:null,nodes:null});
    if(!Object.hasOwn(cases,code)) return invalid('case');
    const {device,bias} = cases[code];
    const p={};
    for (const key of Object.keys(cases[code].values)) {
      const [min,max] = bounds(code,key);
      const x=values?.[key];
      if(!Number.isFinite(x) || x<min || x>max) return invalid(key);
      p[key]=x;
    }
    const feedback=bias==='Drain Feedback';
    const b=feedback ? p.vdd : p.r1 ? p.vdd*p.r2/(p.r1+p.r2) : p.vg??0;
    const m=feedback ? p.rd : p.rs??0;
    const t=p.vt??p.vp;
    const a=p.k??p.idss/(t*t);
    const r={code,p,device,bias,b,m,t,a,q:null,nodes:null};
    const gap=b-t;
    if(gap<=0 || (p.r1 && Math.abs(gap)<8*Number.EPSILON*Math.abs(t))) {
      return {...r,status:'cutoff',nodes:{id:0,vg:b,vs:0,vd:p.vdd,vgs:b,vds:p.vdd}};
    }
    // Physical branch: u = VGS - t >= 0, a*m*u² + u = b - t.
    // Rationalizing avoids cancellation, including the vertical-line case m=0.
    if(device==='JFET' && b>m*p.idss && b-m*p.idss>8*Number.EPSILON*b) {
      return {...r,status:'gate'};
    }
    const u=2*gap/(1+Math.sqrt(1+4*a*m*gap));
    const id=a*u*u;
    const vs=id*(p.rs??0), vd=p.vdd-id*p.rd;
    const vg=feedback ? vd : b;
    const vgs=Math.abs(vg-vs)<=8*Number.EPSILON*Math.abs(vg) ? 0 : vg-vs;
    const check=transfer(r,vgs);
    if(check===null || !Number.isFinite(check) || Math.abs(check-id)>1e-7*id) {
      return {...r,status:'root'};
    }
    const required=vgs-t;
    const limit=id*p.rd+vg-t;
    // Compare before subtracting large voltage drops, as in Lab 05.
    const boundary=Math.abs(p.vdd-limit)<=1e-14*Math.max(p.vdd,Math.abs(limit));
    const vds=boundary ? required : vd-vs;
    if(vds<required) return {...r,status:'region',required,trialVds:vds};
    const q={id,vgs,vds,vg,vs,vd};
    return {...r,status:'saturation',required,margin:vds-required,q,nodes:q};
  }
  function transfer(r,x) {
    if(r.device==='JFET' && x>0) return null;
    if(x<=r.t) return 0;
    return r.p.k ? r.p.k*(x-r.t)**2 : r.p.idss*(1-x/r.t)**2;
  }
  function plotData(r,kind) {
    if(!r.p) return null;
    const {p,q,t,a,m,b}=r;
    if(kind==='load') {
      const top=p.vdd/(p.rd+(p.rs??0));
      return {min:0,max:p.vdd,top,line:[[0,top],[p.vdd,0]],point:q?[q.vds,q.id]:null};
    }
    // Fit the conducting branch without stretching the x axis to a distant
    // bias intercept. The bias segment is clipped to the plotting rectangle.
    const xq=b>t ? t+2*(b-t)/(1+Math.sqrt(1+4*a*m*(b-t))) : b;
    const min=Math.min(t,b,p.k?0:t);
    const end=r.device==='JFET'?0:Math.max(t+1,0, xq+Math.max(.5,(xq-t)*.24));
    const top=transfer(r,end);
    const max=r.status==='gate'?b+Math.max(.5,b/8):end;
    const from=m?Math.max(0,Math.min(q?.id??Infinity,(b-max)/m)):0;
    const to=m?Math.min(top,(b-min)/m):top;
    const line=from>to || (m===0 && b>max) ? [] :
      [[b-m*from,from],[b-m*to,to]];
    const xs=new Set([min,end,t]);
    for(let i=1;i<160;i++) xs.add(min+(end-min)*i/160);
    if(q) xs.add(q.vgs);
    const curve=[...xs].sort((x,y)=>x-y).map(x=>[x,transfer(r,x)]);
    return {min,max,top,line,curve,point:q?[q.vgs,q.id]:null};
  }
  return {cases,bounds,analyze,transfer,plotData};
})();
if(typeof module!=='undefined') module.exports=FET;
