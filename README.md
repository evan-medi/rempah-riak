# rempah-riak

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/evan-medi/rempah-riak/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/evan-medi/rempah-riak/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Rempah & Riak is a spice-port card duel across three harbors of an archipelago trade route: a 24-card deck in four spice suits (clove, nutmeg, pepper, cinnamon, each with its own trick), three docks per side, wind as mana, rival captains with escalating AI, a reward-card draft between harbors, hull totals, coins, synthesized sound and full keyboard play — all offline from static files.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step and no network requests: every texture is a CSS gradient and every sound is synthesized with WebAudio.

## How to play

- Each turn your wind refills (3, growing to 6). Click a card in your hand, then click a glowing dock to play it. The blue gem is wind cost, ⚔ is power, ♥ is health.
- **End Turn**: the rival captain plays, then each dock clashes left to right. A card strikes the card opposite it, or the enemy hull if that dock is empty.
- Suit tricks: **Clove** strikes +2 facing open water, **Nutmeg** repairs your hull, **Pepper** burns on arrival, **Cinnamon** earns coins and raises a shield.
- Sink the rival's hull to clear a harbor, draft one of three reward cards into your deck, and sail on. Clear all three harbors to win the Spice Route; if your hull reaches 0, the sea keeps your cargo.
- Keyboard: 1–7 pick a card, A/S/D choose a dock, Space ends the turn, M toggles sound, Esc deselects. Three difficulties: Calm, Trade Winds, Storm.

## Layout

- `game/index.html` + `game/styles.css` — title, how-to-play, card table, draft and end screens
- `game/src/game.js` — card pool, suit tricks, turn engine, rival AI, clash resolution, draft, sound, screenshot states
- `main.ts` — hands `game/` and `screenshots/` in with the make.fun dossier library
- `serve.ts` — tiny static server for local play

---

<sub>Entered on [make.fun](https://make.fun/?ref=7xvj4ngf&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
