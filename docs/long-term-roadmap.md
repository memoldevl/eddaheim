# Eddaheim Long-Term Roadmap

Goal: move from the current playable 2.5D web prototype toward a Ragnarok Origin-inspired online co-op MMORPG-lite.

## Target Direction

The long-term production path is:

```text
Authoritative Node/PostgreSQL server
+ Three.js 3D isometric client
+ Tauri desktop app for macOS and Windows
+ Blender/GLB asset pipeline
```

This keeps the server, combat, quest, inventory, shop, party, and persistence work usable while the client evolves from Canvas 2D into a 3D isometric presentation.

## Phase 1: Production Foundation

Status: started.

Scope:

- Production-style project structure
- Shared schema and network message validation
- PostgreSQL persistence through `DATABASE_URL`
- JSON fallback for local development
- Server-authoritative combat, loot, inventory, quest, shop, party, and movement state

Current structure already supports:

```text
apps/client/public
apps/server
packages/game-data
packages/shared
packages/assets
```

Next work in this phase:

- Add real account/login flow
- Add character select and multiple character slots
- Split server combat modules once mechanics stabilize
- Add database migrations instead of schema auto-create only
- Add environment templates for local/prod config

## Phase 2: 3D Client Foundation

Goal: replace Canvas shape rendering with a Three.js isometric world while still using the current server.

Scope:

- Add Three.js client entrypoint
- Create isometric camera
- Render ground/map as 3D planes or low-poly tiles
- Render player and monsters as placeholder 3D capsules
- Sync unit position from server snapshots
- Keep tab-target combat and click-to-move behavior
- Keep existing UI as HTML overlay initially

Important constraint:

Do this incrementally. The first 3D client does not need production assets. It only needs to prove that server state can drive a 3D scene.

## Phase 3: Asset Pipeline

Goal: move toward Ragnarok Origin-style presentation with real 3D models and animations.

Recommended tools:

- Blender for model editing, previews, and export
- `.glb` / `.gltf` as runtime model format
- Mixamo for early humanoid animation prototypes
- Texture atlases for icons and UI assets
- `packages/assets` for manifests and asset metadata

Asset types:

- Player class base models
- Monster models
- Weapon models
- Map props
- Skill VFX
- Item icons
- UI art

Initial pipeline:

```text
Blender/Mixamo/source asset
-> export .glb
-> place in packages/assets
-> register in asset manifest
-> load in Three.js client
```

## Phase 4: Real MMORPG Systems

Goal: turn the prototype systems into production-grade RPG loops.

Core systems:

- Account and session auth
- Character slots
- Job progression
- Skill tree
- Equipment refine/enchant/card systems
- Drop tables
- Dungeon and boss instances
- Party quest sharing
- Chat
- Guilds later, not early

Recommended order:

1. Account and character select
2. Drop table and equipment progression
3. Skill tree and job progression
4. Dungeon instance prototype
5. Chat and party polish
6. Guild systems only after the party loop is strong

## Phase 5: Content Production

Goal: produce a small but complete game slice instead of a wide unfinished MMO.

Recommended vertical slice:

- 1 town hub
- 3-5 field maps
- 1-2 dungeons
- 4 classes
- 20-30 monsters
- 5 bosses
- 50-100 items/equipment
- Quest chain for levels 1-30

Do not scale content until the pipeline is fast. Content volume becomes expensive without good data tools and asset conventions.

## Phase 6: Desktop Release

Goal: ship the web client as a real macOS/Windows app.

Recommended wrapper:

- Tauri first
- Electron only if Tauri blocks required features

Scope:

- macOS build
- Windows build
- App settings
- Graphics/performance settings
- Launcher/update plan
- Local logs/crash reports

The web build should remain playable in browser. Tauri is the desktop packaging layer, not a replacement for the client architecture.

## Phase 7: Online Operations

Goal: make the game deployable and maintainable.

Needed before real external testing:

- Hosted backend
- Managed PostgreSQL
- Backups
- Server logs
- Metrics
- Error reporting
- Basic anti-cheat/exploit checks
- Load testing
- Admin tools for accounts/items/characters

Do not delay all operations work until launch. Add observability once more than a few people test the server.

## Engine Decision

Recommended path now:

```text
Three.js first
```

Reason:

- Reuses current web/server work
- Keeps browser and Tauri paths open
- Avoids rewriting gameplay systems immediately
- Good enough to prove 3D isometric presentation

Reconsider Unity/Godot later if:

- Animation complexity becomes the main blocker
- 3D tooling requirements exceed what Three.js can handle efficiently
- Mobile becomes a hard requirement
- The team grows and can afford a full client rewrite

## Risk Notes

- A Ragnarok Origin-like visual target is a large art and animation problem, not only a code problem.
- Full MMO scope is too large for one developer unless the first release is deliberately small.
- The safest production route is a polished MMO-lite vertical slice, not a full world.
- Gameplay/backend should stay server-authoritative to protect progression and economy.
