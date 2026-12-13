import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const URL = process.env.BASE_URL || 'http://127.0.0.1:5188/breakout--pi--gpt-6.1-sol.html';
const out = fileURLToPath(new globalThis.URL('../artifacts/', import.meta.url));
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:process.platform==='darwin'?['--use-angle=metal']:[]});
const errors=[], network=[];
const watch = p => {
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  p.on('response',r=>{if(r.status()>=400)network.push(r.url()+' '+r.status());});
};
const snap = p => p.evaluate(()=>window.__BREAKOUT__.snapshot());
const capture = (p,name)=>p.screenshot({path:out+name+'.png'});
try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});watch(page);
  await page.clock.install({time:new Date('2026-01-01T00:00:00Z')});
  await page.goto(URL+'?debug');await page.waitForFunction(()=>window.__BREAKOUT__);
  await page.clock.pauseAt(new Date('2026-01-01T00:00:05Z'));
  assert.equal((await snap(page)).state,'menu');await capture(page,'desktop-menu');
  await page.getByRole('button',{name:'Start game',exact:true}).click();
  await page.clock.runFor(500);assert.equal((await snap(page)).state,'playing');
  await capture(page,'desktop-playing');
  const before=(await snap(page)).paddle.x;
  await page.keyboard.down('ArrowLeft');await page.clock.runFor(150);await page.keyboard.up('ArrowLeft');
  assert.ok((await snap(page)).paddle.x<before,'keyboard movement');
  await page.keyboard.press('p');assert.equal((await snap(page)).state,'paused');
  const frozen=await snap(page);await page.clock.runFor(600);
  assert.deepEqual((await snap(page)).balls,frozen.balls,'pause freezes balls');await capture(page,'paused');
  await page.locator('#action').click();
  let maxScore=0,maxLevel=1,maxBalls=1, simulatedMs=0;
  const effectsSeen={wide:false,slow:false,shield:false};
  // Follow the ball using REAL pointer events, not a simulation mutation hook.
  // Fake browser time makes a two-minute playtest reproducible and fast.
  for(let i=0;i<2400;i++){
    const s=await snap(page);maxScore=Math.max(maxScore,s.score);maxLevel=Math.max(maxLevel,s.level);maxBalls=Math.max(maxBalls,s.balls.length);
    for(const name of Object.keys(effectsSeen))effectsSeen[name]||=Boolean(s.effects[name]);
    if(s.state==='level'){await page.getByRole('button',{name:'Next level'}).click();continue;}
    if(s.state==='over'||s.state==='won'){await page.getByRole('button',{name:'Play again'}).click();continue;}
    if(s.state==='ready')await page.keyboard.press('Space');
    const ball=s.balls.filter(b=>b.vy>0).sort((a,b)=>b.y-a.y)[0]||s.balls[0];
    if(ball){
      let x=ball.x;
      if(ball.vy>0){
        x+=ball.vx*Math.max(0,(s.paddle.y-ball.y)/ball.vy);
        const lo=17,hi=s.width-17,span=hi-lo;
        x=((x-lo)%(2*span)+2*span)%(2*span);x=lo+(x>span?2*span-x:x);
        x+=Math.sin(i*.37)*s.paddle.w*.2;
      }
      const drop=s.drops.sort((a,b)=>b.y-a.y)[0];
      if(drop&&(ball.vy<0||ball.y<s.height*.5))x=drop.x;
      const point=await page.evaluate(({x,y})=>window.__BREAKOUT__.screenPoint(x,y),{x,y:s.paddle.y});
      await page.mouse.move(point.x,point.y);
    }
    await page.clock.runFor(50);simulatedMs+=50;
    if(i===600)await capture(page,'desktop-progress');
  }
  assert.ok(maxScore>1000,'scoring/progression through real input');
  assert.ok(maxBalls>1,'multiball through real collection');
  await capture(page,'desktop-late-play');
  const pixels=await page.evaluate(()=>window.__BREAKOUT__.pixels());assert.ok(pixels.colors>30,'nonblank WebGL canvas');
  const desktopRenderer=(await snap(page)).renderer;
  await page.keyboard.press('r');assert.equal((await snap(page)).score,0);
  for(let i=0;i<700;i++){
    const s=await snap(page);if(s.state==='over')break;
    if(s.state==='ready')await page.keyboard.press('Space');
    const point=await page.evaluate(y=>window.__BREAKOUT__.screenPoint(0,y),(await snap(page)).paddle.y);
    await page.mouse.move(point.x,point.y);await page.clock.runFor(100);
  }
  assert.equal((await snap(page)).state,'over','three misses end run');await capture(page,'game-over');
  await page.getByRole('button',{name:'Play again'}).click();assert.equal((await snap(page)).lives,3);
  await page.locator('#sound').click();assert.equal((await snap(page)).muted,true);
  for(const size of [{width:1024,height:768},{width:390,height:844},{width:844,height:390}]){
    await page.setViewportSize(size);await page.clock.runFor(100);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'no horizontal overflow');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight),false,'no vertical overflow');
    await capture(page,`fit-${size.width}x${size.height}`);
  }
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const touch=await mobile.newPage();watch(touch);
  await touch.goto(URL+'?debug');await touch.waitForFunction(()=>window.__BREAKOUT__);
  await touch.getByRole('button',{name:'Start game',exact:true}).tap();
  const s=await snap(touch);
  const pt=await touch.evaluate(({x,y})=>window.__BREAKOUT__.screenPoint(x,y),{x:s.width*.8,y:s.paddle.y});
  await touch.touchscreen.tap(pt.x,pt.y);await touch.waitForTimeout(300);
  const ms=await snap(touch);assert.ok(ms.paddle.x>ms.width*.65,'raycast touch movement');
  await capture(touch,'mobile-playing');
  const targets=await touch.locator('.toolbar .icon:visible').evaluateAll(nodes=>nodes.map(n=>({width:n.clientWidth,height:n.clientHeight})));
  assert.ok(targets.every(t=>t.width>=42&&t.height>=42),'44px button targets including border');
  await touch.locator('#pause').tap();assert.equal((await snap(touch)).state,'paused');
  await touch.locator('#action').tap();assert.equal((await snap(touch)).state,'playing');
  const clean=await browser.newPage();watch(clean);await clean.goto(URL);
  await clean.waitForFunction(()=>!document.getElementById('action').disabled);
  assert.equal(await clean.evaluate(()=>typeof window.__BREAKOUT__),'undefined','diagnostics opt-in only');
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  const report={result:'PASS',url:URL,simulatedMs,maxScore,maxLevel,maxBalls,effectsSeen,pixels,desktopRenderer,mobileRenderer:ms.renderer,errors,network,viewports:['1440x1000','1024x768','390x844','844x390']};
  writeFileSync(out+'report.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
} finally { await browser.close(); }
