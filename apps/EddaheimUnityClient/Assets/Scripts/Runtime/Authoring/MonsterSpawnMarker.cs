using UnityEngine;

namespace Eddaheim.Authoring
{
    public sealed class MonsterSpawnMarker : MonoBehaviour
    {
        [SerializeField] private string monsterName = "Abyss Imp";
        [SerializeField] private FactionAuthoring faction = FactionAuthoring.Demon;
        [SerializeField] private string element = "Shadow";
        [SerializeField] private MonsterAggroAuthoring aggroMode = MonsterAggroAuthoring.Aggressive;
        [SerializeField] private float aggroRadius = 5.5f;
        [SerializeField] private float leashRadius = 7f;
        [SerializeField] private bool boss;

        public string MonsterName => monsterName;
        public FactionAuthoring Faction => faction;
        public string Element => element;
        public MonsterAggroAuthoring AggroMode => aggroMode;
        public float AggroRadius => aggroRadius;
        public float LeashRadius => leashRadius;
        public bool Boss => boss;

        public void Configure(string name, FactionAuthoring monsterFaction, string monsterElement, MonsterAggroAuthoring mode, float aggro, float leash, bool isBoss)
        {
            monsterName = name;
            faction = monsterFaction;
            element = monsterElement;
            aggroMode = mode;
            aggroRadius = aggro;
            leashRadius = leash;
            boss = isBoss;
        }

        private void OnDrawGizmos()
        {
            Gizmos.color = faction == FactionAuthoring.Human
                ? new Color(0.38f, 0.68f, 1f, 0.95f)
                : faction == FactionAuthoring.Demon
                    ? new Color(0.95f, 0.28f, 0.35f, 0.95f)
                    : new Color(0.85f, 0.66f, 1f, 0.95f);
            Gizmos.DrawCube(transform.position + Vector3.up * 0.45f, boss ? Vector3.one * 0.75f : Vector3.one * 0.45f);
            Gizmos.color = new Color(Gizmos.color.r, Gizmos.color.g, Gizmos.color.b, 0.18f);
            Gizmos.DrawWireSphere(transform.position, aggroRadius);
        }
    }
}
