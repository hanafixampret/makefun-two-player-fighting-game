/* Ember Clash — the two fighters. Kira is fast with a short blade: quick
   jabs, low damage, fast recovery. Bram is slow with a long hammer: heavy
   hits, long reach, slow recovery. Their numbers are tuned so neither
   wins a straight trade: Kira's jab does 5 in 17 frames, Bram's does 11
   in 33 — Kira lands about twice as often for the same damage, Bram wins
   when he reads a jump or a whiff. */
'use strict';

const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Blade',
    color: '#ff5a2a',
    dark: '#a12708',
    accent: '#ffc23d',
    skin: '#f2c79b',
    cloth: '#7a1d12',
    height: 108,
    width: 46,
    walkSpeed: 3.4,
    jumpSpeed: 12.5,
    weight: 1.0,
    // Light jab: fast, short, safe.
    jab:   { startup: 5,  active: 4, recovery: 8,  range: 66,  damage: 5,  knockback: 2.5, hitstun: 13, blockstun: 8,  meter: 7 },
    // Heavy slash: slower, longer, hurts.
    heavy: { startup: 11, active: 5, recovery: 15, range: 92,  damage: 11, knockback: 6,   hitstun: 19, blockstun: 12, meter: 12 },
    // Ember Rush: a lunging dash slash, costs meter.
    special: { startup: 9, active: 9, recovery: 18, range: 128, damage: 16, knockback: 9, hitstun: 25, blockstun: 16, meter: 0, cost: 50, lunge: 9 },
    weapon: 'blade'
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Stone Hammer',
    color: '#2fa8a0',
    dark: '#0f5a55',
    accent: '#bfe8ff',
    skin: '#d9a06b',
    cloth: '#274b63',
    height: 122,
    width: 60,
    walkSpeed: 2.4,
    jumpSpeed: 11.0,
    weight: 1.35,
    // Light hammer tap: slowish, but reaches far and staggers.
    jab:   { startup: 8,  active: 5, recovery: 12, range: 84,  damage: 8,  knockback: 4,   hitstun: 16, blockstun: 10, meter: 8 },
    // Heavy overhead: the big one. Long windup, huge damage.
    heavy: { startup: 16, active: 6, recovery: 22, range: 104, damage: 15, knockback: 9,   hitstun: 24, blockstun: 15, meter: 14 },
    // Quake Slam: a leaping hammer slam, costs meter, shakes the ground.
    special: { startup: 14, active: 8, recovery: 24, range: 118, damage: 20, knockback: 12, hitstun: 28, blockstun: 18, meter: 0, cost: 50, lunge: 6 },
    weapon: 'hammer'
  }
};

const FIGHTER_ORDER = ['kira', 'bram'];

// A fresh fighter state for a match. `side` is -1 for the left fighter,
// +1 for the right; facing is derived from the opponent each frame.
function makeFighter(charId, side, x) {
  const c = FIGHTERS[charId];
  return {
    char: c,
    side: side,
    x: x,
    y: 0,              // height above the ground (0 = standing on it)
    vx: 0,
    vy: 0,
    facing: -side,     // left fighter faces right, right faces left
    hp: 100,
    meter: 0,
    wins: 0,
    state: 'idle',     // idle | walk | jump | attack | hit | block | ko | win | intro
    stateT: 0,         // frames spent in this state
    attack: null,      // active move definition while attacking
    attackKind: null,  // 'jab' | 'heavy' | 'special'
    hasHit: false,     // this swing already connected
    blocking: false,   // holding block this frame
    crouching: false,
    koPose: 0
  };
}

function resetFighterForRound(f, x) {
  f.x = x;
  f.y = 0;
  f.vx = 0;
  f.vy = 0;
  f.hp = 100;
  f.meter = Math.min(f.meter, 50); // keep half a bar of meter between rounds
  f.state = 'intro';
  f.stateT = 0;
  f.attack = null;
  f.attackKind = null;
  f.hasHit = false;
  f.blocking = false;
  f.crouching = false;
  f.koPose = 0;
}
