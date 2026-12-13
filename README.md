# Drowned Atlas — The Cartographer's Descent

![make.fun competition](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jesinahila234-tech/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jesinahila234-tech/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)

An original roguelike deckbuilder that plays offline in a desktop browser, built for
[make.fun](https://make.fun/c/best-roguelike-deckbuilder-game-20261212-1600)'s
"Make the best roguelike deckbuilder game" bounty.

The great atlas has flooded and its coastlines are drowning. You are the
lantern-cartographer sent down to redraw them: chart a path through ten flooded
rooms on a branching map, build a deck of map-tools and weather, read each
enemy's intent before it strikes, and face the Unmapped Leviathan at the top.

## Play

Serve `game/` with any static HTTP server and open `game/index.html`, or run
`node serve.ts` and open http://localhost:8080. No network, no build step,
no dependencies. Mouse and keyboard: click a card (or press 1–9), Space ends
the turn, Esc cancels.

## What's inside

- A branching room map (battle / elite / rest / shop / mystery / boss) with a
  visible road ahead and the path you have taken
- Turn-based battles: 3 energy, a 5-card hand, draw/discard/exhaust piles,
  enemies with telegraphed intents that do exactly what they show
- 30 original cards built around Mark and Burn combos, 8 relics, card rewards,
  upgrades, a shop, events, and a summoning, charging, enraging boss
- Seeded runs (`?seed=`), generated WebAudio sound, and source split by job
  under `game/src/` (cards, enemies, state, battle, render, main, rng, audio)

`main.ts` hands the game in: it copies `game/` and `screenshots/` to `/output`
and writes `dossier.json` with the vendored make.fun library.
