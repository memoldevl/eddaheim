using System.Collections.Generic;
using Eddaheim.Networking;
using Eddaheim.World;
using UnityEngine;

namespace Eddaheim.Isometric2D
{
    public sealed class IsometricWorldPresenter2D : MonoBehaviour
    {
        [SerializeField] private EddaheimSocketClient socketClient;
        [SerializeField] private Transform mapRoot;
        [SerializeField] private Transform entityRoot;
        [SerializeField] private Transform markerRoot;

        private readonly Dictionary<string, GameObject> entityObjects = new();
        private readonly Dictionary<string, GameObject> markerObjects = new();
        private readonly List<GameObject> mapObjects = new();
        private Sprite diamondSprite;
        private Sprite unitSprite;
        private Sprite circleSprite;
        private Sprite squareSprite;
        private string activeMapId;

        public EntityState LocalPlayer { get; private set; }
        public MapState CurrentMap { get; private set; }

        public void Configure(EddaheimSocketClient client)
        {
            socketClient = client;
        }

        private void Awake()
        {
            EnsureRoots();
            EnsureSprites();
        }

        private void Reset()
        {
            socketClient = FindFirstObjectByType<EddaheimSocketClient>();
        }

        private void OnEnable()
        {
            if (socketClient) socketClient.SnapshotReceived += RenderSnapshot;
        }

        private void OnDisable()
        {
            if (socketClient) socketClient.SnapshotReceived -= RenderSnapshot;
        }

        private void RenderSnapshot(GameSnapshot snapshot)
        {
            if (snapshot?.World == null) return;

            LocalPlayer = ResolveLocalPlayer(snapshot);
            CurrentMap = ResolveMap(snapshot, LocalPlayer?.MapId);
            if (CurrentMap != null && activeMapId != CurrentMap.Id)
            {
                BuildMap(CurrentMap);
            }

            var visibleIds = new HashSet<string>();
            foreach (var player in snapshot.Players)
            {
                if (player == null || string.IsNullOrWhiteSpace(player.Id)) continue;
                visibleIds.Add(player.Id);
                UpsertEntity(player, true);
            }

            foreach (var monster in snapshot.World.Monsters)
            {
                if (monster == null || monster.Dead || string.IsNullOrWhiteSpace(monster.Id)) continue;
                if (!string.IsNullOrWhiteSpace(LocalPlayer?.MapId) && monster.MapId != LocalPlayer.MapId) continue;
                visibleIds.Add(monster.Id);
                UpsertEntity(monster, false);
            }

            RemoveMissingEntities(visibleIds);
            RenderMarkers(snapshot.World);
        }

        private void BuildMap(MapState map)
        {
            foreach (var mapObject in mapObjects) Destroy(mapObject);
            mapObjects.Clear();
            activeMapId = map.Id;

            var width = Mathf.Clamp(Mathf.RoundToInt(map.Width), 1, 48);
            var height = Mathf.Clamp(Mathf.RoundToInt(map.Height), 1, 48);

            for (var y = 0; y < height; y++)
            {
                for (var x = 0; x < width; x++)
                {
                    var tile = new GameObject($"Tile_{x}_{y}");
                    tile.transform.SetParent(mapRoot);
                    tile.transform.position = IsometricProjection2D.ToScene(x + 0.5f, y + 0.5f);
                    var renderer = tile.AddComponent<SpriteRenderer>();
                    renderer.sprite = diamondSprite;
                    renderer.color = ((x + y) % 2 == 0)
                        ? new Color(0.22f, 0.36f, 0.28f, 1f)
                        : new Color(0.18f, 0.31f, 0.25f, 1f);
                    renderer.sortingOrder = IsometricProjection2D.SortingOrder(y, -1000f);
                    mapObjects.Add(tile);
                }
            }

            BuildZoneOverlays(CurrentMap);
        }

        private void BuildZoneOverlays(MapState map)
        {
            if (map == null || socketClient?.LatestSnapshot?.World?.Zones == null) return;

            foreach (var zone in socketClient.LatestSnapshot.World.Zones)
            {
                if (zone?.Bounds == null || zone.MapId != map.Id) continue;

                var centerX = (zone.Bounds.XMin + zone.Bounds.XMax) * 0.5f;
                var centerY = (zone.Bounds.YMin + zone.Bounds.YMax) * 0.5f;
                var width = Mathf.Max(0.5f, zone.Bounds.XMax - zone.Bounds.XMin);
                var height = Mathf.Max(0.5f, zone.Bounds.YMax - zone.Bounds.YMin);

                var overlay = new GameObject($"Zone_{zone.Id}");
                overlay.transform.SetParent(mapRoot);
                overlay.transform.position = IsometricProjection2D.ToScene(centerX, centerY, 0.02f);
                overlay.transform.localScale = new Vector3(width + height, Mathf.Max(width, height), 1f);

                var renderer = overlay.AddComponent<SpriteRenderer>();
                renderer.sprite = diamondSprite;
                renderer.color = WithAlpha(ParseColor(zone.Color, ZoneFallbackColor(zone)), 0.18f);
                renderer.sortingOrder = IsometricProjection2D.SortingOrder(zone.Bounds.YMax, -900f);
                mapObjects.Add(overlay);

                var label = CreateLabel($"ZoneLabel_{zone.Id}", zone.Name, overlay.transform.position + new Vector3(0f, 0.28f, 0f), mapRoot, 0.075f, renderer.sortingOrder + 1);
                if (label) mapObjects.Add(label);
            }
        }

        private void RenderMarkers(WorldState world)
        {
            if (CurrentMap == null) return;

            var visibleMarkerIds = new HashSet<string>();

            foreach (var warp in world.Warps)
            {
                if (warp == null || warp.FromMapId != CurrentMap.Id) continue;
                var id = $"warp:{warp.Id}";
                visibleMarkerIds.Add(id);
                UpsertMarker(id, warp.Id, string.IsNullOrWhiteSpace(warp.Name) ? "Warp" : warp.Name, IsometricInteractableKind.Warp, warp.X, warp.Y, new Color(0.38f, 0.72f, 1f), circleSprite);
            }

            foreach (var questGiver in world.QuestGivers)
            {
                if (questGiver == null || questGiver.MapId != CurrentMap.Id) continue;
                var id = $"quest:{questGiver.Id}";
                visibleMarkerIds.Add(id);
                UpsertMarker(id, questGiver.Id, questGiver.Name, IsometricInteractableKind.QuestGiver, questGiver.X, questGiver.Y, new Color(1f, 0.82f, 0.32f), unitSprite);
            }

            foreach (var lootBag in world.LootBags)
            {
                if (lootBag == null || lootBag.MapId != CurrentMap.Id) continue;
                var id = $"loot:{lootBag.Id}";
                visibleMarkerIds.Add(id);
                UpsertMarker(id, lootBag.Id, LootLabel(lootBag), IsometricInteractableKind.LootBag, lootBag.X, lootBag.Y, new Color(0.88f, 0.68f, 0.28f), squareSprite);
            }

            foreach (var structure in world.Structures)
            {
                if (structure == null || structure.MapId != CurrentMap.Id) continue;
                var id = $"structure:{structure.Id}";
                visibleMarkerIds.Add(id);
                var color = structure.Type == "Turret" ? new Color(0.9f, 0.52f, 0.32f) : new Color(0.55f, 0.62f, 0.68f);
                UpsertMarker(id, structure.Id, $"{structure.Type} {structure.Hp:0}/{structure.MaxHp:0}", IsometricInteractableKind.Structure, structure.X, structure.Y, color, squareSprite);
            }

            RemoveMissingMarkers(visibleMarkerIds);
        }

        private void UpsertMarker(string key, string id, string displayName, IsometricInteractableKind kind, float x, float y, Color color, Sprite sprite)
        {
            if (!markerObjects.TryGetValue(key, out var marker))
            {
                marker = CreateMarker(key, sprite);
                markerObjects.Add(key, marker);
            }

            marker.transform.position = IsometricProjection2D.ToScene(x, y, 0.2f);
            marker.transform.localScale = kind == IsometricInteractableKind.Warp ? Vector3.one * 0.78f : Vector3.one * 0.62f;

            var renderer = marker.GetComponent<SpriteRenderer>();
            if (renderer)
            {
                renderer.color = color;
                renderer.sortingOrder = IsometricProjection2D.SortingOrder(y, 80f);
            }

            var view = marker.GetComponent<IsometricInteractable2D>();
            if (view) view.Bind(id, displayName, kind);

            var label = marker.GetComponentInChildren<TextMesh>();
            if (label)
            {
                label.text = displayName;
                label.GetComponent<MeshRenderer>().sortingOrder = IsometricProjection2D.SortingOrder(y, 150f);
            }
        }

        private GameObject CreateMarker(string name, Sprite sprite)
        {
            var marker = new GameObject(name);
            marker.transform.SetParent(markerRoot);

            var renderer = marker.AddComponent<SpriteRenderer>();
            renderer.sprite = sprite;

            var collider = marker.AddComponent<CircleCollider2D>();
            collider.radius = 0.45f;

            marker.AddComponent<IsometricInteractable2D>();

            var labelObject = new GameObject("Label");
            labelObject.transform.SetParent(marker.transform);
            labelObject.transform.localPosition = new Vector3(0f, 0.62f, 0f);
            var label = labelObject.AddComponent<TextMesh>();
            label.anchor = TextAnchor.MiddleCenter;
            label.alignment = TextAlignment.Center;
            label.characterSize = 0.065f;
            label.fontSize = 28;
            label.color = Color.white;

            return marker;
        }

        private void RemoveMissingMarkers(HashSet<string> visibleMarkerIds)
        {
            var toRemove = new List<string>();
            foreach (var id in markerObjects.Keys)
            {
                if (!visibleMarkerIds.Contains(id)) toRemove.Add(id);
            }

            foreach (var id in toRemove)
            {
                Destroy(markerObjects[id]);
                markerObjects.Remove(id);
            }
        }

        private void UpsertEntity(EntityState entity, bool isPlayer)
        {
            if (!entityObjects.TryGetValue(entity.Id, out var entityObject))
            {
                entityObject = CreateEntity(entity, isPlayer);
                entityObjects.Add(entity.Id, entityObject);
            }

            var target = IsometricProjection2D.ToScene(entity.X, entity.Y, 0.32f);
            entityObject.transform.position = Vector3.Lerp(entityObject.transform.position, target, 0.35f);

            var renderer = entityObject.GetComponent<SpriteRenderer>();
            if (renderer)
            {
                renderer.color = EntityColor(entity, isPlayer);
                renderer.sortingOrder = IsometricProjection2D.SortingOrder(entity.Y, 100f);
            }

            var view = entityObject.GetComponent<EntityView>();
            if (view) view.Bind(entity, isPlayer, LocalPlayer != null && entity.Id == LocalPlayer.Id);

            var label = entityObject.GetComponentInChildren<TextMesh>();
            if (label)
            {
                label.text = LabelText(entity, isPlayer);
                label.GetComponent<MeshRenderer>().sortingOrder = IsometricProjection2D.SortingOrder(entity.Y, 160f);
            }
        }

        private GameObject CreateEntity(EntityState entity, bool isPlayer)
        {
            var entityObject = new GameObject($"{(isPlayer ? "Player" : "Monster")}_{entity.Name}");
            entityObject.transform.SetParent(entityRoot);
            entityObject.transform.position = IsometricProjection2D.ToScene(entity.X, entity.Y, 0.32f);

            var renderer = entityObject.AddComponent<SpriteRenderer>();
            renderer.sprite = unitSprite;
            renderer.color = EntityColor(entity, isPlayer);
            renderer.sortingOrder = IsometricProjection2D.SortingOrder(entity.Y, 100f);

            var collider = entityObject.AddComponent<BoxCollider2D>();
            collider.size = new Vector2(0.58f, 0.78f);
            collider.offset = new Vector2(0f, 0.2f);

            entityObject.AddComponent<EntityView>().Bind(entity, isPlayer, LocalPlayer != null && entity.Id == LocalPlayer.Id);

            var labelObject = new GameObject("Label");
            labelObject.transform.SetParent(entityObject.transform);
            labelObject.transform.localPosition = new Vector3(0f, 0.92f, 0f);
            var label = labelObject.AddComponent<TextMesh>();
            label.anchor = TextAnchor.MiddleCenter;
            label.alignment = TextAlignment.Center;
            label.characterSize = 0.08f;
            label.fontSize = 32;
            label.color = Color.white;
            label.text = LabelText(entity, isPlayer);

            return entityObject;
        }

        private void RemoveMissingEntities(HashSet<string> visibleIds)
        {
            var toRemove = new List<string>();
            foreach (var id in entityObjects.Keys)
            {
                if (!visibleIds.Contains(id)) toRemove.Add(id);
            }

            foreach (var id in toRemove)
            {
                Destroy(entityObjects[id]);
                entityObjects.Remove(id);
            }
        }

        private EntityState ResolveLocalPlayer(GameSnapshot snapshot)
        {
            if (!string.IsNullOrWhiteSpace(socketClient.PlayerId))
            {
                var byId = snapshot.Players.Find(player => player.Id == socketClient.PlayerId);
                if (byId != null) return byId;
            }

            return snapshot.Players.Count > 0 ? snapshot.Players[0] : null;
        }

        private static MapState ResolveMap(GameSnapshot snapshot, string mapId)
        {
            if (!string.IsNullOrWhiteSpace(mapId))
            {
                var match = snapshot.World.Maps.Find(map => map.Id == mapId);
                if (match != null) return match;
            }

            return snapshot.World.Maps.Count > 0 ? snapshot.World.Maps[0] : null;
        }

        private void EnsureRoots()
        {
            if (!mapRoot)
            {
                mapRoot = new GameObject("IsoMap").transform;
                mapRoot.SetParent(transform);
            }

            if (!entityRoot)
            {
                entityRoot = new GameObject("IsoEntities").transform;
                entityRoot.SetParent(transform);
            }

            if (!markerRoot)
            {
                markerRoot = new GameObject("IsoMarkers").transform;
                markerRoot.SetParent(transform);
            }
        }

        private void EnsureSprites()
        {
            diamondSprite ??= CreateDiamondSprite();
            unitSprite ??= CreateUnitSprite();
            circleSprite ??= CreateCircleSprite();
            squareSprite ??= CreateSquareSprite();
        }

        private static Sprite CreateDiamondSprite()
        {
            var texture = new Texture2D(64, 32, TextureFormat.RGBA32, false);
            texture.filterMode = FilterMode.Point;
            for (var y = 0; y < texture.height; y++)
            {
                for (var x = 0; x < texture.width; x++)
                {
                    var dx = Mathf.Abs(x - 31.5f) / 31.5f;
                    var dy = Mathf.Abs(y - 15.5f) / 15.5f;
                    texture.SetPixel(x, y, dx + dy <= 1f ? Color.white : Color.clear);
                }
            }
            texture.Apply();
            return Sprite.Create(texture, new Rect(0, 0, texture.width, texture.height), new Vector2(0.5f, 0.5f), 64f);
        }

        private static Sprite CreateUnitSprite()
        {
            var texture = new Texture2D(48, 64, TextureFormat.RGBA32, false);
            texture.filterMode = FilterMode.Point;
            for (var y = 0; y < texture.height; y++)
            {
                for (var x = 0; x < texture.width; x++)
                {
                    var dx = (x - 23.5f) / 18f;
                    var dy = (y - 27f) / 27f;
                    texture.SetPixel(x, y, dx * dx + dy * dy <= 1f ? Color.white : Color.clear);
                }
            }
            texture.Apply();
            return Sprite.Create(texture, new Rect(0, 0, texture.width, texture.height), new Vector2(0.5f, 0.12f), 64f);
        }

        private static Sprite CreateCircleSprite()
        {
            var texture = new Texture2D(48, 48, TextureFormat.RGBA32, false);
            texture.filterMode = FilterMode.Point;
            for (var y = 0; y < texture.height; y++)
            {
                for (var x = 0; x < texture.width; x++)
                {
                    var dx = (x - 23.5f) / 23f;
                    var dy = (y - 23.5f) / 23f;
                    texture.SetPixel(x, y, dx * dx + dy * dy <= 1f ? Color.white : Color.clear);
                }
            }
            texture.Apply();
            return Sprite.Create(texture, new Rect(0, 0, texture.width, texture.height), new Vector2(0.5f, 0.5f), 64f);
        }

        private static Sprite CreateSquareSprite()
        {
            var texture = new Texture2D(48, 48, TextureFormat.RGBA32, false);
            texture.filterMode = FilterMode.Point;
            for (var y = 0; y < texture.height; y++)
            {
                for (var x = 0; x < texture.width; x++)
                {
                    var border = x < 3 || y < 3 || x >= texture.width - 3 || y >= texture.height - 3;
                    texture.SetPixel(x, y, border || (x > 10 && x < 37 && y > 10 && y < 37) ? Color.white : Color.clear);
                }
            }
            texture.Apply();
            return Sprite.Create(texture, new Rect(0, 0, texture.width, texture.height), new Vector2(0.5f, 0.5f), 64f);
        }

        private static GameObject CreateLabel(string name, string text, Vector3 position, Transform parent, float size, int sortingOrder)
        {
            if (string.IsNullOrWhiteSpace(text)) return null;

            var labelObject = new GameObject(name);
            labelObject.transform.SetParent(parent);
            labelObject.transform.position = position;
            var label = labelObject.AddComponent<TextMesh>();
            label.anchor = TextAnchor.MiddleCenter;
            label.alignment = TextAlignment.Center;
            label.characterSize = size;
            label.fontSize = 28;
            label.color = new Color(0.86f, 0.92f, 0.95f, 0.92f);
            label.text = text;
            label.GetComponent<MeshRenderer>().sortingOrder = sortingOrder;
            return labelObject;
        }

        private static Color EntityColor(EntityState entity, bool isPlayer)
        {
            if (entity.Boss) return new Color(0.88f, 0.72f, 0.31f);
            if (entity.Faction == "Demon") return new Color(0.86f, 0.36f, 0.43f);
            if (entity.Faction == "Human") return isPlayer ? new Color(0.56f, 0.78f, 1f) : new Color(0.40f, 0.66f, 0.85f);
            return new Color(0.78f, 0.61f, 1f);
        }

        private static string LabelText(EntityState entity, bool isPlayer)
        {
            return isPlayer ? $"{entity.Name}\n{entity.Job} Lv.{entity.Level}" : entity.Name;
        }

        private static Color ParseColor(string hex, Color fallback)
        {
            return ColorUtility.TryParseHtmlString(hex, out var color) ? color : fallback;
        }

        private static Color WithAlpha(Color color, float alpha)
        {
            color.a = alpha;
            return color;
        }

        private static Color ZoneFallbackColor(ZoneState zone)
        {
            if (zone.Pvp) return new Color(0.88f, 0.72f, 0.31f);
            if (zone.Protected) return new Color(0.48f, 0.88f, 0.56f);
            return new Color(0.45f, 0.52f, 0.58f);
        }

        private static string LootLabel(LootBagState lootBag)
        {
            if (lootBag.Items is { Count: > 0 }) return $"Loot x{lootBag.Items.Count}";
            return lootBag.Gold > 0 ? $"Gold {lootBag.Gold}" : "Loot";
        }
    }
}
