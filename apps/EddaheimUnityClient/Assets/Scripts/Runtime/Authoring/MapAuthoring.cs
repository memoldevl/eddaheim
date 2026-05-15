using System;
using UnityEngine;

namespace Eddaheim.Authoring
{
    public sealed class MapAuthoring : MonoBehaviour
    {
        [SerializeField] private string mapId = "midgard_front";
        [SerializeField] private string displayName = "Midgard Front";
        [SerializeField] private Vector2 size = new(20f, 20f);
        [SerializeField] private Vector2 defaultSpawn = new(9f, 11f);

        public string MapId => mapId;
        public string DisplayName => displayName;
        public Vector2 Size => size;
        public Vector2 DefaultSpawn => defaultSpawn;

        public void Configure(string id, string mapName, Vector2 mapSize, Vector2 spawn)
        {
            mapId = id;
            displayName = mapName;
            size = mapSize;
            defaultSpawn = spawn;
        }

        private void OnDrawGizmos()
        {
            Gizmos.color = new Color(0.18f, 0.62f, 1f, 0.28f);
            Gizmos.DrawWireCube(new Vector3(size.x * 0.5f, 0f, size.y * 0.5f), new Vector3(size.x, 0.05f, size.y));
        }
    }

    public enum FactionAuthoring
    {
        Neutral,
        Human,
        Demon
    }

    public enum MonsterAggroAuthoring
    {
        Aggressive,
        Retaliate
    }

    [Serializable]
    public struct AuthoringColor
    {
        public Color value;

        public string ToHex()
        {
            return $"#{ColorUtility.ToHtmlStringRGB(value)}";
        }
    }
}
