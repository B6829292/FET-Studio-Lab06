const test = require('node:test');
const assert = require('node:assert/strict');
const {cases, analyze, transfer, plotData} = require('../lab06/model.js');

const close = (x, y, tol = 1e-7) => assert.ok(Math.abs(x-y) <= tol, `${x} should equal ${y}`);
const fixtures = {
  // ID, VGS, VDS, VG, VS, VD. Independent physical-root references.
  EE01: [2, -2, 11, -2, 0, 11],
  EE02: [2, -2, 9, 0, 2, 11],
  EE03: [4.127016654, -1.127016654, 6.745966692, 3, 4.127016654, 10.872983346],
  EE04: [12.5, 1, 8.75, 1, 0, 8.75],
  EE05: [2, -2, 12, 0, 2, 14],
  EE06: [11.266028276, .746794345, 7.113780207, 3, 2.253205655, 9.366985862],
  EE07: [4, 4, 7, 4, 0, 7],
  EE08: [2, 4, 10, 5, 1, 11],
  EE09: [4, 4, 4, 4, 0, 4]
};
function solve(code, changes={}) {
  return analyze(code, {...cases[code].values, ...changes});
}
for (const [code, fixture] of Object.entries(fixtures)) {
  test(code + ' matches independent DC values and projects the same root on both axes', () => {
    const r = solve(code);
    assert.equal(r.status,'saturation');
    ['id','vgs','vds','vg','vs','vd'].forEach((key,i) => close(r.q[key],fixture[i]));
    const a = plotData(r,'transfer'), b = plotData(r,'load');
    assert.deepEqual(a.point,[r.q.vgs,r.q.id]);
    assert.deepEqual(b.point,[r.q.vds,r.q.id]);
    assert.ok(a.curve.some(([x,y]) => x === r.q.vgs && Math.abs(y-r.q.id)<1e-7));
    for (const graph of [a,b]) {
      const [[x1,y1],[x2,y2]] = graph.line;
      const [x,y] = graph.point;
      close((x-x1)*(y2-y1),(y-y1)*(x2-x1));
      assert.ok(x>=graph.min && x<=graph.max && y>=0 && y<=graph.top);
    }
    close(b.line[0][1],r.p.vdd/(r.p.rd+(r.p.rs||0)));
    close(b.line[1][0],r.p.vdd);
  });
}
test('Lab 05 region boundary, low supply and sensitivity', () => {
  const w = solve('EE02',{vdd:6});
  assert.equal(w.status,'region');
  assert.equal(w.q,null);
  close(w.required,2); close(w.trialVds,0);
  for(const g of ['transfer','load']) assert.equal(plotData(w,g).point,null);
  assert.equal(solve('EE02',{vdd:8}).status,'saturation');
  assert.equal(solve('EE02',{vdd:7.999999}).status,'region');
  close(solve('EE02',{rs:2}).q.id,1.219223594);
});
test('fixed and zero-source dividers plot vertical bias lines', () => {
  for(const r of [solve('EE01'), solve('EE08',{rs:0,rd:1})]){
    const [a,b] = plotData(r,'transfer').line;
    close(a[0],b[0]); close(a[0],r.q.vgs);
  }
});
test('positive VGS is permitted on d-MOSFET only among Shockley devices', () => {
  assert.equal(solve('EE01',{vg:.1}).status,'gate');
  assert.equal(solve('EE03',{rs:.1}).status,'gate');
  close(solve('EE03',{rs:.375,rd:.5}).q.vgs,0);
  close(solve('EE04',{vg:0}).q.id,8);
  close(solve('EE04',{vg:-2}).q.id,2);
  assert.equal(transfer(solve('EE02'),.1),null);
});
test('outside the JFET domain show the fixed relation without extrapolating the device',()=>{
  const g=plotData(solve('EE01',{vg:1}),'transfer');
  assert.deepEqual(g.line,[[1,0],[1,8]]);
  assert.ok(g.max>1);
  assert.equal(g.curve.at(-1)[0],0);
  assert.equal(g.point,null);
});
test('EE03 at the gate limit still includes the bias segment',()=>{
  const r=solve('EE03',{rs:.375,rd:.5});
  assert.equal(r.status,'saturation');
  assert.equal(plotData(r,'transfer').line.length,2);
});
test('cutoff gives zero current and open-circuit nodes without a saturation marker', () => {
  for(const r of [solve('EE07',{vg:2}),solve('EE07',{vg:1}),solve('EE09',{vdd:1}),
      solve('EE08',{vt:6}),solve('EE01',{vg:-4}),solve('EE04',{vg:-5})]){
    assert.equal(r.status,'cutoff'); assert.equal(r.q,null);
    close(r.nodes.id,0); close(r.nodes.vd,r.p.vdd); close(r.nodes.vs,0);
    assert.equal(plotData(r,'transfer').point,null);
  }
});
test('no stale results on invalid input, missing fields or unsupported cases', () => {
  for(const field of Object.keys(cases.EE02.values)) {
    for(const bad of [0, null, '', NaN, Infinity, undefined, true]) {
      const r=solve('EE02',{[field]:bad});
      assert.equal(r.status,'invalid'); assert.equal(r.q,null);
      assert.equal(plotData(r,'load'),null);
    }
  }
  for(const p of [{k:0},{rs:-1},{vt:-1},{r1:0},{r2:0}]) assert.equal(solve('EE08',p).status,'invalid');
  assert.equal(analyze('EE10',{}).status,'invalid');
  assert.equal(analyze('EE02',{}).status,'invalid');
});
test('gate resistance has no DC drop under IG = 0', () => {
  for(const code of ['EE01','EE02','EE04','EE05','EE07','EE09']) {
    assert.deepEqual(solve(code,{rg:10}).q,solve(code,{rg:3000}).q);
  }
});
test('sweep cross-checks feedback, source and divider roots against bisection', () => {
  for (const code of Object.keys(fixtures)) for (const vdd of [3,6,12,15,24])
  for(const rd of [.1,.5,2,5]) for (const rs of [.01,.2,1,3]) {
    const p={...cases[code].values,vdd,rd};
    if ('rs' in p) p.rs=rs;
    const r=analyze(code,p);
    const intercept=p.r1?vdd*p.r2/(p.r1+p.r2):code==='EE09'?vdd:p.vg||0;
    const slope=code==='EE09'?rd:p.rs||0;
    const t=p.vt??p.vp;
    if (intercept<=t) {assert.equal(r.status,'cutoff');continue;}
    let lo=0,hi=5000;
    for(let i=0;i<90;i++){
      const x=(lo+hi)/2, v=intercept-slope*x;
      const id=v<t?0:p.k?p.k*(v-t)**2:p.idss*(1-v/t)**2;
      if(id>x) lo=x; else hi=x;
    }
    const vgs=intercept-slope*hi;
    const vds=vdd-hi*(rd+(p.rs||0));
    if(code<='EE03' && vgs>1e-10) assert.equal(r.status,'gate');
    else if (vds<vgs-t-1e-10) assert.equal(r.status,'region');
    else {assert.equal(r.status,'saturation');close(r.q.id,hi);close(r.q.vds,vds);}
  }
});

const Units=require('../lab06/units.js');
test('mixed input units preserve the DC solution and the region boundary',()=>{
  for(const [key,unit,value,base] of [
    ['vdd','mV',8000,8],['vp','mV',-4000,-4],['idss','A',.008,8],
    ['rs','Ω',1000,1],['rd','MΩ',.002,2],['rg','MΩ',1,1000],
    ['k','µA/V²',500,.5],['k','A/V²',.0005,.5]
  ]){
    Units.select(key,unit);
    assert.equal(Units.canonical(key,value),base);
    assert.equal(Units.display(key,base),value);
  }
  for(const [code,c] of Object.entries(cases)){
    const converted=Object.fromEntries(Object.entries(c.values).map(([key,v])=>
      [key,Units.canonical(key,Units.display(key,v))]));
    assert.deepEqual(analyze(code,converted),solve(code));
  }
  assert.equal(solve('EE02',{vdd:Units.canonical('vdd',8000)}).status,'saturation');
  assert.equal(solve('EE02',{vdd:Units.canonical('vdd',7999.99)}).status,'region');
  Units.reset();
});
test('changing readout units leaves inputs alone and retains sub-mA detail',()=>{
  Units.select('idq','A');
  Units.select('vdsq','mV');
  assert.equal(Units.unit('idss'),'mA');
  assert.equal(Units.unit('vdd'),'V');
  assert.equal(Units.label('idq',.875),'0.000875 A');
  assert.equal(Units.label('vgsq',-2),'−2000 mV');
  assert.equal(Units.label('vdsq',9),'9000 mV');
  assert.throws(()=>Units.select('rd','mV'),RangeError);
  Units.reset();
  assert.equal(Units.unit('vgsq'),'V');
});

test('boundary displays preserve the side of the threshold in V and mV',()=>{
  for(const unit of ['V','mV']){
    Units.select('vdsq',unit);
    for(const step of [1e-4,1e-6,1e-9,1e-12]){
      for(const direction of [-1,1]){
        const r=solve('EE02',{vdd:8+direction*step});
        const read=x=>Number(Units.number('vdsq',x,Units.voltageDigits(r)));
        assert.equal(Math.sign(read(r.q?.vds??r.trialVds)-read(r.required)),direction);
        const gate=solve('EE07',{vg:2+direction*step});
        const v=x=>Number(Units.number('vgsq',x,Units.voltageDigits(gate)));
        assert.equal(Math.sign(v(gate.nodes.vgs)-v(gate.t)),direction);
      }
    }
  }
  Units.reset();
  assert.equal(Units.voltageDigits(solve('EE02',{vdd:8})),3);
});
test('schematic values keep typed precision in the selected unit',()=>{
  assert.equal(Units.parameter('vdd',7.999999),'7.999999 V');
  Units.select('rd','MΩ');
  assert.equal(Units.parameter('rd',2.0004),'0.0020004 MΩ');
  Units.reset();
});
