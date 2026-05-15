using Eddaheim.Networking;
using Eddaheim.CameraRig;
using UnityEngine;
using UnityEngine.InputSystem;

namespace Eddaheim.World
{
    public sealed class ClickMoveInput : MonoBehaviour
    {
        [SerializeField] private EddaheimSocketClient socketClient;
        [SerializeField] private EddaheimWorldPresenter worldPresenter;
        [SerializeField] private IsometricCameraRig cameraRig;
        [SerializeField] private Camera targetCamera;
        [SerializeField] private LayerMask groundMask = ~0;
        [SerializeField] private float keyboardMoveSpeed = 5.5f;
        [SerializeField] private float moveSendInterval = 0.05f;
        [SerializeField] private float dragThreshold = 6f;

        public string LastInputStatus { get; private set; } = "No click yet.";
        public string SelectedTargetId { get; private set; }
        public string SelectedTargetName { get; private set; } = "None";

        private Vector2 pointerDownPosition;
        private Vector2 dragTotal;
        private bool pointerHeld;
        private float lastMoveSentAt;

        public void Configure(EddaheimSocketClient client, EddaheimWorldPresenter presenter, Camera camera, IsometricCameraRig rig)
        {
            socketClient = client;
            worldPresenter = presenter;
            targetCamera = camera;
            cameraRig = rig;
        }

        private void Reset()
        {
            socketClient = FindFirstObjectByType<EddaheimSocketClient>();
            worldPresenter = FindFirstObjectByType<EddaheimWorldPresenter>();
            cameraRig = FindFirstObjectByType<IsometricCameraRig>();
            targetCamera = Camera.main;
        }

        private async void Update()
        {
            ResolveMissingReferences();

            if (!targetCamera) targetCamera = Camera.main;
            if (!socketClient || !targetCamera)
            {
                LastInputStatus = "Missing socket client or camera.";
                return;
            }

            if (Keyboard.current != null)
            {
                if (Keyboard.current.digit1Key.wasPressedThisFrame) await AttackSelectedAsync();
                if (Keyboard.current.digit2Key.wasPressedThisFrame) await SkillSelectedAsync();
                await HandleKeyboardMovementAsync();
            }

            HandleCameraDrag();
        }

        private async System.Threading.Tasks.Task HandleKeyboardMovementAsync()
        {
            var direction = Vector2.zero;
            if (Keyboard.current.wKey.isPressed) direction.y += 1f;
            if (Keyboard.current.sKey.isPressed) direction.y -= 1f;
            if (Keyboard.current.dKey.isPressed) direction.x += 1f;
            if (Keyboard.current.aKey.isPressed) direction.x -= 1f;

            if (direction.sqrMagnitude < 0.01f) return;
            if (Time.time - lastMoveSentAt < moveSendInterval) return;
            if (worldPresenter?.LocalPlayer == null) return;

            direction.Normalize();
            var cameraForward = Vector3.ProjectOnPlane(targetCamera.transform.forward, Vector3.up).normalized;
            var cameraRight = Vector3.ProjectOnPlane(targetCamera.transform.right, Vector3.up).normalized;
            var worldDirection = (cameraForward * direction.y + cameraRight * direction.x).normalized;
            var local = worldPresenter.LocalPlayer;
            var next = new Vector3(local.X, 0f, local.Y) + worldDirection * keyboardMoveSpeed * moveSendInterval;

            lastMoveSentAt = Time.time;
            LastInputStatus = $"WASD move: {next.x:0.0}, {next.z:0.0}";
            await socketClient.SendMoveAsync(next.x, next.z);
        }

        private void HandleCameraDrag()
        {
            if (Mouse.current == null) return;
            var mouse = Mouse.current;
            var position = mouse.position.ReadValue();

            if (mouse.leftButton.wasPressedThisFrame)
            {
                pointerHeld = true;
                pointerDownPosition = position;
                dragTotal = Vector2.zero;
                return;
            }

            if (!pointerHeld) return;

            if (mouse.leftButton.isPressed)
            {
                var delta = mouse.delta.ReadValue();
                dragTotal += delta;
                if (dragTotal.magnitude >= dragThreshold && cameraRig)
                {
                    cameraRig.AddOrbitDelta(delta);
                    LastInputStatus = "Camera orbit.";
                }
                return;
            }

            pointerHeld = false;
            if (dragTotal.magnitude >= dragThreshold) return;

            TryHandleClick(pointerDownPosition);
        }

        private void TryHandleClick(Vector2 screenPosition)
        {
            var ray = targetCamera.ScreenPointToRay(screenPosition);
            if (TrySelectEntity(ray)) return;

            ClearTarget();
            LastInputStatus = "Target cleared. Use WASD to move.";
        }

        private bool TrySelectEntity(Ray ray)
        {
            var hits = Physics.RaycastAll(ray, 500f);
            if (hits.Length == 0) return false;

            System.Array.Sort(hits, (left, right) => left.distance.CompareTo(right.distance));
            foreach (var hit in hits)
            {
                var entity = hit.collider.GetComponentInParent<EntityView>();
                if (!entity || entity.IsLocalPlayer || string.IsNullOrWhiteSpace(entity.Id)) continue;

                SelectedTargetId = entity.Id;
                SelectedTargetName = entity.DisplayName;
                LastInputStatus = $"Target selected: {SelectedTargetName}. Press 1 attack / 2 skill.";
                return true;
            }

            return false;
        }

        private async System.Threading.Tasks.Task AttackSelectedAsync()
        {
            if (string.IsNullOrWhiteSpace(SelectedTargetId))
            {
                LastInputStatus = "No target selected for attack.";
                return;
            }

            LastInputStatus = $"Attack sent: {SelectedTargetName}";
            await socketClient.SendAttackAsync(SelectedTargetId);
        }

        private async System.Threading.Tasks.Task SkillSelectedAsync()
        {
            if (string.IsNullOrWhiteSpace(SelectedTargetId))
            {
                LastInputStatus = "No target selected for skill.";
                return;
            }

            LastInputStatus = $"Skill sent: {SelectedTargetName}";
            await socketClient.SendSkillAsync(SelectedTargetId, 1);
        }

        private void ClearTarget()
        {
            SelectedTargetId = "";
            SelectedTargetName = "None";
        }

        private void ResolveMissingReferences()
        {
            if (!socketClient) socketClient = FindFirstObjectByType<EddaheimSocketClient>();
            if (!worldPresenter) worldPresenter = FindFirstObjectByType<EddaheimWorldPresenter>();
            if (!cameraRig) cameraRig = FindFirstObjectByType<IsometricCameraRig>();
            if (!targetCamera) targetCamera = Camera.main;
        }

        private bool TryGetGroundPoint(Ray ray, out Vector3 point)
        {
            if (Physics.Raycast(ray, out var hit, 500f, groundMask))
            {
                point = hit.point;
                return true;
            }

            var groundPlane = new Plane(Vector3.up, Vector3.zero);
            if (groundPlane.Raycast(ray, out var distance))
            {
                point = ray.GetPoint(distance);
                return true;
            }

            point = default;
            return false;
        }
    }
}
