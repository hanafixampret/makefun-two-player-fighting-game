/* Ember Clash — boot and main loop. Reads ?shot=menu|select|fight|ko to
   stage a frozen scene for screenshots, and ?demo=1 for an AI-vs-AI
   attract mode used by automated play-testing. */
'use strict';

(function () {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const demo = params.get('demo') === '1';

  // A tiny test hook: the page records any runtime error so a headless
  // run can report it instead of failing silently.
  window.__emberErrors = [];
  window.addEventListener('error', function (e) {
    window.__emberErrors.push(String(e.message || e.error));
  });

  if (shot) {
    stageShot(shot);
  } else if (demo) {
    Game.demo = true;
    Game.p1Char = 'kira';
    Game.p2Char = 'bram';
    startMatch();
  }

  let last = performance.now();
  let acc = 0;

  function frame(now) {
    const dt = Math.min(100, now - last);
    last = now;
    acc += dt;
    // Fixed 60 Hz steps so the fight plays identically everywhere.
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      step();
      render();
      Input.endFrame();
    }
    requestAnimationFrame(frame);
  }

  // Expose the game state for automated tests (headless play-testing).
  window.__emberGame = Game;
  window.__emberStep = function () { step(); render(); Input.endFrame(); };

  requestAnimationFrame(frame);
})();
