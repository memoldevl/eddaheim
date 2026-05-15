using System;
using System.Collections.Generic;
using System.IO;
using Eddaheim.Authoring;
using UnityEditor;
using UnityEngine;

namespace Eddaheim.EditorTools
{
    public static class MapAuthoringExporter
    {
        private const string ExportDirectory = "Assets/Generated/maps";
        private const string ManifestPath = "Assets/Generated/maps/manifest.json";

        [MenuItem("Eddaheim/Map/Export Current Scene Map JSON")]
        public static void ExportCurrentScene()
        {
            var map = UnityEngine.Object.FindFirstObjectByType<MapAuthoring>();
            if (!map)
            {
                Debug.LogError("No MapAuthoring found in the current scene.");
                return;
            }

            var export = new MapExport
            {
                map = new MapRecord
                {
                    id = map.MapId,
                    name = map.DisplayName,
                    width = map.Size.x,
                    height = map.Size.y,
                    spawn = new PositionRecord { x = map.DefaultSpawn.x, y = map.DefaultSpawn.y }
                },
                zones = new List<ZoneRecord>(),
                spawns = new List<SpawnRecord>(),
                monsters = new List<MonsterRecord>(),
                warps = new List<WarpRecord>(),
                npcs = new List<NpcRecord>()
            };

            foreach (var zone in UnityEngine.Object.FindObjectsByType<ZoneMarker>(FindObjectsSortMode.None))
            {
                var center = ToServerPosition(zone.transform.position);
                var size = zone.Size;
                export.zones.Add(new ZoneRecord
                {
                    id = zone.ZoneId,
                    mapId = map.MapId,
                    name = zone.DisplayName,
                    color = $"#{ColorUtility.ToHtmlStringRGB(zone.Color)}",
                    pvp = zone.Pvp,
                    monsterAggro = zone.MonsterAggro,
                    protectedZone = zone.ProtectedZone,
                    bounds = new BoundsRecord
                    {
                        xMin = center.x - size.x * 0.5f,
                        xMax = center.x + size.x * 0.5f,
                        yMin = center.y - size.y * 0.5f,
                        yMax = center.y + size.y * 0.5f
                    }
                });
            }

            foreach (var spawn in UnityEngine.Object.FindObjectsByType<SpawnPointMarker>(FindObjectsSortMode.None))
            {
                var position = ToServerPosition(spawn.transform.position);
                export.spawns.Add(new SpawnRecord
                {
                    id = spawn.SpawnId,
                    mapId = map.MapId,
                    faction = spawn.Faction.ToString(),
                    x = position.x,
                    y = position.y
                });
            }

            foreach (var monster in UnityEngine.Object.FindObjectsByType<MonsterSpawnMarker>(FindObjectsSortMode.None))
            {
                var position = ToServerPosition(monster.transform.position);
                export.monsters.Add(new MonsterRecord
                {
                    name = monster.MonsterName,
                    mapId = map.MapId,
                    faction = monster.Faction.ToString(),
                    element = monster.Element,
                    x = position.x,
                    y = position.y,
                    aggroMode = monster.AggroMode == MonsterAggroAuthoring.Retaliate ? "retaliate" : "aggressive",
                    aggroRadius = monster.AggroRadius,
                    leashRadius = monster.LeashRadius,
                    boss = monster.Boss
                });
            }

            foreach (var warp in UnityEngine.Object.FindObjectsByType<WarpMarker>(FindObjectsSortMode.None))
            {
                var position = ToServerPosition(warp.transform.position);
                export.warps.Add(new WarpRecord
                {
                    id = warp.WarpId,
                    name = warp.DisplayName,
                    fromMapId = map.MapId,
                    x = position.x,
                    y = position.y,
                    toMapId = warp.TargetMapId,
                    toX = warp.TargetPosition.x,
                    toY = warp.TargetPosition.y
                });
            }

            foreach (var npc in UnityEngine.Object.FindObjectsByType<NpcMarker>(FindObjectsSortMode.None))
            {
                var position = ToServerPosition(npc.transform.position);
                export.npcs.Add(new NpcRecord
                {
                    id = npc.NpcId,
                    mapId = map.MapId,
                    name = npc.DisplayName,
                    role = npc.Role,
                    dialogue = npc.Dialogue,
                    x = position.x,
                    y = position.y,
                    quests = SplitList(npc.QuestIds)
                });
            }

            Directory.CreateDirectory(ExportDirectory);
            var mapPath = $"{ExportDirectory}/{map.MapId}.json";
            File.WriteAllText(mapPath, JsonUtility.ToJson(export, true));
            WriteManifest(map.MapId, mapPath);
            AssetDatabase.Refresh();
            Debug.Log($"Exported map authoring JSON to {mapPath} and updated {ManifestPath}.");
        }

        private static Vector2 ToServerPosition(Vector3 position)
        {
            return new Vector2(position.x, position.z);
        }

        private static List<string> SplitList(string value)
        {
            var result = new List<string>();
            foreach (var item in value.Split(','))
            {
                var trimmed = item.Trim();
                if (!string.IsNullOrWhiteSpace(trimmed)) result.Add(trimmed);
            }
            return result;
        }

        private static void WriteManifest(string mapId, string mapPath)
        {
            var manifest = File.Exists(ManifestPath)
                ? JsonUtility.FromJson<MapManifest>(File.ReadAllText(ManifestPath))
                : new MapManifest { maps = new List<MapManifestEntry>() };

            manifest.maps ??= new List<MapManifestEntry>();
            var relativePath = mapPath.Replace("Assets/Generated/maps/", "");
            var entry = manifest.maps.Find(item => item.id == mapId);
            if (entry == null)
            {
                manifest.maps.Add(new MapManifestEntry { id = mapId, file = relativePath });
            }
            else
            {
                entry.file = relativePath;
            }

            File.WriteAllText(ManifestPath, JsonUtility.ToJson(manifest, true));
        }

        [Serializable]
        private sealed class MapExport
        {
            public MapRecord map;
            public List<ZoneRecord> zones;
            public List<SpawnRecord> spawns;
            public List<MonsterRecord> monsters;
            public List<WarpRecord> warps;
            public List<NpcRecord> npcs;
        }

        [Serializable]
        private sealed class MapManifest
        {
            public List<MapManifestEntry> maps;
        }

        [Serializable]
        private sealed class MapManifestEntry
        {
            public string id;
            public string file;
        }

        [Serializable]
        private sealed class MapRecord
        {
            public string id;
            public string name;
            public float width;
            public float height;
            public PositionRecord spawn;
        }

        [Serializable]
        private sealed class PositionRecord
        {
            public float x;
            public float y;
        }

        [Serializable]
        private sealed class BoundsRecord
        {
            public float xMin;
            public float xMax;
            public float yMin;
            public float yMax;
        }

        [Serializable]
        private sealed class ZoneRecord
        {
            public string id;
            public string mapId;
            public string name;
            public BoundsRecord bounds;
            public string color;
            public bool pvp;
            public bool monsterAggro;
            public bool protectedZone;
        }

        [Serializable]
        private sealed class SpawnRecord
        {
            public string id;
            public string mapId;
            public string faction;
            public float x;
            public float y;
        }

        [Serializable]
        private sealed class MonsterRecord
        {
            public string name;
            public string mapId;
            public string faction;
            public string element;
            public float x;
            public float y;
            public string aggroMode;
            public float aggroRadius;
            public float leashRadius;
            public bool boss;
        }

        [Serializable]
        private sealed class WarpRecord
        {
            public string id;
            public string name;
            public string fromMapId;
            public float x;
            public float y;
            public string toMapId;
            public float toX;
            public float toY;
        }

        [Serializable]
        private sealed class NpcRecord
        {
            public string id;
            public string mapId;
            public string name;
            public string role;
            public string dialogue;
            public float x;
            public float y;
            public List<string> quests;
        }
    }
}
