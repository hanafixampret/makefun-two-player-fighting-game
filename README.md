# makefun-two-player-fighting-game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/hanafixampret/makefun-two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/hanafixampret/makefun-two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Ember Clash — a complete two-player fighting game that runs offline in a desktop browser from static files. Two original fighters duel in a forge at dusk: Kira, the Ember Blade, fast with a short sword and quick jabs; Bram, the Stone Hammer, slow with a long reach and heavy overheads. Best-of-3 rounds with a 60-second clock, health bars, special meters, blocking, hitstop, screen shake, hit sparks, synthesized WebAudio sound effects and a bass loop — all drawn on canvas with no libraries and no network requests.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests — just open `game/index.html` from any static server. Staged scenes for screenshots: `?shot=menu`, `?shot=select`, `?shot=fight`, `?shot=ko`. AI-vs-AI attract mode: `?demo=1`.

## Controls

- **Player 1** — A/D move, W jump, S block, F light attack, G heavy attack, V special (needs 50 meter)
- **Player 2** — ←/→ move, ↑ jump, ↓ block, K light attack, L heavy attack, . (period) special (needs 50 meter)
- Enter: start / rematch, Esc: back to menu, M: mute

Hold S (P1) / ↓ (P2) to block. Meter builds when you land hits and take them; a full half-bar unlocks your special — Kira's lunging Ember Rush, Bram's leaping Quake Slam.

---

<sub>Entered on [make.fun](https://make.fun/?ref=hnbaye7d&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
