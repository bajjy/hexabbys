# Existing board, terrain, facilities and tiles

This is the canonical technical inventory of board geometry, generated tile
faces, terrain mechanics, setup layouts, reveal behavior and Cave activation.
It contains no setting or flavor descriptions.

## Physical tile geometry

Every tile contains twelve hex cells in four rows of `2 / 3 / 4 / 3`.

| Slot | Local axial `(q,r)` | Slot | Local axial `(q,r)` |
| --- | --- | --- | --- |
| C1 | `0,0` | C2 | `1,0` |
| C3 | `-1,1` | C4 | `0,1` |
| C5 | `1,1` | C6 | `-2,2` |
| C7 | `-1,2` | C8 | `0,2` |
| C9 | `1,2` | C10 | `-2,3` |
| C11 | `-1,3` | C12 | `0,3` |

Complete tiles attach on a six-direction lattice. World-cell origin for lattice
position `(u,v)` is `(q = 4u + 2v, r = -2u + 2v)`. Current generated tiles use
orientation 0; slot labels remain stable regardless of display.

## Terrain catalog

### Landscapes

| Stable id | Movement | Line of sight | Roll/range effect | Entry/selection notes |
| --- | ---: | --- | --- | --- |
| `plain` | 1 | open | none | normal revealed cell |
| `forest` | 2 | open | none | pays 2 when entered; units do not block LoS |
| `mountain` | impassable | blocks | none | never a legal destination; intervening Mountain blocks LoS |
| `water` | impassable | open | none | never a legal destination; does not itself block LoS |
| `hill` | 1 | open | source gets +1 maximum range for Ranged skills | bonus applies only while acting source occupies Hill; no roll bonus |

### Facilities

Facilities are terrain-bearing cells and must be selectable for inspection even
when no unit occupies them.

| Stable id | Movement | Technical effect | Timing / thin places |
| --- | ---: | --- | --- |
| `fortification` | 1 | +1 to source's Melee roll | applied by central dice modifier pipeline |
| `powerSite` | 1 | +1 to source's Distortion roll | no effect on Ranged/Summoning/Movement |
| `cave` | 1 | spawn one Savage when containing tile is revealed | one spawn for each Cave cell; Savage step after revealing player's Exploration |
| `cradle` | 1 | +1 to source's Summoning roll | affects declaration roll, not limit or range |

Terrain bonuses stack with source effects, defender passives, Marked and enemy
Jamming. Final die value is clamped to valid die bounds. Relocation that ignores
paths still requires a revealed, empty, non-impassable destination unless its
resolver explicitly says otherwise.

## Standard setup quantities

- One open Start Tile per player; every Start cell is Plain.
- Three face-down Map Tiles per player.
- Only the verified 2-player and 3-player layouts are currently supported.
- Start positions are physically transcribed and marked verified; generic
  scenarios must pass an equidistance check against central cells.
- Standard mode is elimination and currently supplies no Event cards.
- Test Sandbox uses the same layout/content but reveals every tile at start.

### Two-player lattice layout

- Starts: `(-3,2)`, `(2,-1)`.
- Map tiles in id order: `(-2,1)`, `(-1,1)`, `(-1,0)`, `(0,0)`, `(0,-1)`,
  `(1,-1)`.
- Central tile ids: `map-3`, `map-4`.

### Three-player lattice layout

- Starts: `(-2,2)`, `(1,-3)`, `(3,-1)`.
- Map tiles in id order: `(-1,1)`, `(-1,0)`, `(0,0)`, `(0,1)`, `(1,0)`,
  `(1,-1)`, `(0,-1)`, `(1,-2)`, `(2,-1)`.
- Central tile id: `map-3`.

## Digital tile generation

The physical revealed tile/content is predetermined during scenario creation.
Reveal never rerolls or invents terrain.

- Default generation seed: `104729` when no numeric seed is supplied.
- The face deck is rotated by `mapSeed`; faces repeat only if a scenario needs
  more faces than the deck contains.
- Before dwelling injection, every configured Cave is removed from the selected
  face.
- Independently for each Map Tile, a deterministic seeded chance below `0.70`
  places exactly one Cave at `C8`; otherwise the face has no Cave unless a future
  scenario bypasses this generator.
- Consequently, entries below that list Cave in their raw template still use
  the same 70% `C8` dwelling rule at runtime; raw C12 Cave entries are removed.
- Any omitted slot is Plain.

## Digital face deck

| Face id | Non-Plain raw slots before dwelling normalization |
| --- | --- |
| `deepForest` | C4 Forest; C7 Forest; C8 Forest; C11 Forest |
| `highGround` | C5 Hill; C8 Hill; C2 Fortification |
| `oldBastion` | C8 Fortification; C11 Power Site |
| `abyssalFocus` | C8 Power Site |
| `savageDen` | C8 Cave; C3 Fortification; C4 Forest |
| `livingCradle` | C8 Cradle; C11 Power Site |
| `floodedPass` | C7 Water; C8 Water; C11 Water; C12 Fortification |
| `brokenPeaks` | C4 Mountain; C8 Mountain; C12 Mountain; C1 Fortification; C6 Hill |
| `wildFrontier` | C3 Forest; C8 Cave; C11 Hill; C12 Fortification |
| `desertedVillage` | C8 Cave; C11 Fortification; C12 Cave |
| `riverCrossing` | C8 Water; C11 Water; C12 Fortification |
| `sacredSpring` | C8 Cave; C11 Fortification; C12 Cave |
| `forgottenOutpost` | C8 Cave; C11 Power Site; C12 Cave |

Runtime normalization can overwrite the original C8 terrain with Cave when the
dwelling roll succeeds. Example: a successful dwelling roll changes C8 Forest,
Hill, Fortification, Power Site, Cradle, Water or Mountain into Cave. This is a
significant generation rule, not merely a display suffix.

## Exploration

Exploration runs only after the active player explicitly finishes the Player
Turn and before the next player's turn.

1. Compute all eligible adjacent face-down tiles for the finishing player.
2. Reveal all such tiles simultaneously: set tile `faceDown = false` and every
   cell `revealed = true`.
3. Record all revealed tile ids and public/audit log entries.
4. For every Cave cell on those tiles, draw and place one Savage.
5. Queue newly revealed Savages for the Savage step after Exploration.

The tile face, orientation and terrain selected at scenario creation are
authoritative. Initial deployment does not reveal. Uncontrolled Savages do not
trigger player Exploration. A unit adjacent to more than one eligible hidden
tile reveals all of them in the same Exploration.

### Cave placement fallback

The Savage is first placed on the Cave cell. If occupied or impassable, select
the nearest revealed, empty, passable cell on the same tile. If none exists,
return the drawn Savage type to the front of the deck and log failure to place.

The new Savage records:

- owner as the revealing player for provenance only;
- `controllerId = null`;
- spawn/tether tile id;
- revealing player id;
- position and normal printed Savage card/trophies.

Owner does not grant Activation authority. Human-board or Savage DAI policy
controls only its autonomous activation. Persistent player control later moves
it into squad procedure and removes tile tether until control is lost.

## Savage deck

Draw order is:

1. Shambler
2. Shadow
3. Arsonist
4. Cave Dweller
5. Creature
6. Swamper
7. Fang
8. Malicious One

When empty, refill from discard. If both are empty, spawning fails with a rule
error. Scenario construction currently initializes the same fixed order; dice
seed does not shuffle it.

## Board-content extension constraints

- Do not change `TILE_SHAPE` to alter a face; change only face slot mapping.
- Keep stable terrain, face and C-slot ids in saves.
- Add all visible names/descriptions to localization, while this document holds
  mechanics.
- Test movement and LoS separately: impassable does not automatically mean
  sight-blocking.
- Test dwelling injection against every C8 terrain it can overwrite.
- Test multiple Caves/reveals even though default generation normally produces
  at most one Cave per tile.
- A future 4+ player layout needs explicit verified starts/maps/central ids and
  must preserve one start plus three map tiles per player.
