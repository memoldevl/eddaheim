const fs = require("fs");
const path = require("path");

const repoRoot = path.resolve(__dirname, "..");
const unityMapsDir = path.join(repoRoot, "apps/EddaheimUnityClient/Assets/Generated/maps");
const manifestPath = path.join(unityMapsDir, "manifest.json");
const targetPath = path.join(repoRoot, "packages/game-data/unity-maps.generated.json");

function main() {
  if (!fs.existsSync(manifestPath)) {
    console.log("No Unity map manifest found. Run Eddaheim > Map > Export Current Scene Map JSON in Unity first.");
    return;
  }

  const manifest = readJson(manifestPath);
  const entries = Array.isArray(manifest.maps) ? manifest.maps : [];
  const output = {
    maps: [],
    zones: [],
    monsters: [],
    warps: [],
    questGivers: [],
    spawns: [],
  };

  for (const entry of entries) {
    if (!entry?.id || !entry?.file) continue;
    const mapExport = readJson(path.join(unityMapsDir, entry.file));
    if (!mapExport.map?.id) throw new Error(`Map export ${entry.file} is missing map.id.`);

    output.maps.push(mapExport.map);
    output.spawns.push(...(mapExport.spawns || []));
    output.zones.push(...(mapExport.zones || []).map(normalizeZone));
    output.monsters.push(...(mapExport.monsters || []).map(normalizeMonster));
    output.warps.push(...(mapExport.warps || []));
    output.questGivers.push(...(mapExport.npcs || []).map(normalizeNpc));
  }

  fs.writeFileSync(targetPath, `${JSON.stringify(output, null, 2)}\n`);
  console.log(`Synced ${output.maps.length} Unity map(s) to ${path.relative(process.cwd(), targetPath)}`);
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function normalizeZone(zone) {
  const { protectedZone, ...rest } = zone;
  return {
    ...rest,
    protected: Boolean(protectedZone),
  };
}

function normalizeMonster(monster) {
  return {
    hp: monster.boss ? 520 : 120,
    atk: monster.boss ? 25 : 14,
    def: monster.boss ? 9 : 4,
    critChance: monster.boss ? 0.09 : 0.06,
    color: monster.faction === "Human" ? "#69a8d8" : monster.faction === "Demon" ? "#d95f70" : "#c69cff",
    ...monster,
  };
}

function normalizeNpc(npc) {
  return {
    ...npc,
    zone: "",
  };
}

main();
