using System.IO;
using Eddaheim.Isometric2D;
using Eddaheim.Networking;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace Eddaheim.EditorTools
{
    public static class Isometric2DSceneBootstrap
    {
        private const string ScenePath = "Assets/Scenes/IsometricClient.unity";

        [MenuItem("Eddaheim/Bootstrap Isometric 2D Scene")]
        public static void BootstrapTopLevel()
        {
            Bootstrap();
        }

        [MenuItem("Eddaheim/2D/Bootstrap Isometric Client")]
        public static void Bootstrap()
        {
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            var cameraObject = new GameObject("Main Camera");
            cameraObject.tag = "MainCamera";
            var camera = cameraObject.AddComponent<Camera>();
            camera.orthographic = true;
            camera.orthographicSize = 7f;
            camera.clearFlags = CameraClearFlags.SolidColor;
            camera.backgroundColor = new Color(0.08f, 0.10f, 0.11f, 1f);
            camera.transform.position = new Vector3(0f, 0f, -10f);

            var root = new GameObject("EddaheimIsometric2DClient");
            var socket = root.AddComponent<EddaheimSocketClient>();
            var presenter = root.AddComponent<IsometricWorldPresenter2D>();
            presenter.Configure(socket);

            var input = root.AddComponent<IsometricInput2D>();
            input.Configure(socket, presenter, camera);

            var follow = cameraObject.AddComponent<IsometricCameraFollow2D>();
            follow.Configure(presenter);

            var hud = root.AddComponent<IsometricHud2D>();
            hud.Configure(socket, presenter, input);

            Selection.activeObject = root;
            SaveScene(scene);
            Debug.Log($"2D isometric client scene saved to {ScenePath}.");
        }

        [MenuItem("Eddaheim/Open Isometric 2D Scene")]
        public static void OpenTopLevel()
        {
            Open();
        }

        [MenuItem("Eddaheim/2D/Open Isometric Client")]
        public static void Open()
        {
            if (!File.Exists(ScenePath))
            {
                Bootstrap();
                return;
            }

            EditorSceneManager.OpenScene(ScenePath, OpenSceneMode.Single);
            Debug.Log($"Opened {ScenePath}.");
        }

        private static void SaveScene(UnityEngine.SceneManagement.Scene scene)
        {
            var directory = Path.GetDirectoryName(ScenePath);
            if (!string.IsNullOrWhiteSpace(directory) && !Directory.Exists(directory))
            {
                Directory.CreateDirectory(directory);
            }

            EditorSceneManager.MarkSceneDirty(scene);
            EditorSceneManager.SaveScene(scene, ScenePath);
            AssetDatabase.Refresh();
        }
    }
}
