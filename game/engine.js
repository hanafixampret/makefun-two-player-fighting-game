/* Ember Clash — fight engine: physics, hitboxes, rounds, meter, particles,
   hitstop and screen shake. Pure game logic; drawing lives in render.js. */
'use strict';

const STAGE = { width: 960, height: 540, groundY: 470, leftWall: 40, rightWall: 920 };
const ROUND_TIME = 60;          // seconds on the clock
const FPS = 60;

const Game = {
  screen: 'menu',               // menu | select | fight | over
  round: 1,
  roundPhase: 'intro',          // intro | fight | end
  phaseT: 0,
  timer: ROUND_TIME * FPS,
  timerFlash: 0,
  fighters: [],
  p1Char: 'kira',
  p2Char: 'bram',
  selP1: 0,
  selP2: 1,
  selLock1: false,
  selLock2: false,
  winner: null,
  matchWinner: null,
  frame: 0,
  hitstop: 0,
  shake: 0,
  shakeX: 0,
  shakeY: 0,
  banner: '',
  bannerT: 0,
  particles: [],
  embers: [],
  demo: false,                  // AI vs AI, used for testing and attract mode
  shotMode: null,               // 'menu' | 'select' | 'fight' | 'ko': staged screenshot scene
  message: ''
};

function startMatch() {
  Game.fighters = [
    makeFighter(Game.p1Char, -1, 300),
    makeFighter(Game.p2Char, 1, 660)
  ];
  Game.round = 1;
  Game.matchWinner = null;
  Game.winner = null;
  Game.screen = 'fight';
  startRound();
}

function startRound() {
  const a = Game.fighters[0];
  const b = Game.fighters[1];
  resetFighterForRound(a, 300);
  resetFighterForRound(b, 660);
  Game.roundPhase = 'intro';
  Game.phaseT = 0;
  Game.timer = ROUND_TIME * FPS;
  Game.banner = 'ROUND ' + Game.round;
  Game.bannerT = 90;
  Game.hitstop = 0;
  Game.shake = 0;
  Game.particles.length = 0;
  SoundFX.stopMusic();
}

function endRound(winner) {
  Game.winner = winner;
  Game.roundPhase = 'end';
  Game.phaseT = 0;
  // A double KO is a draw round: no one takes the point.
  Game.banner = winner ? 'K.O.' : (Game.fighters[0].hp <= 0 && Game.fighters[1].hp <= 0 ? 'DRAW' : 'TIME UP');
  Game.bannerT = 150;
  if (winner) {
    winner.wins++;
    winner.state = 'win';
    winner.stateT = 0;
    const loser = Game.fighters.find(function (f) { return f !== winner; });
    loser.state = 'ko';
    loser.stateT = 0;
    SoundFX.ko();
    Game.shake = 18;
  }
  SoundFX.stopMusic();
}

function nextAfterRound() {
  if (Game.matchWinner) {
    Game.screen = 'over';
    Game.phaseT = 0;
    return;
  }
  Game.round++;
  startRound();
}

function checkMatchEnd() {
  const a = Game.fighters[0];
  const b = Game.fighters[1];
  if (a.wins >= 2) Game.matchWinner = a;
  else if (b.wins >= 2) Game.matchWinner = b;
}

// --- particles -----------------------------------------------------------

function spawnSparks(x, y, color, n, power) {
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const sp = (Math.random() * 0.7 + 0.3) * (power || 6);
    Game.particles.push({
      kind: 'spark', x: x, y: y,
      vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1.5,
      life: 14 + Math.floor(Math.random() * 10), maxLife: 24,
      color: color, size: 2 + Math.random() * 3
    });
  }
}

function spawnRing(x, y, color) {
  Game.particles.push({ kind: 'ring', x: x, y: y, life: 12, maxLife: 12, color: color, size: 6 });
}

function spawnEmberAmbient() {
  if (Game.embers.length > 26) return;
  Game.embers.push({
    x: Math.random() * STAGE.width,
    y: STAGE.height + 6,
    vy: -(0.3 + Math.random() * 0.8),
    vx: (Math.random() - 0.5) * 0.4,
    size: 1 + Math.random() * 2.5,
    flicker: Math.random() * Math.PI * 2
  });
}

function updateParticles() {
  for (let i = Game.particles.length - 1; i >= 0; i--) {
    const p = Game.particles[i];
    p.life--;
    if (p.kind === 'spark') { p.x += p.vx; p.y += p.vy; p.vy += 0.25; }
    if (p.kind === 'ring') p.size += 5;
    if (p.life <= 0) Game.particles.splice(i, 1);
  }
  for (let i = Game.embers.length - 1; i >= 0; i--) {
    const e = Game.embers[i];
    e.y += e.vy;
    e.x += e.vx + Math.sin(Game.frame * 0.02 + e.flicker) * 0.3;
    if (e.y < -10) Game.embers.splice(i, 1);
  }
  if (Game.frame % 6 === 0) spawnEmberAmbient();
}

// --- combat --------------------------------------------------------------

function bodyBox(f) {
  const c = f.char;
  const h = f.crouching ? c.height * 0.72 : c.height;
  return { x: f.x - c.width / 2, y: STAGE.groundY - f.y - h, w: c.width, h: h };
}

function attackBox(f) {
  const m = f.attack;
  const reach = m.range;
  const w = reach - f.char.width / 2;
  const x0 = f.facing > 0 ? f.x + f.char.width / 2 - 6 : f.x - f.char.width / 2 + 6 - w;
  const h = f.attackKind === 'heavy' ? 62 : 46;
  return { x: x0, y: STAGE.groundY - f.y - f.char.height * 0.85, w: w, h: h };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function tryStartAttack(f, kind, input) {
  if (f.state === 'hit' || f.state === 'block' || f.state === 'ko' || f.state === 'win') return;
  if (f.state === 'attack') return;
  const move = f.char[kind];
  if (!move) return;
  if (kind === 'special') {
    if (f.meter < move.cost) return;
    f.meter -= move.cost;
    SoundFX.special();
  } else {
    SoundFX.swing();
  }
  f.state = 'attack';
  f.stateT = 0;
  f.attack = move;
  f.attackKind = kind;
  f.hasHit = false;
  f.vx = 0;
  if (kind === 'special' && move.lunge) f.vx = f.facing * move.lunge;
  void input;
}

function applyHit(attacker, defender) {
  const m = attacker.attack;
  // Blocking is holding S (P1) or Down (P2) while grounded and not
  // mid-swing: a crouch guard. It eats the hit for 1 chip damage.
  const blocking = defender.blocking && defender.state !== 'attack' && defender.y === 0;
  if (blocking) {
    defender.hp = Math.max(1, defender.hp - 1); // chip damage, never kills
    defender.meter = Math.min(100, defender.meter + 3);
    defender.state = 'block';
    defender.stateT = 0;
    defender.blockstun = m.blockstun;
    spawnSparks(defender.x + defender.facing * -20, STAGE.groundY - defender.y - defender.char.height * 0.7, '#bfe8ff', 8, 4);
    SoundFX.block();
    Game.hitstop = 3;
    Game.shake = Math.max(Game.shake, 3);
    return;
  }
  defender.hp = Math.max(0, defender.hp - m.damage);
  defender.meter = Math.min(100, defender.meter + 4);
  attacker.meter = Math.min(100, attacker.meter + m.meter);
  defender.state = 'hit';
  defender.stateT = 0;
  defender.hitstun = m.hitstun;
  defender.vx = attacker.facing * m.knockback / defender.char.weight;
  defender.vy = m.damage >= 15 ? 3.5 : 0;
  const hy = STAGE.groundY - defender.y - defender.char.height * 0.7;
  spawnSparks(defender.x, hy, attacker.char.accent, m.damage >= 15 ? 22 : 14, m.damage >= 15 ? 8 : 6);
  spawnRing(defender.x, hy, attacker.char.color);
  SoundFX.hit(m.damage < 10);
  Game.hitstop = m.damage >= 15 ? 7 : 5;
  Game.shake = Math.max(Game.shake, m.damage >= 15 ? 10 : 6);
}

function resolveAttacks() {
  const a = Game.fighters[0];
  const b = Game.fighters[1];
  const pairs = [[a, b], [b, a]];
  for (const pair of pairs) {
    const atk = pair[0];
    const def = pair[1];
    if (atk.state !== 'attack' || !atk.attack || atk.hasHit) continue;
    const t = atk.stateT;
    if (t < atk.attack.startup || t >= atk.attack.startup + atk.attack.active) continue;
    if (boxesOverlap(attackBox(atk), bodyBox(def))) {
      atk.hasHit = true;
      applyHit(atk, def);
    }
  }
}

// --- per-fighter update ----------------------------------------------------

function updateFighter(f, foe, input) {
  // Face the opponent whenever free to act.
  if (f.state !== 'hit' && f.state !== 'ko' && f.state !== 'win') {
    f.facing = foe.x >= f.x ? 1 : -1;
  }
  f.stateT++;

  switch (f.state) {
    case 'intro':
      if (f.stateT > 55) { f.state = 'idle'; f.stateT = 0; }
      break;
    case 'idle':
    case 'walk': {
      const toward = input.right ? 1 : input.left ? -1 : 0;
      const away = -f.facing;
      f.blocking = input.block && f.y === 0;
      f.crouching = input.block && f.y === 0;
      // Holding away from the foe blocks; holding toward walks in.
      if (toward !== 0) {
        f.vx = toward * f.char.walkSpeed;
        f.state = 'walk';
      } else {
        f.vx = 0;
        f.state = 'idle';
      }
      void away;
      if (input.jump && f.y === 0) {
        f.vy = f.char.jumpSpeed;
        f.state = 'jump';
        f.stateT = 0;
        SoundFX.jump();
      } else if (input.light) tryStartAttack(f, 'jab', input);
      else if (input.heavy) tryStartAttack(f, 'heavy', input);
      else if (input.special) tryStartAttack(f, 'special', input);
      break;
    }
    case 'jump': {
      const toward = input.right ? 1 : input.left ? -1 : 0;
      f.vx = toward * f.char.walkSpeed * 0.9;
      if (input.light) tryStartAttack(f, 'jab', input);
      else if (input.heavy) tryStartAttack(f, 'heavy', input);
      break;
    }
    case 'attack': {
      const m = f.attack;
      const total = m.startup + m.active + m.recovery;
      if (f.attackKind === 'special' && f.stateT <= m.startup) f.vx = f.facing * m.lunge;
      else if (f.stateT > m.startup) f.vx *= 0.8;
      if (f.stateT >= total) {
        f.state = f.y > 0 ? 'jump' : 'idle';
        f.stateT = 0;
        f.attack = null;
        f.attackKind = null;
      }
      break;
    }
    case 'hit': {
      f.vx *= 0.86;
      if (f.stateT >= (f.hitstun || 12)) {
        f.state = f.y > 0 ? 'jump' : 'idle';
        f.stateT = 0;
      }
      break;
    }
    case 'block': {
      f.vx = 0;
      if (f.stateT >= (f.blockstun || 8)) {
        f.state = 'idle';
        f.stateT = 0;
      }
      break;
    }
    case 'ko':
    case 'win':
      f.vx = 0;
      break;
  }

  // Gravity and floor.
  if (f.y > 0 || f.vy > 0) {
    f.vy -= 0.7;
    f.y += f.vy;
    if (f.y <= 0) {
      f.y = 0;
      f.vy = 0;
      if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
    }
  }

  // Move, then clamp to the stage and keep fighters from passing through.
  f.x += f.vx;
  const half = f.char.width / 2;
  if (f.x < STAGE.leftWall + half) f.x = STAGE.leftWall + half;
  if (f.x > STAGE.rightWall - half) f.x = STAGE.rightWall - half;
  const minGap = (f.char.width + foe.char.width) / 2 - 6;
  if (Math.abs(f.x - foe.x) < minGap && f.y === 0 && foe.y === 0) {
    const push = (minGap - Math.abs(f.x - foe.x)) / 2;
    if (f.x < foe.x) { f.x -= push; foe.x += push; }
    else { f.x += push; foe.x -= push; }
  }
}

// --- screens ---------------------------------------------------------------

function updateMenu() {
  if (Input.wasPressed('Enter') || Input.wasPressed('Space')) {
    SoundFX.unlock();
    SoundFX.ui();
    Game.screen = 'select';
    Game.selP1 = FIGHTER_ORDER.indexOf(Game.p1Char);
    Game.selP2 = FIGHTER_ORDER.indexOf(Game.p2Char);
    Game.selLock1 = false;
    Game.selLock2 = false;
  }
  if (Input.wasPressed('KeyM')) SoundFX.toggleMute();
}

function updateSelect() {
  const p1 = Input.readPlayer(KEYMAP.p1);
  const p2 = Input.readPlayer(KEYMAP.p2);
  if (!Game.selLock1) {
    if (p1.left && Game.frame % 12 === 0) { Game.selP1 = (Game.selP1 + 1) % FIGHTER_ORDER.length; SoundFX.ui(); }
    if (p1.right && Game.frame % 12 === 0) { Game.selP1 = (Game.selP1 + 1) % FIGHTER_ORDER.length; SoundFX.ui(); }
    if (p1.light || p1.heavy) { Game.selLock1 = true; SoundFX.ui(); }
  }
  if (!Game.selLock2) {
    if (p2.left && Game.frame % 12 === 0) { Game.selP2 = (Game.selP2 + 1) % FIGHTER_ORDER.length; SoundFX.ui(); }
    if (p2.right && Game.frame % 12 === 0) { Game.selP2 = (Game.selP2 + 1) % FIGHTER_ORDER.length; SoundFX.ui(); }
    if (p2.light || p2.heavy) { Game.selLock2 = true; SoundFX.ui(); }
  }
  if (Input.wasPressed('Escape')) { Game.screen = 'menu'; SoundFX.ui(); return; }
  if (Game.selLock1 && Game.selLock2) {
    Game.p1Char = FIGHTER_ORDER[Game.selP1];
    Game.p2Char = FIGHTER_ORDER[Game.selP2];
    SoundFX.roundStart();
    startMatch();
  }
}

function updateFight() {
  Game.phaseT++;
  if (Game.bannerT > 0) Game.bannerT--;

  if (Game.roundPhase === 'intro') {
    if (Game.phaseT === 55) { Game.banner = 'FIGHT!'; Game.bannerT = 45; SoundFX.roundStart(); SoundFX.startMusic(); }
    if (Game.phaseT >= 100) { Game.roundPhase = 'fight'; Game.phaseT = 0; }
    return;
  }

  if (Game.roundPhase === 'end') {
    if (Game.phaseT > 150) {
      checkMatchEnd();
      nextAfterRound();
    }
    return;
  }

  // Fighting phase.
  if (Game.hitstop > 0) {
    Game.hitstop--;
    return; // freeze the world for a beat so hits land with weight
  }
  if (Game.timer > 0) {
    Game.timer--;
    if (Game.timer === 0) {
      const a = Game.fighters[0];
      const b = Game.fighters[1];
      if (a.hp === b.hp) endRound(null);
      else endRound(a.hp > b.hp ? a : b);
      return;
    }
  }

  const a = Game.fighters[0];
  const b = Game.fighters[1];
  const inA = Game.demo ? aiControl(a, b, Game.frame) : Input.readPlayer(KEYMAP.p1);
  const inB = Game.demo ? aiControl(b, a, Game.frame + 3) : Input.readPlayer(KEYMAP.p2);
  updateFighter(a, b, inA);
  updateFighter(b, a, inB);
  resolveAttacks();

  if (a.hp <= 0 && b.hp <= 0) endRound(null);
  else if (a.hp <= 0) endRound(b);
  else if (b.hp <= 0) endRound(a);

  if (Input.wasPressed('Escape')) { Game.screen = 'menu'; SoundFX.stopMusic(); }
  if (Input.wasPressed('KeyM')) SoundFX.toggleMute();
}

function updateOver() {
  Game.phaseT++;
  if (Input.wasPressed('Enter')) {
    SoundFX.ui();
    Game.screen = 'select';
    Game.selLock1 = false;
    Game.selLock2 = false;
  }
  if (Input.wasPressed('Escape')) { Game.screen = 'menu'; SoundFX.ui(); }
}

// --- staged scenes for screenshots ------------------------------------------

function stageShot(kind) {
  Game.shotMode = kind;
  if (kind === 'menu') {
    Game.screen = 'menu';
    return;
  }
  if (kind === 'select') {
    Game.screen = 'select';
    Game.selP1 = 0;
    Game.selP2 = 1;
    Game.selLock1 = true;
    return;
  }
  // fight / ko: build a real match, then pose it.
  Game.p1Char = 'kira';
  Game.p2Char = 'bram';
  startMatch();
  const a = Game.fighters[0];
  const b = Game.fighters[1];
  Game.roundPhase = 'fight';
  Game.phaseT = 999;
  if (kind === 'fight') {
    a.x = 430; b.x = 560;
    a.hp = 74; b.hp = 58;
    a.meter = 62; b.meter = 35;
    Game.round = 2;
    a.wins = 1; b.wins = 0;
    Game.timer = 42 * FPS;
    // Kira mid-slash, Bram reeling from the hit.
    a.state = 'attack'; a.stateT = 7; a.attack = a.char.heavy; a.attackKind = 'heavy'; a.hasHit = true;
    b.state = 'hit'; b.stateT = 3; b.hitstun = 19;
    spawnSparks(540, STAGE.groundY - 80, '#ffc23d', 20, 7);
    spawnRing(540, STAGE.groundY - 80, '#ff5a2a');
    Game.shake = 0;
    Game.banner = '';
    Game.bannerT = 0;
  } else {
    a.x = 420; b.x = 620;
    a.hp = 31; b.hp = 0;
    a.meter = 88; b.meter = 12;
    Game.round = 3;
    a.wins = 2; b.wins = 1;
    Game.timer = 18 * FPS;
    Game.roundPhase = 'end';
    Game.phaseT = 40;
    Game.winner = a;
    Game.matchWinner = a;
    a.state = 'win'; a.stateT = 10;
    b.state = 'ko'; b.stateT = 10;
    Game.banner = 'K.O.';
    Game.bannerT = 120;
    spawnSparks(620, STAGE.groundY - 40, '#2fa8a0', 16, 6);
  }
}

// --- main step ---------------------------------------------------------------

function step() {
  Game.frame++;
  updateParticles();
  if (Game.shake > 0) {
    Game.shake--;
    Game.shakeX = (Math.random() - 0.5) * Game.shake;
    Game.shakeY = (Math.random() - 0.5) * Game.shake;
  } else {
    Game.shakeX = 0;
    Game.shakeY = 0;
  }

  // In a staged screenshot scene the pose is frozen: only embers drift.
  if (Game.shotMode) return;

  switch (Game.screen) {
    case 'menu': updateMenu(); break;
    case 'select': updateSelect(); break;
    case 'fight': updateFight(); break;
    case 'over': updateOver(); break;
  }
}
