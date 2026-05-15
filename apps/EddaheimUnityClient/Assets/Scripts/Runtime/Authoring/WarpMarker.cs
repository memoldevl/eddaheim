using UnityEngine;

namespace Eddaheim.Authoring
{
    public sealed class WarpMarker : MonoBehaviour
    {
        [SerializeField] private string warpId = "warp_id";
        [SerializeField] private string displayName = "Warp Gate";
        [SerializeField] private string targetMapId = "rift_crossing";
        [SerializeField] private Vector2 targetPosition = new(9f, 11.5f);

        public string WarpId => warpId;
        public string DisplayName => displayName;
        public string TargetMapId => targetMapId;
        public Vector2 TargetPosition => targetPosition;

        public void Configure(string id, string warpName, string targetMap, Vector2 target)
        {
            warpId = id;
            displayName = warpName;
            targetMapId = targetMap;
            targetPosition = target;
        }

        private void OnDrawGizmos()
        {
            Gizmos.color = new Color(0.70f, 0.52f, 1f, 0.95f);
            Gizmos.DrawWireSphere(transform.position + Vector3.up * 0.25f, 0.42f);
            Gizmos.DrawLine(transform.position, transform.position + Vector3.up * 1.2f);
        }
    }
}
