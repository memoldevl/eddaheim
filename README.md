# Eddaheim Prototype

## Docker Compose

Create local env and access codes outside git:

```bash
cp .env.example .env
npm run generate:access-codes -- 15 > .access-codes.local
```

Run Postgres and Redis:

```bash
docker compose up -d postgres redis
```

Run the server on the host for faster iteration:

```bash
npm run dev
```

Run everything in Docker when needed:

```bash
docker compose up --build
```

The server listens on:

```text
http://localhost:5174
ws://localhost:5174/ws
```

Postgres is used through `DATABASE_URL` for normalized character rows, character inventory/equipment/quest tables, access codes, and account records. Redis is included as `REDIS_URL` for the upcoming session/rate-limit layer. Local secrets live in `.env` and `.access-codes.local`, both ignored by git. Access codes are consumed only during registration; login uses username/password.

Playable 2.5D MMORPG-lite prototype for the Human vs Demon co-op concept.

## Run

Recommended multiplayer server after starting Postgres/Redis:

```bash
npm run dev
```

Open `http://localhost:5174`.

Experimental 3D isometric client foundation:

```text
http://localhost:5174/three-client.html
```

Open the same URL in another browser window or another computer on the same network using this Mac's LAN IP to see shared player presence, monster damage, loot, and structures.

Alternative direct command:

```bash
node apps/server/server.js
```

## Project Structure

```text
apps/
  client/    Browser client public files, rendering, UI, input
  EddaheimUnityClient/
             Unity 6 LTS client foundation for the long-term 3D/2.5D route
  server/    Authoritative WebSocket game server modules and DB adapters
packages/
  assets/    Placeholder package for future sprites, icons, tilesets, VFX
  game-data/ Shared content and tuning data
  shared/    Shared schemas, constants, and network message validation
scripts/     Local maintenance scripts
docs/        Architecture and design notes
```

This keeps the prototype close to a production layout without adding build tooling yet. See [docs/architecture.md](docs/architecture.md), [docs/long-term-roadmap.md](docs/long-term-roadmap.md), [docs/unity-client.md](docs/unity-client.md), and [docs/unity-map-authoring.md](docs/unity-map-authoring.md).

## Persistence

With `.env` copied from `.env.example`, the server uses PostgreSQL at `localhost:5432`. If `DATABASE_URL` is unset, it falls back to local JSON persistence at `apps/server/data/characters.json`.

The server creates the `characters`, `character_inventory`, `character_equipment`, `character_quests`, and `character_quest_progress` tables automatically. The equivalent schema lives in `apps/server/db/schema.sql`.

## Checks

```bash
npm run check
```

After changing class or monster tuning:

```bash
npm run sync:data
```

After exporting Unity map authoring data:

```bash
npm run sync:unity-maps
```

## Controls

- Left click: move or select target
- `1`: basic attack
- `2`: class skill
- `3`: revive nearby downed ally
- `R`: respawn with penalty when downed
- `4`: build wall
- `5`: build turret
- `B`: shop
- `F`: switch faction, requires Oathbreaker Sigil
- `P`: toggle PvP simulation

## Current Scope

- Standalone browser prototype, no install dependencies
- Dependency-free Node WebSocket room server
- 2.5D isometric map
- Tab-target combat
- Human and Demon factions
- Cross-faction party
- Remote player presence and movement sync
- Shared server-owned monsters, damage, loot bags, and structures
- Server-owned player HP, downed state, revive timer, and respawn penalty
- Server-owned MP, skill costs, attack cooldown, and skill cooldown
- Local JSON persistence by default, PostgreSQL persistence when `DATABASE_URL` is set
- Inventory item stacks persisted per local account
- Crafting recipes for Wall Kit and Turret Kit
- Prototype weapon equipment slot with stat bonus
- Username/password registration and login with access-code gated account creation
- Multi-character account flow with existing character select and new character creation
- Server-owned class skills:
  - Swordsman: Shield Break, melee damage and self-heal
  - Archer: Piercing Shot, long-range single-target damage
  - Mage: Rune Flare, area damage around target
  - Acolyte: Sanctuary, heals the lowest nearby ally
- Four starter classes
- Monster and boss encounter
- Down/revive and respawn penalty
- Loot bag entity
- Wall and turret building caps
- NPC shop
- Experimental Three.js isometric client foundation at `/three-client.html`
- Unity 6 LTS client foundation under `apps/EddaheimUnityClient`

## Next Technical Step

Recommended paths:

- Current prototype: dependency-free WebSocket room with shared combat objects
- Next prototype: armor/accessory slots, item tooltips, and PvP arena rules
- Faster production networking: Colyseus or Socket.IO room server
- Desktop builds from this prototype: Tauri or Electron
- Production game route: Unity/Godot client with authoritative server
- Backend persistence: Nakama + PostgreSQL
