import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BreakoutGame, collideBrick, reflectSpeed, STEP, R } from '../core.js';
import { readFileSync } from 'node:fs';

const newGame = () => new BreakoutGame({ random: () => .7 });
const tick = (game, seconds) => { for (let t=0;t<seconds;t+=STEP) game.update(STEP); };

test('start, pause/resume, retry reset one source of state', () => {
  const g=newGame(); assert.equal(g.state,'menu'); g.action(); assert.equal(g.state,'playing');
  g.pause(); const ball={...g.balls[0]}; tick(g,1); assert.deepEqual(g.balls[0],ball);
  g.action(); assert.equal(g.state,'playing'); g.score=500;g.collect(0);g.restart();
  assert.equal(g.score,0);assert.equal(g.lives,3);assert.equal(g.wide,0);assert.equal(g.balls.length,1);
});

test('all five sector patterns are nonempty; armored variants appear late', () => {
  const g=newGame();
  const counts=[];
  for(let l=1;l<=5;l++){g.level=l;g.makeBricks();counts.push(g.bricks.length);}
  assert.equal(counts[0],60);assert.ok(counts.slice(1).every(n=>n>0&&n<60));
  assert.ok(g.bricks.some(b=>b.max===2));
});

for (const [name,ball,oldX,oldY,axis,sign] of [
  ['top',{x:145,y:94,vx:50,vy:400},145,89,'vy',-1],
  ['bottom',{x:145,y:126,vx:50,vy:-400},145,131,'vy',1],
  ['left',{x:94,y:110,vx:400,vy:50},89,110,'vx',-1],
  ['right',{x:206,y:110,vx:-400,vy:50},211,110,'vx',1]
]) test(`brick impact from ${name} separates and reflects`,()=>{
  assert.ok(collideBrick(ball,{x:100,y:100,w:100,h:20},oldX,oldY));
  assert.equal(Math.sign(ball[axis]),sign);
  assert.equal(collideBrick(ball,{x:100,y:100,w:100,h:20},ball.x,ball.y),false);
});

test('near-horizontal and vertical angles retain speed without trapping',()=>{
  for(const [vx,vy] of [[400,0],[0,-400],[-400,1]]){
    const b={vx,vy,speed:450};reflectSpeed(b);
    assert.ok(Math.abs(Math.hypot(b.vx,b.vy)-450)<1e-9);
    assert.ok(Math.abs(b.vx)>50&&Math.abs(b.vy)>100);
  }
});

test('maximum-speed ball cannot tunnel through the thinnest brick',()=>{
  const g=newGame();g.action();
  const b=g.bricks.at(-1);g.bricks=[b];
  const speed=g.baseSpeed()*1.45;
  g.balls=[{...g.makeBall(b.x+b.w/2,b.y+b.h+R+5),vy:-speed,vx:0,speed}];
  tick(g,.05);assert.equal(b.hp,0);assert.equal(g.state,'level');assert.ok(g.score>500);
});

test('armored module takes two contacts and awards points once',()=>{
  const g=newGame();g.level=4;g.makeBricks();const b=g.bricks.find(b=>b.max===2),ball=g.makeBall();
  g.hitBrick(b,ball);assert.equal(b.hp,1);assert.equal(g.score,0);
  g.hitBrick(b,ball);assert.equal(b.hp,0);assert.ok(g.score>0);
});

test('every sixth destroyed brick drops a rotating power-up type',()=>{
  const g=newGame();const ball=g.makeBall();
  for (const b of g.bricks.slice(0,24)) g.hitBrick(b,ball);
  assert.deepEqual(g.drops.map(d=>d.type),[0,1,2,3]);
});

test('power-ups: wide expiry, capped multiball, slow, single-use shield',()=>{
  const g=newGame();g.action();g.collect(0);assert.equal(g.paddle.w,190);
  g.collect(1);assert.equal(g.balls.length,3);g.collect(1);assert.equal(g.balls.length,6);
  g.collect(2);assert.equal(g.slow,12);g.collect(3);assert.equal(g.shield,true);
  g.balls=[{...g.makeBall(200,g.H-24-R-1),vx:0,vy:400}];
  g.update(STEP);assert.equal(g.shield,false);assert.ok(g.balls[0].vy<0);
  g.wide=STEP/2;g.update(STEP);assert.equal(g.paddle.w,124);
});

test('life loss prepares a new ball; three misses end the run',()=>{
  const g=newGame();g.action();
  for(let lives=2;lives>=0;lives--){g.balls=[];g.update(STEP);assert.equal(g.lives,lives);if(lives)g.launch();}
  assert.equal(g.state,'over');g.action();assert.equal(g.lives,3);assert.equal(g.score,0);
});

test('five clears lead to win; next-sector action advances exactly once',()=>{
  const g=newGame();g.action();
  for(let level=1;level<=5;level++){
    for(const b of g.bricks)b.hp=0;g.update(STEP);
    assert.equal(g.state,level===5?'won':'level');assert.equal(g.level,level);
    if(level<5)g.action();
  }
  assert.equal(g.score,7500);
});

test('rotation preserves brick IDs/health and maps ball speed to the new field',()=>{
  const g=newGame();g.action();g.bricks[0].hp=0;
  const before=g.bricks.map(b=>[b.row,b.col,b.hp]);const speed=g.balls[0].speed;
  g.resize(600,1100);assert.deepEqual(g.bricks.map(b=>[b.row,b.col,b.hp]),before);
  assert.ok(g.balls[0].speed<speed);assert.ok(g.balls[0].speed<=g.baseSpeed()*1.45);
});

test('Blender GLB has every required named root and no remote buffers',()=>{
  const bytes=readFileSync(new URL('../assets/afterglow.glb',import.meta.url));
  assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(4),2);
  const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
  const names=new Set(doc.nodes.map(n=>n.name));
  for(const name of ['Arena','Paddle','Ball','BrickStandard','BrickSplit','BrickArmored','PickupWide','PickupMulti','PickupSlow','PickupShield'])assert.ok(names.has(name),name);
  assert.ok(doc.buffers.every(b=>!b.uri));assert.equal(doc.images?.length||0,0);
});
