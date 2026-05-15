using UnityEngine;

namespace Eddaheim.Authoring
{
    public sealed class ZoneMarker : MonoBehaviour
    {
        [SerializeField] private string zoneId = "zone_id";
        [SerializeField] private string displayName = "Zone";
        [SerializeField] private Color color = new(0.55f, 0.78f, 1f, 0.32f);
        [SerializeField] private bool pvp;
        [SerializeField] private bool monsterAggro = true;
        [SerializeField] private bool protectedZone;
        [SerializeField] private Vector2 size = new(4f, 4f);

        public string ZoneId => zoneId;
        public string DisplayName => displayName;
        public Color Color => color;
        public bool Pvp => pvp;
        public bool MonsterAggro => monsterAggro;
        public bool ProtectedZone => protectedZone;
        public Vector2 Size => size;

        public void Configure(string id, string zoneName, Vector2 zoneSize, Color zoneColor, bool isPvp, bool aggro, bool isProtected)
        {
            zoneId = id;
            displayName = zoneName;
            size = zoneSize;
            color = zoneColor;
            pvp = isPvp;
            monsterAggro = aggro;
            protectedZone = isProtected;
        }

        private void OnDrawGizmos()
        {
            Gizmos.color = color;
            Gizmos.DrawCube(transform.position + Vector3.up * 0.03f, new Vector3(size.x, 0.04f, size.y));
            Gizmos.color = new Color(color.r, color.g, color.b, 0.9f);
            Gizmos.DrawWireCube(transform.position + Vector3.up * 0.06f, new Vector3(size.x, 0.08f, size.y));
        }
    }
}
