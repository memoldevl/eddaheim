using UnityEngine;

namespace Eddaheim.Isometric2D
{
    public enum IsometricInteractableKind
    {
        Warp,
        QuestGiver,
        LootBag,
        Structure
    }

    public sealed class IsometricInteractable2D : MonoBehaviour
    {
        public string Id { get; private set; }
        public string DisplayName { get; private set; }
        public IsometricInteractableKind Kind { get; private set; }

        public void Bind(string id, string displayName, IsometricInteractableKind kind)
        {
            Id = id;
            DisplayName = displayName;
            Kind = kind;
        }
    }
}
