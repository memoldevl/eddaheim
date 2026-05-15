# Unity Client Foundation

The Unity project lives at:

```text
apps/EddaheimUnityClient
```

Use Unity 6.3 LTS (`6000.3.15f1`) for this project. The active client direction is 2D isometric: it connects to the existing Node WebSocket server, renders the authoritative snapshot, and sends lightweight input messages back to the server.

## Run Locally

1. Start the authoritative server from the repo root:

   ```bash
   npm run dev
   ```

2. Open `apps/EddaheimUnityClient` in Unity Hub.
3. In Unity, run `Eddaheim > 2D > Bootstrap Isometric Client`.
4. Reopen it later with `Eddaheim > 2D > Open Isometric Client`.
5. Press Play.
6. Register with username, password, confirm password, and an access code.
7. Login with username/password, then pick an existing character or create a new one.

The Unity client connects to:

```text
ws://localhost:5174/ws
```

## Auth

The Unity 2D client uses username/password login. Access codes are only used during registration, so one code creates one account and does not need to be typed again after that. Codes are not stored in the repository.

Generate local codes:

```bash
npm run generate:access-codes -- 15 > .access-codes.local
```

Run with `EDDAHEIM_ACCESS_CODES` or `EDDAHEIM_ACCESS_CODES_FILE`; the server caps active code quota to 15. When `DATABASE_URL` is set, the server seeds these codes into Postgres `access_codes` and creates persistent `accounts` records on registration.

After login, the client requests the character list for the account. Existing characters can be selected directly. New characters require class, name, gender, and faction.

## Current Unity Scope

- WebSocket connection to the existing server.
- Snapshot DTOs for players, monsters, maps, zones, warps, quest givers, loot bags, and structures.
- Primitive 2D isometric rendering for map tiles, zones, players, monsters, warps, quest givers, loot bags, and structures.
- Isometric camera following the local player.
- WASD movement sent to the server.
- Username/password login, access-code registration, character select, and character creation.
- Click target/interaction selection.
- Server-driven attack, skill, loot, warp, and build messages.
- Debug HUD showing connection, player, target, interaction selection, and controls.
- Editor bootstrap menu to generate the 2D scene at `Assets/Scenes/IsometricClient.unity`.

## 2D Controls

```text
WASD         Move
Click        Select target, warp, loot bag, or quest giver
1            Attack selected target
2            Use skill slot 1 on selected target
E            Interact with selected or nearby warp/loot/NPC
B            Build wall at cursor
T            Build turret at cursor
```

## Next Steps

1. Replace primitive sprites with asset-based 2D/isometric character and marker prefabs.
2. Add interaction panels for quest givers, shops, inventory, equipment, crafting, and party state.
3. Move UI from `OnGUI` to UI Toolkit or uGUI panels.
4. Build the first production 2D map pipeline using Tilemap, prefabs, and addressable assets.
5. Add automated Unity play mode tests once gameplay controllers stabilize.

## Boundary

The Unity client should stay presentation/input focused. Combat rules, drops, quests, party state, inventory, and persistence should remain authoritative on the server so Mac and Windows clients share the same game state.
