/* Ember Clash — keyboard input for two players on one keyboard, plus a
   simple AI used by demo mode and by the staged screenshots. */
'use strict';

// P1: A/D move, W jump, S block, F light, G heavy, V special.
// P2: arrows move/jump/block, K light, L heavy, . (period) special.
const KEYMAP = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG', special: 'KeyV' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', light: 'KeyK', heavy: 'KeyL', special: 'Period' }
};

const Input = (function () {
  const held = {};       // code -> true while the key is down
  const pressed = {};    // code -> true only on the frame it went down
  const queue = [];      // pressed codes, drained once per frame

  function onKeyDown(e) {
    if (e.repeat) return;
    if (!held[e.code]) pressed[e.code] = true;
    held[e.code] = true;
    queue.push(e.code);
    // Keep the page from scrolling on arrows / space while fighting.
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].indexOf(e.code) >= 0) e.preventDefault();
  }

  function onKeyUp(e) {
    held[e.code] = false;
  }

  function isDown(code) { return !!held[code]; }
  function wasPressed(code) { return !!pressed[code]; }

  // Read one player's mapped buttons for this frame.
  function readPlayer(map) {
    return {
      left: isDown(map.left),
      right: isDown(map.right),
      jump: wasPressed(map.jump),
      block: isDown(map.block),
      light: wasPressed(map.light),
      heavy: wasPressed(map.heavy),
      special: wasPressed(map.special)
    };
  }

  function endFrame() {
    for (const k in pressed) delete pressed[k];
    queue.length = 0;
  }

  // Any key pressed this frame (menu navigation).
  function anyPressed() { return queue.length > 0; }
  function consume(code) {
    const i = queue.indexOf(code);
    if (i >= 0) { queue.splice(i, 1); return true; }
    return false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', function () { for (const k in held) held[k] = false; });

  return {
    isDown: isDown,
    wasPressed: wasPressed,
    readPlayer: readPlayer,
    endFrame: endFrame,
    anyPressed: anyPressed,
    consume: consume
  };
})();

// --- A tiny AI: walks into range, attacks, blocks sometimes, spends meter.
function aiControl(me, foe, frame) {
  const out = { left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false };
  if (me.state === 'hit' || me.state === 'ko' || me.state === 'win') return out;
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = foe.x > me.x ? 'left' : 'right';
  const foeAttacking = foe.state === 'attack' && foe.stateT >= foe.attack.startup - 2;

  // Block an incoming swing sometimes, and never walk into a heavy.
  if (foeAttacking && dist < 140 && ((frame + me.side * 7) % 5) < 2) { out.block = true; return out; }
  // Spend the special when the meter is full and the foe is in reach.
  if (me.meter >= 50 && dist < 150 && frame % 6 === 0) { out.special = true; return out; }
  if (dist > me.char.heavy.range) {
    out[toward] = true;
    // Hop in occasionally instead of walking the whole way.
    if (dist > 260 && frame % 90 === 0) out.jump = true;
  } else if (dist > me.char.jab.range) {
    out[toward] = true;
    if (frame % 7 === 0) out.heavy = true;
  } else {
    if (frame % 5 === 0) out.light = true;
    else if (frame % 11 === 0) out.heavy = true;
  }
  void away;
  return out;
}
