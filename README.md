# best-turn-based-tactics-game-20261213-1600-entry
[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Auuuaa/best-turn-based-tactics-game-20261213-1600-entry/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Auuuaa/best-turn-based-tactics-game-20261213-1600-entry/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# THORNWARD — Tactics of the Sunken Ford

A complete turn-based tactics battle in the browser. Captain Vess and her
toll-bandits hold the only bridge for twenty miles; lead five Thornwardens
across the river and break the toll line — or watch the ford fall.

![THORNWARD battle — chain x3, ford surging, Captain Vess boss bar](screenshots/1-battle.jpg)

## Features

- **Chain attacks**: consecutive landed hits by one side in a single
  turn build a chain — the 2nd hit deals +1 damage, the 3rd +2, up to
  +4. The chain pill and pips track it live, the forecast prices the
  bonus, and a single **miss breaks the chain**. Counterattacks never
  build it. The bandits chain too, so order your blows — safest first,
  heaviest last.
- **The ford surges**: every 3rd turn the river rises for the whole
  round. The shallow ford deepens to whitewater — cost 4 to enter,
  −25 evade for anyone wading, and units caught standing in it when
  the surge hits take 3 damage and lose nerve. The header warns you a
  turn ahead: cross early, or stay clear and let it drown the bandits'
  plans instead.
- **A boss you can read**: Captain Vess gets a full boss HP bar over
  the board with the half-health enrage marker — and when she snaps,
  it flares ENRAGED in toll-fire orange.
- **Morale, flanking, and rout**: every unit's nerve (0–100) bends its
  blows — Inspired (85+) hits +1 ATK/+5 hit, Shaken (35−) falters, and
  a bandit driven to 15− **Routs** and flees east instead of fighting.
  Kills, crits, mends and braziers move morale; allies standing beside
  your target **flank** him for +1 damage and +5 hit each. The forecast
  prices all of it before you commit.
- **Light the Dawn Braziers** (secondary objective): two cold braziers
  (◆) flank the crossing. Stand on one to light it — the party steadies
  (+morale, mended) and the bandits flinch. Both lit brings **Dawnlight**:
  +1 ATK for every Thornwarden and a better battle rating.
- **Vess enrages**: at half health Captain Vess snaps — +2 ATK, +1 move,
  wreathed in toll-fire, done holding her fort. Finish her fast.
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
- **An enemy that thinks — and feels**: bandits weigh expected damage,
  kills, cover and the danger of the tile they end on; shaken bandits
  hug cover, routed ones run, wolves hunt the wounded, Vess holds her
  fort until you cross (or enrages), and thinning the line calls up
  her toll-road reserve.
- **A painted ford at dawn**: mottled meadow and wildflowers, torch-lit
  bridge, foam-banked river with reeds, ruined fort under its toll
  banner, drifting pollen and dawn light — every unit a large,
  rim-lit silhouette with a bold nameplate, segmented HP bar and
  morale marker. Melee lands as a slash arc, crits burst, damage
  numbers hit like headlines, and surge water erupts in foam.
- **A map that ends**: victory and defeat screens with turns, kills,
  losses, damage, braziers lit, bandits routed, best chain, surges
  weathered and an S/A/B/C battle rating. Three difficulties.
- **Synthesized sound**: sword, bow, ember, prayer, war-horn, river and
  dawn birds, all WebAudio, no audio files. `M` mutes.

## How to play

Click a Thornwarden — blue tiles are moves, red tiles are weapon range.
Click a blue tile to move, hover a foe for the forecast, click to strike.
Land hits back-to-back to build your chain (+damage, a miss breaks it),
and watch the surge forecast in the header — every 3rd turn the ford
rises. `Q` ability, `Space` wait, `Tab` next unit, `T` threat zone, `E`
end turn, `H` help. Keyboard cursor with arrows/WASD + `Enter`. Defeat
Captain Vess and every bandit, including the reserve she calls up —
and light both Dawn Braziers (◆) on the way for Dawnlight.

Everything is procedural canvas art and synthesized audio in plain ES
modules under `game/` — no build step, no network, no libraries.

<sub>Entered on [make.fun](https://make.fun/?ref=j8zsssgk&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
