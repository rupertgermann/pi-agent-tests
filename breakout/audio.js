/** Original synthesized arcade audio; zero remote downloads or API calls. */
export class ArcadeAudio {
  constructor() {
    this.muted = false;
    try { this.muted = localStorage.getItem('afterglow-muted') === 'true'; } catch {}
  }
  unlock() {
    try {
      if (!this.ctx) {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        this.ctx = new Context(); this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : .16;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch { /* Browser without audio support: gameplay stays available. */ }
  }
  toggle() {
    this.unlock(); this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : .16;
    try { localStorage.setItem('afterglow-muted', this.muted); } catch {}
  }
  tone(freq, duration=.09, type='sine', volume=.4, end=freq*.7, delay=0) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const t=this.ctx.currentTime+delay, o=this.ctx.createOscillator(), g=this.ctx.createGain();
    o.type=type; o.frequency.setValueAtTime(freq,t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+duration);
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(volume,t+.005);
    g.gain.exponentialRampToValueAtTime(.001,t+duration);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t+duration+.02);
    o.onended=()=>{o.disconnect();g.disconnect();};
  }
  event(type, data) {
    if (type==='launch') this.tone(480,.18,'triangle',.5,900);
    if (type==='wall') this.tone(220,.04,'sine',.18);
    if (type==='brick') this.tone(360+data.row*85+Math.min(data.chain,12)*30,.08,'triangle',.5,260+data.row*75);
    if (type==='paddle') this.tone(280+Math.abs(data)*180,.075,'sine',.5,620);
    if (type==='shield') this.tone(150,.25,'triangle',.5,800);
    if (type==='lost') this.tone(220,.4,'triangle',.6,45);
    if (type==='pickup' || type==='clear') [523,659,784,1047].forEach((f,i)=>this.tone(f,.18,'sine',.45,f,i*.075));
  }
}
