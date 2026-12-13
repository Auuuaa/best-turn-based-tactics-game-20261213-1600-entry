# best-turn-based-tactics-game-20261213-1600-entry
[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Auuuaa/best-turn-based-tactics-game-20261213-1600-entry/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Auuuaa/best-turn-based-tactics-game-20261213-1600-entry/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# THORNWARD — Tactics of the Sunken Ford

A complete turn-based tactics battle in the browser. Captain Vess and her
toll-bandits hold the only bridge for twenty miles; lead five Thornwardens
across the river and break the toll line — or watch the ford fall.

## Features

- **A grid that argues back**: thornwood (+2 DEF, +20 evade), hills
  (+1 DEF, shooters gain range and ATK), a ruined fort (+3 DEF, heals),
  a shallow ford that exposes you, and a river and crags that block.
  Terrain costs shape every move; the gold line previews your path.
- **Five classes, five jobs**: Bram the Thorn Knight (Shieldwall), Wren
  the Ford Archer (area Volley), Solace the Ember Mage (splashing Ember
  Nova, ignores half of DEF), Odile the Dawn Cleric (Mend), and Tamsin
  the Mire Lancer (charge bonus after a long ride) — each with its own
  silhouette, weapon, move, range and ability cooldown.
- **Every blow is forecast**: hover a foe for damage, hit %, crit, cover,
  and whether they counterattack — before you commit. Misses explain
  themselves in the battle log ("MISS: Wren has Hill cover").
- **A turn order you can read**: initiative bar under the board, fastest
  first, acted units dimmed, plus a threat-zone overlay (`T`) showing
  every tile the bandits could strike next turn.
- **An enemy that thinks**: bandits weigh expected damage, kills, cover
  and the danger of the tile they end on; wolves hunt the wounded,
  Vess holds her fort until you cross, and thinning the line calls up
  her toll-road reserve.
- **A map that ends**: victory and defeat screens with turns, kills,
  losses, damage and an S/A/B/C battle rating. Three difficulties.
- **Synthesized sound**: sword, bow, ember, prayer, war-horn, river and
  dawn birds, all WebAudio, no audio files. `M` mutes.

## How to play

Click a Thornwarden — blue tiles are moves, red tiles are weapon range.
Click a blue tile to move, hover a foe for the forecast, click to strike.
`Q` ability, `Space` wait, `Tab` next unit, `T` threat zone, `E` end
turn, `H` help. Keyboard cursor with arrows/WASD + `Enter`. Defeat
Captain Vess and every bandit, including the reserve she calls up.

Everything is procedural canvas art and synthesized audio in plain ES
modules under `game/` — no build step, no network, no libraries.

<sub>Entered on [make.fun](https://make.fun/?ref=j8zsssgk&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
