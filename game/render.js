/* Ember Clash — all drawing: the forge stage, the two fighters, health
   bars, banners and every screen. Canvas 2D only, no image assets. */
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage() {
  // Dusk sky over the forge.
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE.groundY);
  sky.addColorStop(0, '#241028');
  sky.addColorStop(0.55, '#4a1e16');
  sky.addColorStop(1, '#7a2c12');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE.width, STAGE.groundY);

  // Distant forge silhouette: chimneys, roofline, glowing windows.
  ctx.fillStyle = '#1c0d12';
  ctx.fillRect(0, 330, 960, 140);
  ctx.fillRect(60, 250, 46, 90);
  ctx.fillRect(120, 280, 34, 60);
  ctx.fillRect(830, 240, 50, 100);
  ctx.fillRect(890, 285, 30, 55);
  ctx.fillStyle = '#ff7a1e';
  for (let i = 0; i < 5; i++) {
    const wx = 180 + i * 140;
    const flick = 0.75 + Math.sin(Game.frame * 0.05 + i * 2.1) * 0.25;
    ctx.globalAlpha = flick;
    ctx.fillRect(wx, 372, 26, 34);
  }
  ctx.globalAlpha = 1;

  // Lava glow strip behind the floor.
  const lava = ctx.createLinearGradient(0, 440, 0, 470);
  lava.addColorStop(0, 'rgba(255,110,20,0)');
  lava.addColorStop(1, 'rgba(255,110,20,0.55)');
  ctx.fillStyle = lava;
  ctx.fillRect(0, 440, STAGE.width, 30);

  // Stone floor.
  const floor = ctx.createLinearGradient(0, STAGE.groundY, 0, STAGE.height);
  floor.addColorStop(0, '#3a2a20');
  floor.addColorStop(1, '#17100b');
  ctx.fillStyle = floor;
  ctx.fillRect(0, STAGE.groundY, STAGE.width, STAGE.height - STAGE.groundY);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 12; i++) {
    const x = i * 80 + (i % 2 ? 14 : -10);
    ctx.beginPath();
    ctx.moveTo(x, STAGE.groundY);
    ctx.lineTo(x - 8, STAGE.height);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, STAGE.groundY + 26);
  ctx.lineTo(STAGE.width, STAGE.groundY + 26);
  ctx.stroke();

  // Torches on both edges.
  drawTorch(56, STAGE.groundY);
  drawTorch(904, STAGE.groundY);

  // Drifting embers.
  for (const e of Game.embers) {
    ctx.globalAlpha = 0.5 + Math.sin(Game.frame * 0.08 + e.flicker) * 0.4;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTorch(x, groundY) {
  ctx.fillStyle = '#241610';
  ctx.fillRect(x - 4, groundY - 62, 8, 62);
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(x - 8, groundY - 70, 16, 12);
  const fl = 0.7 + Math.sin(Game.frame * 0.21 + x) * 0.3;
  ctx.globalAlpha = fl;
  ctx.fillStyle = '#ff8c1a';
  ctx.beginPath();
  ctx.moveTo(x, groundY - 102);
  ctx.quadraticCurveTo(x + 12, groundY - 82, x, groundY - 68);
  ctx.quadraticCurveTo(x - 12, groundY - 82, x, groundY - 102);
  ctx.fill();
  ctx.fillStyle = '#ffd23d';
  ctx.beginPath();
  ctx.moveTo(x, groundY - 92);
  ctx.quadraticCurveTo(x + 6, groundY - 80, x, groundY - 70);
  ctx.quadraticCurveTo(x - 6, groundY - 80, x, groundY - 92);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// --- fighters ----------------------------------------------------------------

function drawFighter(f, groundOverride) {
  const c = f.char;
  const ground = groundOverride !== undefined ? groundOverride : STAGE.groundY;
  const feetY = ground - f.y;
  const h = f.crouching ? c.height * 0.72 : c.height;
  const bob = f.state === 'idle' ? Math.sin(Game.frame * 0.08 + f.side * 2) * 1.5 : 0;
  const topY = feetY - h + bob;
  const cx = f.x;
  const dir = f.facing;
  const lean = f.state === 'walk' ? dir * 4 : f.state === 'hit' ? -dir * 6 : 0;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(cx, ground + 6, c.width * 0.62, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  // A knocked-out fighter lies flat on the ground, so translate to feet
  // level for the down pose and to the head for every standing pose.
  ctx.translate(cx + lean, f.state === 'ko' ? feetY : topY);
  ctx.scale(dir, 1);

  if (f.state === 'ko') {
    drawFighterDown(c);
    ctx.restore();
    return;
  }

  const flash = f.state === 'hit' && f.stateT < 6;
  const bodyColor = flash ? '#ffffff' : c.color;
  const darkColor = flash ? '#ffd9c2' : c.dark;

  // Legs.
  const legSpread = f.state === 'walk' ? Math.sin(Game.frame * 0.25) * 8 : 0;
  ctx.fillStyle = darkColor;
  ctx.fillRect(-14 + legSpread * 0.4, h - 26, 11, 26);
  ctx.fillRect(3 - legSpread * 0.4, h - 26, 11, 26);
  // Boots.
  ctx.fillStyle = '#241610';
  ctx.fillRect(-16 + legSpread * 0.4, h - 8, 15, 8);
  ctx.fillRect(1 - legSpread * 0.4, h - 8, 15, 8);

  // Torso.
  ctx.fillStyle = bodyColor;
  roundRect(-19, 30, 38, h - 56, 8);
  ctx.fill();
  // Belt / sash.
  ctx.fillStyle = c.accent;
  ctx.fillRect(-19, h - 34, 38, 6);

  // Blocking guard: a shimmering shield in front.
  if (f.state === 'block' || f.blocking) {
    ctx.globalAlpha = 0.55 + Math.sin(Game.frame * 0.3) * 0.15;
    ctx.fillStyle = '#bfe8ff';
    roundRect(16, 18, 8, h - 44, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawWeaponArm(f, c, bodyColor, darkColor, h);

  // Head.
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(0, 16, 13, 0, Math.PI * 2);
  ctx.fill();
  // Hair / helmets: Kira's headband tails, Bram's horned helm.
  if (c.id === 'kira') {
    ctx.fillStyle = '#2b0f08';
    ctx.beginPath();
    ctx.arc(0, 12, 13, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.accent;
    ctx.fillRect(-13, 8, 26, 4);
    ctx.beginPath();
    ctx.moveTo(-12, 10);
    ctx.lineTo(-26, 20 + Math.sin(Game.frame * 0.15) * 3);
    ctx.lineTo(-10, 16);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#8d97a3';
    ctx.beginPath();
    ctx.arc(0, 12, 14, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-13, 8);
    ctx.quadraticCurveTo(-26, -6, -20, -14);
    ctx.quadraticCurveTo(-12, -4, -8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(13, 8);
    ctx.quadraticCurveTo(26, -6, 20, -14);
    ctx.quadraticCurveTo(12, -4, 8, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Eyes.
  ctx.fillStyle = '#14100c';
  ctx.fillRect(4, 13, 4, 4);
  ctx.fillRect(10, 13, 3, 4);

  ctx.restore();

  // Health flash ring on a fresh hit.
  if (f.state === 'hit' && f.stateT < 8) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, feetY - h / 2, c.width * 0.75, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawFighterDown(c) {
  // Lying flat: body along the ground, X eyes.
  ctx.fillStyle = c.dark;
  roundRect(-c.height / 2, -14, c.height, 22, 9);
  ctx.fill();
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(c.height / 2 + 6, -4, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#14100c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(c.height / 2 + 1, -9);
  ctx.lineTo(c.height / 2 + 11, 1);
  ctx.moveTo(c.height / 2 + 11, -9);
  ctx.lineTo(c.height / 2 + 1, 1);
  ctx.stroke();
}

function drawWeaponArm(f, c, bodyColor, darkColor, h) {
  const m = f.attack;
  const attacking = f.state === 'attack' && m;
  let angle = -0.4; // resting arm angle
  let reach = 0;
  if (attacking) {
    const t = f.stateT;
    if (t < m.startup) { angle = -1.2; reach = -6; }          // windup
    else if (t < m.startup + m.active) { angle = 0.9; reach = m.range * 0.55; } // swing out
    else { angle = 0.2; reach = m.range * 0.2; }               // recover
  } else if (f.state === 'win') {
    angle = -2.4; // raised in victory
  }
  const shoulderX = 6;
  const shoulderY = 42;
  const armLen = 30 + reach;
  const ax = shoulderX + Math.cos(angle) * armLen;
  const ay = shoulderY + Math.sin(angle) * armLen;

  ctx.strokeStyle = c.skin;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY);
  ctx.lineTo(ax, ay);
  ctx.stroke();

  if (c.weapon === 'blade') {
    // Short ember blade with a glowing edge.
    const bl = 52;
    const bx = ax + Math.cos(angle + 0.5) * bl;
    const by = ay + Math.sin(angle + 0.5) * bl;
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.strokeStyle = attacking ? c.accent : '#ffb347';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  } else {
    // Heavy hammer: long haft, big square head.
    const hl = 46;
    const hx = ax + Math.cos(angle + 0.4) * hl;
    const hy = ay + Math.sin(angle + 0.4) * hl;
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(angle + 0.4);
    ctx.fillStyle = '#5d6b7a';
    ctx.fillRect(-8, -14, 26, 28);
    ctx.fillStyle = '#39424e';
    ctx.fillRect(14, -14, 8, 28);
    ctx.restore();
  }
  void bodyColor;
  void darkColor;
}

// --- particles -----------------------------------------------------------------

function drawParticles() {
  for (const p of Game.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'spark') {
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 0.4);
      ctx.fillRect(-p.size, -1, p.size * 2, 2);
      ctx.fillRect(-1, -p.size, 2, p.size * 2);
      ctx.restore();
    } else if (p.kind === 'ring') {
      ctx.globalAlpha = a * 0.8;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

// --- HUD -----------------------------------------------------------------------

function drawHealthBar(f, x, y, w, alignRight) {
  const frac = Math.max(0, f.hp / 100);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(x - 2, y - 2, w + 4, 18, 4);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (alignRight) { grad.addColorStop(0, '#ff3b1f'); grad.addColorStop(1, '#ffb347'); }
  else { grad.addColorStop(0, '#ffb347'); grad.addColorStop(1, '#ff3b1f'); }
  ctx.fillStyle = '#3a0d05';
  ctx.fillRect(x, y, w, 14);
  ctx.fillStyle = grad;
  const bw = w * frac;
  if (alignRight) ctx.fillRect(x + w - bw, y, bw, 14);
  else ctx.fillRect(x, y, bw, 14);
  // Damage flash: white segment for the chunk just lost.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  const lost = w * (1 - frac);
  if (alignRight) ctx.fillRect(x, y, Math.min(lost, 26), 14);
  else ctx.fillRect(x + w - Math.min(lost, 26), y, Math.min(lost, 26), 14);
}

function drawMeter(f, x, y, w, alignRight) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(x - 2, y - 2, w + 4, 12, 4);
  ctx.fill();
  ctx.fillStyle = '#0d2a33';
  ctx.fillRect(x, y, w, 8);
  const frac = f.meter / 100;
  const bw = w * frac;
  ctx.fillStyle = f.meter >= 50 ? f.char.accent : '#4fa8a0';
  if (alignRight) ctx.fillRect(x + w - bw, y, bw, 8);
  else ctx.fillRect(x, y, bw, 8);
  if (f.meter >= 50) {
    ctx.strokeStyle = f.char.accent;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + w / 2 - 0.5, y - 1, 1, 10);
  }
}

function drawRoundPips(f, x, y, alignRight) {
  for (let i = 0; i < 2; i++) {
    const px = alignRight ? x - i * 22 : x + i * 22;
    ctx.beginPath();
    ctx.arc(px, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < f.wins ? f.char.accent : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.stroke();
  }
}

function drawHUD() {
  const a = Game.fighters[0];
  const b = Game.fighters[1];
  if (!a || !b) return;
  ctx.textBaseline = 'alphabetic';

  // Names.
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = a.char.color;
  ctx.textAlign = 'left';
  ctx.fillText(a.char.name, 24, 40);
  ctx.fillStyle = b.char.color;
  ctx.textAlign = 'right';
  ctx.fillText(b.char.name, 936, 40);

  drawHealthBar(a, 24, 48, 380, false);
  drawHealthBar(b, 556, 48, 380, true);
  drawMeter(a, 24, 70, 200, false);
  drawMeter(b, 736, 70, 200, true);
  ctx.font = '11px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#c9a184';
  ctx.textAlign = 'left';
  ctx.fillText('SPECIAL (V) — 50', 24, 96);
  ctx.textAlign = 'right';
  ctx.fillText('SPECIAL (.) — 50', 936, 96);

  // Timer.
  const secs = Math.ceil(Game.timer / FPS);
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = secs <= 10 ? '#ff3b1f' : '#fff';
  ctx.fillText(String(secs), 480, 66);
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#c9a184';
  ctx.fillText('ROUND ' + Game.round, 480, 88);

  drawRoundPips(a, 60, 112, false);
  drawRoundPips(b, 900, 112, true);
}

function drawBanner() {
  if (Game.bannerT <= 0 || !Game.banner) return;
  const a = Game.bannerT > 120 ? (150 - Game.bannerT) / 30 : Game.bannerT < 25 ? Game.bannerT / 25 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = '#ff5a2a';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#fff';
  ctx.fillText(Game.banner, 480, 250);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffb347';
  if (Game.banner === 'K.O.' && Game.winner) {
    ctx.fillText(Game.winner.char.name + ' TAKES THE ROUND', 480, 292);
  } else if (Game.banner.indexOf('ROUND') === 0) {
    ctx.fillText(Game.fighters[0].char.name + '  VS  ' + Game.fighters[1].char.name, 480, 292);
  }
  ctx.restore();
}

// --- screens ---------------------------------------------------------------------

function drawMenu() {
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px "Trebuchet MS", Verdana, sans-serif';
  const grad = ctx.createLinearGradient(0, 130, 0, 230);
  grad.addColorStop(0, '#ffd23d');
  grad.addColorStop(0.5, '#ff5a2a');
  grad.addColorStop(1, '#a12708');
  ctx.fillStyle = grad;
  ctx.shadowColor = '#ff5a2a';
  ctx.shadowBlur = 34;
  ctx.fillText('EMBER CLASH', 480, 210);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('T W O - P L A Y E R   F I G H T I N G', 480, 252);
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#e8c9a8';
  ctx.fillText('One keyboard. Two fighters. Best of three rounds.', 480, 292);

  // The two fighters facing off behind the prompt.
  const pulse = 0.75 + Math.sin(Game.frame * 0.06) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('PRESS ENTER TO FIGHT', 480, 420);
  ctx.globalAlpha = 1;

  ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#c9a184';
  ctx.fillText('P1: A/D move · W jump · S block · F light · G heavy · V special', 480, 462);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · K light · L heavy · . special', 480, 486);
}

function drawFighterCard(charId, x, y, selected, locked, label) {
  const c = FIGHTERS[charId];
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = locked ? 'rgba(0,0,0,0.75)' : 'rgba(0,0,0,0.55)';
  roundRect(-110, -110, 220, 260, 10);
  ctx.fill();
  ctx.strokeStyle = selected ? c.color : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = selected ? 4 : 2;
  ctx.stroke();
  // Mini portrait: the same fighter drawing, feet planted inside the card.
  const ghost = makeFighter(charId, -1, 0);
  ghost.facing = 1;
  ghost.state = 'idle';
  ctx.save();
  ctx.translate(0, 78);
  ctx.scale(1.05, 1.05);
  drawFighter(ghost, 0);
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = c.color;
  ctx.fillText(c.name, 0, 110);
  ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#e8c9a8';
  ctx.fillText(c.title, 0, 130);
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = locked ? c.accent : '#fff';
  ctx.fillText(locked ? 'LOCKED IN' : label, 0, -88);
  ctx.restore();
}

function drawSelect() {
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('CHOOSE YOUR FIGHTER', 480, 80);
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#c9a184';
  ctx.fillText('P1: A/D to pick, F to lock in      ·      P2: ←/→ to pick, K to lock in', 480, 108);

  drawFighterCard(FIGHTER_ORDER[Game.selP1], 250, 300, true, Game.selLock1, 'PLAYER 1');
  drawFighterCard(FIGHTER_ORDER[Game.selP2], 710, 300, true, Game.selLock2, 'PLAYER 2');

  // Stat bars under each card.
  drawStatRow('Speed', FIGHTERS[FIGHTER_ORDER[Game.selP1]].walkSpeed / 3.4, FIGHTERS[FIGHTER_ORDER[Game.selP2]].walkSpeed / 3.4, 250, 710, 452);
  drawStatRow('Power', FIGHTERS[FIGHTER_ORDER[Game.selP1]].heavy.damage / 15, FIGHTERS[FIGHTER_ORDER[Game.selP2]].heavy.damage / 15, 250, 710, 478);
  drawStatRow('Reach', FIGHTERS[FIGHTER_ORDER[Game.selP1]].heavy.range / 104, FIGHTERS[FIGHTER_ORDER[Game.selP2]].heavy.range / 104, 250, 710, 504);
}

function drawStatRow(label, v1, v2, x1, x2, y) {
  ctx.font = '12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#c9a184';
  ctx.textAlign = 'center';
  ctx.fillText(label, 480, y + 4);
  ctx.fillStyle = '#3a2a20';
  ctx.fillRect(x1 - 90, y - 6, 110, 8);
  ctx.fillRect(x2 - 20, y - 6, 110, 8);
  ctx.fillStyle = FIGHTERS[FIGHTER_ORDER[Game.selP1]].color;
  ctx.fillRect(x1 - 90, y - 6, 110 * v1, 8);
  ctx.fillStyle = FIGHTERS[FIGHTER_ORDER[Game.selP2]].color;
  ctx.fillRect(x2 - 20, y - 6, 110 * v2, 8);
}

function drawOver() {
  const w = Game.matchWinner;
  if (!w) return;
  ctx.textAlign = 'center';
  ctx.font = 'bold 72px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = w.char.color;
  ctx.shadowColor = w.char.color;
  ctx.shadowBlur = 30;
  ctx.fillText(w.char.name + ' WINS!', 480, 200);
  ctx.shadowBlur = 0;
  ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#fff';
  const a = Game.fighters[0];
  const b = Game.fighters[1];
  ctx.fillText(a.char.name + ' ' + a.wins + '  —  ' + b.wins + ' ' + b.char.name, 480, 250);
  const pulse = 0.7 + Math.sin(Game.frame * 0.06) * 0.3;
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('ENTER — REMATCH    ·    ESC — MENU', 480, 420);
  ctx.globalAlpha = 1;
}

// --- frame -------------------------------------------------------------------------

function render() {
  ctx.save();
  ctx.translate(Game.shakeX, Game.shakeY);
  drawStage();
  if (Game.screen === 'menu') {
    drawMenu();
  } else if (Game.screen === 'select') {
    drawSelect();
  } else if (Game.screen === 'fight') {
    for (const f of Game.fighters) drawFighter(f);
    drawParticles();
    drawHUD();
    drawBanner();
  } else if (Game.screen === 'over') {
    for (const f of Game.fighters) drawFighter(f);
    drawParticles();
    drawHUD();
    drawOver();
  }
  ctx.restore();
}
