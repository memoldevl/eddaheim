using Eddaheim.Networking;
using UnityEngine;

namespace Eddaheim.World
{
    public sealed class EntityView : MonoBehaviour
    {
        public string Id { get; private set; }
        public string DisplayName { get; private set; }
        public string Faction { get; private set; }
        public bool IsPlayer { get; private set; }
        public bool IsLocalPlayer { get; private set; }

        public void Bind(EntityState entity, bool isPlayer, bool isLocalPlayer)
        {
            Id = entity.Id;
            DisplayName = entity.Name;
            Faction = entity.Faction;
            IsPlayer = isPlayer;
            IsLocalPlayer = isLocalPlayer;
        }
    }
}
