'use strict';
const fmt=(n,d=3)=>{
  if(n==null) return '—';
  if(n!==0 && (Math.abs(n)<10**-d || Math.abs(n)>=1e5)) return n.toExponential(2);
  return String(Number(n.toFixed(d))).replace('-','−');
};
const math=(name)=>name==='k'?'K':name[0].toUpperCase()+'<sub>'+name.slice(1).toUpperCase()+'</sub>';
const smath=name=>name[0].toUpperCase()+'<tspan baseline-shift="sub" font-size="70%">'+name.slice(1).toUpperCase()+'</tspan>';
function schematic(r) {
  if(!r.p) return '<p class="empty">ตรวจสอบค่าที่กรอกเพื่อแสดงวงจร</p>';
  const {p,device,bias,nodes:n}=r;
  const digits=Units.voltageDigits(r);
  const div=!!p.r1, fb=bias==='Drain Feedback', fixed='vg' in p;
  const ground=(x,y)=>`<path class="wire" d="M${x-12} ${y}h24m-20 5h16m-12 5h8"/>`;
  const node=(x,y)=>`<circle cx="${x}" cy="${y}" r="3.6" fill="#f9eac7"/>`;
  function resistor(x,y,role,side,horizontal=false) {
    const value=Units.parameter(role,p[role]);
    const labelX=horizontal?x:x+side*19, labelY=horizontal?y-33:y-5;
    return `<path class="wire" transform="translate(${x} ${y}) rotate(${horizontal?90:0})" d="M0-24v4l-7 4 14 8-14 8 14 8-14 8 7 4v4"/>
      <text text-anchor="${horizontal?'middle':side===1?'start':'end'}" x="${labelX}" y="${labelY}" class="component">${smath(role)}
      <tspan class="partValue" style="font-size:${value.length>11?10:value.length>9?11:13}px" x="${labelX}" dy="18">${value}</tspan></text>`;
  }
  function tag(x,y,role) {
    if(!n) return '';
    const label=Units.label('vgsq',n[role],digits);
    const w=role==='vg'?92:112;
    const size=Math.max(9,Math.min(13,Math.floor((w-10)/(2.4+label.length*.59))));
    const fit=(label.length+4)*size*.58>w-8?`textLength="${w-8}" lengthAdjust="spacingAndGlyphs"`:'';
    return `<g transform="translate(${x} ${y})" class="nodeLabel ${role}">
      <rect x="${-w/2}" y="-13" width="${w}" height="26" rx="6"/>
      <text text-anchor="middle" y="4" font-size="${size}" ${fit}>${smath(role)} = ${label}</text></g>`;
  }
  // D at (240,119), S at (240,197), G at (190,158). No wires through RG or the MOS gap.
  return `<svg viewBox="0 0 450 310" role="img" aria-label="${device} ${bias}, ${r.code}">
    <defs>
      <linearGradient id="channel" x2=".9" y2="1"><stop stop-color="#43202a"/><stop offset="1" stop-color="#1c1219"/></linearGradient>
      <linearGradient id="pulse" gradientUnits="userSpaceOnUse" x1="261" x2="261" y1="39" y2="87" spreadMethod="reflect"><stop stop-color="#ff952f"/><stop offset="1" stop-color="#ffdf88"/></linearGradient>
    </defs>
    <path class="wire" d="M240 28V51 M240 99V119 M240 197V${p.rs?219:286} M190 158H${fb?105:fixed?134:112}"/>
    <path d="M229 28h22" class="wire"/>
    <text x="240" y="15" text-anchor="middle" class="supply">${smath('vdd')} = ${Units.parameter('vdd',p.vdd)}</text>
    ${resistor(240,75,'rd',-1)}
    ${p.rs?resistor(240,243,'rs',-1)+'<path class="wire" d="M240 267V286"/>':''}
    ${ground(240,286)}
    ${div?`<path class="wire" d="M240 34H112V66 M112 114V205 M112 253V286"/>${node(240,34)}${resistor(112,90,'r1',-1)}${resistor(112,229,'r2',-1)}${ground(112,286)}`:''}
    ${bias==='Self-Bias'?`<path class="wire" d="M112 158V205 M112 253V286"/>${resistor(112,229,'rg',-1)}${ground(112,286)}`:''}
    ${fb?`<path class="wire" d="M240 110H129 M81 110H54V158H105"/>${resistor(105,110,'rg',1,true)}`:''}
    ${fixed?`<path class="wire" d="M86 158H36V201 M36 243V286"/>${resistor(110,158,'rg',1,true)}
      <circle cx="36" cy="222" r="21" class="wire"/>
      <path class="wire" d="M30 213h12M36 207v12M30 231h12"/>
      <text class="supply" x="66" y="224">${Units.parameter('vg',p.vg)}</text>${ground(36,286)}`:''}
    <circle cx="228" cy="158" r="38" stroke="#ff6169" stroke-width="1.7" fill="url(#channel)"/>
    <g transform="translate(228 158)" color="#fff5ea">${symbol(device)}</g>
    <g class="terminals"><text x="174" y="151">G</text><text x="252" y="123">D</text><text x="252" y="204">S</text></g>
    <text x="285" y="155" class="device">${device}<tspan x="285" dy="19" class="partValue">N-channel</tspan></text>
    <text class="caseTitle" x="440" y="298" text-anchor="end">${r.code} · ${bias}</text>
    ${node(240,110)}${node(240,207)}${node(fixed?157:fb?105:112,158)}
    ${n?`<path class="leader" d="M245 110H301M245 207H301 ${fixed?'M157 162v12':fb?'M105 162v12':'M108 158H99'}"/>
      ${tag(358,110,'vd')}${tag(358,207,'vs')}${tag(fixed?137:fb?105:53,fixed||fb?187:158,'vg')}`:''}
    ${r.q?`<g class="flow">
      <path class="current" d="M261 39v48 M261 225v48 "/>
      <path class="spark" d="M261 39v48 M261 225v48"/>
      <path fill="#ffb253" d="M255 83h12l-6 12Z M255 269h12l-6 12Z"/>
      <text x="278" y="69" fill="#ffbe72">${smath('id')} = ${Units.label('idq',r.q.id)}</text>
    </g>`:''}
  </svg>`;
}
function ticks(lo,hi,n) {
  const raw=(hi-lo)/n;
  const f=10**Math.floor(Math.log10(raw));
  const step=[1,2,2.5,5,10].find(s=>s*f>=raw*.999999)*f;
  const arr=[lo];
  for(let i=Math.floor(lo/step)+1;i*step<hi-step*.51;i++)
    if(i*step-lo>step*.51) arr.push(i*step);
  return [...arr,hi];
}
function drawGraph(el,r,kind) {
  const g=FET.plotData(r,kind);
  el.replaceChildren();
  el.onpointermove=null;
  if(!g){el.innerHTML='<p class="empty">รอข้อมูลที่ถูกต้อง</p>';return;}
  const load=kind==='load', xlabel=load?'vds':'vgs';
  const width=Math.max(280,el.clientWidth),height=Math.max(205,el.clientHeight);
  const {min,max,top,point,line,curve}=g;
  const digits=Units.voltageDigits(r);
  const volt=x=>Units.label('vgsq',x,digits), amp=y=>Units.label('idq',y);
  const xTick=x=>Units.number('vgsq',x,load&&x===max&&digits>3?digits:2).replace('-','−');
  const yTick=y=>Units.number('idq',y,2).replace('-','−');
  const ys=ticks(0,top,5);
  const left=Math.max(46,20+7*Math.max(...ys.map(y=>yTick(y).length)));
  const right=width-Math.max(24,5+4*xTick(max).length), bottom=height-39, up=29;
  const xticks=ticks(min,max,width<380?4:6);
  const tickWidth=12+7*Math.max(...xticks.map(x=>xTick(x).length));
  const xs=tickWidth*xticks.length>right-left?ticks(min,max,Math.max(2,Math.floor((right-left)/tickWidth))):xticks;
  const X=x=>left+(x-min)/(max-min)*(right-left), Y=y=>bottom-y/top*(bottom-up);
  const path=arr=>arr.map(([x,y],i)=>(i?'L':'M')+X(x).toFixed(3)+' '+Y(y).toFixed(3)).join('');
  const hue=load?'#7abaff':'#ff535f';
  const fillId='fill-'+el.id;
  const main=path(load?line:curve);
  function marker([x,y]){
    const px=X(x),py=Y(y);
    const coords=`${volt(x)}, ${amp(y)}`;
    const w=Math.min(right-left,coords.length*6.8+32);
    const fit=coords.length*5.9+26>w?`textLength="${w-12}" lengthAdjust="spacingAndGlyphs"`:'';
    // Keep the label clear of BOTH curves. Test each candidate rectangle
    // against the sampled device curve and the clipped straight line.
    const samples=(curve??[]).map(([u,v])=>[X(u)-px,Y(v)-py]);
    for(let i=0;i<=100;i++){
      const f=i/100;
      samples.push([X(line[0][0]*(1-f)+line[1][0]*f)-px,
        Y(line[0][1]*(1-f)+line[1][1]*f)-py]);
    }
    const choices=[];
    for (const yOff of [-37,13,-54,30,-74,50]) {
      for (const xOff of [12,-w-12,-w/2]){
        const dx=Math.max(left-px,Math.min(right-px-w,xOff));
        const dy=Math.max(up-py,Math.min(bottom-py-24,yOff));
        const hits=(u,v)=>u>dx-5 && u<dx+w+5 && v>dy-5 && v<dy+29;
        if(hits(0,0)||hits(0,6)||hits(0,-6))continue;
        const cost=samples.filter(([u,v])=>hits(u,v)).length*100+
          Math.abs(dy+12)+Math.abs(dx+w/2)*.04;
        choices.push({dx,dy,cost});
      }
    }
    const {dx,dy}=choices.sort((a,b)=>a.cost-b.cost)[0];
    return `<path d="M${left} ${py}H${px}V${bottom}" class="guides"/>
      <g class="qmark" transform="translate(${px} ${py})">
        <circle r="10" fill="#4af5bc" opacity=".16"/><circle r="5.3" fill="#58efbc" stroke="#effffa" stroke-width="2"/>
        <rect x="${dx}" y="${dy}" width="${w}" height="24" rx="6" fill="#123a32" stroke="#2f7660"/>
        <text x="${dx+w/2}" y="${dy+16}" text-anchor="middle" fill="#87f7cf" font-size="${coords.length>21?10:12}" font-weight="600" ${fit}>Q  ${coords}</text>
      </g>`;
  }
  el.innerHTML=`<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${kind} ${point?'Q '+volt(point[0])+', '+amp(point[1]):r.status}">
    <defs><linearGradient id="${fillId}" x2="0" y2="1"><stop stop-color="${hue}" stop-opacity=".18"/><stop offset="1" stop-color="${hue}" stop-opacity=".012"/></linearGradient></defs>
    <g class="ticks">
      ${xs.map(x=>`<path d="M${X(x)} ${up}V${bottom}"/><text x="${X(x)}" y="${bottom+16}" text-anchor="middle">${xTick(x)}</text>`).join('')}
      ${ys.map(y=>`<path d="M${left} ${Y(y)}H${right}"/><text x="${left-9}" y="${Y(y)+4}" text-anchor="end">${yTick(y)}</text>`).join('')}
    </g>
    <path d="M${left} ${up}V${bottom}H${right}" stroke="#746f7b" fill="none"/>
    <g class="axis"><text x="${left-4}" y="15">${smath('id')} (${Units.unit('idq')})</text><text x="${(left+right)/2}" y="${height-6}" text-anchor="middle">${smath(xlabel)} (${Units.unit('vgsq')})</text></g>
    ${!load&&r.status==='gate'?`<rect x="${X(0)}" y="${up}" width="${right-X(0)}" height="${bottom-up}" fill="#fb933a" opacity=".09"/>`:''}
    <path d="${main}V${bottom}H${left}Z" fill="url(#${fillId})"/>
    <path d="${main}" fill="none" stroke="${hue}" stroke-width="2.7" stroke-linejoin="round"/>
    ${!load&&line.length?`<path d="${path(line)}" stroke="#fac374" stroke-width="2.2" stroke-dasharray="7 4" fill="none"/>`:''}
    ${point?marker(point):''}
    <g class="probe"><path d="M0 ${up}V${bottom}" stroke="#ffffff91"/><circle r="4" fill="${hue}" stroke="#fff"/></g>
  </svg><output class="tip" hidden></output>`;
  const probe=el.querySelector('.probe'),tip=el.querySelector('.tip');
  const clear=()=>{probe.style.display='none';tip.hidden=true};
  clear();
  el.onpointermove=e=>{
    const px=e.clientX-el.getBoundingClientRect().left;
    if(px<left || px>right) return clear();
    const x=min+(max-min)*(px-left)/(right-left);
    const y=load?(max-x)/(r.p.rd+(r.p.rs??0)):FET.transfer(r,x);
    if(y===null) return clear();
    probe.style.display='block';
    probe.setAttribute('transform',`translate(${px} 0)`);
    probe.querySelector('circle').setAttribute('cy',Y(y));
    tip.hidden=false;
    tip.textContent=`${xlabel.toUpperCase()} ${volt(x)}  ·  ID ${amp(y)}`;
    tip.style.left=Math.min(width-tip.offsetWidth-3,Math.max(0,px-tip.offsetWidth/2))+'px';
    tip.style.top=(Y(y)>height/2?Y(y)-42:Y(y)+15)+'px';
  };
  el.onpointerleave=clear;
  el.onpointercancel=clear;
}
