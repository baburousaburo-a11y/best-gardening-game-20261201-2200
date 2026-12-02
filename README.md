# SUNGROVE — a pocket garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/baburousaburo-a11y/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/baburousaburo-a11y/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete, original gardening game that plays offline in a desktop browser.
Built for the [make.fun bounty "Make the best gardening game"](https://make.fun/bounty/best-gardening-game-20261201-2200).

## Play

Serve `game/` with any static server, or run `node serve.ts` and open
http://localhost:8080. No build step, no network requests, no libraries —
just `game/index.html` and its ES modules.

## What you do

- **Till the beds**: 24 beds in a 6×4 garden, hoed one at a time
- **Sow five crops**: tomato, carrot, pumpkin, sunflower and berry — each with
  its own price, growth time and favourite season
- **Keep the soil damp**: crops only grow while their bed is moist. Water with
  the can, or let the rain do it; sun dries beds out fast
- **Mind the seasons**: Spring, Summer, Autumn and Winter, ten days each. A crop
  grows full speed in its season and slowly out of it; Winter barely grows at all
- **Pull weeds**: they sprout on empty tilled beds and halve growth until hoed away
- **Harvest and sell**: pick what is ripe into the basket, sell it for coins,
  buy more seeds — and grow through one full year

## Controls

`1` Hoe · `2` Seeds · `3` Watering can · `4` Harvest — click a bed to use the
tool, or walk with WASD / arrows and press Space. `Q` / `E` change seed,
`S` sell the basket, `B` buy the selected seed, `P` pause, `M` mute.
Synthesised WebAudio sound effects, no audio files.

## Screenshots

Real renders of the game's own code (see `screenshots/`):

1. `1-start.jpg` — the title over a young Spring garden, sprouts coming up
2. `2-morning.jpg` — Spring day 2 in the rain: beds at several stages, the
   watering can in hand, the first carrots in the basket
3. `3-midday.jpg` — Summer: ripe tomatoes, pumpkins and sunflowers, a basket
   filling, 1000 coins earned
4. `4-harvest.jpg` — Autumn: beds full of ripe crops and a full basket to sell

Screenshot scenes are deterministic: `?shot=start|morning|midday|harvest&seed=7`
