using Eddaheim.Networking;
using UnityEngine;

namespace Eddaheim.Isometric2D
{
    public sealed class IsometricHud2D : MonoBehaviour
    {
        [SerializeField] private EddaheimSocketClient socketClient;
        [SerializeField] private IsometricWorldPresenter2D worldPresenter;
        [SerializeField] private IsometricInput2D input;
        [SerializeField] private IsometricLoginHud2D loginHud;

        public void Configure(EddaheimSocketClient client, IsometricWorldPresenter2D presenter, IsometricInput2D input2D)
        {
            socketClient = client;
            worldPresenter = presenter;
            input = input2D;
        }

        private void OnGUI()
        {
            ResolveReferences();
            EnsureLoginHud();
            if (loginHud && loginHud.IsShowingAuth) return;

            var local = worldPresenter ? worldPresenter.LocalPlayer : null;
            GUI.Box(new Rect(12, 12, 300, 126), "Eddaheim 2D");
            GUI.Label(new Rect(24, 40, 250, 20), $"Network: {(socketClient ? socketClient.Status : "Missing")}");
            GUI.Label(new Rect(24, 60, 250, 20), local != null ? $"{local.Name} | {local.MapId}" : "Waiting for snapshot...");
            GUI.Label(new Rect(24, 80, 250, 20), $"Target: {(input ? input.SelectedTargetName : "None")}");
            GUI.Label(new Rect(24, 100, 270, 20), $"Use: {(input ? input.SelectedInteractableName : "None")}");
            GUI.Label(new Rect(24, 120, 270, 20), input ? input.LastInputStatus : "");

            GUI.Box(new Rect(Screen.width - 284, Screen.height - 104, 272, 92), "Controls");
            GUI.Label(new Rect(Screen.width - 272, Screen.height - 76, 250, 20), "WASD move | Click target/use");
            GUI.Label(new Rect(Screen.width - 272, Screen.height - 56, 250, 20), "1 attack | 2 skill | E interact");
            GUI.Label(new Rect(Screen.width - 272, Screen.height - 36, 250, 20), "B wall | T turret at cursor");
        }

        private void ResolveReferences()
        {
            if (!socketClient) socketClient = FindFirstObjectByType<EddaheimSocketClient>();
            if (!worldPresenter) worldPresenter = FindFirstObjectByType<IsometricWorldPresenter2D>();
            if (!input) input = FindFirstObjectByType<IsometricInput2D>();
            if (!loginHud) loginHud = FindFirstObjectByType<IsometricLoginHud2D>();
        }

        private void EnsureLoginHud()
        {
            if (loginHud || !socketClient || socketClient.LatestSnapshot != null) return;

            loginHud = socketClient.GetComponent<IsometricLoginHud2D>();
            if (!loginHud)
            {
                loginHud = socketClient.gameObject.AddComponent<IsometricLoginHud2D>();
            }
            loginHud.Configure(socketClient);
        }
    }
}
