# Verification matrix

Apply every row relevant to the change.

| Change | Required evidence |
| --- | --- |
| config/content | schema/reference/localization coverage; success and failure roll; boundary range; inspection |
| target declaration | empty/occupied/self/allied/enemy; min/max range; LoS; wrong count; stale target |
| area/multi-target | affected geometry; friendly fire/exclusions; one versus separate rolls; target-labeled logs |
| movement/relocation | declared path, cost, occupied/impassable, Bind, position tracking, exploration |
| effect/duration | application, visible source/status, exact expiry boundary, dispel/source injury/death, restore |
| control/link/embed | authority, same-round delay, range loss, injury/death, release/retether, trophy cleanup, restore |
| activation/timing | Normal versus Immediate, stack return, skip, failed action, early Player-Turn finish |
| summon/create | placement/limit, Immediate Activation, repeated-action prevention, creator cleanup, trophy eligibility |
| trophy | award eligibility/range, card display, granted abilities, shared linked access, use limit, discard/return |
| public API/save | illegal command atomicity, round trip in intermediate phase, old-save migration, full setup restore |
| DAI | candidate legality, faction ability, progress guard, pause/resume, audit reason, all faction smoke pairings |
| Savage | closest enemy, tied control, no-skill movement, tether, skip/Vacuum, controlled exclusion |
| content inventory | every runtime unit/skill/passive/trophy/terrain/face id appears in its exhaustive canonical document; changed values and thin places match |

Always run `npm run check` and `npm test`. A deterministic regression should pin
the roll/seed and assert state plus log/audit facts, not only absence of errors.
