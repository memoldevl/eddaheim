using Eddaheim.World;
using UnityEngine;

namespace Eddaheim.CameraRig
{
    public sealed class IsometricCameraRig : MonoBehaviour
    {
        [SerializeField] private EddaheimWorldPresenter worldPresenter;
        [SerializeField] private float distance = 18f;
        [SerializeField] private float yawDegrees = -45f;
        [SerializeField] private float pitchDegrees = 48f;
        [SerializeField] private float followSharpness = 6f;
        [SerializeField] private float orbitSensitivity = 0.18f;

        private Vector3 focus = new(10f, 0f, 10f);
        private bool snappedToPlayer;

        public string Status { get; private set; } = "Waiting for player.";

        public void Configure(EddaheimWorldPresenter presenter)
        {
            worldPresenter = presenter;
        }

        public void AddOrbitDelta(Vector2 pointerDelta)
        {
            yawDegrees += pointerDelta.x * orbitSensitivity;
            pitchDegrees = Mathf.Clamp(pitchDegrees - pointerDelta.y * orbitSensitivity, 24f, 72f);
        }

        private void Reset()
        {
            worldPresenter = FindFirstObjectByType<EddaheimWorldPresenter>();
        }

        private void LateUpdate()
        {
            var local = worldPresenter ? worldPresenter.LocalPlayer : null;
            if (local != null)
            {
                var playerFocus = new Vector3(local.X, 0f, local.Y);
                focus = snappedToPlayer
                    ? Vector3.Lerp(focus, playerFocus, Time.deltaTime * followSharpness)
                    : playerFocus;
                snappedToPlayer = true;
                Status = $"Following {local.Name} at {local.X:0.0}, {local.Y:0.0}";
            }
            else
            {
                Status = "Waiting for local player.";
            }

            transform.position = focus + CameraOffset();
            transform.LookAt(focus);
        }

        private Vector3 CameraOffset()
        {
            var yaw = yawDegrees * Mathf.Deg2Rad;
            var pitch = pitchDegrees * Mathf.Deg2Rad;
            var horizontal = Mathf.Cos(pitch) * distance;

            return new Vector3(
                Mathf.Sin(yaw) * horizontal,
                Mathf.Sin(pitch) * distance,
                -Mathf.Cos(yaw) * horizontal
            );
        }
    }
}
