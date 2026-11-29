// main.js — boot, game loop, mouse buttons, and ?shot= staging.
// One clear job: wire input, the match and the canvas together.
import { VIEW_W, VIEW_H } from './config.js';
import { Game } from './game.js';
import { installInput, readInputs, isDown } from './input.js';
import { ensureAudio, sfx } from './audio.js';
import { drawStage, drawFighter, drawHUD, drawTitle, drawBanner, drawWinner } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = new Game();
installInput();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) game.stageShot(shot);

let last = performance.now();
let acc = 0;

function frame(now) {
  const dtMs = Math.min(100, now - last);
  last = now;
  acc += dtMs;
  // Fixed 60fps steps so play is identical on any display.
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    step();
  }
  draw();
  requestAnimationFrame(frame);
}

function step() {
  const inputs = readInputs();
  if (game.state === 'title') {
    if (inputs.p1.punch || inputs.p2.punch || isDown('Enter') || isDown('Space')) {
      ensureAudio(); sfx.select();
      game.startMatch(false);
    } else if (isDown('KeyD')) {
      ensureAudio();
      game.startMatch(true); // demo match, both fighters AI-driven
    }
    return;
  }
  if (game.state === 'matchEnd') {
    if (isDown('KeyR')) { ensureAudio(); sfx.select(); game.startMatch(game.demo); }
    return;
  }
  game.update(inputs);
}

function draw() {
  ctx.save();
  if (game.fx.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.fx.shake, (Math.random() - 0.5) * game.fx.shake);
  }
  drawStage(ctx, game.time);
  if (game.state === 'title') {
    drawTitle(ctx, game.time);
    ctx.restore();
    return;
  }
  drawFighter(ctx, game.p1, game.time);
  drawFighter(ctx, game.p2, game.time);
  game.fx.draw(ctx);
  drawHUD(ctx, game);
  if (game.state === 'intro') drawBanner(ctx, game.banner, game.bannerSub, '#ffe66d');
  else if (game.state === 'fight' && game.banner === 'FIGHT!') drawBanner(ctx, 'FIGHT!', '', '#ffe66d');
  else if (game.state === 'roundEnd') drawBanner(ctx, game.banner, game.bannerSub, '#ff5a3c');
  else if (game.state === 'matchEnd') {
    drawWinner(ctx, game.winner, game.loser);
  }
  ctx.restore();
}

// Mouse: FIGHT on the title screen, REMATCH on the winner screen.
canvas.addEventListener('click', (e) => {
  ensureAudio();
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * VIEW_W;
  const y = ((e.clientY - r.top) / r.height) * VIEW_H;
  if (game.state === 'title' && x >= 470 && x <= 810 && y >= 482 && y <= 558) {
    sfx.select();
    game.startMatch(false);
  } else if (game.state === 'matchEnd' && x >= 470 && x <= 810 && y >= 330 && y <= 406) {
    sfx.select();
    game.startMatch(game.demo);
  }
});

canvas.addEventListener('pointerdown', () => ensureAudio());
window.addEventListener('keydown', () => ensureAudio(), { once: true });

// Expose the match for headless self-judging (window.__game).
window.__game = game;

requestAnimationFrame(frame);
