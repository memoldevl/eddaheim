using System.Collections.Generic;
using Eddaheim.Authoring;
using Eddaheim.Networking;
using UnityEngine;

namespace Eddaheim.World
{
    public sealed class EddaheimWorldPresenter : MonoBehaviour
    {
        [SerializeField] private EddaheimSocketClient socketClient;
        [SerializeField] private Transform entityRoot;
        [SerializeField] private Transform mapRoot;

        private readonly Dictionary<string, GameObject> entityObjects = new();
        private readonly List<GameObject> mapObjects = new();
        private string activeMapId;

        public EntityState LocalPlayer { get; private set; }
        public MapState CurrentMap { get; private set; }

        public void Configure(EddaheimSocketClient client)
        {
            socketClient = client;
        }

        private void Reset()
        {
            socketClient = FindFirstObjectByType<EddaheimSocketClient>();
        }

        private void Awake()
        {
            if (!entityRoot)
            {
                entityRoot = new GameObject("Entities").transform;
                entityRoot.SetParent(transform);
            }

            if (!mapRoot)
            {
                mapRoot = new GameObject("Map").transform;
                mapRoot.SetParent(transform);
            }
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
                BuildMap(snapshot, CurrentMap);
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

        private void BuildMap(GameSnapshot snapshot, MapState map)
        {
            foreach (var item in mapObjects) Destroy(item);
            mapObjects.Clear();
            activeMapId = map.Id;

            if (HasAuthoredStaticMap(map.Id))
            {
                return;
            }

            var ground = GameObject.CreatePrimitive(PrimitiveType.Cube);
            ground.name = $"Ground_{map.Id}";
            ground.transform.SetParent(mapRoot);
            ground.transform.position = new Vector3(map.Width * 0.5f, -0.08f, map.Height * 0.5f);
            ground.transform.localScale = new Vector3(map.Width, 0.08f, map.Height);
            SetMaterial(ground, new Color(0.10f, 0.20f, 0.17f));
            mapObjects.Add(ground);

            foreach (var zone in snapshot.World.Zones)
            {
                if (zone?.Bounds == null || zone.MapId != map.Id) continue;
                var zoneObject = GameObject.CreatePrimitive(PrimitiveType.Cube);
                zoneObject.name = $"Zone_{zone.Name}";
                zoneObject.transform.SetParent(mapRoot);
                var width = zone.Bounds.XMax - zone.Bounds.XMin;
                var height = zone.Bounds.YMax - zone.Bounds.YMin;
                zoneObject.transform.position = new Vector3(zone.Bounds.XMin + width * 0.5f, 0.01f, zone.Bounds.YMin + height * 0.5f);
                zoneObject.transform.localScale = new Vector3(width, 0.02f, height);
                var color = ParseColor(zone.Color, zone.Pvp ? new Color(0.86f, 0.72f, 0.27f) : new Color(0.45f, 0.72f, 1f));
                color.a = zone.Protected || zone.Pvp ? 0.35f : 0.18f;
                SetMaterial(zoneObject, color, true);
                mapObjects.Add(zoneObject);
            }
        }

        private void UpsertEntity(EntityState entity, bool isPlayer)
        {
            if (!entityObjects.TryGetValue(entity.Id, out var entityObject))
            {
                entityObject = CreateEntityObject(entity, isPlayer);
                entityObjects.Add(entity.Id, entityObject);
            }

            entityObject.transform.position = Vector3.Lerp(entityObject.transform.position, new Vector3(entity.X, 0.55f, entity.Y), 0.35f);
            entityObject.transform.localScale = Vector3.one * (entity.Boss ? 1.65f : isPlayer ? 1.1f : 1.0f);

            var entityView = entityObject.GetComponent<EntityView>();
            if (entityView) entityView.Bind(entity, isPlayer, LocalPlayer != null && entity.Id == LocalPlayer.Id);

            var label = entityObject.GetComponentInChildren<TextMesh>();
            if (label) label.text = LabelText(entity, isPlayer);
        }

        private GameObject CreateEntityObject(EntityState entity, bool isPlayer)
        {
            var body = GameObject.CreatePrimitive(isPlayer ? PrimitiveType.Capsule : PrimitiveType.Cylinder);
            body.name = $"{(isPlayer ? "Player" : "Monster")}_{entity.Name}";
            body.transform.SetParent(entityRoot);
            body.transform.position = new Vector3(entity.X, 0.55f, entity.Y);
            SetMaterial(body, EntityColor(entity, isPlayer));
            body.AddComponent<EntityView>().Bind(entity, isPlayer, LocalPlayer != null && entity.Id == LocalPlayer.Id);

            var labelObject = new GameObject("Label");
            labelObject.transform.SetParent(body.transform);
            labelObject.transform.localPosition = new Vector3(0, 1.25f, 0);
            var label = labelObject.AddComponent<TextMesh>();
            label.anchor = TextAnchor.MiddleCenter;
            label.alignment = TextAlignment.Center;
            label.characterSize = 0.16f;
            label.fontSize = 64;
            label.color = Color.white;
            label.text = LabelText(entity, isPlayer);

            return body;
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

        private static string LabelText(EntityState entity, bool isPlayer)
        {
            var hp = entity.MaxHp > 0 ? $" {Mathf.CeilToInt(entity.Hp)}/{Mathf.CeilToInt(entity.MaxHp)}" : "";
            return isPlayer ? $"{entity.Name}\n{entity.Job} Lv.{entity.Level}{hp}" : $"{entity.Name}\n{entity.Faction}{hp}";
        }

        private static Color EntityColor(EntityState entity, bool isPlayer)
        {
            if (entity.Boss) return new Color(0.88f, 0.72f, 0.31f);
            if (entity.Faction == "Demon") return new Color(0.86f, 0.36f, 0.43f);
            if (entity.Faction == "Human") return isPlayer ? new Color(0.56f, 0.78f, 1f) : new Color(0.40f, 0.66f, 0.85f);
            return new Color(0.78f, 0.61f, 1f);
        }

        private static void SetMaterial(GameObject target, Color color, bool transparent = false)
        {
            var renderer = target.GetComponent<Renderer>();
            renderer.material = new Material(Shader.Find("Universal Render Pipeline/Lit"));
            renderer.material.color = color;

            if (!transparent) return;
            renderer.material.SetFloat("_Surface", 1f);
            renderer.material.SetFloat("_AlphaClip", 0f);
            renderer.material.renderQueue = 3000;
        }

        private static Color ParseColor(string hex, Color fallback)
        {
            return ColorUtility.TryParseHtmlString(hex, out var color) ? color : fallback;
        }

        private static bool HasAuthoredStaticMap(string mapId)
        {
            var authoredMaps = FindObjectsByType<MapAuthoring>(FindObjectsSortMode.None);
            foreach (var authoredMap in authoredMaps)
            {
                if (authoredMap.MapId == mapId) return true;
            }

            return false;
        }
    }
}
