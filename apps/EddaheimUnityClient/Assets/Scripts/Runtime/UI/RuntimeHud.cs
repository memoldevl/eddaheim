using Eddaheim.CameraRig;
using Eddaheim.Networking;
using Eddaheim.World;
using UnityEngine;

namespace Eddaheim.UI
{
    public sealed class RuntimeHud : MonoBehaviour
    {
        [SerializeField] private EddaheimSocketClient socketClient;
        [SerializeField] private EddaheimWorldPresenter worldPresenter;
        [SerializeField] private ClickMoveInput clickMoveInput;
        [SerializeField] private IsometricCameraRig cameraRig;

        private GUIStyle panelStyle;
        private GUIStyle darkPanelStyle;
        private GUIStyle titleStyle;
        private GUIStyle smallStyle;
        private GUIStyle labelStyle;
        private GUIStyle iconStyle;
        private GUIStyle questTabStyle;
        private GUIStyle activeQuestTabStyle;
        private Texture2D panelTexture;
        private Texture2D darkPanelTexture;
        private Texture2D softTexture;
        private Texture2D hpTexture;
        private Texture2D mpTexture;
        private Texture2D expTexture;

        public void Configure(EddaheimSocketClient client, EddaheimWorldPresenter presenter, ClickMoveInput input, IsometricCameraRig rig)
        {
            socketClient = client;
            worldPresenter = presenter;
            clickMoveInput = input;
            cameraRig = rig;
        }

        private void Reset()
        {
            socketClient = FindFirstObjectByType<EddaheimSocketClient>();
            worldPresenter = FindFirstObjectByType<EddaheimWorldPresenter>();
            clickMoveInput = FindFirstObjectByType<ClickMoveInput>();
            cameraRig = FindFirstObjectByType<IsometricCameraRig>();
        }

        private void OnGUI()
        {
            ResolveMissingReferences();
            EnsureStyles();

            var local = worldPresenter ? worldPresenter.LocalPlayer : null;
            DrawTopLeftCharacter(local);
            DrawQuestPanel();
            DrawTopActionMenu();
            DrawMiniMap(local);
            DrawRightUtilityButtons();
            DrawCombatControls();
            DrawChatPanel();

            if (local == null)
            {
                DrawCenteredNotice();
            }
        }

        private void DrawTopLeftCharacter(EntityState local)
        {
            DrawPanel(new Rect(14, 12, 344, 124), false);
            DrawAvatar(new Rect(25, 23, 86, 86), local);

            GUI.Label(new Rect(120, 18, 160, 28), local?.Name ?? "Connecting", titleStyle);
            GUI.Label(new Rect(120, 48, 56, 24), "Base", smallStyle);
            GUI.Label(new Rect(176, 48, 52, 24), $"{Mathf.Max(1, local?.Level ?? 1)}", titleStyle);
            GUI.Label(new Rect(238, 48, 40, 24), "Job", smallStyle);
            GUI.Label(new Rect(276, 48, 50, 24), local?.Job ?? "-", smallStyle);

            var hpRatio = local != null && local.MaxHp > 0 ? Mathf.Clamp01(local.Hp / local.MaxHp) : 0f;
            DrawBar(new Rect(120, 78, 190, 15), hpRatio, hpTexture, "HP");
            DrawBar(new Rect(120, 98, 150, 10), local != null ? 0.72f : 0f, mpTexture, "MP");

            GUI.Label(new Rect(25, 111, 310, 22), $"Network: {(socketClient ? socketClient.Status : "Missing")}  |  {(local?.Faction ?? "-")} {local?.MapId ?? ""}", smallStyle);
        }

        private void DrawQuestPanel()
        {
            DrawPanel(new Rect(18, 218, 396, 360), true);
            GUI.Box(new Rect(36, 236, 118, 44), "Quest", activeQuestTabStyle);
            GUI.Box(new Rect(164, 236, 100, 44), "Misc", questTabStyle);
            GUI.Box(new Rect(274, 236, 118, 44), "Adventure", questTabStyle);

            GUI.Label(new Rect(42, 296, 342, 30), "Coming Soon: Statue", titleStyle);
            GUI.Label(new Rect(42, 334, 330, 24), "[Story] The Twilight of Midgard", titleStyle);
            GUI.Label(new Rect(42, 364, 330, 26), "Defeat Abyss Imps: 2/3", labelStyle);
            GUI.Label(new Rect(42, 392, 330, 54), "Secure the Abyss Front by defeating demon scouts.", labelStyle);
            GUI.Label(new Rect(42, 462, 330, 24), "[Adventure] Posted Quest", titleStyle);
            GUI.Label(new Rect(42, 492, 330, 26), "Craft a Wall Kit: 0/1", labelStyle);
            GUI.Label(new Rect(42, 520, 330, 44), "Prepare defenses for the next rift wave.", labelStyle);
        }

        private void DrawTopActionMenu()
        {
            var labels = new[] { "Wish", "RO Shop", "Trade", "Auction", "Reward", "Skill", "Daily", "Event", "Guide", "Pass" };
            var startX = Mathf.Max(430, Screen.width - 860);
            for (var index = 0; index < labels.Length; index++)
            {
                var row = index < 6 ? 0 : 1;
                var col = index < 6 ? index : index - 6;
                var rect = new Rect(startX + col * 112, 14 + row * 82, 92, 74);
                DrawIconButton(rect, IconGlyph(labels[index]), labels[index], index % 3 == 0);
            }
        }

        private void DrawMiniMap(EntityState local)
        {
            var size = 162f;
            var rect = new Rect(Screen.width - size - 18, 20, size, size);
            DrawPanel(rect, true);
            GUI.Label(new Rect(rect.x + 12, rect.y + 8, rect.width - 24, 24), local?.MapId ?? "Map", titleStyle);

            var center = new Vector2(rect.x + rect.width * 0.5f, rect.y + rect.height * 0.57f);
            GUI.DrawTexture(new Rect(center.x - 52, center.y - 52, 104, 104), softTexture);
            GUI.Label(new Rect(center.x - 17, center.y - 18, 34, 30), "P", titleStyle);

            var snapshot = socketClient ? socketClient.LatestSnapshot : null;
            var monsters = snapshot?.World?.Monsters?.Count ?? 0;
            GUI.Label(new Rect(rect.x + 18, rect.y + rect.height - 34, rect.width - 36, 22), $"Monsters {monsters}", smallStyle);
        }

        private void DrawRightUtilityButtons()
        {
            var x = Screen.width - 300;
            var y = 214f;
            DrawIconButton(new Rect(x, y, 86, 76), "B", "Backpack", true);
            DrawIconButton(new Rect(x + 100, y, 86, 76), "C", "Cancel", false);
            DrawIconButton(new Rect(x + 200, y, 86, 76), "M", "Menu", false);

            DrawPanel(new Rect(Screen.width - 402, 342, 370, 118), true);
            GUI.Label(new Rect(Screen.width - 386, 354, 330, 24), $"Target: {(clickMoveInput ? clickMoveInput.SelectedTargetName : "None")}", titleStyle);
            GUI.Label(new Rect(Screen.width - 386, 386, 330, 24), clickMoveInput ? clickMoveInput.LastInputStatus : "Input missing", labelStyle);
            GUI.Label(new Rect(Screen.width - 386, 416, 330, 24), cameraRig ? cameraRig.Status : "Camera missing", smallStyle);
        }

        private void DrawCombatControls()
        {
            var baseX = Screen.width - 308;
            var baseY = Screen.height - 230;
            DrawCircleButton(new Rect(baseX + 150, baseY + 28, 126, 126), "ATK", "1");
            DrawCircleButton(new Rect(baseX + 50, baseY + 126, 90, 90), "SKL", "2");
            DrawCircleButton(new Rect(baseX + 192, baseY + 154, 82, 82), "TGT", "Click");
            DrawCircleButton(new Rect(28, Screen.height - 184, 142, 142), "MOVE", "WASD");
        }

        private void DrawChatPanel()
        {
            var width = Mathf.Min(620f, Screen.width * 0.42f);
            var rect = new Rect(Screen.width * 0.34f, Screen.height - 148, width, 126);
            DrawPanel(rect, true);
            GUI.Label(new Rect(rect.x + 16, rect.y + 12, rect.width - 32, 24), "World", titleStyle);
            GUI.Label(new Rect(rect.x + 18, rect.y + 44, rect.width - 36, 24), "System: Unity client connected.", labelStyle);
            GUI.Label(new Rect(rect.x + 18, rect.y + 70, rect.width - 36, 24), "World  Ari: LFP Abyss Front", labelStyle);
            GUI.Label(new Rect(rect.x + 18, rect.y + 96, rect.width - 36, 24), "World  RuneScout: selling Rune Shard", labelStyle);
        }

        private void DrawCenteredNotice()
        {
            var rect = new Rect(Screen.width * 0.5f - 210, Screen.height * 0.5f - 46, 420, 92);
            DrawPanel(rect, true);
            GUI.Label(new Rect(rect.x + 24, rect.y + 18, rect.width - 48, 28), "Waiting for server snapshot", titleStyle);
            GUI.Label(new Rect(rect.x + 24, rect.y + 50, rect.width - 48, 24), "Start the Node server, then press Play again if needed.", labelStyle);
        }

        private void DrawAvatar(Rect rect, EntityState local)
        {
            GUI.DrawTexture(rect, softTexture);
            GUI.Label(new Rect(rect.x, rect.y + 14, rect.width, 40), local?.Faction == "Demon" ? "D" : "H", new GUIStyle(titleStyle)
            {
                fontSize = 34,
                alignment = TextAnchor.MiddleCenter
            });
            GUI.Label(new Rect(rect.x, rect.y + 54, rect.width, 22), local?.Job ?? "Hero", smallStyle);
        }

        private void DrawIconButton(Rect rect, string glyph, string label, bool alert)
        {
            DrawPanel(rect, false);
            GUI.Label(new Rect(rect.x, rect.y + 7, rect.width, 32), glyph, iconStyle);
            GUI.Label(new Rect(rect.x + 2, rect.y + 43, rect.width - 4, 24), label, smallStyle);
            if (alert) GUI.DrawTexture(new Rect(rect.xMax - 18, rect.y + 7, 10, 10), hpTexture);
        }

        private void DrawCircleButton(Rect rect, string text, string hint)
        {
            GUI.DrawTexture(rect, softTexture);
            GUI.Label(new Rect(rect.x, rect.y + rect.height * 0.28f, rect.width, 32), text, iconStyle);
            GUI.Label(new Rect(rect.x, rect.y + rect.height * 0.58f, rect.width, 24), hint, smallStyle);
        }

        private void DrawPanel(Rect rect, bool dark)
        {
            GUI.Box(rect, GUIContent.none, dark ? darkPanelStyle : panelStyle);
        }

        private void DrawBar(Rect rect, float value, Texture2D fill, string label)
        {
            GUI.DrawTexture(rect, darkPanelTexture);
            GUI.DrawTexture(new Rect(rect.x, rect.y, rect.width * Mathf.Clamp01(value), rect.height), fill);
            GUI.Label(new Rect(rect.x + 6, rect.y - 3, rect.width - 12, rect.height + 6), label, smallStyle);
        }

        private string IconGlyph(string label)
        {
            return label switch
            {
                "Wish" => "W",
                "RO Shop" => "$",
                "Trade" => "T",
                "Auction" => "A",
                "Reward" => "R",
                "Skill" => "S",
                "Daily" => "D",
                "Event" => "E",
                "Guide" => "G",
                "Pass" => "P",
                _ => "?"
            };
        }

        private void EnsureStyles()
        {
            if (panelStyle != null) return;

            panelTexture = MakeTexture(new Color(0.94f, 0.97f, 1f, 0.72f));
            darkPanelTexture = MakeTexture(new Color(0.06f, 0.05f, 0.04f, 0.42f));
            softTexture = MakeTexture(new Color(0.85f, 0.93f, 1f, 0.68f));
            hpTexture = MakeTexture(new Color(0.88f, 0.30f, 0.35f, 0.92f));
            mpTexture = MakeTexture(new Color(0.25f, 0.62f, 1f, 0.92f));
            expTexture = MakeTexture(new Color(0.64f, 0.90f, 0.36f, 0.92f));

            panelStyle = BoxStyle(panelTexture, 12);
            darkPanelStyle = BoxStyle(darkPanelTexture, 12);
            titleStyle = TextStyle(22, FontStyle.Bold, Color.white, TextAnchor.MiddleLeft);
            labelStyle = TextStyle(18, FontStyle.Normal, Color.white, TextAnchor.UpperLeft);
            smallStyle = TextStyle(15, FontStyle.Bold, Color.white, TextAnchor.MiddleCenter);
            iconStyle = TextStyle(26, FontStyle.Bold, Color.white, TextAnchor.MiddleCenter);
            questTabStyle = BoxStyle(MakeTexture(new Color(0.90f, 0.95f, 1f, 0.54f)), 8);
            activeQuestTabStyle = BoxStyle(MakeTexture(new Color(0.64f, 0.78f, 1f, 0.84f)), 8);
        }

        private static GUIStyle BoxStyle(Texture2D texture, int padding)
        {
            return new GUIStyle(GUI.skin.box)
            {
                normal = { background = texture },
                border = new RectOffset(8, 8, 8, 8),
                padding = new RectOffset(padding, padding, padding, padding)
            };
        }

        private static GUIStyle TextStyle(int size, FontStyle fontStyle, Color color, TextAnchor alignment)
        {
            return new GUIStyle(GUI.skin.label)
            {
                fontSize = size,
                fontStyle = fontStyle,
                normal = { textColor = color },
                alignment = alignment,
                wordWrap = true
            };
        }

        private static Texture2D MakeTexture(Color color)
        {
            var texture = new Texture2D(1, 1);
            texture.SetPixel(0, 0, color);
            texture.Apply();
            return texture;
        }

        private void ResolveMissingReferences()
        {
            if (!socketClient) socketClient = FindFirstObjectByType<EddaheimSocketClient>();
            if (!worldPresenter) worldPresenter = FindFirstObjectByType<EddaheimWorldPresenter>();
            if (!clickMoveInput) clickMoveInput = FindFirstObjectByType<ClickMoveInput>();
            if (!cameraRig) cameraRig = FindFirstObjectByType<IsometricCameraRig>();
        }
    }
}
