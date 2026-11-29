// game.js — the match: rounds, timer, hit resolution, AI, demo and shot staging.
// One clear job: the rules of a match. Drawing lives in render.js.
import { FIGHTERS, ROUND_TIME, ROUNDS_TO_WIN } from './config.js';
import { Fighter } from './fighter.js';
import { Effects } from './effects.js';
import { sfx } from './audio.js';

export class Game {
  constructor() {
    this.p1 = new Fighter(FIGHTERS.kira, 420, 1);
    this.p2 = new Fighter(FIGHTERS.bram, 860, -1);
    this.fx = new Effects();
    this.state = 'title'; // title|intro|fight|roundEnd|matchEnd
    this.stateT = 0;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.banner = '';
    this.bannerSub = '';
    this.demo = false;
    this.time = 0;
    this.winner = null;
    this.loser = null;
    this.shotMode = null; // frozen staged scene for screenshots
  }

  startMatch(demo = false) {
    this.demo = demo;
    this.round = 1;
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.startRound();
  }

  startRound() {
    this.p1.reset(420, 1);
    this.p2.reset(860, -1);
    this.timer = ROUND_TIME;
    this.state = 'intro';
    this.stateT = 0;
    this.banner = `ROUND ${this.round}`;
    this.bannerSub = this.round === 1 ? 'KIRA vs BRAM — first to 2 rounds' : '';
    sfx.bell();
  }

  endRound(winner, loser, byTimeout) {
    winner.roundsWon += 1;
    this.winner = winner;
    this.loser = loser;
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      winner.state = 'win';
      winner.stateT = 0;
      this.state = 'matchEnd';
      this.stateT = 0;
      this.banner = 'K.O.!';
      this.bannerSub = '';
      sfx.ko();
    } else {
      this.state = 'roundEnd';
      this.stateT = 0;
      this.banner = byTimeout ? 'TIME UP!' : 'K.O.!';
      this.bannerSub = `${winner.name} takes round ${this.round}`;
      sfx.ko();
    }
  }

  // Resolve attacks that are in their active window.
  resolveHits() {
    for (const [atk, def] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      const d = atk.attackConnects(def);
      if (!d) continue;
      atk.registerHit();
      const result = def.takeHit(d.dmg, d.knock, atk);
      const hx = def.x - def.facing * 30;
      const hy = def.y - 110;
      if (result === -1) {
        // Blocked.
        this.fx.spark(hx, hy, '#9bf6e8', 8);
        this.fx.damageNumber(hx, hy - 20, 'BLOCK', '#9bf6e8');
        sfx.block();
      } else {
        this.fx.spark(hx, hy, atk.def.color, d.heavy ? 22 : 14);
        this.fx.damageNumber(hx, hy - 24, `-${d.dmg}`, '#ffffff');
        this.fx.addShake(d.heavy ? 9 : 5);
        this.fx.addHitStop(d.hitStop);
        if (atk.attack === 'heavy') { this.fx.ring(hx, hy, atk.def.accent); sfx.heavy(); }
        else if (atk.attack === 'kick') sfx.kick();
        else sfx.punch();
        if (def.hp <= 0) this.endRound(atk, def, false);
      }
    }
  }

  // Simple AI: approach, strike in range, block sometimes, jump occasionally.
  aiInput(me, foe) {
    const dist = Math.abs(foe.x - me.x);
    const dir = foe.x > me.x ? 1 : -1;
    const inp = { left: false, right: false, jump: false, block: false, punch: false, kick: false, heavy: false, dash: false };
    if (me.busy) return inp;
    const r = Math.random();
    if (foe.state === 'attack' && dist < 180 && r < 0.45) { inp.block = true; return inp; }
    if (dist > 110) {
      if (dir > 0) inp.right = true; else inp.left = true;
      if (r < 0.02) inp.dash = true;
      if (r < 0.01) inp.jump = true;
    } else if (dist > 70) {
      if (r < 0.25) inp.punch = true;
      else if (r < 0.4) inp.kick = true;
      else if (dir > 0) inp.right = true; else inp.left = true;
    } else {
      if (r < 0.3) inp.punch = true;
      else if (r < 0.5) inp.kick = true;
      else if (r < 0.58) inp.heavy = true;
      else if (r < 0.66) inp.block = true;
    }
    return inp;
  }

  update(inputs, dt = 1) {
    this.time += dt;
    if (this.shotMode) return; // staged screenshot: frozen frame
    this.fx.update();

    if (this.state === 'fight') {
      if (this.fx.hitStop > 0) return; // hit-stop freezes fighters too
      const i1 = this.demo ? this.aiInput(this.p1, this.p2) : inputs.p1;
      const i2 = this.demo ? this.aiInput(this.p2, this.p1) : inputs.p2;
      this.p1.update(i1, this.p2, dt);
      this.p2.update(i2, this.p1, dt);
      this.resolveHits();
      if (this.state !== 'fight') return; // a KO may have ended the round
      this.timer -= dt / 60;
      if (this.timer <= 0) {
        this.timer = 0;
        const w = this.p1.hp === this.p2.hp ? (Math.random() < 0.5 ? this.p1 : this.p2)
          : this.p1.hp > this.p2.hp ? this.p1 : this.p2;
        const l = w === this.p1 ? this.p2 : this.p1;
        l.state = 'ko'; l.stateT = 0;
        this.endRound(w, l, true);
      }
    } else if (this.state === 'intro') {
      this.stateT += dt;
      if (this.stateT > 75) { this.state = 'fight'; this.stateT = 0; this.banner = 'FIGHT!'; setTimeout(() => { if (this.state === 'fight') this.banner = ''; }, 450); }
    } else if (this.state === 'roundEnd') {
      this.stateT += dt;
      this.p1.update({ left: false, right: false, jump: false, block: false, punch: false, kick: false, heavy: false, dash: false }, this.p2, dt);
      this.p2.update({ left: false, right: false, jump: false, block: false, punch: false, kick: false, heavy: false, dash: false }, this.p1, dt);
      if (this.stateT > 110) { this.round += 1; this.startRound(); }
    } else if (this.state === 'matchEnd') {
      this.stateT += dt;
      this.p1.update({ left: false, right: false, jump: false, block: false, punch: false, kick: false, heavy: false, dash: false }, this.p2, dt);
      this.p2.update({ left: false, right: false, jump: false, block: false, punch: false, kick: false, heavy: false, dash: false }, this.p1, dt);
    }
  }

  // Freeze the game into a staged scene for a screenshot. Deterministic.
  stageShot(mode) {
    this.shotMode = mode;
    this.demo = false;
    if (mode === 'title') {
      this.state = 'title';
      return;
    }
    if (mode === 'fight') {
      this.state = 'fight';
      this.round = 2;
      this.timer = 42;
      this.p1.reset(500, 1);
      this.p2.reset(760, -1);
      this.p1.hp = 62; this.p2.hp = 74;
      this.p1.roundsWon = 1; this.p2.roundsWon = 1;
      this.p1.startAttack('punch');
      this.p1.attackT = 6; // mid-swing, blade extended
      this.p2.state = 'hit';
      this.p2.stateT = 4;
      this.p2.flash = 0; // keep Bram's colours: a frozen hit-flash would bleach him white
      this.p1.combo = 3; this.p1.comboT = 60;
      this.fx.spark(660, 500, '#ff5a3c', 22);
      this.fx.ring(660, 500, '#ffe66d');
      this.fx.damageNumber(660, 460, '-6', '#ffffff');
      this.fx.addShake(0);
      return;
    }
    if (mode === 'clash') {
      this.state = 'fight';
      this.round = 1;
      this.timer = 28;
      this.p1.reset(620, 1);
      this.p2.reset(780, -1);
      this.p1.hp = 88; this.p2.hp = 91;
      this.p2.startAttack('heavy');
      this.p2.attackT = 19; // mid-slam, fist coming down
      this.p1.state = 'block';
      this.p1.blocking = true;
      this.fx.spark(700, 500, '#9bf6e8', 10);
      this.fx.damageNumber(700, 460, 'BLOCK', '#9bf6e8');
      return;
    }
    if (mode === 'ko') {
      this.state = 'matchEnd';
      this.round = 3;
      this.timer = 17;
      this.p1.reset(560, 1);
      this.p2.reset(820, -1);
      this.p1.hp = 35; this.p2.hp = 0;
      this.p1.roundsWon = 2; this.p2.roundsWon = 1;
      this.p1.state = 'win'; this.p1.stateT = 20;
      this.p2.state = 'ko'; this.p2.stateT = 30;
      this.winner = this.p1; this.loser = this.p2;
      this.banner = 'K.O.!';
      this.fx.ring(820, 560, '#ff5a3c');
      this.fx.spark(820, 560, '#ff5a3c', 10);
    }
  }
}
