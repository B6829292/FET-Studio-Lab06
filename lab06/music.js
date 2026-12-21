/* Jingle Bells (J. Pierpont), original music-box arrangement.
   Render once on demand. A single looping source keeps time independently
   of the UI, even when redrawing the schematic or both graphs. */
function christmasLoop(){
  const rate=22050, beat=Math.round(60*rate/103);
  // Four quarter notes per bar. '-' lets the preceding note ring.
  const score=[
    ['C','EEE-'], ['C','EEE-'], ['C','EGCD'], ['C','E---'],
    ['F','FFFF'], ['C','FEEE'], ['D','EDDE'], ['G','D-G-'],
    ['C','EEE-'], ['C','EEE-'], ['C','EGCD'], ['C','E---'],
    ['F','FFFF'], ['C','FEEE'], ['G','GGFD'], ['C','C---'],
    ['C','gEDC'], ['C','g--g'], ['C','gEDC'], ['F','a---'],
    ['F','aFED'], ['G','b---'], ['G','GGFD'], ['C','E---'],
    ['C','gEDC'], ['C','g--g'], ['C','gEDC'], ['F','a---'],
    ['F','aFED'], ['G','GGGG'], ['G','AGFD'], ['C','C---']
  ];
  const melody={g:67,a:69,b:71,C:72,D:74,E:76,F:77,G:79,A:81};
  const chords={C:[48,55,60,64,67],F:[41,53,57,60,65],
                D:[45,54,57,62,66],G:[43,53,55,59,62]};
  const length=score.length*beat*4;
  const left=new Float32Array(length),right=new Float32Array(length);
  const samples=new Map();
  let seed=2121;
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648)-1;
  // Tines have a short bright attack and a sustained fundamental. The harp
  // underneath decays more slowly. Each partial has its own release.
  function sample(note,voice){
    const key=voice+note;
    if(samples.has(key))return samples.get(key);
    const bell=voice==='bell', jingle=voice==='jingle';
    const duration=jingle ? .24 : bell ? 2.65 : 2.9;
    const data=new Float32Array(Math.ceil(rate*duration));
    const w=2*Math.PI*440*Math.pow(2,(note-69)/12)/rate;
    let prev=0;
    for(let i=0;i<data.length;i++){
      const t=i/rate, phase=i*w;
      let wave;
      if(jingle){
        const value=noise();
        wave=(.38*(value-prev)+.6*Math.sin(phase)+.35*Math.sin(1.31*phase)
            +.25*Math.sin(1.86*phase))*Math.exp(-21*t);
        prev=value;
      }else if(bell){
        wave=(.73*Math.sin(phase)+.27*Math.sin(phase*1.0018))*Math.exp(-2.25*t)
          +.19*Math.sin(2.003*phase)*Math.exp(-5*t)
          +.14*Math.sin(3.01*phase)*Math.exp(-9*t)
          +.09*Math.sin(5.41*phase)*Math.exp(-18*t);
      }else{
        wave=(.72*Math.sin(phase)+.28*Math.sin(phase*1.003))*Math.exp(-2.1*t)
          +.29*Math.sin(phase*2)*Math.exp(-3.7*t)
          +.095*Math.sin(phase*3.001)*Math.exp(-5*t);
      }
      const attack=jingle ? .002 : bell ? .006 : .025;
      data[i]=wave*Math.min(1,t/attack)*Math.min(1,(duration-t)/.065);
    }
    samples.set(key,data);
    return data;
  }
  function play(at,note,voice,level,pan){
    const pcm=sample(note,voice);
    const start=Math.round(at*beat);
    for(let i=0;i<pcm.length;i++){
      const pos=(start+i)%length;
      const v=pcm[i]*level;
      left[pos]+=v*(1-pan);
      right[pos]+=v*(1+pan);
    }
  }
  score.forEach(([harmony,notes],bar)=>{
    const [bass,a,b,c,d]=chords[harmony], start=bar*4;
    play(start,bass,'harp',.26,-.06);
    play(start+2,bass+7,'harp',.14,.06);
    const pattern=bar<16?[a,b,c,b,d,c,b,c]:[a,c,b,d,a,c,d,b];
    pattern.forEach((note,i)=>{
      play(start+i*.5+.018,note,'harp',i%2 ? .065 : .1,i%2 ? .32 : -.32);
      if(i%2 && bar<16)play(start+i*.5,101+i,'jingle',i%4===1 ? .014 : .009,i%4===1 ? .4 : -.4);
    });
    [...notes].forEach((name,i)=>{
      if(name==='-')return;
      const time=start+i+(i%2 ? .016 : 0);
      const pitch=melody[name];
      play(time,pitch,'bell',i===0 ? .37 : .31,.04);
      play(time,pitch-12,'harp',bar>=8&&bar<16 ? .14 : .055,-.22);
      if(i===0&&bar%4===3)play(time+.02,pitch+12,'bell',.066,-.31);
    });
    if(bar%4===3){
      [a,b,c,d].forEach((pitch,i)=>play(start+2+i*.5,pitch+12,'bell',.085,.33-i*.22));
    }
  });
  // Short stereo room reflections wrap across the loop boundary, as do note tails.
  const dry=Float32Array.from(left,(v,i)=>(v+right[i])*.5);
  let peak=0;
  for(let i=0;i<length;i++){
    left[i]+=.14*dry[(i+length-1643)%length]+.07*dry[(i+length-4217)%length]+.065*dry[(i+length-9661)%length];
    right[i]+=.14*dry[(i+length-2087)%length]+.07*dry[(i+length-3727)%length]+.065*dry[(i+length-9563)%length];
    peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
  }
  for(let i=0;i<length;i++){left[i]*=.82/peak;right[i]*=.82/peak}
  return {rate,left,right};
}

function installMusic(){
  const button=document.getElementById('musicSwitch');
  const options=document.getElementById('musicOptions');
  const panel=document.getElementById('musicPanel');
  const level=document.getElementById('volume');
  const error=document.getElementById('musicError');
  let context,gain,source,stopTimer;
  const volume=()=>Math.pow(level.valueAsNumber/100,1.45);
  const playing=()=>button.getAttribute('aria-pressed')==='true';
  function status(on){
    button.setAttribute('aria-pressed',String(on));
    button.title=(on?'พักเพลง':'เล่นเพลง')+' Jingle Bells';
    button.setAttribute('aria-label',button.title);
    button.innerHTML=icon(on?'pause':'music');
    document.getElementById('musicState').textContent=on?'กำลังเล่น':'หยุดอยู่';
  }
  function show(open){
    panel.hidden=!open;
    options.setAttribute('aria-expanded',String(open));
  }
  function changeVolume(){
    document.getElementById('volumeValue').textContent=level.value+'%';
    level.style.setProperty('--level',level.value+'%');
    if(gain&&playing())gain.gain.setTargetAtTime(volume(),context.currentTime,.015);
  }
  function pause(){
    status(false);
    if(!context)return;
    gain.gain.setTargetAtTime(0,context.currentTime,.008);
    stopTimer=setTimeout(()=>{if(!playing())context.suspend().catch(()=>{})},60);
  }
  async function start(){
    clearTimeout(stopTimer);
    error.hidden=true;
    try{
      if(!context){
        const Audio=window.AudioContext||window.webkitAudioContext;
        context=new Audio();
        gain=context.createGain();
        gain.gain.value=0;
        gain.connect(context.destination);
        context.onstatechange=()=>{
          if(context.state==='interrupted'||context.state==='closed')status(false);
        };
      }
      status(true);
      await context.resume();
      if(!playing())return;
      if(!source){
        const loop=christmasLoop();
        const buffer=context.createBuffer(2,loop.left.length,loop.rate);
        buffer.copyToChannel(loop.left,0);
        buffer.copyToChannel(loop.right,1);
        source=context.createBufferSource();
        source.buffer=buffer;
        source.loop=true;
        source.connect(gain);
        source.start();
      }
      changeVolume();
    }catch{
      status(false);
      error.hidden=false;
      show(true);
    }
  }
  button.onclick=()=>playing()?pause():start();
  options.onclick=()=>show(panel.hidden);
  level.oninput=changeVolume;
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('#musicPlayer'))show(false);
  });
  document.addEventListener('focusin',e=>{
    if(!e.target.closest('#musicPlayer'))show(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!panel.hidden){show(false);options.focus()}
  });
  window.addEventListener('pagehide',()=>{if(playing())pause()});
  changeVolume();
  status(false);
}
if(typeof document!=='undefined')installMusic();
if(typeof module!=='undefined')module.exports=christmasLoop;
