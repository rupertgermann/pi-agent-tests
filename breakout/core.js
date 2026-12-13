export const STEP = 1 / 240;
export const R = 9;
export const PALETTE = ['#ff778d', '#ffb56e', '#f3e47b', '#c7f77d', '#72ddd3', '#84baff'];
export const SECTORS = ['FIRST CONTACT', 'DIAMOND DUST', 'CROSS SIGNAL', 'HARD LIGHT', 'FINAL FREQUENCY'];
export const POWERS = [
  { name: 'WIDE PADDLE', glyph: 'W', color: '#d0fc75' },
  { name: 'MULTIBALL', glyph: '3', color: '#ff92cc' },
  { name: 'SLOW MOTION', glyph: 'S', color: '#80dbe9' },
  { name: 'SHIELD ONLINE', glyph: '◇', color: '#ffce7c' }
];
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

export function reflectSpeed(ball) {
  const angle = clamp(Math.atan2(Math.abs(ball.vy), Math.abs(ball.vx)), .36, 1.43);
  ball.vx = Math.sign(ball.vx || 1) * Math.cos(angle) * ball.speed;
  ball.vy = Math.sign(ball.vy || -1) * Math.sin(angle) * ball.speed;
}

/** Circle/AABB response at a fixed 240Hz; at the max speed a ball travels
 * less than 3px per step, below both its radius and the thinnest brick. */
export function collideBrick(ball, brick, oldX, oldY) {
  const nx = clamp(ball.x, brick.x, brick.x + brick.w), ny = clamp(ball.y, brick.y, brick.y + brick.h);
  if ((ball.x - nx) ** 2 + (ball.y - ny) ** 2 >= R ** 2) return false;
  let side;
  if (oldY <= brick.y - R) side = 0;
  else if (oldY >= brick.y + brick.h + R) side = 1;
  else if (oldX <= brick.x - R) side = 2;
  else if (oldX >= brick.x + brick.w + R) side = 3;
  else {
    const p = [Math.abs(ball.y-brick.y), Math.abs(ball.y-brick.y-brick.h), Math.abs(ball.x-brick.x), Math.abs(ball.x-brick.x-brick.w)];
    side = p.indexOf(Math.min(...p));
  }
  if (side < 2) {
    ball.y = side === 0 ? brick.y-R-.1 : brick.y+brick.h+R+.1;
    ball.vy = (side === 0 ? -1 : 1) * Math.abs(ball.vy);
  } else {
    ball.x = side === 2 ? brick.x-R-.1 : brick.x+brick.w+R+.1;
    ball.vx = (side === 2 ? -1 : 1) * Math.abs(ball.vx);
  }
  return true;
}

/** DOM-free simulation. The renderer and HUD only read this state. */
export class BreakoutGame {
  constructor({ emit = () => {}, random = Math.random, reduced = false } = {}) {
    this.emit = emit; this.random = random; this.reduced = reduced;
    this.W = 900; this.H = 720; this.state = 'menu'; this.previousState = 'ready';
    this.score = 0; this.level = 1; this.lives = 3; this.chain = 0; this.broken = 0; this.dropCount = 0;
    this.bricks = []; this.balls = []; this.drops = []; this.particles = []; this.rings = [];
    this.wide = 0; this.slow = 0; this.shield = false; this.shake = 0; this.elapsed = 0;
    this.banner = ''; this.bannerTime = 0;
    this.paddle = { x: 450, y: 650, w: 124, target: 450 };
    this.cols = 10;
    this.makeBricks(); this.balls = [this.makeBall()];
  }
  baseSpeed() { return (this.W < 700 ? 340 : 410) + (this.level-1)*28; }
  makeBall(x = this.paddle.x, y = this.paddle.y-R-8, angle = -.35) {
    const speed = this.baseSpeed();
    return { x, y, vx: Math.sin(angle)*speed, vy: -Math.cos(angle)*speed, speed, trail: [] };
  }
  setState(next) { this.state = next; this.emit('state', next); }
  notice(text) { this.banner = text; this.bannerTime = 2.1; }
  makeBricks() {
    this.bricks = [];
    // Column count is locked for the run. Rotation cannot rewrite sector geometry.
    for (let row=0; row<6; row++) for (let col=0; col<this.cols; col++) {
      const middle = Math.abs(col-(this.cols-1)/2);
      if (this.level===2 && middle>1.6+Math.min(row,5-row)) continue;
      if (this.level===3 && (col+row)%3===0) continue;
      if (this.level===4 && row%2===1 && col%3===1) continue;
      if (this.level===5 && row>0 && row<5 && col>1 && col<this.cols-2 && (row+col)%2) continue;
      const hp = this.level>=4 && (col+row)%3===0 ? 2 : 1;
      this.bricks.push({ row,col,hp,max:hp,color:PALETTE[row],flash:0,x:0,y:0,w:0,h:0 });
    }
    this.brickLayout();
  }
  brickLayout() {
    const gap=8, bw=(this.W-56-(this.cols-1)*gap)/this.cols;
    const bh=clamp(this.H*.044,18,32), top=clamp(this.H*.12,58,110), rg=clamp(this.H*.012,4,8);
    for (const b of this.bricks) Object.assign(b,{x:28+b.col*(bw+gap),y:top+b.row*(bh+rg),w:bw,h:bh});
  }
  prepare() {
    this.wide=this.slow=0; this.shield=false; this.chain=0; this.drops=[];
    this.paddle.w=this.W<700?108:124; this.paddle.x=this.paddle.target=this.W/2;
    this.balls=[this.makeBall()]; this.setState('ready');
  }
  restart() {
    this.score=0; this.level=1; this.lives=3; this.broken=this.dropCount=0;
    this.particles=[]; this.rings=[]; this.shake=0; this.bannerTime=0;
    this.cols=this.W<700?8:10;
    this.makeBricks(); this.prepare(); this.emit('hud');
  }
  launch() {
    if (this.state!=='ready') return;
    const b=this.balls[0], speed=this.baseSpeed();
    b.vx=speed*.32*(this.random()<.5?-1:1); b.vy=-Math.sqrt(speed**2-b.vx**2);
    this.setState('playing'); this.emit('launch');
  }
  pause() {
    if (this.state==='paused') this.setState(this.previousState);
    else if (['playing','ready'].includes(this.state)) { this.previousState=this.state; this.setState('paused'); }
  }
  action() {
    if (this.state==='paused') { this.pause(); return; }
    if (this.state==='level') { this.level++; this.makeBricks(); this.prepare(); this.emit('hud'); this.launch(); return; }
    this.restart(); this.launch();
  }
  burst(x,y,color,count=14) {
    if (this.reduced) count=4;
    for (let i=0;i<count && this.particles.length<450;i++) {
      const a=this.random()*Math.PI*2, v=50+this.random()*210, life=.35+this.random()*.4;
      this.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life,max:life,color,size:1.5+this.random()*3});
    }
    if (!this.reduced && this.rings.length<20) this.rings.push({x,y,r:6,life:.3,color});
  }
  hitBrick(b,ball) {
    b.hp--; b.flash=.12; this.emit('brick',{row:b.row,chain:this.chain});
    if (b.hp>0) { this.burst(ball.x,ball.y,b.color,7); return; }
    this.chain++; this.broken++;
    const points=(6-b.row)*20*Math.min(4,1+Math.floor(this.chain/4)); this.score+=points;
    ball.speed=Math.min(this.baseSpeed()*1.45,ball.speed+2.5);
    this.burst(b.x+b.w/2,b.y+b.h/2,b.color,19);
    if (!this.reduced) this.shake=Math.min(4,this.shake+1.2);
    if (this.broken%6===0) this.drops.push({x:b.x+b.w/2,y:b.y+b.h/2,type:this.dropCount++%4,spin:0});
    this.emit('hud');
  }
  collect(type) {
    const d=POWERS[type]; this.burst(this.paddle.x,this.paddle.y,d.color,25); this.notice(d.name);
    this.score+=75; this.emit('pickup'); this.emit('hud');
    if (type===0) { this.wide=15; this.paddle.w=this.W<700?164:190; }
    if (type===1) {
      for (const b of this.balls.slice()) for (const angle of [-.65,.65]) {
        if (this.balls.length>=6) break;
        const a=Math.atan2(b.vy,b.vx)+angle;
        this.balls.push({...this.makeBall(b.x,b.y),vx:Math.cos(a)*b.speed,vy:Math.sin(a)*b.speed,speed:b.speed});
      }
    }
    if (type===2) this.slow=12;
    if (type===3) this.shield=true;
  }
  resize(W,H) {
    const sx=W/this.W, sy=H/this.H, oldSpeed=this.baseSpeed();
    this.W=W; this.H=H;
    const speedRatio=this.baseSpeed()/oldSpeed;
    this.paddle.x*=sx; this.paddle.target*=sx;
    this.paddle.y=H-clamp(H*.1,45,75);
    this.paddle.w=this.wide>0?(W<700?164:190):(W<700?108:124);
    for (const b of this.balls) { b.x*=sx; b.y*=sy; b.vx*=speedRatio; b.vy*=speedRatio; b.speed*=speedRatio; b.trail=[]; }
    for (const d of this.drops) { d.x*=sx; d.y*=sy; }
    this.particles=[]; this.rings=[]; this.brickLayout();
    if (this.state==='menu') { this.cols=W<700?8:10; this.makeBricks(); }
    if (['ready','menu'].includes(this.state)) this.balls=[this.makeBall()];
  }
  update(dt,direction=0) {
    if (this.state==='paused') return;
    this.elapsed+=dt;
    for (const b of this.bricks) b.flash=Math.max(0,b.flash-dt);
    for (const p of this.particles) { p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=130*dt; p.life-=dt; }
    this.particles=this.particles.filter(p=>p.life>0);
    for (const r of this.rings) { r.r+=150*dt; r.life-=dt; } this.rings=this.rings.filter(r=>r.life>0);
    this.shake=Math.max(0,this.shake-dt*16);
    if (!['playing','ready'].includes(this.state)) return;
    this.bannerTime=Math.max(0,this.bannerTime-dt);
    if (this.wide>0) { this.wide=Math.max(0,this.wide-dt); if (!this.wide) this.paddle.w=this.W<700?108:124; }
    this.slow=Math.max(0,this.slow-dt);
    const p=this.paddle;
    p.target=clamp(p.target+direction*800*dt,p.w/2+10,this.W-p.w/2-10);
    p.x+=(p.target-p.x)*Math.min(1,dt*30);
    if (this.state==='ready') { this.balls[0].x=p.x; this.balls[0].y=p.y-R-8; return; }
    for (const ball of this.balls) {
      const ox=ball.x, oy=ball.y, factor=this.slow>0?.72:1;
      ball.x+=ball.vx*dt*factor; ball.y+=ball.vy*dt*factor;
      if (ball.x<R+8) { ball.x=R+8; ball.vx=Math.abs(ball.vx); this.emit('wall'); }
      if (ball.x>this.W-R-8) { ball.x=this.W-R-8; ball.vx=-Math.abs(ball.vx); this.emit('wall'); }
      if (ball.y<R+8) { ball.y=R+8; ball.vy=Math.abs(ball.vy); }
      if (ball.vy>0 && oy<=p.y-R && ball.y>=p.y-R && Math.abs(ball.x-p.x)<=p.w/2+R) {
        const offset=clamp((ball.x-p.x)/(p.w/2),-1,1), angle=offset*1.1;
        ball.vx=Math.sin(angle)*ball.speed; ball.vy=-Math.cos(angle)*ball.speed;
        ball.y=p.y-R-.1; reflectSpeed(ball); this.chain=0;
        this.burst(ball.x,p.y,'#b9f7e0',5); this.emit('paddle',offset);
      }
      for (const b of this.bricks) if (b.hp>0 && collideBrick(ball,b,ox,oy)) { this.hitBrick(b,ball); reflectSpeed(ball); break; }
      if (this.shield && ball.vy>0 && ball.y>=this.H-24-R) {
        ball.y=this.H-24-R; ball.vy=-Math.abs(ball.vy); this.shield=false;
        this.burst(ball.x,this.H-24,'#ffce7c',30); this.notice('SHIELD SAVED YOU'); this.emit('shield');
      }
    }
    this.balls=this.balls.filter(b=>b.y<this.H+R*2);
    for (const d of this.drops) {
      d.y+=130*dt; d.spin+=dt*2;
      if (Math.abs(d.x-p.x)<p.w/2+14 && d.y+14>=p.y && d.y-14<p.y+16) { this.collect(d.type); d.y=this.H+100; }
    }
    this.drops=this.drops.filter(d=>d.y<this.H+30);
    if (!this.bricks.some(b=>b.hp>0)) {
      this.score+=500*this.level; this.emit('hud'); this.balls=[]; this.drops=[]; this.emit('clear');
      this.setState(this.level===5?'won':'level'); return;
    }
    if (!this.balls.length) {
      this.lives--; this.emit('hud'); this.emit('lost');
      if (!this.lives) this.setState('over');
      else { this.prepare(); this.notice(`BALL LOST · ${this.lives} ${this.lives===1?'LIFE':'LIVES'} LEFT`); }
    }
  }
}
