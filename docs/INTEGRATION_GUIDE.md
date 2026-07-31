# Integration guide

## Package use

Use the package root as an ES module dependency and import from its public
facade. Pin a package version or commit. Do not copy internal folders into an
application and do not import `engine/engine.js` directly.

```js
import {
  HexabbysEngine,
  createSchematicScenario,
  PLAYER_CONTROL_MODES,
  SAVAGE_CONTROL_MODES,
} from "hexabbys";
```

Create one engine instance per match. The host owns the instance; clients own
only presentation state. Subscribe to committed changes, render inspection data,
and submit ids/declarations through public commands.

## Adapter responsibilities

An adapter owns authentication, match membership, transport, persistence,
timeouts, reconnection, player-specific projection, and UI notification. The
engine owns setup validation, turn authority, legal actions, random resolution,
all rule consequences, and victory.

A useful intent envelope contains match id, expected state revision, actor id,
command name, declaration payload, and unique request id. On the server:

1. authenticate actor and load the latest serialized match;
2. reject a stale revision or duplicate request;
3. restore through `fromSavedGame()`;
4. map the allowlisted command name to one public method;
5. execute once and catch `RuleError` separately from defects;
6. atomically persist the new `exportGame()` plus new revision;
7. broadcast player-specific views and public resolution entries.

Never accept a client-supplied roll, affected-unit list, path cost, controller,
damage result, effect expiry, or next phase.

## Hidden information

The current local test UI may inspect the complete trusted snapshot. Online
clients must receive a projection based on viewer identity. At minimum, redact
unrevealed tile content and any future private decks/choices while retaining
stable opaque ids where UI continuity needs them. Logs and audits require the
same filtering.

## Persistence and reconnection

Store complete engine saves, package/save schema version, monotonic match
revision, and request-deduplication data. Restore the saved setup exactly;
controller modes and selected squads are not recreated from defaults. A client
reconnect requests the latest projection rather than replaying local commands.

For analysis/replay, store accepted intent envelopes and audit entries alongside
periodic snapshots. Replaying intents is diagnostic only unless identical
engine version, scenario content, seed/dice inputs, and event resolvers are
available.

## DAI hosting

DAI executes beside the authoritative engine, never in an untrusted client.
After a commit, schedule another bounded DAI step only if the freshly restored
phase/controller requires it. Provide pause, single-step, and safety limits.
Persist after each command so a process restart cannot repeat or skip an action.

## Compatibility

Treat these as breaking unless a migration/adaptor is supplied:

- public export or command/declaration changes;
- stable mechanic/content id changes;
- save-state or pending-procedure changes;
- different timing, target geometry, dice, controller, or hidden-information
  semantics;
- changed audit fields relied upon by analysis tooling.

Additive localized strings, new content ids, and new optional inspection fields
may be compatible, but still require tests and documentation.

## Integration acceptance tests

- create, deploy, act, explore, resolve Savage, and finish a game using only the
  public facade;
- reject an out-of-turn, stale-revision, duplicate, illegal-range, and
  client-supplied-result request without mutation;
- save/restore during deployment, live Activation, Immediate Activation,
  pending Savage choice, and game over;
- reconnect each player without leaking hidden tile content;
- resume Human/DAI/Savage controller setup exactly;
- run two simultaneous requests and commit exactly one ordered result;
- surface multi-target roll records and effect/control badges without
  recalculating them in the client.

## Browser test UI boundary

`engine.html` and the balance lab are development consumers, not package API.
They may expose sandbox commands and full audits. Product integrations should
replace them while keeping the same engine command/inspection boundary.
