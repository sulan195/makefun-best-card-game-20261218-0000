// Juice and voice: particle bursts, floating score popups, screen shake, and a
// fully procedural WebAudio soundscape (card flips, snaps, ignite whoosh, chimes,
// a plucked tavern loop). No audio files: every sound is synthesized on the spot.

export class Effects {
  constructor() {
    this.particles = [];
    this.popups = [];
    this.shake = 0;
  }

  burst(x, y, color, count = 26, speed = 190, life = 0.85, size = 3.4) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.25 + Math.random() * 0.95);
      this.particles.push({
        x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 60,
        life: life * (0.5 + Math.random() * 0.8), age: 0,
        size: size * (0.5 + Math.random()), color, gravity: 260,
      });
    }
  }

  embers(x, y, count = 14) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 70, y: y + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 40, vy: -60 - Math.random() * 90,
        life: 0.9 + Math.random() * 0.7, age: 0,
        size: 1.6 + Math.random() * 2.6,
        color: ['#ffb03a', '#ff7a26', '#ffd76a'][i % 3], gravity: -40,
      });
    }
  }

  popup(x, y, text, color = '#ffd76a', scale = 1) {
    this.popups.push({ x, y, text, color, scale, age: 0, life: 1.7 });
  }

  addShake(amount) { this.shake = Math.min(14, this.shake + amount); }

  update(dt) {
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.vx *= (1 - dt * 1.6);
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const p of this.popups) { p.age += dt; p.y -= dt * 44; }
    this.popups = this.popups.filter((p) => p.age < p.life);
    this.shake = Math.max(0, this.shake - dt * 42);
  }

  draw(ctx) {
    ctx.save();
    for (const p of this.particles) {
      const t = 1 - p.age / p.life;
      ctx.globalAlpha = Math.max(0, t);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.4 + t * 0.6), 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const p of this.popups) {
      const t = p.age / p.life;
      const pop = p.age < 0.16 ? 0.6 + (p.age / 0.16) * 0.55 : 1.15 - Math.min(0.15, (p.age - 0.16) * 0.2);
      ctx.globalAlpha = t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1;
      ctx.font = `900 ${Math.round(21 * p.scale * pop)}px Georgia, serif`;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(16,6,2,0.9)'; ctx.lineJoin = 'round';
      ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.restore();
  }
}

/** Synthesized sound: unlocks on first user gesture, M mutes. */
export class CourtSound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.step = 0;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startMusic();
  }

  tone(freq, dur, type = 'sine', gain = 0.16, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  noise(dur, gain = 0.14, freq = 1400, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.7;
    const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(this.master);
    src.start(t0);
  }

  flip() { this.noise(0.11, 0.1, 2200); }
  snap() { this.noise(0.06, 0.2, 900); this.tone(190, 0.09, 'triangle', 0.16, 0, 110); }
  select() { this.tone(660, 0.07, 'triangle', 0.07); }
  ignite() {
    this.noise(0.5, 0.2, 600);
    this.tone(140, 0.5, 'sawtooth', 0.07, 0, 520);
    this.tone(880, 0.28, 'triangle', 0.1, 0.08, 1320);
  }
  burn() { this.noise(0.4, 0.18, 480); this.tone(300, 0.35, 'sawtooth', 0.06, 0, 90); }
  chime() { [784, 988, 1175].forEach((f, i) => this.tone(f, 0.32, 'sine', 0.11, i * 0.07)); }
  drum() { this.tone(96, 0.34, 'sine', 0.3, 0, 52); this.noise(0.12, 0.08, 300); }
  hurt() { this.tone(220, 0.3, 'square', 0.06, 0, 130); }
  pass() { this.tone(392, 0.14, 'triangle', 0.08); }
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.55, 'triangle', 0.14, i * 0.13)); this.chime(); }
  lose() { [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.6, 'triangle', 0.12, i * 0.18)); }

  startMusic() {
    // A slow plucked loop in D dorian: tavern lute, never loud enough to fight the cards.
    const scale = [293.7, 349.2, 440, 523.3, 587.3, 698.5, 880];
    const pattern = [0, 2, 4, 3, 2, 1, 2, 0, 0, 2, 4, 5, 4, 3, 2, 1];
    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.muted) return;
      const note = scale[pattern[this.step % pattern.length]];
      this.tone(note, 0.85, 'triangle', 0.035);
      if (this.step % 8 === 0) this.tone(146.8, 1.6, 'sine', 0.045);
      this.step += 1;
    }, 430);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
}
