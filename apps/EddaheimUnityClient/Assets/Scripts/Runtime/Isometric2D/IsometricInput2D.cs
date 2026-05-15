using Eddaheim.Networking;
using Eddaheim.World;
using UnityEngine;
using UnityEngine.InputSystem;

namespace Eddaheim.Isometric2D
{
    public sealed class IsometricInput2D : MonoBehaviour
    {
        [SerializeField] private EddaheimSocketClient socketClient;
        [SerializeField] private IsometricWorldPresenter2D worldPresenter;
        [SerializeField] private Camera targetCamera;
        [SerializeField] private float moveSpeed = 5.5f;
        [SerializeField] private float sendInterval = 0.05f;

        private float lastMoveSentAt;
        private string selectedTargetId;
        private string selectedTargetName = "None";
        private string selectedInteractableId;
        private string selectedInteractableName = "None";
        private IsometricInteractableKind selectedInteractableKind;

        public string SelectedTargetName => selectedTargetName;
        public string SelectedInteractableName => selectedInteractableName;
        public string LastInputStatus { get; private set; } = "Ready.";

        public void Configure(EddaheimSocketClient client, IsometricWorldPresenter2D presenter, Camera camera)
        {
            socketClient = client;
            worldPresenter = presenter;
            targetCamera = camera;
        }

        private void Reset()
        {
            socketClient = FindFirstObjectByType<EddaheimSocketClient>();
            worldPresenter = FindFirstObjectByType<IsometricWorldPresenter2D>();
            targetCamera = Camera.main;
        }

        private async void Update()
        {
            ResolveReferences();
            if (!socketClient || !worldPresenter || !targetCamera) return;

            if (Keyboard.current != null)
            {
                if (Keyboard.current.digit1Key.wasPressedThisFrame) await AttackSelectedAsync();
                if (Keyboard.current.digit2Key.wasPressedThisFrame) await SkillSelectedAsync();
                if (Keyboard.current.eKey.wasPressedThisFrame) await InteractAsync();
                if (Keyboard.current.bKey.wasPressedThisFrame) await BuildAtCursorAsync("Wall");
                if (Keyboard.current.tKey.wasPressedThisFrame) await BuildAtCursorAsync("Turret");
                await HandleMovementAsync();
            }

            if (Mouse.current?.leftButton.wasPressedThisFrame == true)
            {
                SelectTargetAt(Mouse.current.position.ReadValue());
            }
        }

        private async System.Threading.Tasks.Task HandleMovementAsync()
        {
            var direction = Vector2.zero;
            if (Keyboard.current.wKey.isPressed) direction.y += 1f;
            if (Keyboard.current.sKey.isPressed) direction.y -= 1f;
            if (Keyboard.current.dKey.isPressed) direction.x += 1f;
            if (Keyboard.current.aKey.isPressed) direction.x -= 1f;
            if (direction.sqrMagnitude < 0.01f) return;
            if (Time.time - lastMoveSentAt < sendInterval) return;
            if (worldPresenter.LocalPlayer == null) return;

            direction.Normalize();
            var local = worldPresenter.LocalPlayer;
            var next = new Vector2(local.X, local.Y) + direction * moveSpeed * sendInterval;
            lastMoveSentAt = Time.time;
            LastInputStatus = $"Move {next.x:0.0}, {next.y:0.0}";
            await socketClient.SendMoveAsync(next.x, next.y);
        }

        private void SelectTargetAt(Vector2 screenPosition)
        {
            var worldPosition = targetCamera.ScreenToWorldPoint(screenPosition);
            var hit = Physics2D.OverlapPoint(worldPosition);
            var view = hit ? hit.GetComponent<EntityView>() : null;
            if (view && !view.IsLocalPlayer)
            {
                selectedTargetId = view.Id;
                selectedTargetName = view.DisplayName;
                selectedInteractableId = "";
                selectedInteractableName = "None";
                LastInputStatus = $"Target {selectedTargetName}";
                return;
            }

            var interactable = hit ? hit.GetComponent<IsometricInteractable2D>() : null;
            if (interactable)
            {
                selectedInteractableId = interactable.Id;
                selectedInteractableName = interactable.DisplayName;
                selectedInteractableKind = interactable.Kind;
                selectedTargetId = "";
                selectedTargetName = "None";
                LastInputStatus = $"Selected {selectedInteractableName}";
                return;
            }

            selectedTargetId = "";
            selectedTargetName = "None";
            selectedInteractableId = "";
            selectedInteractableName = "None";
            LastInputStatus = "Selection cleared.";
        }

        private async System.Threading.Tasks.Task AttackSelectedAsync()
        {
            if (string.IsNullOrWhiteSpace(selectedTargetId))
            {
                LastInputStatus = "No target.";
                return;
            }

            LastInputStatus = $"Attack {selectedTargetName}";
            await socketClient.SendAttackAsync(selectedTargetId);
        }

        private async System.Threading.Tasks.Task SkillSelectedAsync()
        {
            if (string.IsNullOrWhiteSpace(selectedTargetId))
            {
                LastInputStatus = "No target.";
                return;
            }

            LastInputStatus = $"Skill {selectedTargetName}";
            await socketClient.SendSkillAsync(selectedTargetId, 1);
        }

        private async System.Threading.Tasks.Task InteractAsync()
        {
            if (!string.IsNullOrWhiteSpace(selectedInteractableId))
            {
                await InteractWithSelectedAsync();
                return;
            }

            var nearest = FindNearestInteractable();
            if (!nearest)
            {
                LastInputStatus = "Nothing nearby.";
                return;
            }

            selectedInteractableId = nearest.Id;
            selectedInteractableName = nearest.DisplayName;
            selectedInteractableKind = nearest.Kind;
            await InteractWithSelectedAsync();
        }

        private async System.Threading.Tasks.Task InteractWithSelectedAsync()
        {
            switch (selectedInteractableKind)
            {
                case IsometricInteractableKind.Warp:
                    LastInputStatus = $"Warp {selectedInteractableName}";
                    await socketClient.SendWarpAsync(selectedInteractableId);
                    break;
                case IsometricInteractableKind.LootBag:
                    LastInputStatus = $"Loot {selectedInteractableName}";
                    await socketClient.SendLootAsync();
                    break;
                case IsometricInteractableKind.QuestGiver:
                    LastInputStatus = $"Talk {selectedInteractableName}";
                    break;
                default:
                    LastInputStatus = selectedInteractableName;
                    break;
            }
        }

        private async System.Threading.Tasks.Task BuildAtCursorAsync(string structureType)
        {
            if (Mouse.current == null || worldPresenter.LocalPlayer == null) return;

            var screen = Mouse.current.position.ReadValue();
            var scenePosition = targetCamera.ScreenToWorldPoint(screen);
            var world = IsometricProjection2D.ToWorld(scenePosition);
            LastInputStatus = $"Build {structureType} {world.x:0.0}, {world.y:0.0}";
            await socketClient.SendBuildAsync(structureType, world.x, world.y);
        }

        private IsometricInteractable2D FindNearestInteractable()
        {
            var local = worldPresenter.LocalPlayer;
            if (local == null) return null;

            IsometricInteractable2D best = null;
            var bestDistance = 1.3f;
            foreach (var interactable in FindObjectsByType<IsometricInteractable2D>(FindObjectsSortMode.None))
            {
                if (!interactable || interactable.Kind == IsometricInteractableKind.Structure) continue;
                var world = IsometricProjection2D.ToWorld(interactable.transform.position);
                var distance = Vector2.Distance(new Vector2(local.X, local.Y), world);
                if (distance >= bestDistance) continue;

                bestDistance = distance;
                best = interactable;
            }

            return best;
        }

        private void ResolveReferences()
        {
            if (!socketClient) socketClient = FindFirstObjectByType<EddaheimSocketClient>();
            if (!worldPresenter) worldPresenter = FindFirstObjectByType<IsometricWorldPresenter2D>();
            if (!targetCamera) targetCamera = Camera.main;
        }
    }
}
