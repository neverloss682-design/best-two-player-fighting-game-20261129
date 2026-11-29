// effects.js — particles, hit sparks, floating damage numbers, screen shake.
// One clear job: juice. Nothing here touches game rules.
export class Effects {
  constructor() {
    this.particles = [];
    this.texts = [];
    this.shake = 0;
    this.hitStop = 0;
  }

  spark(x, y, color, n = 14) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 7;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        life: 14 + Math.random() * 10, max: 24, size: 3 + Math.random() * 6,
        color: Math.random() < 0.5 ? color : '#ffe66d', kind: 'spark',
      });
    }
  }

  dust(x, y, n = 6) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 6,
        vx: (Math.random() - 0.5) * 2, vy: -0.5 - Math.random(),
        life: 18 + Math.random() * 10, max: 28, size: 3 + Math.random() * 5,
        color: '#c9a37e', kind: 'dust',
      });
    }
  }

  ring(x, y, color) {
    this.particles.push({ x, y, vx: 0, vy: 0, life: 16, max: 16, size: 6, color, kind: 'ring' });
  }

  damageNumber(x, y, text, color = '#ffffff') {
    this.texts.push({ x, y, text, color, life: 45, vy: -1.4 });
  }

  addShake(amount) { this.shake = Math.max(this.shake, amount); }
  addHitStop(frames) { this.hitStop = Math.max(this.hitStop, frames); }

  update() {
    if (this.hitStop > 0) { this.hitStop--; return; } // freeze everything during hit-stop
    for (const p of this.particles) {
      p.x += p.vx; p.y += p.vy;
      if (p.kind === 'spark') p.vy += 0.25;
      if (p.kind === 'ring') p.size += 5;
      p.life--;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const t of this.texts) { t.y += t.vy; t.life--; }
    this.texts = this.texts.filter((t) => t.life > 0);
    if (this.shake > 0) this.shake *= 0.88;
    if (this.shake < 0.4) this.shake = 0;
  }

  draw(ctx) {
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.max);
      ctx.save();
      if (p.kind === 'ring') {
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, t.life / 20);
      ctx.lineWidth = 4; ctx.strokeStyle = '#1a1026';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }
}
