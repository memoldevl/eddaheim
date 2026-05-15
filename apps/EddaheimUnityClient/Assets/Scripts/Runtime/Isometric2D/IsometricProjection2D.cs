using UnityEngine;

namespace Eddaheim.Isometric2D
{
    public static class IsometricProjection2D
    {
        public const float TileWidth = 1f;
        public const float TileHeight = 0.5f;

        public static Vector3 ToScene(float x, float y, float height = 0f)
        {
            return new Vector3(
                (x - y) * TileWidth * 0.5f,
                (x + y) * TileHeight * 0.5f + height,
                0f
            );
        }

        public static Vector2 ToWorld(Vector2 scenePosition)
        {
            var halfWidth = TileWidth * 0.5f;
            var halfHeight = TileHeight * 0.5f;
            var sum = scenePosition.y / halfHeight;
            var diff = scenePosition.x / halfWidth;
            return new Vector2((sum + diff) * 0.5f, (sum - diff) * 0.5f);
        }

        public static int SortingOrder(float worldY, float heightOffset = 0f)
        {
            return Mathf.RoundToInt((-worldY * 100f) + heightOffset);
        }
    }
}
