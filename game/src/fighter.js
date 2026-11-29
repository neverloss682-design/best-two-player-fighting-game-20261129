// fighter.js — one fighter's body, state machine and hit resolution.
// One clear job: how a fighter moves, attacks, blocks, takes hits and falls.
import { FLOOR_Y, GRAVITY, WALK_SPEED } from './config.js';

export const BODY_W = 46;
export const BODY_H = 150;

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.name = def.name;
    this.x = x;
    this.y = FLOOR_Y; // feet on the floor
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = right, -1 = left
    this.hp = 100;
    this.state = 'idle'; // idle|walk|jump|attack|block|hit|dash|ko|win
    this.stateT = 0;
    this.attack = null; // active attack key
    this.attackT = 0;
    this.attackHit = false;
    this.blocking = false;
    this.onGround = true;
    this.combo = 0;
    this.comboT = 0;
    this.roundsWon = 0;
    this.flash = 0; // white flash frames after being hit
  }

  get attackDef() { return this.attack ? this.def.attacks[this.attack] : null; }

  // Attack phase 0..1 across startup+active+recover, or null when not attacking.
  get attackPhase() {
    const d = this.attackDef;
    if (!d) return null;
    const total = d.startup + d.active + d.recover;
    return Math.min(1, this.attackT / total);
  }

  get busy() { return this.state === 'attack' || this.state === 'hit' || this.state === 'ko' || this.state === 'win'; }

  reset(x, facing) {
    this.x = x; this.y = FLOOR_Y; this.vx = 0; this.vy = 0;
    this.facing = facing; this.hp = 100; this.state = 'idle'; this.stateT = 0;
    this.attack = null; this.attackT = 0; this.attackHit = false;
    this.blocking = false; this.onGround = true; this.combo = 0; this.comboT = 0; this.flash = 0;
  }

  startAttack(kind) {
    this.attack = kind;
    this.attackT = 0;
    this.attackHit = false;
    this.state = 'attack';
    this.stateT = 0;
    this.vx = 0;
  }

  takeHit(dmg, knock, attacker) {
    if (this.state === 'ko') return 0;
    if (this.blocking && this.onGround && this.facing === -attacker.facing) {
      // Blocked: no health damage, small chip only on heavy moves.
      this.x += attacker.facing * knock * 0.4;
      return -1; // blocked
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.flash = 5;
    this.attack = null;
    if (this.hp <= 0) {
      this.state = 'ko';
      this.stateT = 0;
      this.vx = attacker.facing * knock * 0.5;
      this.vy = -6;
    } else {
      this.state = 'hit';
      this.stateT = 0;
      this.vx = attacker.facing * knock;
    }
    return dmg;
  }

  update(inp, foe, dt) {
    this.stateT += dt;
    if (this.flash > 0) this.flash--;
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; }

    // Face the opponent whenever free.
    if (!this.busy) this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === 'ko' || this.state === 'win') {
      this.applyPhysics(dt);
      return;
    }

    if (this.state === 'hit') {
      if (this.stateT > 14) { this.state = 'idle'; this.stateT = 0; }
      this.applyPhysics(dt);
      return;
    }

    if (this.state === 'attack') {
      const d = this.attackDef;
      this.attackT += dt;
      const total = d.startup + d.active + d.recover;
      // Lunge forward during the active window.
      if (this.attackT >= d.startup && this.attackT <= d.startup + d.active) this.x += this.facing * 1.6;
      if (this.attackT >= total) { this.attack = null; this.state = 'idle'; this.stateT = 0; }
      this.applyPhysics(dt);
      return;
    }

    // Free states: idle / walk / jump / block / dash.
    this.blocking = false;
    if (inp.block && this.onGround) {
      this.state = 'block';
      this.blocking = true;
      this.vx = 0;
    } else if (this.state === 'dash') {
      if (this.stateT > 12) { this.state = 'idle'; this.stateT = 0; }
    } else if (inp.dash && this.onGround) {
      this.state = 'dash';
      this.stateT = 0;
      this.vx = this.facing * 13;
    } else if (inp.jump && this.onGround) {
      this.vy = -this.def.jumpV;
      this.onGround = false;
      this.state = 'jump';
    } else if (inp.left || inp.right) {
      const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      this.vx = dir * this.def.speed * (this.onGround ? 1 : 0.85);
      this.state = this.onGround ? 'walk' : 'jump';
    } else {
      this.vx = 0;
      this.state = this.onGround ? 'idle' : 'jump';
    }

    if (this.onGround && !this.busy) {
      if (inp.punch) this.startAttack('punch');
      else if (inp.kick) this.startAttack('kick');
      else if (inp.heavy) this.startAttack('heavy');
    }
    this.applyPhysics(dt);
  }

  applyPhysics(dt) {
    if (!this.onGround) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= FLOOR_Y) { this.y = FLOOR_Y; this.vy = 0; this.onGround = true; if (this.state === 'jump') { this.state = 'idle'; this.stateT = 0; } }
    }
    this.x += this.vx * dt;
    // Stay inside the arena and never pass through the opponent.
    this.x = Math.max(70, Math.min(1210, this.x));
    if (this.state === 'ko' && this.y >= FLOOR_Y) this.vx *= 0.9;
  }

  // Is this fighter's attack currently in its active window and in range?
  attackConnects(foe) {
    if (this.state !== 'attack' || this.attackHit) return null;
    const d = this.attackDef;
    if (this.attackT < d.startup || this.attackT > d.startup + d.active) return null;
    const dist = Math.abs(foe.x - this.x);
    const verticalGap = Math.abs(foe.y - this.y);
    if (dist <= d.reach + BODY_W / 2 && verticalGap < 110) return d;
    return null;
  }

  registerHit() { this.attackHit = true; this.combo += 1; this.comboT = 75; }
}
