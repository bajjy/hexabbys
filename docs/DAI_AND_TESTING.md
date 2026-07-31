# DAI and testing contract

DAI is deterministic decision policy, not a second rules engine. It receives an
engine context, scores legal candidates, and submits public commands. All dice,
range, targeting, timing, effects, and consequences remain engine-owned.

## Controller modes

- Human: UI or transport submits legal intents.
- Easy DAI: shallow, locally useful selection with bounded lookahead.
- Normal DAI: faction-aware planning, multi-action intent, risk and future value.
- Savage human-board: temporary human controller chooses among mandatory legal
  closest-enemy options.
- Savage DAI base: deterministic mandatory choice among the same options.

Controller modes are match setup and persistence data. Resume must not replace
them with Human defaults.

## DAI turn loop

1. Confirm the current phase/player and controller mode.
2. Ask the engine for currently eligible units and legal actions.
3. Build candidates only from engine inspection and legal-option APIs.
4. Score/select a command; record the considered choice and reason.
5. Submit one public engine command.
6. Confirm state progress by revision/phase/activation/log change.
7. Repeat until a pending human/Savage choice, completed Player Turn, game over,
   pause request, safety limit, or real error.

The scheduler must re-read phase after every command. It must never call a
Savage resolver during `chooseUnit`, repeat a stale candidate, or treat browser
extension console errors as engine errors. A no-progress guard should log the
command and candidate context, pause cleanly, and leave the game inspectable.

## Easy policy

Easy DAI uses short-horizon priorities: legal damage/control, useful summon or
buff, safe movement toward objectives/enemies, faction ability when immediately
useful, then pass. It may be tactically imperfect but must not make illegal or
non-progressing commands.

## Normal policy

Normal DAI evaluates the whole controlled squad, carried trophies, terrain,
facilities, effects, likely opponent responses, Savage danger, exploration,
and at least a short sequence of future activations. It should plan outcomes,
not merely add more scalar weights to Easy DAI.

Required strategic behaviors:

- preserve legal escape routes and avoid ending beside a hostile Savage unless
  the expected trade is favorable;
- avoid friendly fire, self-destruction, and sacrificing trophy carriers unless
  the chain has a superior expected result;
- use buffs, movement, control, summons, and faction abilities as setup for a
  later unit in the same Player Turn;
- distinguish temporary immunity/skip from a killable threat;
- value trophies that unlock a planned recovery or control chain;
- keep uncertainty/randomized alternatives among near-equal plans so behavior
  is not perfectly predictable.

Faction plans:

- Humans: formation, direct fire lanes, relocation for a second high-value
  activation, Marked/area sequencing, drone support, and Cleric recovery.
- Fungoids: persistent control, delayed host value, summoned area threats,
  Bonds protection, racial contact injury, replacement timing, and
  Hallucination/Delegation combinations.
- Chthonids: preserve the smaller squad, exploit Connection, atomic Castling,
  Vacuum isolation, Piercing paths, Chain Death topology, corpse relocation,
  and Time Lord rewind only when the repeated state is advantageous.

Candidate simulation may clone via the public save/restore boundary. It must
not mutate the live engine speculatively. Future value must penalize exposed
units, Savage retaliation, broken control range, lost persistent sources, and
unrecoverable friendly casualties.

## Savage policy

Savage DAI has no strategic freedom outside the Savage rules: attack a closest
legal enemy with a legal hostile skill; otherwise move toward a nearest enemy
by a shortest route without leaving the tether tile. Resolve skip and Vacuum
before candidate selection. Controlled Savages are not processed here.

## Audit requirements

Each DAI decision should record controller, round/phase, acting unit, legal
candidates, selected command, score/reason or plan id, result, and whether
progress occurred. A multi-step Normal plan should share an id so an exported
audit can explain intended setup and failure point.

## Test layers

| Layer | Purpose |
| --- | --- |
| config/schema | ids, references, targeting shape and localization coverage |
| deterministic unit | one mechanic, exact rolls, exact state/log result |
| interaction regression | timing, linked/embedded/control/effect combinations |
| lifecycle | deployment through turn/exploration/Savage/next player |
| persistence | export/restore during every pending and activation phase |
| DAI legality | candidates are executable and always make state progress |
| autoplay smoke | bounded complete games for every faction/controller pairing |
| balance lab | statistical observation across seeds and random squads |

Mandatory rule tests include failure as well as success, no-target/self/hex and
multi-target declarations, range boundaries, line of sight, modifiers, source
death, expiry timing, trophies, summons, Immediate Activations, and saved-game
continuation.

## Balance lab interpretation

Run mirrored faction pairings, random four-unit squads where requested, random
dice, recorded seeds, sufficient samples, and report wins/draws/invalid games,
round lengths, survival and confidence intervals. Invalid games are engine/DAI
quality failures and must not be silently discarded.

Balance results measure both faction rules and controller competence. A weak
Chthonid result under DAI does not prove weak faction balance if human play is
strong; inspect skill-use rate, planned combinations, self/Savage casualties,
faction-ability use, and unused trophies before changing content values.

## Required verification

Run `npm run check` and `npm test` after every behavior change. For DAI changes,
also run bounded autoplay for all faction pairings, verify no-progress/error
counts, and inspect at least one exported audit per controller/faction. Record
the seed for every reproduced failure.
