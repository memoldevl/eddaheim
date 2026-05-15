using UnityEngine;

namespace Eddaheim.Authoring
{
    public sealed class SpawnPointMarker : MonoBehaviour
    {
        [SerializeField] private string spawnId = "default_spawn";
        [SerializeField] private FactionAuthoring faction = FactionAuthoring.Neutral;

        public string SpawnId => spawnId;
        public FactionAuthoring Faction => faction;

        public void Configure(string id, FactionAuthoring spawnFaction)
        {
            spawnId = id;
            faction = spawnFaction;
        }

        private void OnDrawGizmos()
        {
            Gizmos.color = faction switch
            {
                FactionAuthoring.Human => new Color(0.35f, 0.70f, 1f, 0.95f),
                FactionAuthoring.Demon => new Color(0.95f, 0.25f, 0.34f, 0.95f),
                _ => new Color(0.8f, 0.95f, 0.4f, 0.95f)
            };
            Gizmos.DrawSphere(transform.position + Vector3.up * 0.5f, 0.28f);
        }
    }
}
