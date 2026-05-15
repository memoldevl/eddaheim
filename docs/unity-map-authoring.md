# Unity Map Authoring

The Unity client now separates authored map content from runtime network state.

## Static Scene Content

Static content stays in the Unity scene and does not disappear after Play stops:

- Ground and decorative level geometry
- Zone preview volumes
- Player spawn markers
- Monster spawn markers
- NPC markers
- Warp markers

Use:

```text
Eddaheim > Bootstrap Client Scene
```

This creates and saves:

```text
Assets/Scenes/EddaheimClient.unity
```

The scene includes:

```text
StaticMap_MidgardFront
```

Objects under this root are safe to edit in Unity.

## Runtime Content

Runtime content is still server-authoritative and appears only while playing:

- Players
- Live monsters and HP
- Loot bags
- Player-built walls/turrets
- Quest/combat/inventory state

Those objects should not be saved into the scene.

## Markers

Available marker components:

- `MapAuthoring`
- `ZoneMarker`
- `SpawnPointMarker`
- `MonsterSpawnMarker`
- `NpcMarker`
- `WarpMarker`

Add these to scene objects when placing gameplay points. Unity uses X/Z as server X/Y.

## Export

Use:

```text
Eddaheim > Map > Export Current Scene Map JSON
```

This writes one file per map:

```text
Assets/Generated/maps/<mapId>.json
Assets/Generated/maps/manifest.json
```

Then sync it into the Node data source:

```bash
npm run sync:unity-maps
```

This writes:

```text
packages/game-data/unity-maps.generated.json
apps/client/public/data/game-data.js
```

Restart the server after syncing:

```bash
npm run dev
```

Generated Unity maps override only the exported `mapId`. Maps that are not exported still use the existing fallback data in `packages/game-data/index.js`.

## Multiple Maps

Use one Unity scene per map:

```text
Assets/Scenes/Maps/MidgardFront.unity
Assets/Scenes/Maps/RiftCrossing.unity
Assets/Scenes/Maps/RiftDepths.unity
```

Each scene needs one `MapAuthoring` root plus marker components. Export each scene once; the manifest will collect all exported maps.

## Editing Rule

Edit static map visuals and markers in Unity. Keep combat rules, loot tables, quest state, inventory, and persistence on the server.
