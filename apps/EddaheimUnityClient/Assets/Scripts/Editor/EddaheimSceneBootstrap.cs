using Eddaheim.CameraRig;
using Eddaheim.Authoring;
using Eddaheim.Isometric2D;
using Eddaheim.Networking;
using Eddaheim.UI;
using Eddaheim.World;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace Eddaheim.EditorTools
{
    public static class EddaheimSceneBootstrap
    {
        private const string ClientScenePath = "Assets/Scenes/EddaheimClient.unity";
        private const string Isometric2DClientScenePath = "Assets/Scenes/IsometricClient.unity";
        private const string HumanStarterVillageScenePath = "Assets/Scenes/Maps/HumanStarterVillage.unity";
        private const string IsometricPreviewTilePath = "Assets/Generated/isometric-preview-tile.png";

        [MenuItem("Eddaheim/Bootstrap Client Scene")]
        public static void BootstrapClientScene()
        {
            Bootstrap2DIsometricClientScene();
        }

        private static void BootstrapLegacyClientScene()
        {
            var scene = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single);

            var root = new GameObject("EddaheimClient");
            var socket = root.AddComponent<EddaheimSocketClient>();
            var presenter = root.AddComponent<EddaheimWorldPresenter>();
            presenter.Configure(socket);

            var camera = Camera.main;
            if (!camera)
            {
                var cameraObject = new GameObject("Main Camera");
                camera = cameraObject.AddComponent<Camera>();
                cameraObject.tag = "MainCamera";
            }

            var clickInput = root.AddComponent<ClickMoveInput>();

            var cameraRig = camera.gameObject.AddComponent<IsometricCameraRig>();
            cameraRig.Configure(presenter);
            clickInput.Configure(socket, presenter, camera, cameraRig);

            var hud = root.AddComponent<RuntimeHud>();
            hud.Configure(socket, presenter, clickInput, cameraRig);
            camera.nearClipPlane = 0.1f;
            camera.farClipPlane = 500f;

            var lightObject = new GameObject("Key Light");
            var light = lightObject.AddComponent<Light>();
            light.type = LightType.Directional;
            light.intensity = 1.8f;
            lightObject.transform.rotation = Quaternion.Euler(50f, -35f, 0f);

            CreateMidgardAuthoringMap();

            Selection.activeObject = root;
            SaveClientScene(scene);
            Debug.Log($"Eddaheim client scene bootstrapped and saved to {ClientScenePath}. Run the Node server, then press Play.");
        }

        [MenuItem("Eddaheim/Open Client Scene")]
        public static void OpenClientScene()
        {
            Open2DIsometricClientScene();
        }

        private static void OpenLegacyClientScene()
        {
            if (!File.Exists(ClientScenePath))
            {
                BootstrapLegacyClientScene();
                return;
            }

            EditorSceneManager.OpenScene(ClientScenePath, OpenSceneMode.Single);
            Debug.Log($"Opened {ClientScenePath}.");
        }

        [MenuItem("Eddaheim/Bootstrap 2D Isometric Client Scene")]
        public static void Bootstrap2DIsometricClientScene()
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

            var login = root.AddComponent<IsometricLoginHud2D>();
            login.Configure(socket);

            Create2DIsometricEditorPreview(root.transform);
            SetSceneView2D();
            Selection.activeObject = root;
            SaveScene(scene, Isometric2DClientScenePath);
            Debug.Log($"2D isometric client scene saved to {Isometric2DClientScenePath}.");
        }

        [MenuItem("Eddaheim/Open 2D Isometric Client Scene")]
        public static void Open2DIsometricClientScene()
        {
            if (!File.Exists(Isometric2DClientScenePath))
            {
                Bootstrap2DIsometricClientScene();
                return;
            }

            EditorSceneManager.OpenScene(Isometric2DClientScenePath, OpenSceneMode.Single);
            Debug.Log($"Opened {Isometric2DClientScenePath}.");
        }

        [MenuItem("Eddaheim/Rebuild 2D Isometric Editor Preview")]
        public static void Rebuild2DIsometricEditorPreview()
        {
            var root = Object.FindFirstObjectByType<IsometricWorldPresenter2D>()?.transform;
            if (!root)
            {
                Debug.LogWarning("Open or bootstrap the 2D isometric client scene first.");
                return;
            }

            var existingPreview = root.Find("EditorPreview_IsometricMap");
            if (existingPreview) Object.DestroyImmediate(existingPreview.gameObject);

            Create2DIsometricEditorPreview(root);
            SetSceneView2D();
            EditorSceneManager.MarkSceneDirty(root.gameObject.scene);
            Debug.Log("2D isometric editor preview rebuilt.");
        }

        [MenuItem("Eddaheim/Map/Create Human Starter Village Scene")]
        public static void CreateHumanStarterVillageScene()
        {
            var scene = EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single);

            var camera = Camera.main;
            if (camera)
            {
                camera.transform.position = new Vector3(8f, 14f, -8f);
                camera.transform.LookAt(new Vector3(10f, 0f, 10f));
            }

            var light = Object.FindFirstObjectByType<Light>();
            if (light)
            {
                light.transform.rotation = Quaternion.Euler(50f, -35f, 0f);
                light.intensity = 1.6f;
            }

            CreateHumanStarterVillageAuthoringMap();
            SaveScene(scene, HumanStarterVillageScenePath);
            Debug.Log($"Human starter village scene created at {HumanStarterVillageScenePath}.");
        }

        private static void SaveClientScene(UnityEngine.SceneManagement.Scene scene)
        {
            SaveScene(scene, ClientScenePath);
        }

        private static void SaveScene(UnityEngine.SceneManagement.Scene scene, string scenePath)
        {
            var directory = Path.GetDirectoryName(scenePath);
            if (!string.IsNullOrWhiteSpace(directory) && !Directory.Exists(directory))
            {
                Directory.CreateDirectory(directory);
            }

            EditorSceneManager.MarkSceneDirty(scene);
            EditorSceneManager.SaveScene(scene, scenePath);
            AssetDatabase.Refresh();
        }

        private static void Create2DIsometricEditorPreview(Transform parent)
        {
            var existingPreview = parent.Find("EditorPreview_IsometricMap");
            if (existingPreview) Object.DestroyImmediate(existingPreview.gameObject);

            var previewRoot = new GameObject("EditorPreview_IsometricMap");
            previewRoot.transform.SetParent(parent);
            var tileSprite = LoadOrCreateIsometricPreviewSprite();
            var circleSprite = LoadOrCreateCirclePreviewSprite();
            var unitSprite = LoadOrCreateUnitPreviewSprite();

            for (var y = 0; y < 20; y++)
            {
                for (var x = 0; x < 20; x++)
                {
                    var tile = new GameObject($"PreviewTile_{x}_{y}");
                    tile.transform.SetParent(previewRoot.transform);
                    tile.transform.position = IsometricProjection2D.ToScene(x + 0.5f, y + 0.5f);

                    var renderer = tile.AddComponent<SpriteRenderer>();
                    renderer.sprite = tileSprite;
                    renderer.color = ((x + y) % 2 == 0)
                        ? new Color(0.22f, 0.36f, 0.28f, 1f)
                        : new Color(0.18f, 0.31f, 0.25f, 1f);
                    renderer.sortingOrder = IsometricProjection2D.SortingOrder(y, -1000f);
                }
            }

            CreatePreviewZone(previewRoot.transform, tileSprite, "Asterfall Square", "#8ff0a4", 2.8f, 17.4f, 3.2f, 16.8f);
            CreatePreviewMarker(previewRoot.transform, unitSprite, "Preview_PlayerSpawn", "UnityPilot", 8.5f, 10.5f, new Color(0.56f, 0.78f, 1f, 1f));
            CreatePreviewMarker(previewRoot.transform, unitSprite, "Preview_VillageElder", "Village Elder", 8.2f, 10.1f, new Color(1f, 0.82f, 0.32f, 1f));
            CreatePreviewMarker(previewRoot.transform, unitSprite, "Preview_MilitiaCaptain", "Militia Captain", 12.2f, 11.2f, new Color(1f, 0.82f, 0.32f, 1f));
            CreatePreviewMarker(previewRoot.transform, unitSprite, "Preview_SupplyKeeper", "Supply Keeper", 7.1f, 12.3f, new Color(1f, 0.82f, 0.32f, 1f));
            CreatePreviewMarker(previewRoot.transform, circleSprite, "Preview_FrontlineRoad", "Frontline Road", 18.2f, 10.6f, new Color(0.38f, 0.72f, 1f, 1f));
        }

        private static void CreatePreviewZone(Transform parent, Sprite sprite, string label, string hexColor, float xMin, float xMax, float yMin, float yMax)
        {
            var centerX = (xMin + xMax) * 0.5f;
            var centerY = (yMin + yMax) * 0.5f;
            var width = Mathf.Max(0.5f, xMax - xMin);
            var height = Mathf.Max(0.5f, yMax - yMin);

            var zone = new GameObject($"PreviewZone_{label.Replace(" ", "")}");
            zone.transform.SetParent(parent);
            zone.transform.position = IsometricProjection2D.ToScene(centerX, centerY, 0.02f);
            zone.transform.localScale = new Vector3(width + height, Mathf.Max(width, height), 1f);

            var renderer = zone.AddComponent<SpriteRenderer>();
            renderer.sprite = sprite;
            renderer.color = ColorUtility.TryParseHtmlString(hexColor, out var parsed)
                ? new Color(parsed.r, parsed.g, parsed.b, 0.18f)
                : new Color(0.48f, 0.88f, 0.56f, 0.18f);
            renderer.sortingOrder = IsometricProjection2D.SortingOrder(yMax, -900f);
            CreatePreviewLabel(parent, $"PreviewZoneLabel_{label.Replace(" ", "")}", label, zone.transform.position + new Vector3(0f, 0.28f, 0f), 0.075f, renderer.sortingOrder + 1);
        }

        private static void CreatePreviewMarker(Transform parent, Sprite sprite, string name, string label, float x, float y, Color color)
        {
            var marker = new GameObject(name);
            marker.transform.SetParent(parent);
            marker.transform.position = IsometricProjection2D.ToScene(x, y, 0.2f);
            marker.transform.localScale = Vector3.one * 0.62f;

            var renderer = marker.AddComponent<SpriteRenderer>();
            renderer.sprite = sprite;
            renderer.color = color;
            renderer.sortingOrder = IsometricProjection2D.SortingOrder(y, 80f);
            CreatePreviewLabel(marker.transform, $"{name}_Label", label, new Vector3(0f, 0.62f, 0f), 0.065f, IsometricProjection2D.SortingOrder(y, 150f), true);
        }

        private static void CreatePreviewLabel(Transform parent, string name, string text, Vector3 position, float size, int sortingOrder, bool localPosition = false)
        {
            var labelObject = new GameObject(name);
            labelObject.transform.SetParent(parent);
            if (localPosition) labelObject.transform.localPosition = position;
            else labelObject.transform.position = position;

            var label = labelObject.AddComponent<TextMesh>();
            label.anchor = TextAnchor.MiddleCenter;
            label.alignment = TextAlignment.Center;
            label.characterSize = size;
            label.fontSize = 28;
            label.color = Color.white;
            label.text = text;
            label.GetComponent<MeshRenderer>().sortingOrder = sortingOrder;
        }

        private static Sprite LoadOrCreateIsometricPreviewSprite()
        {
            EnsureGeneratedDirectory();
            if (!File.Exists(IsometricPreviewTilePath))
            {
                var texture = new Texture2D(64, 32, TextureFormat.RGBA32, false);
                texture.filterMode = FilterMode.Point;
                for (var y = 0; y < texture.height; y++)
                {
                    for (var x = 0; x < texture.width; x++)
                    {
                        var dx = Mathf.Abs(x - 31.5f) / 31.5f;
                        var dy = Mathf.Abs(y - 15.5f) / 15.5f;
                        texture.SetPixel(x, y, dx + dy <= 1f ? Color.white : Color.clear);
                    }
                }
                texture.Apply();
                File.WriteAllBytes(IsometricPreviewTilePath, texture.EncodeToPNG());
                AssetDatabase.ImportAsset(IsometricPreviewTilePath);
            }

            ConfigureSpriteImporter(IsometricPreviewTilePath, 64f, new Vector2(0.5f, 0.5f));
            return LoadSpriteAsset(IsometricPreviewTilePath);
        }

        private static Sprite LoadOrCreateCirclePreviewSprite()
        {
            const string path = "Assets/Generated/isometric-preview-circle.png";
            EnsureGeneratedDirectory();
            if (!File.Exists(path))
            {
                var texture = new Texture2D(48, 48, TextureFormat.RGBA32, false);
                texture.filterMode = FilterMode.Point;
                for (var y = 0; y < texture.height; y++)
                {
                    for (var x = 0; x < texture.width; x++)
                    {
                        var dx = (x - 23.5f) / 23f;
                        var dy = (y - 23.5f) / 23f;
                        texture.SetPixel(x, y, dx * dx + dy * dy <= 1f ? Color.white : Color.clear);
                    }
                }
                texture.Apply();
                File.WriteAllBytes(path, texture.EncodeToPNG());
                AssetDatabase.ImportAsset(path);
            }

            ConfigureSpriteImporter(path, 64f, new Vector2(0.5f, 0.5f));
            return LoadSpriteAsset(path);
        }

        private static Sprite LoadOrCreateUnitPreviewSprite()
        {
            const string path = "Assets/Generated/isometric-preview-unit.png";
            EnsureGeneratedDirectory();
            if (!File.Exists(path))
            {
                var texture = new Texture2D(48, 64, TextureFormat.RGBA32, false);
                texture.filterMode = FilterMode.Point;
                for (var y = 0; y < texture.height; y++)
                {
                    for (var x = 0; x < texture.width; x++)
                    {
                        var dx = (x - 23.5f) / 18f;
                        var dy = (y - 27f) / 27f;
                        texture.SetPixel(x, y, dx * dx + dy * dy <= 1f ? Color.white : Color.clear);
                    }
                }
                texture.Apply();
                File.WriteAllBytes(path, texture.EncodeToPNG());
                AssetDatabase.ImportAsset(path);
            }

            ConfigureSpriteImporter(path, 64f, new Vector2(0.5f, 0.12f));
            return LoadSpriteAsset(path);
        }

        private static void EnsureGeneratedDirectory()
        {
            if (!Directory.Exists("Assets/Generated"))
            {
                Directory.CreateDirectory("Assets/Generated");
            }
        }

        private static void ConfigureSpriteImporter(string path, float pixelsPerUnit, Vector2 pivot)
        {
            var importer = AssetImporter.GetAtPath(path) as TextureImporter;
            if (!importer) return;

            importer.textureType = TextureImporterType.Sprite;
            importer.spriteImportMode = SpriteImportMode.Single;
            importer.spritePixelsPerUnit = pixelsPerUnit;
            importer.filterMode = FilterMode.Point;
            var settings = new TextureImporterSettings();
            importer.ReadTextureSettings(settings);
            settings.spriteAlignment = (int)SpriteAlignment.Custom;
            settings.spritePivot = pivot;
            importer.SetTextureSettings(settings);
            importer.SaveAndReimport();
        }

        private static Sprite LoadSpriteAsset(string path)
        {
            var sprite = AssetDatabase.LoadAssetAtPath<Sprite>(path);
            if (sprite) return sprite;

            foreach (var asset in AssetDatabase.LoadAllAssetsAtPath(path))
            {
                if (asset is Sprite nestedSprite) return nestedSprite;
            }

            Debug.LogError($"Unable to load sprite preview asset at {path}.");
            return null;
        }

        private static void SetSceneView2D()
        {
            var sceneView = SceneView.lastActiveSceneView;
            if (!sceneView) return;

            sceneView.in2DMode = true;
            sceneView.LookAt(new Vector3(0f, 5f, 0f), Quaternion.identity, 9f);
            sceneView.Repaint();
        }

        private static void CreateHumanStarterVillageAuthoringMap()
        {
            var root = new GameObject("StaticMap_HumanStarterVillage");
            var map = root.AddComponent<MapAuthoring>();
            map.Configure("human_starter_village", "Asterfall Village", new Vector2(20f, 20f), new Vector2(8.5f, 10.5f));

            CreateGround(root.transform, "Terrain_Grass", new Vector3(10f, -0.08f, 10f), new Vector3(20f, 0.08f, 20f), new Color(0.23f, 0.38f, 0.27f, 1f));
            CreateGround(root.transform, "Stream_West", new Vector3(3.2f, -0.035f, 9.6f), new Vector3(2.2f, 0.035f, 15.5f), new Color(0.24f, 0.55f, 0.70f, 0.92f));
            CreateGround(root.transform, "Stream_Bend", new Vector3(5.4f, -0.032f, 4.2f), new Vector3(4.2f, 0.035f, 1.9f), new Color(0.24f, 0.55f, 0.70f, 0.92f));
            CreateGround(root.transform, "Plaza_Stone", new Vector3(9.2f, -0.025f, 10.5f), new Vector3(5.6f, 0.04f, 4.7f), new Color(0.46f, 0.49f, 0.45f, 1f));
            CreateGround(root.transform, "Road_ToGate", new Vector3(13.8f, -0.035f, 10.5f), new Vector3(8.2f, 0.04f, 1.6f), new Color(0.45f, 0.38f, 0.28f, 1f));
            CreateGround(root.transform, "Road_NorthHomes", new Vector3(9.2f, -0.034f, 14.3f), new Vector3(2.0f, 0.04f, 6.4f), new Color(0.41f, 0.36f, 0.28f, 1f));
            CreateGround(root.transform, "Bridge_Wood", new Vector3(3.3f, 0.05f, 10.5f), new Vector3(2.7f, 0.15f, 2.4f), new Color(0.42f, 0.28f, 0.17f, 1f));

            CreateZone(root.transform, "asterfall_square", "Asterfall Safe Zone", new Vector3(10.1f, 0.02f, 10f), new Vector2(14.6f, 13.6f), new Color(0.56f, 0.94f, 0.64f, 0.18f), false, false, true);

            CreateSpawn(root.transform, "human_spawn", new Vector3(8.5f, 0f, 10.5f), FactionAuthoring.Human);
            CreateNpc(root.transform, "village_elder", "Village Elder", "Asterfall Guide", "fortify_front", new Vector3(8.3f, 0f, 10.1f));
            CreateNpc(root.transform, "militia_captain", "Militia Captain", "Frontline Dispatcher", "abyss_culling,blood_pack", new Vector3(12.5f, 0f, 10.8f));
            CreateNpc(root.transform, "village_shop", "Supply Keeper", "Beginner Supply Shop", "", new Vector3(7.0f, 0f, 12.3f));
            CreateWarp(root.transform, "village_to_midgard", "Frontline Road", "midgard_front", new Vector3(18.2f, 0f, 10.6f), new Vector2(9f, 11f));

            CreateHouse(root.transform, "ElderHouse", new Vector3(6.2f, 0f, 7.0f), new Vector3(2.6f, 1.0f, 2.1f), new Color(0.49f, 0.35f, 0.23f, 1f), new Color(0.55f, 0.20f, 0.17f, 1f));
            CreateHouse(root.transform, "SupplyShop", new Vector3(6.4f, 0f, 13.9f), new Vector3(2.8f, 1.0f, 2.2f), new Color(0.45f, 0.32f, 0.22f, 1f), new Color(0.28f, 0.42f, 0.58f, 1f));
            CreateHouse(root.transform, "MilitiaHall", new Vector3(12.7f, 0f, 7.3f), new Vector3(3.4f, 1.1f, 2.2f), new Color(0.38f, 0.34f, 0.29f, 1f), new Color(0.48f, 0.21f, 0.18f, 1f));
            CreateHouse(root.transform, "CottageNorth", new Vector3(10.9f, 0f, 15.2f), new Vector3(2.4f, 0.9f, 1.9f), new Color(0.50f, 0.38f, 0.27f, 1f), new Color(0.53f, 0.28f, 0.18f, 1f));
            CreateVillageProp(root.transform, "Gate_Frontline", new Vector3(18.4f, 0.70f, 10.6f), new Vector3(0.75f, 1.4f, 2.8f), new Color(0.36f, 0.28f, 0.21f, 1f));

            CreateTrees(root.transform);
            CreateLamps(root.transform);
            CreateRocks(root.transform);
            CreateFenceLine(root.transform);
        }

        private static void CreateGround(Transform parent, string label, Vector3 position, Vector3 scale, Color color)
        {
            var ground = GameObject.CreatePrimitive(PrimitiveType.Cube);
            ground.name = label;
            ground.transform.SetParent(parent);
            ground.transform.position = position;
            ground.transform.localScale = scale;
            SetMaterial(ground, color);
        }

        private static void CreateVillageProp(Transform parent, string label, Vector3 position, Vector3 scale, Color color)
        {
            var prop = GameObject.CreatePrimitive(PrimitiveType.Cube);
            prop.name = $"Prop_{label}";
            prop.transform.SetParent(parent);
            prop.transform.position = position;
            prop.transform.localScale = scale;
            SetMaterial(prop, color);
        }

        private static void CreateHouse(Transform parent, string label, Vector3 basePosition, Vector3 bodyScale, Color bodyColor, Color roofColor)
        {
            var houseRoot = new GameObject($"House_{label}");
            houseRoot.transform.SetParent(parent);
            houseRoot.transform.position = basePosition;

            var body = GameObject.CreatePrimitive(PrimitiveType.Cube);
            body.name = "Body";
            body.transform.SetParent(houseRoot.transform);
            body.transform.localPosition = new Vector3(0f, bodyScale.y * 0.5f, 0f);
            body.transform.localScale = bodyScale;
            SetMaterial(body, bodyColor);

            var roof = GameObject.CreatePrimitive(PrimitiveType.Cube);
            roof.name = "Roof";
            roof.transform.SetParent(houseRoot.transform);
            roof.transform.localPosition = new Vector3(0f, bodyScale.y + 0.28f, 0f);
            roof.transform.localRotation = Quaternion.Euler(0f, 0f, 45f);
            roof.transform.localScale = new Vector3(bodyScale.x * 0.82f, 0.48f, bodyScale.z * 1.12f);
            SetMaterial(roof, roofColor);

            var door = GameObject.CreatePrimitive(PrimitiveType.Cube);
            door.name = "Door";
            door.transform.SetParent(houseRoot.transform);
            door.transform.localPosition = new Vector3(0f, 0.34f, -bodyScale.z * 0.51f);
            door.transform.localScale = new Vector3(0.48f, 0.68f, 0.05f);
            SetMaterial(door, new Color(0.20f, 0.14f, 0.09f, 1f));
        }

        private static void CreateTrees(Transform parent)
        {
            var positions = new[]
            {
                new Vector3(2.2f, 0f, 2.8f), new Vector3(4.7f, 0f, 2.4f), new Vector3(7.4f, 0f, 3.0f),
                new Vector3(14.9f, 0f, 3.2f), new Vector3(17.2f, 0f, 4.5f), new Vector3(17.0f, 0f, 16.3f),
                new Vector3(13.5f, 0f, 17.3f), new Vector3(5.2f, 0f, 17.1f), new Vector3(2.1f, 0f, 15.3f)
            };

            for (var i = 0; i < positions.Length; i++)
            {
                CreateTree(parent, $"Tree_{i}", positions[i]);
            }
        }

        private static void CreateTree(Transform parent, string label, Vector3 position)
        {
            var root = new GameObject(label);
            root.transform.SetParent(parent);
            root.transform.position = position;

            var trunk = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            trunk.name = "Trunk";
            trunk.transform.SetParent(root.transform);
            trunk.transform.localPosition = new Vector3(0f, 0.45f, 0f);
            trunk.transform.localScale = new Vector3(0.22f, 0.9f, 0.22f);
            SetMaterial(trunk, new Color(0.30f, 0.20f, 0.12f, 1f));

            var crown = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            crown.name = "Crown";
            crown.transform.SetParent(root.transform);
            crown.transform.localPosition = new Vector3(0f, 1.28f, 0f);
            crown.transform.localScale = new Vector3(1.05f, 0.82f, 1.05f);
            SetMaterial(crown, new Color(0.14f, 0.44f, 0.22f, 1f));
        }

        private static void CreateLamps(Transform parent)
        {
            CreateLamp(parent, new Vector3(7.0f, 0f, 9.2f));
            CreateLamp(parent, new Vector3(11.2f, 0f, 9.2f));
            CreateLamp(parent, new Vector3(7.0f, 0f, 11.8f));
            CreateLamp(parent, new Vector3(11.2f, 0f, 11.8f));
        }

        private static void CreateLamp(Transform parent, Vector3 position)
        {
            var post = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            post.name = "Prop_LampPost";
            post.transform.SetParent(parent);
            post.transform.position = position + Vector3.up * 0.55f;
            post.transform.localScale = new Vector3(0.08f, 1.1f, 0.08f);
            SetMaterial(post, new Color(0.18f, 0.13f, 0.09f, 1f));

            var light = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            light.name = "Prop_LampGlow";
            light.transform.SetParent(parent);
            light.transform.position = position + Vector3.up * 1.2f;
            light.transform.localScale = Vector3.one * 0.28f;
            SetMaterial(light, new Color(1f, 0.78f, 0.32f, 1f));
        }

        private static void CreateRocks(Transform parent)
        {
            var rocks = new[]
            {
                new Vector3(4.4f, 0.12f, 5.0f), new Vector3(3.6f, 0.12f, 13.8f), new Vector3(15.2f, 0.12f, 5.4f),
                new Vector3(16.1f, 0.12f, 13.9f), new Vector3(12.1f, 0.12f, 16.6f)
            };

            for (var i = 0; i < rocks.Length; i++)
            {
                var rock = GameObject.CreatePrimitive(PrimitiveType.Sphere);
                rock.name = $"Prop_Rock_{i}";
                rock.transform.SetParent(parent);
                rock.transform.position = rocks[i];
                rock.transform.localScale = new Vector3(0.55f, 0.25f, 0.42f);
                SetMaterial(rock, new Color(0.36f, 0.38f, 0.35f, 1f));
            }
        }

        private static void CreateFenceLine(Transform parent)
        {
            for (var i = 0; i < 7; i++)
            {
                CreateVillageProp(parent, $"Fence_North_{i}", new Vector3(5.0f + i * 1.6f, 0.28f, 17.1f), new Vector3(0.12f, 0.56f, 1.05f), new Color(0.30f, 0.22f, 0.15f, 1f));
            }

            for (var i = 0; i < 5; i++)
            {
                CreateVillageProp(parent, $"Fence_East_{i}", new Vector3(17.3f, 0.28f, 5.8f + i * 1.35f), new Vector3(1.05f, 0.56f, 0.12f), new Color(0.30f, 0.22f, 0.15f, 1f));
            }
        }

        private static void CreateMidgardAuthoringMap()
        {
            var root = new GameObject("StaticMap_MidgardFront");
            var map = root.AddComponent<MapAuthoring>();
            map.Configure("midgard_front", "Midgard Front", new Vector2(20f, 20f), new Vector2(9f, 11f));

            var ground = GameObject.CreatePrimitive(PrimitiveType.Cube);
            ground.name = "Ground_EditPreview";
            ground.transform.SetParent(root.transform);
            ground.transform.position = new Vector3(10f, -0.08f, 10f);
            ground.transform.localScale = new Vector3(20f, 0.08f, 20f);
            SetMaterial(ground, new Color(0.14f, 0.24f, 0.20f, 1f));

            CreateZone(root.transform, "spawn_sanctuary", "Spawn Sanctuary", new Vector3(9f, 0.02f, 11f), new Vector2(3f, 3f), new Color(0.56f, 0.94f, 0.64f, 0.32f), false, false, true);
            CreateZone(root.transform, "human_ruins", "Human Ruins", new Vector3(6f, 0.02f, 7f), new Vector2(6f, 8f), new Color(0.56f, 0.78f, 1f, 0.26f), false, true, false);
            CreateZone(root.transform, "abyss_front", "Abyss Front", new Vector3(14f, 0.02f, 9f), new Vector2(6f, 6f), new Color(0.88f, 0.36f, 0.42f, 0.26f), false, true, false);
            CreateZone(root.transform, "pvp_shrine", "PvP Shrine", new Vector3(15.8f, 0.02f, 15.8f), new Vector2(7.6f, 7.6f), new Color(0.88f, 0.72f, 0.28f, 0.24f), true, true, false);

            CreateSpawn(root.transform, "default_spawn", new Vector3(9f, 0f, 11f), FactionAuthoring.Neutral);
            CreateNpc(root.transform, "war_board", "War Board", "Sanctuary Notice Board", "fortify_front", new Vector3(9f, 0f, 10.4f));
            CreateNpc(root.transform, "scout_banner", "Scout Banner", "Abyss Front Orders", "abyss_culling,blood_pack", new Vector3(12.2f, 0f, 8.4f));
            CreateNpc(root.transform, "rune_archivist", "Rune Archivist", "Human Ruins Scholar", "rune_recovery,golem_breaker", new Vector3(7f, 0f, 7.5f));
            CreateWarp(root.transform, "midgard_to_rift", "Rift Gate", "rift_crossing", new Vector3(9f, 0f, 4.5f), new Vector2(9f, 11.5f));

            CreateMonster(root.transform, "Abyss Imp", FactionAuthoring.Demon, "Shadow", MonsterAggroAuthoring.Aggressive, new Vector3(13f, 0f, 8f), 5.5f, 7f, false);
            CreateMonster(root.transform, "Blood Wolf", FactionAuthoring.Demon, "Shadow", MonsterAggroAuthoring.Aggressive, new Vector3(14f, 0f, 11f), 5.8f, 7f, false);
            CreateMonster(root.transform, "Rune Golem", FactionAuthoring.Human, "Earth", MonsterAggroAuthoring.Retaliate, new Vector3(6f, 0f, 6f), 5.2f, 6.5f, false);
            CreateMonster(root.transform, "Fallen Soldier", FactionAuthoring.Human, "Neutral", MonsterAggroAuthoring.Retaliate, new Vector3(5f, 0f, 10f), 5.4f, 6.5f, false);
            CreateMonster(root.transform, "Ragnarok Herald", FactionAuthoring.Neutral, "Holy", MonsterAggroAuthoring.Aggressive, new Vector3(15f, 0f, 15f), 7f, 8f, true);
        }

        private static void CreateZone(Transform parent, string id, string label, Vector3 center, Vector2 size, Color color, bool pvp, bool aggro, bool isProtected)
        {
            var zone = GameObject.CreatePrimitive(PrimitiveType.Cube);
            zone.name = $"Zone_{label}";
            zone.transform.SetParent(parent);
            zone.transform.position = center;
            zone.transform.localScale = new Vector3(size.x, 0.04f, size.y);
            zone.AddComponent<ZoneMarker>().Configure(id, label, size, color, pvp, aggro, isProtected);
            SetMaterial(zone, color);
        }

        private static void CreateSpawn(Transform parent, string id, Vector3 position, FactionAuthoring faction)
        {
            var spawn = new GameObject($"Spawn_{id}");
            spawn.transform.SetParent(parent);
            spawn.transform.position = position;
            spawn.AddComponent<SpawnPointMarker>().Configure(id, faction);
        }

        private static void CreateNpc(Transform parent, string id, string label, string role, string quests, Vector3 position)
        {
            var npc = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            npc.name = $"NPC_{label}";
            npc.transform.SetParent(parent);
            npc.transform.position = position + Vector3.up * 0.45f;
            npc.transform.localScale = new Vector3(0.55f, 0.9f, 0.55f);
            npc.AddComponent<NpcMarker>().Configure(id, label, role, quests, "Quest authoring marker.");
            SetMaterial(npc, new Color(0.95f, 0.66f, 0.26f, 1f));
        }

        private static void CreateWarp(Transform parent, string id, string label, string targetMapId, Vector3 position, Vector2 target)
        {
            var warp = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            warp.name = $"Warp_{label}";
            warp.transform.SetParent(parent);
            warp.transform.position = position + Vector3.up * 0.05f;
            warp.transform.localScale = new Vector3(0.8f, 0.1f, 0.8f);
            warp.AddComponent<WarpMarker>().Configure(id, label, targetMapId, target);
            SetMaterial(warp, new Color(0.70f, 0.52f, 1f, 1f));
        }

        private static void CreateMonster(Transform parent, string label, FactionAuthoring faction, string element, MonsterAggroAuthoring mode, Vector3 position, float aggro, float leash, bool boss)
        {
            var monster = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            monster.name = $"MonsterSpawn_{label}";
            monster.transform.SetParent(parent);
            monster.transform.position = position + Vector3.up * 0.55f;
            monster.transform.localScale = boss ? Vector3.one * 1.35f : Vector3.one * 0.8f;
            monster.AddComponent<MonsterSpawnMarker>().Configure(label, faction, element, mode, aggro, leash, boss);
            SetMaterial(monster, faction == FactionAuthoring.Human ? new Color(0.38f, 0.68f, 1f, 1f) : faction == FactionAuthoring.Demon ? new Color(0.88f, 0.28f, 0.36f, 1f) : new Color(0.86f, 0.72f, 0.34f, 1f));
        }

        private static void SetMaterial(GameObject target, Color color)
        {
            var renderer = target.GetComponent<Renderer>();
            renderer.sharedMaterial = new Material(Shader.Find("Universal Render Pipeline/Lit"))
            {
                color = color
            };
        }
    }
}
