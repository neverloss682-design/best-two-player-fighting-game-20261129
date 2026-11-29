// render.js — everything drawn on the canvas: stage, fighters, HUD, screens.
// One clear job: turn game state into pictures. No rules live here.
import { VIEW_W, VIEW_H, FLOOR_Y, STAGE } from './config.js';
import { BODY_W, BODY_H } from './fighter.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

// --- Stage ---------------------------------------------------------------
export function drawStage(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.55, STAGE.skyMid);
  sky.addColorStop(1, STAGE.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y + 4);

  // Sun with a slow ember pulse.
  const pulse = 1 + Math.sin(t * 0.02) * 0.03;
  ctx.save();
  ctx.fillStyle = STAGE.sun;
  ctx.globalAlpha = 0.9;
  ctx.beginPath(); ctx.arc(640, 300, 74 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.25;
  ctx.beginPath(); ctx.arc(640, 300, 110 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Mountains.
  ctx.fillStyle = STAGE.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  ctx.lineTo(0, 470); ctx.lineTo(180, 330); ctx.lineTo(360, 470); ctx.lineTo(520, 380);
  ctx.lineTo(700, 480); ctx.lineTo(880, 350); ctx.lineTo(1060, 470); ctx.lineTo(1280, 380);
  ctx.lineTo(1280, FLOOR_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = STAGE.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  ctx.lineTo(0, 540); ctx.lineTo(240, 460); ctx.lineTo(480, 545); ctx.lineTo(760, 470);
  ctx.lineTo(1020, 545); ctx.lineTo(1280, 480); ctx.lineTo(1280, FLOOR_Y); ctx.closePath(); ctx.fill();

  // Banners.
  for (const bx of [150, 1130]) {
    ctx.fillStyle = '#3a1c4d';
    ctx.fillRect(bx - 3, 430, 6, 190);
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath(); ctx.moveTo(bx - 34, 440); ctx.lineTo(bx + 34, 440); ctx.lineTo(bx + 34, 540);
    ctx.lineTo(bx, 566); ctx.lineTo(bx - 34, 540); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe66d';
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VS', bx, 505);
  }

  // Floor.
  const fl = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_H);
  fl.addColorStop(0, STAGE.floorTop);
  fl.addColorStop(1, STAGE.floorBot);
  ctx.fillStyle = fl;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, 4);
  // Arena ring line and centre mark.
  ctx.strokeStyle = 'rgba(255,230,109,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(640, FLOOR_Y + 52, 430, 26, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,230,109,0.5)';
  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER ARENA', 640, FLOOR_Y + 92);
}

// --- Fighters ------------------------------------------------------------
// Pose joints derived from state; every fighter is drawn from these numbers.
function pose(f, t) {
  const d = f.def;
  const dir = f.facing;
  const cx = f.x;
  const feetY = f.y;
  const bob = f.state === 'idle' ? Math.sin(t * 0.08 + (f === null ? 0 : f.x)) * 2 : 0;
  const hipY = feetY - 78 + bob;
  const headY = hipY - 46;
  const lean = f.state === 'hit' ? -0.35 * dir : f.state === 'attack' ? 0.18 * dir : 0;
  const headX = cx + lean * 30;
  const hipX = cx + lean * 12;
  const p = {
    hipX, hipY, headX, headY,
    frontFoot: { x: cx + 22 * dir, y: feetY },
    backFoot: { x: cx - 20 * dir, y: feetY },
    frontHand: { x: cx + 26 * dir, y: hipY + 6 },
    backHand: { x: cx - 18 * dir, y: hipY + 10 },
    elbowF: { x: cx + 14 * dir, y: hipY + 18 },
    elbowB: { x: cx - 12 * dir, y: hipY + 22 },
    weaponTip: null,
  };
  const walkPh = Math.sin(t * 0.35);
  if (f.state === 'walk') {
    p.frontFoot = { x: cx + 20 * dir + walkPh * 14, y: feetY - Math.max(0, walkPh) * 8 };
    p.backFoot = { x: cx - 20 * dir - walkPh * 14, y: feetY - Math.max(0, -walkPh) * 8 };
  }
  if (f.state === 'jump') {
    p.frontFoot = { x: cx + 14 * dir, y: feetY + 26 };
    p.backFoot = { x: cx - 16 * dir, y: feetY + 34 };
  }
  if (f.state === 'block') {
    p.frontHand = { x: cx + 30 * dir, y: headY + 18 };
    p.backHand = { x: cx + 28 * dir, y: hipY - 6 };
  }
  if (f.state === 'attack' && f.attack) {
    const ph = f.attackPhase ?? 0;
    const ext = Math.sin(Math.min(1, ph * 1.6) * Math.PI * 0.5); // 0 -> 1 -> holds
    if (f.attack === 'punch') {
      const reach = 52 + ext * 46;
      p.frontHand = { x: cx + reach * dir, y: headY + 14 };
      p.elbowF = { x: cx + 26 * dir, y: hipY + 14 };
      if (d.weapon === 'blade') p.weaponTip = { x: cx + (reach + 44) * dir, y: headY + 6 };
    } else if (f.attack === 'kick') {
      const reach = 30 + ext * 62;
      p.frontFoot = { x: cx + reach * dir, y: hipY + 26 };
      p.frontHand = { x: cx - 20 * dir, y: hipY - 4 };
    } else { // heavy
      const up = Math.sin(Math.min(1, ph * 2) * Math.PI);
      p.frontHand = { x: cx + (20 + ext * 40) * dir, y: headY - 34 + up * 26 };
      p.elbowF = { x: cx + 18 * dir, y: hipY - 10 };
      if (d.weapon === 'blade') p.weaponTip = { x: cx + (60 + ext * 30) * dir, y: headY - 60 + up * 40 };
      else p.frontFoot = { x: cx + 30 * dir, y: feetY - up * 10 };
    }
  }
  if (f.state === 'ko') {
    p.frontFoot = { x: cx + 46 * dir, y: feetY - 6 };
    p.backFoot = { x: cx - 44 * dir, y: feetY - 4 };
    p.frontHand = { x: cx + 30 * dir, y: feetY - 26 };
    p.backHand = { x: cx - 26 * dir, y: feetY - 18 };
    p.headX = cx - 52 * dir;
    p.headY = feetY - 16;
    p.hipX = cx;
    p.hipY = feetY - 14;
  }
  if (f.state === 'win') {
    p.frontHand = { x: cx + 16 * dir, y: headY - 52 };
    p.backHand = { x: cx - 22 * dir, y: hipY - 8 };
    p.frontFoot = { x: cx + 24 * dir, y: feetY };
  }
  return p;
}

export function drawFighter(ctx, f, t) {
  const d = f.def;
  const p = pose(f, t);
  const flash = f.flash > 0;
  ctx.save();
  // Fighters are drawn 1.3x around their feet so they read clearly at a glance.
  ctx.translate(f.x, f.y);
  ctx.scale(1.3, 1.3);
  ctx.translate(-f.x, -f.y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(f.x, FLOOR_Y + 8, 52, 10, 0, 0, Math.PI * 2); ctx.fill();

  const col = (c) => (flash ? '#ffffff' : c);
  const bulky = d.id === 'bram';
  const torsoW = bulky ? 30 : 22;

  // Legs.
  limb(ctx, p.hipX, p.hipY, p.frontFoot.x, p.frontFoot.y, bulky ? 15 : 11, col(d.cloth));
  limb(ctx, p.hipX, p.hipY, p.backFoot.x, p.backFoot.y, bulky ? 15 : 11, col(d.dark));
  // Back arm.
  limb(ctx, p.hipX, p.hipY - 22, p.elbowB.x, p.elbowB.y, 10, col(d.dark));
  limb(ctx, p.elbowB.x, p.elbowB.y, p.backHand.x, p.backHand.y, 9, col(d.skin));
  // Torso.
  ctx.fillStyle = col(d.color);
  rr(ctx, p.hipX - torsoW, p.hipY - 34, torsoW * 2, 62, 12);
  ctx.fill();
  ctx.fillStyle = col(d.dark);
  ctx.fillRect(p.hipX - torsoW, p.hipY + 16, torsoW * 2, 12);
  // Belt / chest emblem.
  ctx.fillStyle = col(d.accent);
  ctx.beginPath(); ctx.arc(p.hipX + 4 * f.facing, p.hipY - 8, 7, 0, Math.PI * 2); ctx.fill();
  // Front arm.
  limb(ctx, p.hipX, p.hipY - 22, p.elbowF.x, p.elbowF.y, bulky ? 13 : 10, col(d.color));
  limb(ctx, p.elbowF.x, p.elbowF.y, p.frontHand.x, p.frontHand.y, bulky ? 12 : 9, col(d.skin));
  // Big fist for Bram, blade for Kira.
  if (bulky) {
    ctx.fillStyle = col(d.dark);
    ctx.beginPath(); ctx.arc(p.frontHand.x, p.frontHand.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(p.backHand.x, p.backHand.y, 11, 0, Math.PI * 2); ctx.fill();
  }
  if (d.weapon === 'blade' && p.weaponTip) {
    ctx.strokeStyle = 'rgba(232,244,255,0.45)';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.frontHand.x, p.frontHand.y); ctx.lineTo(p.weaponTip.x, p.weaponTip.y); ctx.stroke();
    ctx.strokeStyle = '#e8f4ff';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(p.frontHand.x, p.frontHand.y); ctx.lineTo(p.weaponTip.x, p.weaponTip.y); ctx.stroke();
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.frontHand.x, p.frontHand.y); ctx.lineTo(p.weaponTip.x, p.weaponTip.y); ctx.stroke();
  }
  // Head.
  ctx.fillStyle = col(d.skin);
  ctx.beginPath(); ctx.arc(p.headX, p.headY, bulky ? 20 : 17, 0, Math.PI * 2); ctx.fill();
  // Hair / headband.
  ctx.fillStyle = col(d.dark);
  ctx.beginPath(); ctx.arc(p.headX, p.headY - 4, bulky ? 20 : 17, Math.PI, Math.PI * 2); ctx.fill();
  if (d.id === 'kira') {
    ctx.fillStyle = d.accent;
    ctx.fillRect(p.headX - 18, p.headY - 12, 36, 5);
    ctx.fillRect(p.headX - 18 * f.facing, p.headY - 10, 4, 22);
  } else {
    ctx.fillStyle = '#888';
    ctx.fillRect(p.headX - 14, p.headY - 22, 28, 8);
  }
  // Eye.
  ctx.fillStyle = '#1a1026';
  ctx.beginPath(); ctx.arc(p.headX + 7 * f.facing, p.headY - 2, 2.5, 0, Math.PI * 2); ctx.fill();
  // Block shield shimmer.
  if (f.state === 'block') {
    ctx.strokeStyle = 'rgba(155,246,232,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.headX + 26 * f.facing, p.headY + 8, 34, -1.2, 1.2); ctx.stroke();
  }
  ctx.restore();
}

// --- HUD -----------------------------------------------------------------
function healthBar(ctx, x, y, w, hp, color, flip) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 3, y - 3, w + 6, 30, 8); ctx.fill();
  const frac = Math.max(0, hp / 100);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffe66d');
  ctx.fillStyle = '#3a0d0d';
  rr(ctx, x, y, w, 24, 6); ctx.fill();
  ctx.fillStyle = grad;
  if (frac > 0) {
    if (flip) rr(ctx, x + w * (1 - frac), y, w * frac, 24, 6);
    else rr(ctx, x, y, w * frac, 24, 6);
    ctx.fill();
  }
  ctx.restore();
}

export function drawHUD(ctx, g) {
  const { p1, p2, timer, round } = g;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(p1.name, 40, 44);
  ctx.textAlign = 'right';
  ctx.fillText(p2.name, 1240, 44);
  healthBar(ctx, 40, 54, 460, p1.hp, p1.def.color, false);
  healthBar(ctx, 780, 54, 460, p2.hp, p2.def.color, true);
  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffe66d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(56 + i * 26, 104, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffe66d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1224 - i * 26, 104, 9, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, 590, 40, 100, 58, 10); ctx.fill();
  ctx.fillStyle = timer <= 10 ? '#ff5a3c' : '#ffffff';
  ctx.font = 'bold 40px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), 640, 84);
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffe66d';
  ctx.fillText(`ROUND ${round}`, 640, 118);
  // Combo counters.
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  if (p1.combo >= 2) {
    ctx.textAlign = 'left';
    ctx.fillStyle = p1.def.accent;
    ctx.fillText(`${p1.combo} HITS!`, 40, 160);
  }
  if (p2.combo >= 2) {
    ctx.textAlign = 'right';
    ctx.fillStyle = p2.def.accent;
    ctx.fillText(`${p2.combo} HITS!`, 1240, 160);
  }
  ctx.restore();
}

// --- Screens ---------------------------------------------------------------
function bigText(ctx, text, y, size, color, stroke = '#1a1026') {
  ctx.save();
  ctx.font = `bold ${size}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = Math.max(4, size / 10);
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, 640, y);
  ctx.fillStyle = color;
  ctx.fillText(text, 640, y);
  ctx.restore();
}

export function drawTitle(ctx, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(13,10,20,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  bigText(ctx, 'EMBER CLASH', 170, 96, '#ff5a3c');
  ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe66d';
  ctx.fillText('A TWO-PLAYER FIGHTING GAME  •  BEST OF 3 ROUNDS', 640, 216);
  // Character cards.
  const cards = [
    { x: 300, def: null, keys: 'A D move  •  W jump  •  S block', atk: 'F slash  •  G kick  •  H cleave  •  V dash' },
    { x: 980, def: null, keys: '← → move  •  ↑ jump  •  ↓ block', atk: 'K jab  •  L kick  •  ; slam  •  \' dash' },
  ];
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ff5a3c'; ctx.fillText('KIRA', 300, 300);
  ctx.fillStyle = '#2ec4b6'; ctx.fillText('BRAM', 980, 300);
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Ember Blade — fast, long reach', 300, 330);
  ctx.fillText('Stone Fist — slow, hits like a landslide', 980, 330);
  ctx.font = '19px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#cfc4e8';
  ctx.fillText(cards[0].keys, 300, 380);
  ctx.fillText(cards[0].atk, 300, 408);
  ctx.fillText(cards[1].keys, 980, 380);
  ctx.fillText(cards[1].atk, 980, 408);
  // Fight button (pulses).
  const pulse = 1 + Math.sin(t * 0.12) * 0.04;
  ctx.save();
  ctx.translate(640, 520);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ff5a3c';
  rr(ctx, -170, -38, 340, 76, 14); ctx.fill();
  ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 4;
  rr(ctx, -170, -38, 340, 76, 14); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 38px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▶  FIGHT!', 0, 13);
  ctx.restore();
  ctx.font = '19px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#cfc4e8';
  ctx.fillText('Press ENTER or click FIGHT  •  D = watch a demo match  •  first to 2 rounds wins', 640, 620);
  ctx.restore();
}

export function drawBanner(ctx, text, sub, color) {
  bigText(ctx, text, 330, 110, color);
  if (sub) {
    ctx.save();
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 640, 386);
    ctx.restore();
  }
}

export function drawWinner(ctx, winner, loser) {
  ctx.save();
  ctx.fillStyle = 'rgba(13,10,20,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  bigText(ctx, `${winner.name} WINS!`, 220, 92, winner.def.color);
  ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${winner.name} the ${winner.def.title} takes the match ${winner.roundsWon}–${loser.roundsWon}`, 640, 280);
  ctx.fillStyle = winner.def.color;
  rr(ctx, 470, 330, 340, 76, 14); ctx.fill();
  ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 4;
  rr(ctx, 470, 330, 340, 76, 14); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.fillText('↻  REMATCH (R)', 640, 381);
  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#cfc4e8';
  ctx.fillText('Press R or click REMATCH — same fighters, fresh health', 640, 470);
  ctx.restore();
}
