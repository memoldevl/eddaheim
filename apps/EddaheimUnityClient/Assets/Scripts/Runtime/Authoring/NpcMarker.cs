using UnityEngine;

namespace Eddaheim.Authoring
{
    public sealed class NpcMarker : MonoBehaviour
    {
        [SerializeField] private string npcId = "npc_id";
        [SerializeField] private string displayName = "NPC";
        [SerializeField] private string role = "Quest Giver";
        [SerializeField] private string questIds = "";
        [TextArea]
        [SerializeField] private string dialogue = "Need a task?";

        public string NpcId => npcId;
        public string DisplayName => displayName;
        public string Role => role;
        public string QuestIds => questIds;
        public string Dialogue => dialogue;

        public void Configure(string id, string npcName, string npcRole, string quests, string npcDialogue)
        {
            npcId = id;
            displayName = npcName;
            role = npcRole;
            questIds = quests;
            dialogue = npcDialogue;
        }

        private void OnDrawGizmos()
        {
            Gizmos.color = new Color(1f, 0.78f, 0.28f, 0.95f);
            Gizmos.DrawSphere(transform.position + Vector3.up * 0.5f, 0.32f);
            Gizmos.DrawLine(transform.position, transform.position + Vector3.up * 1.3f);
        }
    }
}
