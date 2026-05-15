using System.Collections.Generic;
using System.IO;
using Eddaheim.Networking;
using UnityEngine;

namespace Eddaheim.Isometric2D
{
    public sealed class IsometricLoginHud2D : MonoBehaviour
    {
        private const string UsernameKey = "eddaheim.username";
        private const string PlayerNameKey = "eddaheim.playerName";
        private const string GenderKey = "eddaheim.gender";
        private const string FactionKey = "eddaheim.faction";
        private const string JobKey = "eddaheim.job";
        private const int MaxCharacters = 5;

        private enum AuthScreen { Login, Register, CharacterSelect, CreateCharacter }

        [SerializeField] private EddaheimSocketClient socketClient;

        private AuthScreen currentScreen = AuthScreen.Login;
        private string username = "";
        private string password = "";
        private string registerUsername = "";
        private string registerPassword = "";
        private string confirmPassword = "";
        private string accessCode = "";
        private string playerName = "UnityPilot";
        private string gender = "Female";
        private string faction = "Human";
        private string job = "Swordsman";
        private string status = "";
        private bool loading;
        private List<CharacterSummary> characters = new();
        private Vector2 characterListScroll;
        private string pendingDeleteCharacterId = "";
        private Texture2D backgroundTexture;
        private Texture2D panelTexture;
        private Texture2D overlayTexture;
        private Texture2D fieldTexture;
        private Texture2D buttonTexture;
        private Texture2D buttonHoverTexture;
        private Texture2D selectedTexture;
        private Texture2D cardTexture;
        private Texture2D circleTexture;
        private GUIStyle panelStyle;
        private GUIStyle statusStyle;
        private GUIStyle titleStyle;
        private GUIStyle labelStyle;
        private GUIStyle fieldStyle;
        private GUIStyle buttonStyle;
        private GUIStyle selectedButtonStyle;
        private GUIStyle cardStyle;
        private GUIStyle smallStyle;
        private EddaheimSocketClient subscribedClient;

        public bool IsShowingAuth => !socketClient || socketClient.LatestSnapshot == null;

        public void Configure(EddaheimSocketClient client)
        {
            socketClient = client;
            Subscribe(socketClient);
        }

        private void Awake()
        {
            username = PlayerPrefs.GetString(UsernameKey, username);
            registerUsername = username;
            playerName = PlayerPrefs.GetString(PlayerNameKey, playerName);
            gender = PlayerPrefs.GetString(GenderKey, gender);
            if (gender != "Male") gender = "Female";
            faction = PlayerPrefs.GetString(FactionKey, faction);
            job = PlayerPrefs.GetString(JobKey, job);
        }

        private void OnEnable()
        {
            Subscribe(socketClient);
        }

        private void OnDisable()
        {
            Unsubscribe();
        }

        private void OnGUI()
        {
            ResolveReferences();
            if (!IsShowingAuth) return;

            DrawBackground();

            switch (currentScreen)
            {
                case AuthScreen.Register:
                    DrawRegisterScreen();
                    break;
                case AuthScreen.CharacterSelect:
                    DrawCharacterSelectScreen();
                    break;
                case AuthScreen.CreateCharacter:
                    DrawCreateCharacterScreen();
                    break;
                default:
                    DrawLoginScreen();
                    break;
            }
        }

        private void DrawLoginScreen()
        {
            var rect = CenteredRect(430f, 340f);
            BeginPanel(rect);
            DrawTitle("Eddaheim Login");

            DrawLabel("Username");
            username = GUILayout.TextField(username, 64, GetFieldStyle(), GUILayout.Height(38f));
            DrawLabel("Password");
            password = GUILayout.PasswordField(password, '*', 128, GetFieldStyle(), GUILayout.Height(38f));

            GUILayout.Space(14f);
            DrawStatus();
            GUI.enabled = !loading && socketClient != null;
            if (GUILayout.Button("Login", GetButtonStyle(), GUILayout.Height(40f))) _ = LoginAsync();
            GUI.enabled = true;

            GUILayout.Space(8f);
            if (GUILayout.Button("Register New Account", GetButtonStyle(), GUILayout.Height(36f)))
            {
                registerUsername = username;
                currentScreen = AuthScreen.Register;
                status = "";
            }

            EndPanel();
        }

        private void DrawRegisterScreen()
        {
            var rect = CenteredRect(460f, 442f);
            BeginPanel(rect);
            DrawTitle("Create Account");

            DrawLabel("Username");
            registerUsername = GUILayout.TextField(registerUsername, 64, GetFieldStyle(), GUILayout.Height(36f));
            DrawLabel("Password");
            registerPassword = GUILayout.PasswordField(registerPassword, '*', 128, GetFieldStyle(), GUILayout.Height(36f));
            DrawLabel("Confirm Password");
            confirmPassword = GUILayout.PasswordField(confirmPassword, '*', 128, GetFieldStyle(), GUILayout.Height(36f));
            DrawLabel("Access Code");
            accessCode = GUILayout.TextField(accessCode, 64, GetFieldStyle(), GUILayout.Height(36f));

            GUILayout.Space(14f);
            DrawStatus();
            GUI.enabled = !loading && socketClient != null;
            if (GUILayout.Button("Create Account", GetButtonStyle(), GUILayout.Height(40f))) _ = RegisterAsync();
            GUI.enabled = true;

            if (GUILayout.Button("Back to Login", GetButtonStyle(), GUILayout.Height(36f)))
            {
                currentScreen = AuthScreen.Login;
                status = "";
            }

            EndPanel();
        }

        private void DrawCharacterSelectScreen()
        {
            var rowHeight = 78f;
            var maxHeight = Mathf.Max(360f, UnityEngine.Screen.height - 72f);
            var contentHeight = 176f + Mathf.Max(1, characters.Count) * (rowHeight + 10f);
            var rect = CenteredRect(Mathf.Min(700f, UnityEngine.Screen.width - 56f), Mathf.Min(maxHeight, contentHeight));
            BeginPanel(rect);
            DrawTitle("Select Character");
            var listHeight = Mathf.Max(96f, rect.height - 188f);

            if (characters.Count == 0)
            {
                GUILayout.BeginVertical(GetCardStyle(), GUILayout.Height(listHeight));
                GUILayout.FlexibleSpace();
                GUILayout.Label("No characters found. Create one.", GetLabelStyle());
                GUILayout.FlexibleSpace();
                GUILayout.EndVertical();
            }
            else
            {
                characterListScroll = GUILayout.BeginScrollView(characterListScroll, false, true, GUILayout.Height(listHeight));
                foreach (var character in characters)
                {
                    GUILayout.BeginHorizontal(GetCardStyle(), GUILayout.Height(rowHeight));
                    var portraitRect = GUILayoutUtility.GetRect(64f, 64f, GUILayout.Width(64f), GUILayout.Height(64f));
                    DrawMiniPortrait(portraitRect, character.Faction, character.Job, DisplayGender(character.Gender));
                    GUILayout.BeginVertical();
                    GUILayout.Label(character.Name, GetTitleStyle(), GUILayout.Height(26f));
                    GUILayout.Label($"Lv{character.Level}  {DisplayGender(character.Gender)}  /  {character.Faction} {character.Job}", GetSmallStyle(), GUILayout.Height(22f));
                    GUILayout.EndVertical();
                    if (GUILayout.Button("Play", GetButtonStyle(), GUILayout.Width(92f), GUILayout.Height(52f))) _ = PlayCharacterAsync(character);
                    if (GUILayout.Button(pendingDeleteCharacterId == character.CharacterId ? "Confirm" : "Delete", GetButtonStyle(), GUILayout.Width(92f), GUILayout.Height(52f))) _ = DeleteCharacterAsync(character);
                    GUILayout.EndHorizontal();
                    GUILayout.Space(10f);
                }
                GUILayout.EndScrollView();
            }

            GUILayout.Space(10f);
            DrawStatus();
            GUI.enabled = !loading && characters.Count < MaxCharacters;
            if (GUILayout.Button("+ New Character", GetButtonStyle(), GUILayout.Height(40f)))
            {
                currentScreen = AuthScreen.CreateCharacter;
                status = "";
            }
            GUI.enabled = true;
            if (characters.Count >= MaxCharacters)
            {
                GUILayout.Label($"Character limit reached ({MaxCharacters}). Delete one to create a new character.", GetStatusStyle(), GUILayout.MinHeight(22f));
            }
            if (GUILayout.Button("Logout", GetButtonStyle(), GUILayout.Height(36f)))
            {
                currentScreen = AuthScreen.Login;
                status = "";
            }

            EndPanel();
        }

        private void DrawCreateCharacterScreen()
        {
            var rect = CenteredRect(820f, 520f);
            GUI.Box(rect, GUIContent.none, GetPanelStyle());

            var formRect = new Rect(rect.x + 28f, rect.y + 28f, 388f, rect.height - 56f);
            var previewRect = new Rect(rect.x + 444f, rect.y + 32f, 348f, rect.height - 64f);

            GUILayout.BeginArea(formRect);
            DrawTitle("Create Character");

            DrawLabel("Character Name");
            playerName = GUILayout.TextField(playerName, 18, GetFieldStyle(), GUILayout.Height(38f));

            GUILayout.Space(14f);
            DrawLabel("Gender");
            GUILayout.BeginHorizontal();
            foreach (var option in new[] { "Female", "Male" })
            {
                if (GUILayout.Button(option, gender == option ? GetSelectedButtonStyle() : GetButtonStyle(), GUILayout.Height(38f))) gender = option;
            }
            GUILayout.EndHorizontal();

            GUILayout.Space(14f);
            DrawLabel("Class");
            GUILayout.BeginHorizontal();
            foreach (var option in new[] { "Swordsman", "Archer", "Mage", "Acolyte" })
            {
                if (GUILayout.Button(option, job == option ? GetSelectedButtonStyle() : GetButtonStyle(), GUILayout.Height(38f))) job = option;
            }
            GUILayout.EndHorizontal();

            GUILayout.Space(14f);
            DrawLabel("Faction");
            GUILayout.BeginHorizontal();
            if (GUILayout.Button("Human", faction == "Human" ? GetSelectedButtonStyle() : GetButtonStyle(), GUILayout.Height(38f))) faction = "Human";
            if (GUILayout.Button("Demon", faction == "Demon" ? GetSelectedButtonStyle() : GetButtonStyle(), GUILayout.Height(38f))) faction = "Demon";
            GUILayout.EndHorizontal();

            GUILayout.FlexibleSpace();
            DrawStatus();
            GUI.enabled = !loading && socketClient != null && socketClient.IsOnline;
            if (GUILayout.Button("Create Character", GetButtonStyle(), GUILayout.Height(42f))) _ = CreateCharacterAsync();
            GUI.enabled = true;

            if (GUILayout.Button("Back", GetButtonStyle(), GUILayout.Height(36f)))
            {
                currentScreen = AuthScreen.CharacterSelect;
                status = "";
            }

            GUILayout.EndArea();

            DrawPreviewPanel(previewRect);
        }

        private async System.Threading.Tasks.Task LoginAsync()
        {
            if (!socketClient) return;
            if (string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(password))
            {
                status = "Username and password are required.";
                return;
            }

            PlayerPrefs.SetString(UsernameKey, username.Trim());
            PlayerPrefs.Save();
            loading = true;
            status = "";
            await socketClient.ConnectAndListAsync(username.Trim(), password);
            loading = false;
        }

        private async System.Threading.Tasks.Task RegisterAsync()
        {
            if (!socketClient) return;
            if (string.IsNullOrWhiteSpace(registerUsername) || string.IsNullOrWhiteSpace(registerPassword) || string.IsNullOrWhiteSpace(confirmPassword) || string.IsNullOrWhiteSpace(accessCode))
            {
                status = "Username, password, confirm password, and access code are required.";
                return;
            }
            if (registerPassword != confirmPassword)
            {
                status = "Passwords do not match.";
                return;
            }
            if (registerPassword.Length < 8)
            {
                status = "Password must be at least 8 characters.";
                return;
            }

            loading = true;
            status = "";
            await socketClient.RegisterAsync(registerUsername.Trim(), registerPassword, confirmPassword, accessCode.Trim());
            loading = false;
        }

        private async System.Threading.Tasks.Task PlayCharacterAsync(CharacterSummary character)
        {
            if (!socketClient) return;
            loading = true;
            status = "";
            await socketClient.JoinAsync(new EddaheimJoinRequest(username.Trim(), password, "", "", "", "", "", character.CharacterId));
            loading = false;
        }

        private async System.Threading.Tasks.Task DeleteCharacterAsync(CharacterSummary character)
        {
            if (!socketClient || string.IsNullOrWhiteSpace(character.CharacterId)) return;
            if (pendingDeleteCharacterId != character.CharacterId)
            {
                pendingDeleteCharacterId = character.CharacterId;
                status = $"Press Confirm to delete {character.Name}.";
                return;
            }

            pendingDeleteCharacterId = "";
            loading = true;
            status = "";
            await socketClient.DeleteCharacterAsync(username.Trim(), password, "", character.CharacterId);
            loading = false;
        }

        private async System.Threading.Tasks.Task CreateCharacterAsync()
        {
            if (!socketClient) return;
            if (string.IsNullOrWhiteSpace(playerName))
            {
                status = "Character name is required.";
                return;
            }

            SaveCharacterDraft();
            loading = true;
            status = "";
            await socketClient.JoinAsync(new EddaheimJoinRequest(username.Trim(), password, "", playerName.Trim(), faction, job, gender));
            loading = false;
        }

        private void HandleCharacterList(List<CharacterSummary> list)
        {
            characters = list;
            pendingDeleteCharacterId = "";
            currentScreen = AuthScreen.CharacterSelect;
            status = "";
            loading = false;
        }

        private void HandleRegistered()
        {
            username = registerUsername.Trim();
            password = registerPassword;
            PlayerPrefs.SetString(UsernameKey, username);
            PlayerPrefs.Save();
            status = "Account created. Loading characters...";
            _ = LoginAsync();
        }

        private void HandleError(string error)
        {
            loading = false;
            status = error;
        }

        private void SaveCharacterDraft()
        {
            PlayerPrefs.SetString(PlayerNameKey, playerName.Trim());
            PlayerPrefs.SetString(GenderKey, gender);
            PlayerPrefs.SetString(FactionKey, faction);
            PlayerPrefs.SetString(JobKey, job);
            PlayerPrefs.Save();
        }

        private void DrawStatus()
        {
            var message = loading ? "Loading..." : status;
            if (string.IsNullOrEmpty(message)) return;
            GUILayout.Label(message, GetStatusStyle(), GUILayout.MinHeight(22f));
        }

        private void BeginPanel(Rect rect)
        {
            GUI.Box(rect, GUIContent.none, GetPanelStyle());
            GUILayout.BeginArea(new Rect(rect.x + 28f, rect.y + 26f, rect.width - 56f, rect.height - 52f));
        }

        private static void EndPanel()
        {
            GUILayout.EndArea();
        }

        private void DrawTitle(string text)
        {
            GUILayout.Label(text, GetTitleStyle(), GUILayout.Height(36f));
            GUILayout.Space(6f);
        }

        private void DrawLabel(string text)
        {
            GUILayout.Label(text, GetLabelStyle(), GUILayout.Height(24f));
        }

        private void DrawPreviewPanel(Rect rect)
        {
            GUI.Box(rect, GUIContent.none, GetCardStyle());
            GUI.Label(new Rect(rect.x + 20f, rect.y + 18f, rect.width - 40f, 28f), "Preview", GetTitleStyle());
            DrawCharacterModel(new Rect(rect.x + 74f, rect.y + 72f, 200f, 258f), faction, job, gender);
            GUI.Label(new Rect(rect.x + 26f, rect.y + rect.height - 96f, rect.width - 52f, 28f), playerName.Trim().Length > 0 ? playerName.Trim() : "Unnamed", GetTitleStyle());
            GUI.Label(new Rect(rect.x + 26f, rect.y + rect.height - 62f, rect.width - 52f, 24f), $"{gender} base body  /  {faction} {job}", GetSmallStyle());
        }

        private void DrawMiniPortrait(Rect rect, string portraitFaction, string portraitJob, string portraitGender)
        {
            DrawCharacterModel(new Rect(rect.x + 6f, rect.y + 3f, rect.width - 12f, rect.height - 6f), portraitFaction, portraitJob, portraitGender);
        }

        private void DrawCharacterModel(Rect rect, string modelFaction, string modelJob, string modelGender)
        {
            EnsureTextures();
            var skin = modelGender == "Male" ? new Color(0.78f, 0.57f, 0.43f, 1f) : new Color(0.90f, 0.67f, 0.52f, 1f);
            var hair = modelFaction == "Demon" ? new Color(0.18f, 0.08f, 0.13f, 1f) : new Color(0.13f, 0.20f, 0.16f, 1f);
            var eyes = modelJob == "Mage" ? new Color(0.35f, 0.92f, 0.65f, 1f) : ClassColor(modelJob);
            var baseWear = new Color(0.20f, 0.24f, 0.25f, 1f);
            var accent = ClassColor(modelJob);

            GUI.color = new Color(0f, 0f, 0f, 0.28f);
            GUI.DrawTexture(new Rect(rect.x + rect.width * 0.18f, rect.y + rect.height * 0.82f, rect.width * 0.64f, rect.height * 0.1f), circleTexture, ScaleMode.StretchToFill);

            DrawBodyBase(rect, skin, baseWear, modelGender);
            DrawHairLayer(rect, hair, modelGender);
            DrawEyeLayer(rect, eyes);
            DrawMouthLayer(rect, modelGender);
            DrawWeaponLayer(rect, accent, modelJob);

            GUI.color = Color.white;
        }

        private void DrawBodyBase(Rect rect, Color skin, Color baseWear, string modelGender)
        {
            var torsoWidth = modelGender == "Male" ? 0.38f : 0.33f;

            GUI.color = skin;
            GUI.DrawTexture(new Rect(rect.x + rect.width * 0.36f, rect.y + rect.height * 0.15f, rect.width * 0.28f, rect.width * 0.28f), circleTexture, ScaleMode.StretchToFill);
            GUI.DrawTexture(new Rect(rect.x + rect.width * (0.5f - torsoWidth * 0.5f), rect.y + rect.height * 0.38f, rect.width * torsoWidth, rect.height * 0.30f), circleTexture, ScaleMode.StretchToFill);
            GUI.DrawTexture(new Rect(rect.x + rect.width * 0.22f, rect.y + rect.height * 0.43f, rect.width * 0.20f, rect.height * 0.12f), circleTexture, ScaleMode.StretchToFill);
            GUI.DrawTexture(new Rect(rect.x + rect.width * 0.58f, rect.y + rect.height * 0.43f, rect.width * 0.20f, rect.height * 0.12f), circleTexture, ScaleMode.StretchToFill);
            GUI.DrawTexture(new Rect(rect.x + rect.width * 0.34f, rect.y + rect.height * 0.63f, rect.width * 0.13f, rect.height * 0.18f), circleTexture, ScaleMode.StretchToFill);
            GUI.DrawTexture(new Rect(rect.x + rect.width * 0.53f, rect.y + rect.height * 0.63f, rect.width * 0.13f, rect.height * 0.18f), circleTexture, ScaleMode.StretchToFill);

            GUI.color = baseWear;
            GUI.DrawTexture(new Rect(rect.x + rect.width * 0.36f, rect.y + rect.height * 0.43f, rect.width * 0.28f, rect.height * 0.16f), circleTexture, ScaleMode.StretchToFill);
            GUI.DrawTexture(new Rect(rect.x + rect.width * 0.37f, rect.y + rect.height * 0.59f, rect.width * 0.26f, rect.height * 0.10f), circleTexture, ScaleMode.StretchToFill);
        }

        private void DrawHairLayer(Rect rect, Color hair, string modelGender)
        {
            GUI.color = hair;
            GUI.DrawTexture(new Rect(rect.x + rect.width * 0.32f, rect.y + rect.height * 0.10f, rect.width * 0.36f, rect.width * 0.18f), circleTexture, ScaleMode.StretchToFill);
            if (modelGender != "Male")
            {
                GUI.DrawTexture(new Rect(rect.x + rect.width * 0.26f, rect.y + rect.height * 0.23f, rect.width * 0.13f, rect.height * 0.32f), circleTexture, ScaleMode.StretchToFill);
            }
        }

        private void DrawEyeLayer(Rect rect, Color eyes)
        {
            GUI.color = eyes;
            GUI.DrawTexture(new Rect(rect.x + rect.width * 0.43f, rect.y + rect.height * 0.25f, rect.width * 0.045f, rect.height * 0.035f), circleTexture, ScaleMode.StretchToFill);
            GUI.DrawTexture(new Rect(rect.x + rect.width * 0.52f, rect.y + rect.height * 0.25f, rect.width * 0.045f, rect.height * 0.035f), circleTexture, ScaleMode.StretchToFill);
        }

        private void DrawMouthLayer(Rect rect, string modelGender)
        {
            GUI.color = modelGender == "Male" ? new Color(0.30f, 0.12f, 0.10f, 1f) : new Color(0.52f, 0.20f, 0.24f, 1f);
            GUI.DrawTexture(new Rect(rect.x + rect.width * 0.465f, rect.y + rect.height * 0.315f, rect.width * 0.07f, rect.height * 0.018f), circleTexture, ScaleMode.StretchToFill);
        }

        private void DrawWeaponLayer(Rect rect, Color accent, string modelJob)
        {
            GUI.color = accent;
            if (modelJob == "Archer")
            {
                GUI.DrawTexture(new Rect(rect.x + rect.width * 0.73f, rect.y + rect.height * 0.32f, rect.width * 0.045f, rect.height * 0.34f), fieldTexture, ScaleMode.StretchToFill);
                return;
            }

            if (modelJob == "Mage" || modelJob == "Acolyte")
            {
                GUI.DrawTexture(new Rect(rect.x + rect.width * 0.74f, rect.y + rect.height * 0.25f, rect.width * 0.04f, rect.height * 0.48f), fieldTexture, ScaleMode.StretchToFill);
                GUI.DrawTexture(new Rect(rect.x + rect.width * 0.70f, rect.y + rect.height * 0.19f, rect.width * 0.12f, rect.width * 0.12f), circleTexture, ScaleMode.StretchToFill);
                return;
            }

            GUI.DrawTexture(new Rect(rect.x + rect.width * 0.73f, rect.y + rect.height * 0.30f, rect.width * 0.05f, rect.height * 0.40f), fieldTexture, ScaleMode.StretchToFill);
        }

        private static string DisplayGender(string value)
        {
            return value == "Male" ? "Male" : "Female";
        }

        private static Color ClassColor(string className)
        {
            if (className == "Archer") return new Color(0.48f, 0.78f, 0.42f, 1f);
            if (className == "Mage") return new Color(0.50f, 0.52f, 0.95f, 1f);
            if (className == "Acolyte") return new Color(0.92f, 0.76f, 0.40f, 1f);
            return new Color(0.70f, 0.78f, 0.86f, 1f);
        }

        private void ResolveReferences()
        {
            if (!socketClient) socketClient = FindFirstObjectByType<EddaheimSocketClient>();
            Subscribe(socketClient);
        }

        private void Subscribe(EddaheimSocketClient client)
        {
            if (!client || subscribedClient == client) return;
            Unsubscribe();
            subscribedClient = client;
            subscribedClient.ErrorReceived += HandleError;
            subscribedClient.CharacterListReceived += HandleCharacterList;
            subscribedClient.RegisteredReceived += HandleRegistered;
        }

        private void Unsubscribe()
        {
            if (!subscribedClient) return;
            subscribedClient.ErrorReceived -= HandleError;
            subscribedClient.CharacterListReceived -= HandleCharacterList;
            subscribedClient.RegisteredReceived -= HandleRegistered;
            subscribedClient = null;
        }

        private void DrawBackground()
        {
            EnsureTextures();
            if (backgroundTexture)
            {
                GUI.DrawTexture(new Rect(0f, 0f, UnityEngine.Screen.width, UnityEngine.Screen.height), backgroundTexture, ScaleMode.ScaleAndCrop);
            }

            GUI.DrawTexture(new Rect(0f, 0f, UnityEngine.Screen.width, UnityEngine.Screen.height), overlayTexture, ScaleMode.StretchToFill);
        }

        private GUIStyle GetPanelStyle()
        {
            EnsureTextures();
            if (panelStyle != null) return panelStyle;

            panelStyle = new GUIStyle(GUI.skin.box)
            {
                normal = { background = panelTexture, textColor = Color.white },
                fontStyle = FontStyle.Bold,
                alignment = TextAnchor.UpperCenter,
                padding = new RectOffset(16, 16, 28, 16),
            };
            return panelStyle;
        }

        private GUIStyle GetStatusStyle()
        {
            if (statusStyle != null) return statusStyle;

            statusStyle = new GUIStyle(GUI.skin.label)
            {
                normal = { textColor = new Color(1f, 0.84f, 0.38f, 1f) },
                wordWrap = true,
                fontStyle = FontStyle.Bold,
                alignment = TextAnchor.MiddleLeft,
            };
            return statusStyle;
        }

        private GUIStyle GetTitleStyle()
        {
            if (titleStyle != null) return titleStyle;

            titleStyle = new GUIStyle(GUI.skin.label)
            {
                normal = { textColor = Color.white },
                fontSize = 22,
                fontStyle = FontStyle.Bold,
                alignment = TextAnchor.MiddleCenter,
                wordWrap = true,
            };
            return titleStyle;
        }

        private GUIStyle GetLabelStyle()
        {
            if (labelStyle != null) return labelStyle;

            labelStyle = new GUIStyle(GUI.skin.label)
            {
                normal = { textColor = new Color(0.86f, 0.90f, 0.92f, 1f) },
                fontSize = 15,
                fontStyle = FontStyle.Bold,
            };
            return labelStyle;
        }

        private GUIStyle GetSmallStyle()
        {
            if (smallStyle != null) return smallStyle;

            smallStyle = new GUIStyle(GUI.skin.label)
            {
                normal = { textColor = new Color(0.72f, 0.80f, 0.82f, 1f) },
                fontSize = 13,
                wordWrap = true,
            };
            return smallStyle;
        }

        private GUIStyle GetFieldStyle()
        {
            EnsureTextures();
            if (fieldStyle != null) return fieldStyle;

            fieldStyle = new GUIStyle(GUI.skin.textField)
            {
                normal = { background = fieldTexture, textColor = Color.white },
                focused = { background = fieldTexture, textColor = Color.white },
                hover = { background = fieldTexture, textColor = Color.white },
                fontSize = 15,
                padding = new RectOffset(12, 12, 8, 8),
            };
            return fieldStyle;
        }

        private GUIStyle GetButtonStyle()
        {
            EnsureTextures();
            if (buttonStyle != null) return buttonStyle;

            buttonStyle = new GUIStyle(GUI.skin.button)
            {
                normal = { background = buttonTexture, textColor = Color.white },
                hover = { background = buttonHoverTexture, textColor = Color.white },
                active = { background = selectedTexture, textColor = Color.white },
                fontSize = 15,
                fontStyle = FontStyle.Bold,
                alignment = TextAnchor.MiddleCenter,
                padding = new RectOffset(12, 12, 8, 8),
            };
            return buttonStyle;
        }

        private GUIStyle GetSelectedButtonStyle()
        {
            EnsureTextures();
            if (selectedButtonStyle != null) return selectedButtonStyle;

            selectedButtonStyle = new GUIStyle(GetButtonStyle())
            {
                normal = { background = selectedTexture, textColor = Color.white },
                hover = { background = selectedTexture, textColor = Color.white },
            };
            return selectedButtonStyle;
        }

        private GUIStyle GetCardStyle()
        {
            EnsureTextures();
            if (cardStyle != null) return cardStyle;

            cardStyle = new GUIStyle(GUI.skin.box)
            {
                normal = { background = cardTexture, textColor = Color.white },
                padding = new RectOffset(14, 14, 10, 10),
            };
            return cardStyle;
        }

        private void EnsureTextures()
        {
            if (!panelTexture) panelTexture = MakeTexture(new Color(0.05f, 0.10f, 0.12f, 0.88f));
            if (!overlayTexture) overlayTexture = MakeTexture(new Color(0.02f, 0.03f, 0.035f, 0.36f));
            if (!fieldTexture) fieldTexture = MakeTexture(new Color(0.04f, 0.07f, 0.08f, 0.86f));
            if (!buttonTexture) buttonTexture = MakeTexture(new Color(0.18f, 0.27f, 0.30f, 0.94f));
            if (!buttonHoverTexture) buttonHoverTexture = MakeTexture(new Color(0.24f, 0.36f, 0.40f, 0.96f));
            if (!selectedTexture) selectedTexture = MakeTexture(new Color(0.36f, 0.56f, 0.62f, 0.98f));
            if (!cardTexture) cardTexture = MakeTexture(new Color(0.04f, 0.08f, 0.09f, 0.62f));
            if (!circleTexture) circleTexture = MakeCircleTexture(64, Color.white);
            if (backgroundTexture) return;

            foreach (var path in BackgroundPaths())
            {
                if (!File.Exists(path)) continue;
                var texture = new Texture2D(2, 2, TextureFormat.RGBA32, false);
                if (texture.LoadImage(File.ReadAllBytes(path)))
                {
                    texture.name = "EddaheimLoginBackground";
                    backgroundTexture = texture;
                    return;
                }

                Destroy(texture);
            }
        }

        private static IEnumerable<string> BackgroundPaths()
        {
            yield return Path.Combine(Application.dataPath, "Generated/UI/back-ground.png");
            yield return Path.GetFullPath(Path.Combine(Application.dataPath, "../../assets/back-ground.png"));
        }

        private static Texture2D MakeTexture(Color color)
        {
            var texture = new Texture2D(1, 1, TextureFormat.RGBA32, false);
            texture.SetPixel(0, 0, color);
            texture.Apply();
            return texture;
        }

        private static Texture2D MakeCircleTexture(int size, Color color)
        {
            var texture = new Texture2D(size, size, TextureFormat.RGBA32, false);
            var center = (size - 1) * 0.5f;
            var radius = size * 0.48f;
            for (var y = 0; y < size; y++)
            {
                for (var x = 0; x < size; x++)
                {
                    var dx = x - center;
                    var dy = y - center;
                    texture.SetPixel(x, y, dx * dx + dy * dy <= radius * radius ? color : Color.clear);
                }
            }

            texture.Apply();
            return texture;
        }

        private static Rect CenteredRect(float width, float height)
        {
            return new Rect((UnityEngine.Screen.width - width) * 0.5f, (UnityEngine.Screen.height - height) * 0.5f, width, height);
        }
    }
}
