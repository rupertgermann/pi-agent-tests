import { ArcadeView } from './view.js';
import { BreakoutGame, STEP, SECTORS } from './core.js';
import { ArcadeAudio } from './audio.js';

const $ = id => document.getElementById(id);
const canvas = $('game');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const audio = new ArcadeAudio();
const keys = new Set();
let best = 0, view, game, loaded = false, last = 0, accumulator = 0;
try { best = Math.max(0, Number(localStorage.getItem('afterglow-best')) || 0); } catch {}

function hud() {
  if (game.score > best) {
    best = game.score;
    try { localStorage.setItem('afterglow-best', best); } catch {}
  }
  $('score').textContent = String(game.score).padStart(6, '0');
  $('best').textContent = String(best).padStart(6, '0');
  $('level').textContent = String(game.level).padStart(2, '0') + ' / 05';
  $('lives').textContent = '♥'.repeat(game.lives) + '♡'.repeat(3-game.lives);
  $('lives').setAttribute('aria-label', game.lives + ' lives');
}
function soundUI() {
  $('sound').setAttribute('aria-label', audio.muted ? 'Unmute sound' : 'Mute sound');
  $('sound').setAttribute('aria-pressed', String(audio.muted));
  $('sound-waves').setAttribute('d', audio.muted ? 'M16 9l6 6m0-6-6 6' : 'M15 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14');
}
function stateUI() {
  const state = game.state;
  const content = {
    menu: ['A NEW DIMENSION', 'BREAK THE<br>ORDINARY.', 'A precision paddle. A live energy core.<br>Five sectors between you and the high score.', 'LET’S PLAY ↗', 'Start game'],
    paused: ['FREQUENCY HELD', 'ON HOLD.', 'Your signal is safe.<br>Jump back in when you’re ready.', 'RESUME ↗', 'Resume game'],
    level: ['SECTOR '+String(game.level).padStart(2,'0')+' COMPLETE', 'SIGNAL<br>CLEARED.', 'Next up: '+SECTORS[game.level]+'.<br>Score: '+game.score.toLocaleString(), 'NEXT SECTOR ↗', 'Next level'],
    over: ['TRANSMISSION LOST', 'NICE RUN.', 'Final score: '+game.score.toLocaleString()+'<br>Personal best: '+best.toLocaleString(), 'ONE MORE ROUND ↗', 'Play again'],
    won: ['ALL FIVE SECTORS CLEARED', 'YOU ARE<br>THE SIGNAL.', 'Final score: '+game.score.toLocaleString()+'<br>You broke the ordinary. Do it again?', 'PLAY AGAIN ↗', 'Play again']
  }[state];
  $('overlay').hidden = !content;
  if (content) {
    $('eyebrow').textContent = content[0]; $('title').innerHTML = content[1]; $('description').innerHTML = content[2];
    $('action').textContent = content[3]; $('action').setAttribute('aria-label', content[4]);
    $('hint').textContent = state==='menu' ? 'MOUSE / ARROWS / TOUCH · SPACE TO LAUNCH' : 'P / ESC: PAUSE · R: RESTART · M: SOUND';
  }
  $('pause').setAttribute('aria-label', state==='paused' ? 'Resume game' : 'Pause game');
  $('pause').setAttribute('aria-pressed', String(state==='paused'));
  keys.clear();
}
function feedback() {
  $('sector-name').textContent = SECTORS[game.level-1];
  $('remaining').textContent = game.bricks.filter(b=>b.hp>0).length+' MODULES';
  const ready = game.state==='ready';
  $('launch-hint').hidden = !ready;
  $('combo').textContent = game.chain>=4 && game.state==='playing' ? '×'+Math.min(4,1+Math.floor(game.chain/4))+' CHAIN' : '';
  $('notice').textContent = game.bannerTime>0 ? game.banner : '';
  const timers=[];
  if (game.wide>0) timers.push('WIDE '+Math.ceil(game.wide)+'s');
  if (game.slow>0) timers.push('SLOW '+Math.ceil(game.slow)+'s');
  if (game.shield) timers.push('SHIELD READY');
  $('timers').textContent = timers.join(' / ');
}
function resize() {
  if (!loaded) return;
  const rect=canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const W=rect.width<650?600:900;
  const H=Math.max(440,Math.min(1600,W*rect.height/rect.width/ .845 - 50));
  game.resize(W,H); view.resize(W,H);
}
function direction() {
  return Number(keys.has('ArrowRight')||keys.has('d'))-Number(keys.has('ArrowLeft')||keys.has('a'));
}
function render(timestamp) {
  const delta=Math.min((timestamp-(last||timestamp))/1000,.05); last=timestamp;
  if (game.state!=='paused') {
    accumulator+=delta;
    while (accumulator>=STEP) { game.update(STEP,direction()); accumulator-=STEP; }
  } else accumulator=0;
  view.render(game,timestamp); feedback();
  requestAnimationFrame(render);
}
function act() {
  if (!loaded) return;
  audio.unlock(); game.action(); canvas.focus({preventScroll:true});
}
function movePointer(e) {
  if (!loaded || (e.pointerType==='touch' && e.type==='pointermove' && !e.buttons)) return;
  game.paddle.target=view.pointerX(e.clientX,e.clientY);
}
canvas.addEventListener('pointermove',movePointer);
canvas.addEventListener('pointerdown',e=>{
  if (!loaded) return;
  movePointer(e); canvas.setPointerCapture(e.pointerId); audio.unlock();
  canvas.focus({preventScroll:true}); if (game.state==='ready') game.launch();
});
for (const event of ['pointercancel','lostpointercapture']) canvas.addEventListener(event,()=>keys.clear());
canvas.addEventListener('pointerup',e=>{if(canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);});
window.addEventListener('keydown',e=>{
  if (!loaded) return;
  const key=e.key.toLowerCase();
  if (['arrowleft','arrowright',' ','escape'].includes(key)) e.preventDefault();
  if (e.code==='Space' && e.target instanceof HTMLButtonElement) {if(!e.repeat)e.target.click();return;}
  keys.add(e.key.startsWith('Arrow')?e.key:key);
  if (e.repeat) return;
  if (e.code==='Space') {
    audio.unlock();
    if (['menu','over','won','level'].includes(game.state)) act();
    else if (game.state==='paused') game.pause(); else game.launch();
  }
  if (key==='p'||key==='escape') {audio.unlock();game.pause();}
  if (key==='r') {audio.unlock();game.restart();canvas.focus({preventScroll:true});}
  if (key==='m') {audio.toggle();soundUI();}
  if (key==='f') fullscreen();
});
window.addEventListener('keyup',e=>keys.delete(e.key.startsWith('Arrow')?e.key:e.key.toLowerCase()));
function blur() {keys.clear();if(loaded && ['playing','ready'].includes(game.state))game.pause();}
window.addEventListener('blur',blur);
document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();last=0;accumulator=0;});
async function fullscreen() {
  try {if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen?.();}catch{}
}
$('action').addEventListener('click',act);
$('pause').addEventListener('click',()=>{if(loaded){audio.unlock();game.pause();}});
$('restart').addEventListener('click',()=>{if(loaded){audio.unlock();game.restart();canvas.focus({preventScroll:true});}});
$('sound').addEventListener('click',()=>{audio.toggle();soundUI();});
$('fullscreen').addEventListener('click',fullscreen);
if (matchMedia('(pointer: coarse)').matches) $('control-hint').textContent='DRAG TO MOVE · TAP TO LAUNCH';
soundUI();

try {
  view = new ArcadeView(canvas,reduced);
  await view.load();
  game = new BreakoutGame({reduced,emit:(type,data)=>{
    if (type==='state') stateUI();
    if (type==='hud') hud();
    audio.event(type,data);
  }});
  loaded = true;
  resize(); hud(); stateUI();
  $('action').disabled=false;
  new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();blur();loaded=false;
    showError('The graphics context was interrupted. Reload to restore the arcade.');
  });
  requestAnimationFrame(render);
  if (new URLSearchParams(location.search).has('debug')) {
    window.__BREAKOUT__ = Object.freeze({
      snapshot:()=>({state:game.state,score:game.score,best,level:game.level,lives:game.lives,muted:audio.muted,
        width:game.W,height:game.H,bricks:game.bricks.filter(b=>b.hp>0).length,paddle:{...game.paddle},
        balls:game.balls.map(({x,y,vx,vy})=>({x,y,vx,vy})),drops:game.drops.map(d=>({...d})),
        effects:{wide:game.wide,slow:game.slow,shield:game.shield},
        physics:{engine:'custom circle/AABB',step:STEP,maxSpeed:game.baseSpeed()*1.45,colliders:game.bricks.filter(b=>b.hp>0).length+4},
        renderer:{...view.metrics},audio:audio.ctx?.state||'locked'}),
      screenPoint:(x,y)=>view.screenPoint(x,y),
      pixels:()=>{view.render(game,performance.now());return view.pixels();}
    });
  }
} catch (error) {
  console.error('AFTERGLOW failed to initialize:',error);
  showError('Could not load the 3D arcade. Check that WebGL is enabled and the local server is running.');
}
function showError(message) {
  $('overlay').hidden=false;
  $('eyebrow').textContent='SIGNAL INTERRUPTED';$('title').textContent='LET’S RECONNECT.';
  $('description').textContent=message;$('hint').textContent='Serve this game with npm run dev — not file://';
  $('action').textContent='RELOAD ↗';$('action').setAttribute('aria-label','Reload game');$('action').disabled=false;
  $('action').onclick=()=>location.reload();
}
