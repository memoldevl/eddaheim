using UnityEngine;

namespace Eddaheim.Isometric2D
{
    public sealed class IsometricCameraFollow2D : MonoBehaviour
    {
        [SerializeField] private IsometricWorldPresenter2D worldPresenter;
        [SerializeField] private float followSharpness = 8f;

        public void Configure(IsometricWorldPresenter2D presenter)
        {
            worldPresenter = presenter;
        }

        private void Reset()
        {
            worldPresenter = FindFirstObjectByType<IsometricWorldPresenter2D>();
        }

        private void LateUpdate()
        {
            if (!worldPresenter) worldPresenter = FindFirstObjectByType<IsometricWorldPresenter2D>();
            var local = worldPresenter ? worldPresenter.LocalPlayer : null;
            if (local == null) return;

            var target = IsometricProjection2D.ToScene(local.X, local.Y);
            var next = Vector3.Lerp(transform.position, new Vector3(target.x, target.y, transform.position.z), Time.deltaTime * followSharpness);
            transform.position = next;
        }
    }
}
