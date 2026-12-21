// One light canvas behind the working surfaces, independent of DC animation.
(() => {
  'use strict';
  const canvas=document.getElementById('snow');
  const toggle=document.getElementById('snowSwitch');
  const ctx=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let width,height,flakes=[],frame,last=0;
  const tau=2*Math.PI;
  function size(){
    width=innerWidth;
    height=innerHeight;
    const ratio=Math.min(1.5,devicePixelRatio||1);
    canvas.width=Math.ceil(width*ratio);
    canvas.height=Math.ceil(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const count=Math.min(580,Math.max(150,Math.round(width*height/2600)));
    flakes=Array.from({length:count},(_,i)=>{
      const depth=Math.random();
      return {x:Math.random()*width, y:Math.random()*height,phase:Math.random()*tau,
        r:.6+1.65*depth, speed:12+34*depth, star:i%21===0};
    });
  }
  function star(x,y,r,angle){
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.beginPath();
    for(let i=0;i<6;i++){
      ctx.moveTo(0,0);ctx.lineTo(0,r);
      ctx.moveTo(-.35*r,.83*r);ctx.lineTo(0,.55*r);ctx.lineTo(.35*r,.83*r);
      ctx.rotate(tau/6);
    }
    ctx.stroke();
    ctx.restore();
  }
  function tick(now){
    frame=requestAnimationFrame(tick);
    if(now-last<32)return;
    const dt=Math.min(.06,(now-last)/1000);
    last=now;
    ctx.clearRect(0,0,width,height);
    ctx.fillStyle='#fff9f3';
    ctx.strokeStyle='#fff9f3';
    for(const flake of flakes){
      const {phase,speed,r}=flake;
      flake.y+=dt*speed;
      flake.x+=dt*(6+Math.cos(now/1300+phase)*13);
      if(flake.y>height+7){flake.y=-7;flake.x=Math.random()*width}
      if(flake.x>width+7) flake.x=-7;
      ctx.globalAlpha=.32+r*.18+.12*Math.sin(now/1000+phase);
      if(flake.star)star(flake.x,flake.y,r*2.8,phase+now/2900);
      else{
        ctx.beginPath();
        ctx.arc(flake.x,flake.y,r,0,tau);
        ctx.fill();
      }
    }
  }
  function sync(on) {
    cancelAnimationFrame(frame);
    canvas.hidden=!on;
    toggle.setAttribute('aria-pressed',String(on));
    toggle.title=on?'ปิดหิมะ':'เปิดหิมะ';
    document.body.classList.toggle('winter',on);
    if(on&&!document.hidden){
      size();
      frame=requestAnimationFrame(tick);
    }
  }
  toggle.onclick=()=>sync(canvas.hidden);
  document.addEventListener('visibilitychange',()=>sync(!canvas.hidden));
  window.addEventListener('resize',()=>{if(!canvas.hidden)size()});
  reduced.addEventListener('change',()=>sync(!reduced.matches));
  sync(!reduced.matches);
})();
