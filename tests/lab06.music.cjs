// Check Web Audio in Chromium from a local file or a running Lab 06 server.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:960}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    page.setDefaultTimeout(8000);
    const target=process.argv[2]||path.resolve(__dirname,'../lab06/index.html');
    const viaHttp=/^https?:\/\//i.test(target);
    if(!viaHttp)await page.context().setOffline(true);
    await page.addInitScript(()=>{
      const connect=AudioNode.prototype.connect;
      window.outputs=[];
      AudioNode.prototype.connect=function(target,...args){
        if(target===this.context.destination){
          const tap=this.context.createAnalyser();
          connect.call(this,tap);
          window.outputs.push(tap);
        }
        return connect.call(this,target,...args);
      };
      window.peak=()=>{
        const data=new Float32Array(2048);
        const tap=window.outputs[0];
        if(!tap||tap.context.state!=='running')return 0;
        tap.getFloatTimeDomainData(data);
        return Math.max(...data.map(Math.abs));
      };
    });
    await page.goto(viaHttp?target:pathToFileURL(target).href);
    const get=id=>page.locator('#'+id);
    const switcher=get('musicSwitch');
    assert.equal(await switcher.count(),1,'the lab needs its music toggle');
    assert.equal(await switcher.getAttribute('aria-pressed'),'false');
    assert.equal(await page.evaluate(()=>window.outputs.length),0);
    await switcher.click();
    await page.waitForFunction(()=>window.peak()>.005);
    assert.equal(await switcher.getAttribute('aria-pressed'),'true');
    await get('musicOptions').click();
    await get('volume').press('Home');
    await page.waitForFunction(()=>window.peak()<.00001);
    await get('volume').press('End');
    await page.waitForFunction(()=>window.peak()>.02);
    await page.keyboard.press('Escape');
    assert.ok(await get('musicPanel').isHidden());
    await get('snowSwitch').click();
    await get('motion').click();
    await page.locator('#case').selectOption('EE03');
    await get('unit-rd').selectOption('Ω');
    assert.equal(await get('rd').inputValue(),'1000');
    assert.equal(await get('idq').textContent(),'4.127');
    await page.waitForFunction(()=>window.peak()>.005);
    await switcher.click();
    await page.waitForFunction(()=>window.outputs[0].context.state==='suspended');
    const time=await page.evaluate(()=>window.outputs[0].context.currentTime);
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(()=>window.outputs[0].context.currentTime),time);
    await switcher.click();
    await page.waitForFunction(()=>window.peak()>.005);
    assert.equal(await page.evaluate(()=>window.outputs.length),1);
    await get('snowSwitch').click();
    await get('musicOptions').click();
    for(const width of [1440,1000,768,570,390,360,320]){
      await page.setViewportSize({width,height:width===1440?960:844});
      const ok=await page.evaluate(()=>['.brand','nav','#musicPanel','#volume'].every(s=>{
        const b=document.querySelector(s).getBoundingClientRect();
        return b.width>0&&b.x>=0&&b.right<=innerWidth+1;
      }) && document.body.scrollWidth<=innerWidth+1);
      assert.ok(ok,`music controls fit at ${width} px`);
      if(process.env.MUSIC_SHOTS&&[1440,390].includes(width)){
        await page.screenshot({path:path.join(process.env.MUSIC_SHOTS,'music'+width+'.png'),animations:'disabled'});
      }
    }
    await page.locator('h1').click();
    assert.ok(await get('musicPanel').isHidden());
    await page.reload();
    assert.equal(await page.evaluate(()=>window.outputs.length),0);
    assert.deepEqual(errors,[]);
    console.log('Music OK: silent start, audible output, mute, pause/resume, independent controls, seven widths, '+(viaHttp?'HTTP':'offline')+' reload');
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
