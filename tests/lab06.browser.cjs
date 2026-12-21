// Defaults to the offline page. Pass the local server URL to exercise HTTP.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const url = process.argv[2] || pathToFileURL(path.resolve(__dirname,'../lab06/index.html')).href;
const output = process.env.LAB06_CAPTURE;
(async()=>{
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:960}});
    page.setDefaultTimeout(12000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text())});
    const get=sel=>page.locator(sel);
    const snapshot=async name=>{
      if(!output) return;
      fs.mkdirSync(output,{recursive:true});
      await page.screenshot({path:path.join(output,name+'.png'),animations:'disabled',fullPage:true});
    };
    const state=async(status,n)=>{
      assert.equal(await get('#result').getAttribute('data-state'),status);
      assert.equal(await get('.qmark').count(),n);
      assert.equal(await get('#circuit .flow').count()>0, n===2);
    };
    const fits=async()=>{
      const overflow=await page.evaluate(()=>[...document.querySelectorAll('body,main,section,aside,header,.graph,.reading')].filter(el=>el.clientWidth && el.scrollWidth>el.clientWidth+1).map(el=>el.id||el.className||el.tagName));
      assert.deepEqual(overflow,[]);
      assert.equal(await get('footer .credit strong').textContent(),'นายองอาจ ผาสุข B6829292');
      assert.ok(await get('footer .credit').isVisible());
      assert.ok(await get('footer').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'footer fits');
    };
    await page.goto(url);
    assert.equal(await get('#case').inputValue(),'EE02');
    const unit=(key,value)=>get('#unit-'+key).selectOption(value);
    const input=async(key,want)=>assert.equal(Number(await get('#'+key).inputValue()),want,key);
    const reading=async(key,want,tol=1e-9)=>{
      const got=Number(await get('#'+key+'q').textContent());
      assert.ok(Math.abs(got-want)<tol,`${key} got ${got}, expected ${want}`);
    };
    // Typed values, native range and accessible value must agree, including
    // finer-than-step inputs and values beyond the default teaching interval.
    const synced=async(key,value,units)=>{
      const slider=get('[data-for='+key+']');
      await input(key,value);
      assert.equal(Number(await slider.inputValue()),value,key+' slider');
      assert.equal(await slider.getAttribute('aria-valuetext'),value+' '+units);
    };
    await get('#vdd').fill('7.999999');
    await state('region',0);
    for(const area of ['#result','#mobileLive','#printInfo'])
      assert.match(await get(area).textContent(),/1\.999999 V ต่ำกว่าเกณฑ์ 2 V/);
    assert.match(await get('#circuit').textContent(),/7\.999999 V/);
    await synced('vdd',7.999999,'V');
    assert.match(await get('#load .ticks').textContent(),/7\.999999/);
    assert.doesNotMatch(await get('#note').textContent(),/จุด Q คงเดิม/);
    await get('#badge').click();
    await snapshot('boundary');
    await unit('vdsq','mV');
    assert.match(await get('#result').textContent(),/1999\.999 mV ต่ำกว่าเกณฑ์ 2000 mV/);
    await unit('vdd','mV');
    await synced('vdd',7999.999,'mV');
    await get('#vdd').fill('8000');
    await state('saturation',2);
    await reading('vds',2000);
    await unit('vdd','V');
    await unit('vdsq','V');
    assert.match(await get('.margin').textContent(),/\+0 V/);
    await get('#badge').click();
    await snapshot('boundary-pass');
    await get('#reset').click();
    for(const v of [15.29,40,100,.01]){
      await get('#vdd').fill(String(v));
      await synced('vdd',v,'V');
    }
    await get('#vdd').fill('101');
    await state('invalid',0);
    await get('#vdd').fill('40');
    await get('[data-for=vdd]').press('ArrowLeft');
    await synced('vdd',39.5,'V');
    await get('#reset').click();
    await get('#rd').fill('2.0004');
    assert.match(await get('#circuit').textContent(),/2\.0004 kΩ/);
    assert.match(await get('#printInfo').textContent(),/15 − 3\.0004 × ID/);
    await get('#rs').fill('1.234');
    await synced('rs',1.234,'kΩ');
    await unit('rs','MΩ');
    await synced('rs',.001234,'MΩ');
    await unit('rs','Ω');
    await synced('rs',1234,'Ω');
    await get('#vp').fill('-0.01');
    await synced('vp',-.01,'V');
    await get('#reset').click();
    await get('#devices button').nth(1).click();
    await get('#case').selectOption('EE04');
    await get('#vg').fill('-2');
    await state('saturation',2);
    await reading('id',2);
    await reading('vgs',-2);
    await reading('vds',14);
    assert.match(await get('#transfer .qmark').textContent(),/−2 V, 2 mA/);
    assert.match(await get('#load .qmark').textContent(),/14 V, 2 mA/);
    await get('#badge').click();
    await snapshot('EE04-negative');
    await get('#vg').fill('0');
    await state('saturation',2);
    await reading('id',8);
    await reading('vds',11);
    assert.match(await get('#note').textContent(),/ช่องนำกระแส/);
    await get('#badge').click();
    await snapshot('EE04-zero');
    await get('#devices button').last().click();
    await get('#case').selectOption('EE07');
    await get('#vg').fill('0');
    await state('cutoff',0);
    await reading('id',0);
    await reading('vds',15);
    assert.doesNotMatch(await get('#note').textContent(),/จุด Q คงเดิม/);
    await get('#badge').click();
    await snapshot('EE07-zero');
    await get('#vg').fill('2.0001');
    await state('saturation',2);
    await reading('id',1e-8,1e-12);
    await reading('vgs',2.0001);
    for(const area of ['#circuit .vg','#transfer .qmark','#mobileLive','#printInfo'])
      assert.match(await get(area).textContent(),/2\.0001 V/);
    assert.match(await get('#printInfo').textContent(),/VGS = 2\.0001 V/);
    await unit('vgsq','mV');
    await reading('vgs',2000.1);
    await page.setViewportSize({width:320,height:768});
    await get('#vg').fill('2.000000001');
    await state('saturation',2);
    await synced('vg',2.000000001,'V');
    await reading('vgs',2000.000001);
    await fits();
    assert.ok(await get('#vg').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'typed gate value fits on phone');
    assert.ok(await get('#mobileLive b').evaluateAll(items=>items.every(el=>
      el.clientHeight<=parseFloat(getComputedStyle(el).fontSize)*2)),'each mobile value fits on one line');
    await page.setViewportSize({width:1440,height:960});
    await get('#vg').fill('2');
    await state('cutoff',0);
    await get('#reset').click();
    await get('#devices button').first().click();
    await get('#case').selectOption('EE02');
    const qBefore=await get('#transfer .qmark').getAttribute('transform');
    for(const [key,u,num] of [['vdd','mV',15000],['rd','Ω',2000],['rg','MΩ',1],
      ['idss','µA',8000],['vp','mV',-4000],['rs','MΩ',.001]]){
      await unit(key,u);
      await input(key,num);
      await reading('id',2);
      await state('saturation',2);
      assert.ok(await get('#comparison').isHidden());
    }
    assert.equal(await get('#transfer .qmark').getAttribute('transform'),qBefore);
    assert.match(await get('#circuit').textContent(),/2000 Ω/);
    await unit('idq','µA');
    await unit('vgsq','mV');
    await reading('id',2000);
    await reading('vgs',-2000);
    await reading('vds',9000);
    assert.match(await get('#circuit .flow').textContent(),/2000 µA/);
    assert.match(await get('#circuit .vd').textContent(),/11000 mV/);
    assert.match(await get('#transfer .qmark').textContent(),/−2000 mV, 2000 µA/);
    assert.match(await get('#load .qmark').textContent(),/9000 mV, 2000 µA/);
    assert.match(await get('#transfer .axis').textContent(),/µA.*mV/);
    await get('#load').hover();
    assert.match(await get('#load .tip').textContent(),/mV.*µA/);
    assert.match(await get('#printInfo').textContent(),/2000 Ω = 2 kΩ/);
    await get('#steps').click();
    assert.match(await get('#detail').textContent(),/8000 µA = 8 mA/);
    assert.match(await get('#detail').textContent(),/9000 mV/);
    await get('#close').click();
    await get('#badge').hover();
    await snapshot('units');
    await get('#rs').fill('0.002');
    await reading('id',1219.224,.001);
    await get('[data-for=rs]').press('ArrowLeft');
    await input('rs',.00195);
    await unit('rs','Ω');
    await input('rs',1950);
    await get('#rs').fill('1000');
    await get('#vdd').fill('6000');
    await state('region',0);
    assert.match(await get('#result').textContent(),/2000 mV/);
    await get('#vdd').fill('');
    await unit('vdd','V');
    await state('invalid',0);
    assert.equal(await get('#vdd').inputValue(),'');
    await get('#vdd').fill('15');
    await unit('idss','A');
    await input('idss',.008);
    await get('#idss').fill('0.008');
    await state('saturation',2);
    await unit('vdsq','V');
    await unit('idq','A');
    await reading('id',.002);
    await get('#devices button').last().click();
    await get('#case').selectOption('EE08');
    await unit('k','A/V²');
    await input('k',.0005);
    await unit('k','µA/V²');
    await input('k',500);
    await unit('r1','MΩ');
    await input('r1',.2);
    await get('#k').fill('1000');
    await reading('id',.002708,.000001);
    await page.setViewportSize({width:360,height:800});
    await unit('idq','µA');
    await unit('vdsq','mV');
    await page.waitForTimeout(100);
    const summary=await get('#mobileLive').boundingBox();
    const fields=await get('#controls').boundingBox();
    assert.ok(summary.y>=fields.y+fields.height || summary.y+summary.height<=fields.y,'mobile result should not cover unit menus');
    const nav=await get('nav').boundingBox();
    assert.ok(summary.y>=nav.y+nav.height || summary.y+summary.height<=nav.y,'mobile result should not cover navigation');
    assert.match(await get('#load .qmark').textContent(),/2708.497 µA/);
    await page.setViewportSize({width:1440,height:960});
    await get('#reset').click();
    await reading('id',2);
    await input('k',.5);
    await get('#devices button').first().click();
    for(const [i,ma] of [2,2,4.127,12.5,2,11.266,4,2,4].entries()){
      const code='EE0'+(i+1);
      if(i%3===0) await get('#devices button').nth(i/3).click();
      await get('#case').selectOption(code);
      await state('saturation',2);
      assert.ok(Math.abs(Number(await get('#idq').textContent())-ma)<.001);
      await fits();
      assert.ok(await page.evaluate(()=>{
        const box=document.querySelector('#circuit .vg rect').getBoundingClientRect();
        const group=document.querySelector('#circuit svg');
        const mid=new DOMPoint(112,180).matrixTransform(group.getScreenCTM());
        const key=document.querySelector('#case').value;
        return !['EE02','EE03','EE05','EE06','EE08'].includes(key) || box.right < mid.x;
      }),'gate voltage labels should clear the resistor branch');
      await snapshot(code);
    }
    await get('#devices button').first().click();
    await get('#case').selectOption('EE02');
    const original=await get('#transfer .qmark').getAttribute('transform');
    const rsY=(await get('#rs').boundingBox()).y;
    await get('#rs').fill('2');
    assert.ok(Math.abs((await get('#rs').boundingBox()).y-rsY)<2,'slider must stay put while changing values');
    assert.notEqual(await get('#transfer .qmark').getAttribute('transform'),original);
    assert.match(await get('#comparison').textContent(),/1.219|0.781/);
    await snapshot('sensitivity');
    await get('[data-expand=transfer]').click();
    assert.equal(await get('#large .qmark').count(),1);
    await get('#large').hover();
    assert.ok(await get('#large .tip').isVisible());
    await get('#close').click();
    await get('#reset').click();
    await get('#vdd').fill('6');
    await state('region',0);
    await snapshot('warning');
    await get('#vdd').fill('');
    await state('invalid',0);
    assert.equal(await get('.plot svg').count(),0);
    assert.equal(await get('#printInfo').textContent(),'');
    assert.ok(await get('#export').isDisabled());
    await snapshot('invalid');
    await get('#reset').click();
    await state('saturation',2);
    await get('#motion').click();
    assert.equal(await get('#motion').getAttribute('aria-pressed'),'false');
    await get('#motion').click();
    const snow=get('#snowSwitch');
    assert.equal(await snow.getAttribute('aria-pressed'),'true');
    await snow.click();
    assert.equal(await get('#snow').isVisible(),false);
    assert.equal(await get('#motion').getAttribute('aria-pressed'),'true');
    await snow.click();
    assert.ok(await get('#snow').isVisible());
    await page.waitForTimeout(200);
    assert.ok(await get('#snow').evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.some(x=>x>0)));
    assert.ok(await get('#snowman').evaluate(el=>el.complete && el.naturalWidth>0));
    await get('#steps').click();
    assert.ok(await get('dialog[open]').isVisible());
    await snapshot('steps');
    await page.keyboard.press('Escape');
    await get('#devices button').last().click();
    await get('#case').selectOption('EE07');
    await get('#vg').fill('1');
    await state('cutoff',0);
    await snapshot('cutoff');
    await get('#devices button').first().click();
    await get('#case').selectOption('EE01');
    await get('#vg').fill('1');
    await state('gate',0);
    await snapshot('gate-limit');
    await get('#case').selectOption('EE02');
    await page.reload();
    await state('saturation',2);
    for(const width of [1280,1024,820,768,390,360,320]){
      await page.setViewportSize({width,height:844});
      await page.waitForTimeout(100);
      await fits();
      if(width===390){
        await snapshot('mobile');
        await unit('rd','Ω');
        await unit('vdd','mV');
        await unit('idq','µA');
        await unit('vgsq','mV');
        await fits();
        await get('#reset').click();
        await get('#rs').fill('2');
        assert.ok(await get('#mobileLive').isVisible());
        assert.match(await get('#mobileLive').textContent(),/1.219/);
        await get('#reset').click();
      }
    }
    // Match every teaching range to the editable value in every input unit.
    const changes=await page.evaluate(()=>{
      let count=0;
      for(const [scenario,c] of Object.entries(FET.cases)){
        choose(scenario);
        for(const [key,initial] of Object.entries(c.values)){
          const [min,max]=FET.bounds(scenario,key);
          const field=document.getElementById(key);
          const slider=document.querySelector('[data-for="'+key+'"]');
          const menu=document.getElementById('unit-'+key);
          for(const unit of Units.options(key)){
            menu.value=unit;
            menu.dispatchEvent(new Event('change',{bubbles:true}));
            for(const value of [min,max,key==='vp'?-1.23678:1.23678,initial]){
              const num=Units.display(key,value);
              field.value=num;
              field.dispatchEvent(new Event('input',{bubbles:true}));
              if(field.valueAsNumber!==num||slider.valueAsNumber!==num||
                 slider.getAttribute('aria-valuetext')!==num+' '+unit||
                 inputs[key]!==value||result.status==='invalid'){
                throw Error([scenario,key,num,unit,'slider',slider.value,'state',result.status].join(' '));
              }
              count++;
            }
          }
        }
      }
      return count;
    });
    console.log(changes,'range/unit combinations checked');
    await page.emulateMedia({media:'print'});
    assert.ok(await get('footer .credit').isVisible(),'author appears in PDF');
    await page.emulateMedia({media:'screen',reducedMotion:'reduce'});
    await page.reload();
    assert.equal(await get('#motion').getAttribute('aria-pressed'),'false');
    assert.equal(await get('#snow').isVisible(),false);
    assert.deepEqual(errors,[]);
    console.log('OK: 9 cases, typed sliders, voltage precision, zero-gate comparison, sensitivity, warnings, reset, motion, steps, refresh, 7 responsive widths, no console errors');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
