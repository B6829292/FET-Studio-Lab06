'use strict';
const $=selector=>document.querySelector(selector);
const devices=['JFET','d-MOSFET','e-MOSFET'];
const meta={
  vdd:['Supply voltage',0.5,30],
  vg:['Gate voltage',0.1,10,-10],
  idss:['Drain current at VGS = 0',0.1,25],
  vp:['Cutoff voltage',0.1,-.1,-10],
  vt:['Threshold voltage',0.1,10],
  k:['Square-law coefficient',0.05,5],
  rd:['Drain resistor',0.1,10],
  rs:['Source resistor',0.05,5],
  rg:['Gate resistor',10,3000],
  r1:['Upper divider resistor',5,1000],
  r2:['Lower divider resistor',5,1000],
};
function withSymbols(html) {
  return html.replace(/\b(IDSS|VDD|VGS|VDS|VG|VD|VS|VP|VT|IG|ID|RG|RS|RD)\b/g,math);
}
let inputs;
function unitPicker(key){
  const title=key==='idq'?'หน่วยกระแสของผลลัพธ์และกราฟ':
    key.endsWith('q')?'หน่วยแรงดันของผลลัพธ์และกราฟ':'หน่วย '+key.toUpperCase();
  return `<span class="unit"><select id="unit-${key}" data-unit="${key}" title="${title}" aria-label="${title}">
    ${Units.options(key).map(u=>`<option ${Units.unit(key)===u?'selected':''}>${u}</option>`).join('')}
  </select>${icon('down')}</span>`;
}
function syncField(key){
  const [name]=meta[key];
  const [min,max]=FET.bounds(code,key);
  const value=inputs[key];
  const display=x=>Units.display(key,x);
  const field=$('#'+key);
  field.min=display(min);
  field.max=display(max);
  field.value=Number.isFinite(value)?display(value):'';
  field.title=`${name} · ${field.min} … ${field.max} ${Units.unit(key)}`;
  field.setAttribute('aria-label',`${key.toUpperCase()} (${Units.unit(key)})`);
  syncRange(key);
}
// Rebuild the range only after typing or switching units. Keep the scale
// fixed throughout a drag, even when moving back into the default interval.
function syncRange(key){
  const slider=$('[data-for="'+key+'"]'), value=inputs[key];
  const [,step,high,low]=meta[key];
  const [min,max]=FET.bounds(code,key);
  const valid=Number.isFinite(value)&&value>=min&&value<=max;
  const start=low??(min===0?0:step);
  const display=x=>Units.display(key,x);
  slider.min=display(valid?Math.min(start,value):start);
  slider.max=display(valid?Math.max(high,value):high);
  slider.step=display(step);
  if(!valid)return;
  const typed=display(value);
  slider.value=typed;
  if(slider.valueAsNumber!==typed){
    // Prefer the usual keyboard increment. Use decimal steps only when
    // the entered value would otherwise snap away from the true value.
    const places=x=>{
      const [mantissa,exponent=0]=String(x).split('e');
      return (mantissa.split('.')[1]?.length??0)-Number(exponent);
    };
    slider.step='1e-'+Math.max(0,places(typed),places(slider.min),places(slider.step));
    slider.value=typed;
    if(slider.valueAsNumber!==typed){
      slider.step='any';
      slider.value=typed;
    }
  }
}
const options=Object.entries(FET.cases);
let code='EE02', result, expanded=null;
let animated=!matchMedia('(prefers-reduced-motion: reduce)').matches;

function choose(next) {
  code=next;
  const {device,values}=FET.cases[code];
  inputs={...values};
  $('#devices').innerHTML=devices.map(d=>`<button aria-pressed="${device===d}" data-device="${d}"><svg viewBox="-42 -42 80 84" aria-hidden="true">${symbol(d)}</svg>${d}</button>`).join('');
  $('#case').innerHTML=options.filter(([,c])=>c.device===device).map(([key,c])=>
    `<option value="${key}" ${key===code?'selected':''}>${key}　${c.bias}</option>`).join('');
  function row(key) {
    return `<div class="field">
      <label for="${key}" title="${meta[key][0]}">${math(key)}</label>
      <input aria-label="${key.toUpperCase()} slider" type="range" data-for="${key}">
      <div class="entry"><input id="${key}" type="number" step="any">${unitPicker(key)}</div>
    </div>`;
  }
  $('#controls').innerHTML=[['Circuit parameters',['vdd','vg','rd','rs','r1','r2','rg']],['Device parameters',['idss','vp','vt','k']]]
    .map(([group,keys])=>`<fieldset><legend>${group}</legend>${keys.filter(key=>key in values).map(row).join('')}</fieldset>`).join('');
  Object.keys(inputs).forEach(syncField);
  update();
}
function update() {
  for(const slider of document.querySelectorAll('[data-for]')){
    const key=slider.dataset.for, field=$('#'+key);
    const v=inputs[key];
    const valid=Number.isFinite(v)&&field.validity.valid;
    field.setAttribute('aria-invalid',String(!valid));
    field.closest('.field').classList.toggle('precise',field.value.length>7);
    slider.setAttribute('aria-valuetext',valid?slider.value+' '+Units.unit(key):'กรุณาเลือกค่าใหม่');
    slider.classList.toggle('unset',!valid);
    slider.style.setProperty('--level',valid?100*(slider.valueAsNumber-slider.min)/(slider.max-slider.min)+'%':'0%');
  }
  result=FET.analyze(code,inputs);
  const r=result, c=FET.cases[code];
  const ok=r.status==='saturation';
  const off=r.status==='cutoff';
  const status={saturation:'Saturation',cutoff:'Cutoff',gate:'Gate limit',region:'Warning',invalid:'Invalid',root:'No root'}[r.status];
  $('#badge').innerHTML=icon(ok?'check':off?'info':'alert')+status;
  $('#badge').className=ok?'valid':'warn';
  $('#circuit').innerHTML=schematic(r);
  $('#functionName').textContent=c.device==='e-MOSFET'?'Square-law':'Shockley';
  $('#note').innerHTML=icon('info')+'<span>'+(!r.p?problem(r):
    r.status==='region'?'จุดตัดบนกราฟ Transfer ยังยืนยันจุด Q ไม่ได้ เพราะแรงดันเดรนถึงซอร์สไม่พอ':
    off?'เมื่ออุปกรณ์ปิด กระแสเดรนเป็นศูนย์ จึงไม่มีแรงดันตกคร่อม '+math('rd'):
    !ok?problem(r):
    r.device==='d-MOSFET'&&r.q.vgs===0?'ยังมีช่องนำกระแสที่ '+math('vgs')+' = 0 จึงได้ '+math('id')+' = '+math('idss'):
    r.p.r1?'แรงดันเกตขึ้นกับอัตราส่วนของ R₁ และ R₂ เมื่อกระแสเกตเป็นศูนย์':
    r.bias==='Drain Feedback'?'เมื่อกระแสเกตเป็นศูนย์ แรงดันเกตจึงเท่ากับแรงดันเดรน':
    'เมื่อกระแสเกตเป็นศูนย์ ปรับ '+math('rg')+' แล้วจุด Q คงเดิม')+'</span>';
  const valuesList=[['id','Drain current'],['vgs','Gate–source'],['vds','Drain–source']];
  const digits=Units.voltageDigits(r);
  const readout=key=>Units.number(key+'q',r.nodes?.[key],key==='id'?3:digits,true);
  $('#result').dataset.state=r.status;
  $('#result').innerHTML=`<div class="readings">${valuesList.map(([key,label])=>`
    <div class="reading"><span>${math(key+(off?'':'q'))}</span><span>${label}</span>
    <strong id="${key}q" class="${readout(key).length>7?'long':''}">${readout(key)}</strong>${unitPicker(key+'q')}<small>${Units.unit(key+'q')}</small></div>`).join('')}</div>
    ${r.nodes?`<div class="nodes">${['vg','vs','vd'].map(key=>`<div>${math(key)}<b>${Units.label('vgsq',r.nodes[key],digits)}</b></div>`).join('')}</div>`:''}
    ${ok?`<div class="margin"><span>Saturation margin</span><b>+${Units.label('vdsq',r.margin)}</b></div>`:`<p class="warning">${problem(r)}</p>`}`;
  const modified=Object.keys(inputs).some(k=>inputs[k]!==c.values[k]);
  $('#comparison').hidden=!modified||!ok;
  $('#mobileLive').hidden=!modified;
  const summary=ok?valuesList.map(([key])=>[key,Units.label(key+'q',r.q[key],key==='id'?3:digits)]):[];
  $('#mobileLive').classList.toggle('precise',summary.some(([,value])=>value.length>10));
  $('#mobileLive').innerHTML=ok ? summary.map(([key,value])=>
    `<span>${math(key+'q')}<b>${value}</b></span>`).join('')+icon('down'):
    `<span>${status} · ${problem(r)}</span>`;
  if(modified&&ok) {
    const baseline=FET.analyze(code,c.values).q;
    const delta=key=>{const d=r.q[key]-baseline[key];return (d>1e-10?'+':'')+Units.label(key+'q',Math.abs(d)<1e-10?0:d)};
    $('#comparison').innerHTML=`<small>เทียบค่าเริ่มต้น ${code}</small><div>Δ${math('id')} ${delta('id')}　 Δ${math('vds')} ${delta('vds')}</div>`;
  }else $('#comparison').replaceChildren();
  document.querySelectorAll('.legend .dot').forEach(el=>el.hidden=!ok);
  $('#steps').disabled=!r.p;
  $('#export').disabled=!r.p;
  $('#printInfo').innerHTML=r.p?`<h2>${code} · ${r.device} · ${r.bias}</h2>${equations(r)}`:'';
  for(const btn of document.querySelectorAll('[data-expand]')) btn.disabled=!r.p;
  drawPlots();
  placeSummary();
}
function problem(r,base=false){
  const digits=Math.max(5,Units.voltageDigits(r));
  const volts=n=>base?fmt(n,digits)+' V':Units.label('vdsq',n,digits);
  switch(r.status){
    case 'region':return `ค่าทดลอง VDS = ${volts(r.trialVds)} ต่ำกว่าเกณฑ์ ${volts(r.required)} จึงยืนยันจุด Q ด้วยสมการ saturation ไม่ได้`;
    case 'cutoff':return `VGS = ${volts(r.b)} ≤ ${r.p.k?'VT':'VP'} (${volts(r.t)}) อุปกรณ์ปิด จึงไม่มีจุด Q ในช่วง saturation`;
    case 'gate':return 'จุดตัดต้องใช้ VGS บวก เกินขอบเขต JFET ลองลดแรงดันเกตหรือเพิ่ม RS ถ้ามี';
    case 'invalid':return `กรอก ${r.key.toUpperCase()} ในช่วง ${FET.bounds(code,r.key).map(v=>Units.display(r.key,v)).join(' ถึง ')} ${Units.unit(r.key)}`;
    case 'root':return 'ยังหารากที่สอดคล้องกับสมการไม่ได้ โปรดตรวจพารามิเตอร์';
    default:return '';
  }
}
function equations(r) {
  const {p,b,m,q,nodes:n}=r;
  const digits=Math.max(5,Units.voltageDigits(r));
  const volts=n=>fmt(n,digits);
  const exact=n=>String(n).replace('-','−');
  const params=Object.entries(p).map(([k,v])=>{
    const original=Units.unit(k)===Units.base(k)?'':Units.display(k,v)+' '+Units.unit(k)+' = ';
    return math(k)+' = '+original+String(v).replace('-','−')+' '+Units.base(k);
  });
  const output=['id','vgs','vds'].map(key=>math(key+(q?'q':''))+' ≈ '+Units.label(key+'q',n?.[key],key==='id'?5:digits));
  const gateValue=p.r1?volts(b):exact(b);
  const gate=p.r1?`VG = VDD × R₂ / (R₁ + R₂) = ${gateValue} V`:
    r.bias==='Drain Feedback'?'VG = VD เพราะ IG ≈ 0 จึงไม่มีแรงดันตกคร่อม RG':
    `VG = ${gateValue} V เพราะ IG ≈ 0 จึงไม่มีแรงดันตกคร่อม RG`;
  const line=m?`VGS = ${gateValue} − ${exact(m)} × ID`:`VGS = ${gateValue} V (เส้นตั้ง)`;
  const law=p.k?`ID = K(VGS − VT)² = ${exact(p.k)}(VGS − ${exact(p.vt)})²`:
    `ID = IDSS(1 − VGS / VP)² = ${exact(p.idss)}(1 − VGS / (${exact(p.vp)}))²`;
  const threshold=p.k?'VT':'VP';
  const domain=p.k?'ใช้เมื่อ VGS > VT':r.device==='JFET'?'ใช้เมื่อ VP < VGS ≤ 0 เพื่อไม่ให้เกตไบอัสตรง':'ใช้เมื่อ VGS > VP รวมถึง VGS บวกได้';
  const sub=q?p.k?`${exact(p.k)} × (${volts(q.vgs)} − ${exact(p.vt)})²`:
    `${exact(p.idss)} × (1 − (${volts(q.vgs)}) / (${exact(p.vp)}))²`:'';
  return withSymbols(`<article>
    <p>${params.join(' · ')} </p>
    <h3>แรงดันเกตและเส้นไบอัส</h3><p>${gate}</p>
    <div class="eq">${line}</div>
    <h3>จุดตัดกับสมการอุปกรณ์</h3>
    <div class="eq">${law}</div>
    <p>${domain} ถ้า VGS ≤ ${threshold} ให้ ID = 0 mA</p>
    ${m&&r.b>r.t?`<p>แทนเส้นไบอัสในสมการ กำหนด u = VGS − ${threshold} แล้วเลือกราก u ≥ 0 เพราะอีกรากอยู่ต่ำกว่าแรงดันเปิด</p>
      <div class="eq">${fmt(r.a*m,6)} u² + u = ${fmt(r.b-r.t,6)}${q?' → u ≈ '+fmt(q.vgs-r.t,5)+' V':''}</div>`:''}
    ${q?`<div class="eq">ID ≈ ${sub} ≈ ${fmt(q.id,5)} mA</div>`:''}
    <h3>แรงดันเทียบกราวด์และเส้นโหลด</h3>
    <p>ใช้ mA × kΩ = V โดยวัด VG, VS และ VD เทียบกราวด์เดียวกัน</p>
    <div class="eq">VDS = VDD − ID(RD + RS) = ${exact(p.vdd)} − ${exact(Number((p.rd+(p.rs||0)).toPrecision(15)))} × ID</div>
    ${n?`<p>VS = ID × RS ≈ ${volts(n.vs)} V · VD = VDD − ID × RD ≈ ${volts(n.vd)} V<br>
      VGS = VG − VS ≈ ${volts(n.vgs)} V · VDS = VD − VS ≈ ${volts(n.vds)} V</p>`:''}
    <h3>ตรวจช่วงทำงาน</h3>
    ${q?`<div class="eq">VDS ≥ VGS − ${threshold}　·　${volts(q.vds)} V ≥ ${volts(r.required)} V</div>
      <p>ผ่านเกณฑ์ saturation ด้วยส่วนต่าง ${fmt(r.margin,5)} V จุด Q บนทั้งสองกราฟจึงใช้กระแส ${fmt(q.id,5)} mA เท่ากัน แกนนอนซ้ายเป็น VGS และขวาเป็น VDS</p>`:
      `<p class="warning">${problem(r,true)}</p>`}
    ${n?`<h3>ผลตามหน่วยที่เลือก</h3><div class="eq">${output.join(' · ')}</div>`:''}
  </article>`);
}
function drawPlots() {
  for(const k of ['transfer','load'])drawGraph($('#'+k),result,k);
  if(expanded && expanded!=='circuit' && $('#large'))drawGraph($('#large'),result,expanded);
}
function popup(title,html,wide=false){
  $('#title').textContent=title;
  $('#detail').innerHTML=html;
  $('dialog').classList.toggle('wide',wide);
  $('dialog').showModal();
  $('#detail').scrollTop=0;
}
function motion(){
  document.body.classList.toggle('paused',!animated);
  const b=$('#motion');
  b.setAttribute('aria-pressed',String(animated));
  b.title=animated?'หยุดภาพเคลื่อนไหว':'เล่นภาพเคลื่อนไหว';
  b.setAttribute('aria-label',b.title);
  b.innerHTML=icon(animated?'pause':'play');
}
$('#holiday').innerHTML=garland();
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
// Dock the compact readout only if it can clear the entire input form.
function placeSummary(){
  const bar=$('#mobileLive');
  if(bar.hidden||innerWidth>1000)return;
  const rect=$('#controls').getBoundingClientRect();
  const height=bar.offsetHeight+22;
  const bottomFree=rect.bottom<=innerHeight-height;
  const topFree=rect.top>=height && $('header').getBoundingClientRect().bottom<=0;
  bar.classList.toggle('atTop',!bottomFree&&topFree);
  bar.classList.toggle('inline',!bottomFree&&!topFree);
  bar.classList.toggle('away',rect.bottom<0||rect.top>innerHeight);
}
window.addEventListener('scroll',placeSummary,{passive:true});
window.addEventListener('resize',placeSummary);
$('#devices').onclick=e=>{
  const d=e.target.closest('button')?.dataset.device;
  if(!d||d===FET.cases[code].device)return;
  const possible=options.filter(([,c])=>c.device===d);
  choose((possible.find(([,c])=>c.bias===FET.cases[code].bias)??possible[0])[0]);
  $('#devices [aria-pressed=true]').focus({preventScroll:true});
};
$('#case').onchange=e=>choose(e.target.value);
$('#controls').oninput=({target})=>{
  if(target.tagName!=='INPUT')return;
  const key=target.dataset.for||target.id;
  if(target.dataset.for) $('#'+key).value=target.value;
  inputs[key]=Units.canonical(key,target.valueAsNumber);
  if(!target.dataset.for)syncRange(key);
  update();
};
$('#controls').onchange=({target})=>{
  const key=target.dataset.unit;
  if(!key)return;
  Units.select(key,target.value);
  syncField(key);
  update();
};
$('#result').onchange=({target})=>{
  Units.select(target.dataset.unit,target.value);
  update();
  $('#'+target.id).focus({preventScroll:true});
};
$('#controls').onsubmit=e=>e.preventDefault();
$('#reset').onclick=()=>{Units.reset();choose(code)};
$('#motion').onclick=()=>{animated=!animated;motion()};
$('#steps').onclick=()=>popup(code+' · '+result.device+' · '+result.bias,equations(result));
$('#guide').onclick=()=>popup('คู่มือการทดลอง',`<article>
  <h3>เริ่มที่ EE02 · JFET Self-Bias</h3>
  <p>เลือกชนิดอุปกรณ์แล้วเลือกวงจร เลื่อนแถบหรือพิมพ์ตัวเลขเพื่อคำนวณทันที แถบจะขยายช่วงตามค่าที่พิมพ์ถ้าอยู่ในขอบเขตที่รองรับ เมื่อเลือกวงจรใหม่จะเริ่มด้วยค่าตัวอย่างของวงจรนั้น กด Reset เพื่อคืนค่า</p>
  <h3>เปลี่ยนหน่วย</h3>
  <p>เลือกหน่วยข้างตัวเลขแต่ละช่องได้ เช่น 2 kΩ = 2000 Ω ค่าจริงของวงจรคงเดิม เลือกหน่วยที่แผง Q-point เพื่อเปลี่ยนหน่วยกระแสหรือแรงดันบนผลลัพธ์และกราฟทั้งสอง แรงดันทุกโหนดใช้หน่วยเดียวกัน</p>
  <p>วิธีคำนวณแสดงการแปลงกลับเป็น V, kΩ, mA และ mA/V² ตามใบงาน เปลี่ยนวงจรแล้วยังใช้หน่วยที่เลือก กด Reset เพื่อคืนทั้งค่าและหน่วยเริ่มต้น</p>
  <h3>อ่านจุด Q บนกราฟ</h3>
  <p>กราฟ Transfer แสดงจุดตัดของเส้นอุปกรณ์สีแดงกับเส้นไบอัสประสีทอง อ่าน VGS และ ID แล้วใช้กระแสเดียวกันบนเส้นโหลดสีน้ำเงินเพื่ออ่าน VDS เลื่อนเมาส์บนเส้นเพื่อดูค่า หรือกดปุ่มขยายกราฟ</p>
  <h3>ลองเปลี่ยนทีละตัว</h3>
  <p>ใน EE02 เพิ่ม RS จาก 1 เป็น 2 kΩ สังเกตว่า ID ลดลง จากนั้นกด Reset แล้วลด VDD เหลือ 6 V จุดตัดยังอยู่แต่แรงดันไม่พอสำหรับ saturation</p>
  <p>ลอง EE04 ด้วย VG ที่ −1, 0 และ +1 V แล้วเทียบกับ EE07 เมื่อลด VG ถึง VT อุปกรณ์จะปิด</p>
  <h3>ขอบเขตแบบจำลอง</h3>
  <p>วงจร N-channel ใช้แบบจำลอง DC อุดมคติ IG ≈ 0 ทุกแรงดันโหนดอ้างอิงกราวด์ ลูกศรแสดงทิศกระแสแบบแผน ความเร็วเป็นภาพประกอบ โปรแกรมไม่คำนวณกระแสในช่วงโอห์มมิก</p>
  <p>กดดูวิธีคำนวณเพื่อเทียบกับคำตอบของคุณ หรือ Export PDF แล้วเลือกบันทึกเป็น PDF ในหน้าพิมพ์</p>
</article>`);
$('#export').onclick=()=>window.print();
$('#close').onclick=()=>$('dialog').close();
$('dialog').onclose=()=>{expanded=null;$('#detail').replaceChildren()};
$('dialog').onclick=e=>{
  if(e.target!==$('dialog'))return;
  const box=e.target.getBoundingClientRect();
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)e.target.close();
};
document.querySelectorAll('[data-expand]').forEach(btn=>btn.onclick=()=>{
  expanded=btn.dataset.expand;
  const circuit=expanded==='circuit';
  popup(btn.closest('section').querySelector('h2').textContent+' · '+code,
    circuit?`<div class="bigCircuit">${schematic(result)}</div>`:
    `<div class="legend">${btn.closest('section').querySelector('.legend').innerHTML}</div><div class="plot" id="large"></div>`,true);
  drawPlots();
});
new ResizeObserver(drawPlots).observe($('.plots'));
window.addEventListener('resize',drawPlots);
window.addEventListener('beforeprint',drawPlots);
window.addEventListener('afterprint',drawPlots);
motion();
choose(code);
