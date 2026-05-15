# Eddaheim Architecture

## Current Shape

```text
apps/
  client/
    public/
      index.html
      three-client.html
      styles.css
      three-styles.css
      main.js
      three-main.js
      data/
        game-data.js
  server/
    db/
      schema.sql
    stores/
      json-character-store.js
      postgres-character-store.js
    server.js
    net.js
    world.js
    combat.js
    inventory.js
    store.js
    utils.js
docs/
  architecture.md
packages/
  assets/
  game-data/
    index.js
  shared/
    index.js
scripts/
  sync-data.js
package.json
README.md
```

## Boundaries

- `apps/client/public`: browser client, UI, rendering, input, and visual feedback.
  - `index.html` and `main.js`: current Canvas 2.5D playable prototype.
  - `three-client.html` and `three-main.js`: experimental Three.js isometric client foundation connected to the same server snapshots.
- `apps/server`: authoritative realtime room server.
  - `server.js`: process entrypoint and composition.
  - `net.js`: static HTTP server and WebSocket framing.
  - `world.js`: world/client construction and snapshot serialization.
  - `combat.js`: gameplay rules, combat, death/revive, loot, structures, and world ticks.
  - `inventory.js`: inventory normalization and item stack helpers.
  - `store.js`: persistence adapter factory.
  - `stores/json-character-store.js`: local development JSON persistence.
  - `stores/postgres-character-store.js`: PostgreSQL persistence through `pg`.
  - `db/schema.sql`: current PostgreSQL schema.
- `packages/game-data`: shared content and tuning data.
- `packages/shared`: runtime schemas, constants, and network message validation shared by server-side code.
- `packages/assets`: future home for sprites, icons, tilesets, VFX, and generated asset metadata.
- `apps/client/public/data/game-data.js`: generated browser copy of shared game data.
- `docs`: design and architecture notes.

## Production Direction

Keep server authority for anything that affects progression or fairness:

- HP, MP, cooldowns
- damage/healing
- monster AI
- loot drops
- inventory/currency
- building placement and limits
- faction/PvP rules
- persisted character state

Client can own presentation:

- camera
- animation
- VFX/SFX
- local input preview
- UI state

## Shared Schema

The first shared contract lives in `packages/shared/index.js`.

It currently validates:

- client WebSocket message types and payload shape
- high-level game data shape for classes, items, maps, monsters, quests, recipes, shops, warps, and zones

The server validates game data on boot and validates each incoming client message before passing it to gameplay rules.

## Data Flow

Edit balance data in `packages/game-data/index.js`, then run:

```bash
npm run sync:data
```

The server imports `packages/game-data` directly. The web client loads the generated `apps/client/public/data/game-data.js` before `main.js`.

## Persistence

The default local development store is JSON:

```text
apps/server/data/characters.json
```

For PostgreSQL, set `DATABASE_URL`:

```bash
DATABASE_URL="postgres://user:password@localhost:5432/eddaheim" npm run dev
```

The server auto-creates the current `characters` table, equivalent to `apps/server/db/schema.sql`.

Persisted now:

- account id
- name
- faction
- job
- level
- exp
- gold
- potions
- faction item count
- inventory item stacks
- equipped item slots
- quest progress

## Next Split

Once mechanics stabilize, split `combat.js` by responsibility:

```text
apps/server/combat/
  attacks.js
  skills.js
  death.js
  loot.js
  structures.js
  ai.js
```

Avoid splitting deeper until each file has stable ownership; mechanics are still changing quickly.

## Long-Term Roadmap

The Ragnarok Origin-inspired production direction is documented in [long-term-roadmap.md](long-term-roadmap.md).
