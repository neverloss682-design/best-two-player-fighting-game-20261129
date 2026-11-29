// config.js — constants and the two fighters' stats. One clear job: data, no logic.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 618;
export const GRAVITY = 0.95;
export const WALK_SPEED = 4.4;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

// Attack shape: damage, reach (px from fighter centre), startup/active/recover
// frames at 60fps, hit-stop frames, knockback, and the push the attacker feels.
export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Blade',
    color: '#ff5a3c',
    dark: '#b3271e',
    accent: '#ffb347',
    skin: '#f2c09a',
    cloth: '#7a1f2b',
    speed: 5.0,
    jumpV: 16.5,
    weight: 1.0,
    weapon: 'blade',
    blurb: 'Fast slashes, long reach, light hits.',
    attacks: {
      punch: { label: 'Ember Slash', dmg: 6, reach: 92, startup: 4, active: 4, recover: 9, hitStop: 4, knock: 5, chip: 0 },
      kick: { label: 'Spin Kick', dmg: 9, reach: 112, startup: 8, active: 5, recover: 14, hitStop: 5, knock: 8, chip: 1 },
      heavy: { label: 'Overhead Cleave', dmg: 15, reach: 100, startup: 14, active: 5, recover: 22, hitStop: 7, knock: 13, chip: 2 },
    },
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'Stone Fist',
    color: '#2ec4b6',
    dark: '#14707a',
    accent: '#9bf6e8',
    skin: '#d9a06b',
    cloth: '#143c46',
    speed: 3.9,
    jumpV: 14.5,
    weight: 1.35,
    weapon: 'fists',
    blurb: 'Slow, heavy, hits like a landslide.',
    attacks: {
      punch: { label: 'Stone Jab', dmg: 8, reach: 78, startup: 5, active: 4, recover: 11, hitStop: 5, knock: 7, chip: 0 },
      kick: { label: 'Quake Stomp', dmg: 11, reach: 96, startup: 10, active: 5, recover: 16, hitStop: 6, knock: 10, chip: 1 },
      heavy: { label: 'Avalanche Slam', dmg: 19, reach: 88, startup: 18, active: 6, recover: 26, hitStop: 9, knock: 17, chip: 3 },
    },
  },
};

export const STAGE = {
  skyTop: '#2b1055',
  skyMid: '#7597de',
  skyBot: '#ff9a5a',
  sun: '#ffd166',
  mountainFar: '#4a2b6b',
  mountainNear: '#33204d',
  floorTop: '#8a5a3b',
  floorBot: '#4a2c1e',
};
