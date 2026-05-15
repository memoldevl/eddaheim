using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Net.WebSockets;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using UnityEngine;

namespace Eddaheim.Networking
{
    public sealed class EddaheimSocketClient : MonoBehaviour
    {
        [Header("Connection")]
        [SerializeField] private string serverUrl = "ws://localhost:5174/ws";

        private readonly ConcurrentQueue<GameSnapshot> snapshots = new();
        private readonly ConcurrentQueue<List<CharacterSummary>> characterLists = new();
        private readonly ConcurrentQueue<string> errors = new();
        private readonly ConcurrentQueue<bool> registrations = new();
        private ClientWebSocket socket;
        private CancellationTokenSource cancellation;

        public event Action<GameSnapshot> SnapshotReceived;
        public event Action<string> ErrorReceived;
        public event Action<List<CharacterSummary>> CharacterListReceived;
        public event Action RegisteredReceived;
        public string Status { get; private set; } = "Login required";
        public string PlayerId { get; private set; }
        public GameSnapshot LatestSnapshot { get; private set; }
        public bool IsOnline => socket is { State: WebSocketState.Open };

        private void Update()
        {
            while (snapshots.TryDequeue(out var snapshot))
            {
                LatestSnapshot = snapshot;
                SnapshotReceived?.Invoke(snapshot);
            }

            while (characterLists.TryDequeue(out var characters))
            {
                CharacterListReceived?.Invoke(characters);
            }

            while (errors.TryDequeue(out var error))
            {
                ErrorReceived?.Invoke(error);
            }

            while (registrations.TryDequeue(out _))
            {
                RegisteredReceived?.Invoke();
            }
        }

        private async void OnDestroy()
        {
            cancellation?.Cancel();
            if (socket is { State: WebSocketState.Open })
            {
                await socket.CloseAsync(WebSocketCloseStatus.NormalClosure, "Scene closed", CancellationToken.None);
            }

            socket?.Dispose();
            cancellation?.Dispose();
        }

        public async Task ConnectAndListAsync(string username, string password, string googleIdToken = "")
        {
            if (!IsOnline && !await ConnectSocketAsync()) return;
            await SendAsync(new { type = "listCharacters", username, password, googleIdToken });
        }

        public async Task RegisterAsync(string username, string password, string confirmPassword, string accessCode)
        {
            if (!IsOnline && !await ConnectSocketAsync()) return;
            await SendAsync(new { type = "register", username, password, confirmPassword, accessCode });
        }

        public async Task DeleteCharacterAsync(string username, string password, string googleIdToken, string characterId)
        {
            if (!IsOnline && !await ConnectSocketAsync()) return;
            await SendAsync(new { type = "deleteCharacter", username, password, googleIdToken, characterId });
        }

        /// Send a join message to enter the game. Call after ConnectAndListAsync.
        public Task JoinAsync(EddaheimJoinRequest joinRequest)
        {
            return SendAsync(new
            {
                type = "join",
                username = joinRequest.Username,
                password = joinRequest.Password,
                googleIdToken = joinRequest.GoogleIdToken,
                characterId = joinRequest.CharacterId,
                name = joinRequest.PlayerName,
                faction = joinRequest.Faction,
                job = joinRequest.Job,
                gender = joinRequest.Gender,
            });
        }

        /// Connect and immediately join (legacy flow — skips character select).
        public async Task ConnectAsync(EddaheimJoinRequest joinRequest)
        {
            if (IsOnline || Status == "Connecting") return;
            if (!await ConnectSocketAsync()) return;
            await JoinAsync(joinRequest);
        }

        private async Task<bool> ConnectSocketAsync()
        {
            cancellation = new CancellationTokenSource();
            socket = new ClientWebSocket();
            Status = "Connecting";

            try
            {
                await socket.ConnectAsync(new Uri(serverUrl), cancellation.Token);
                Status = "Online";
                _ = Task.Run(ReceiveLoopAsync);
                return true;
            }
            catch (Exception exception)
            {
                Status = $"Connection failed: {exception.Message}";
                Debug.LogException(exception);
                return false;
            }
        }

        public Task SendMoveAsync(float x, float y)
        {
            return SendAsync(new { type = "state", x, y });
        }

        public Task SendAttackAsync(string targetId)
        {
            return SendAsync(new { type = "attack", targetId });
        }

        public Task SendSkillAsync(string targetId, int slot)
        {
            return SendAsync(new { type = "skill", targetId, slot });
        }

        public Task SendLootAsync()
        {
            return SendAsync(new { type = "loot" });
        }

        public Task SendWarpAsync(string warpId)
        {
            return SendAsync(new { type = "warp", warpId });
        }

        public Task SendBuildAsync(string structureType, float x, float y)
        {
            return SendAsync(new { type = "build", structureType, x, y });
        }

        private async Task SendAsync(object payload)
        {
            if (socket is not { State: WebSocketState.Open }) return;
            var json = JsonConvert.SerializeObject(payload);
            var bytes = Encoding.UTF8.GetBytes(json);
            await socket.SendAsync(new ArraySegment<byte>(bytes), WebSocketMessageType.Text, true, cancellation.Token);
        }

        private async Task ReceiveLoopAsync()
        {
            var buffer = new byte[64 * 1024];

            while (!cancellation.IsCancellationRequested && socket.State == WebSocketState.Open)
            {
                var builder = new StringBuilder();
                WebSocketReceiveResult result;

                do
                {
                    result = await socket.ReceiveAsync(new ArraySegment<byte>(buffer), cancellation.Token);
                    if (result.MessageType == WebSocketMessageType.Close) return;
                    builder.Append(Encoding.UTF8.GetString(buffer, 0, result.Count));
                } while (!result.EndOfMessage);

                HandleMessage(builder.ToString());
            }
        }

        private void HandleMessage(string json)
        {
            var root = JObject.Parse(json);
            var type = root.Value<string>("type");

            if (type == "welcome")
            {
                PlayerId = root.Value<string>("id");
                return;
            }

            if (type == "error")
            {
                Status = root.Value<string>("message") ?? "Server error";
                errors.Enqueue(Status);
                return;
            }

            if (type == "registered")
            {
                Status = "Registered";
                registrations.Enqueue(true);
                return;
            }

            if (type == "characterList")
            {
                var msg = root.ToObject<CharacterListMessage>();
                characterLists.Enqueue(msg?.Characters ?? new List<CharacterSummary>());
                return;
            }

            if (type != "snapshot") return;
            var snapshot = root.ToObject<GameSnapshot>();
            if (snapshot != null) snapshots.Enqueue(snapshot);
        }
    }

    public readonly struct EddaheimJoinRequest
    {
        public EddaheimJoinRequest(string username, string password, string googleIdToken, string playerName, string faction, string job, string gender, string characterId = "")
        {
            Username = username;
            Password = password;
            GoogleIdToken = googleIdToken;
            PlayerName = playerName;
            Faction = faction;
            Job = job;
            Gender = gender;
            CharacterId = characterId;
        }

        public string Username { get; }
        public string Password { get; }
        public string GoogleIdToken { get; }
        public string PlayerName { get; }
        public string Faction { get; }
        public string Job { get; }
        public string Gender { get; }
        public string CharacterId { get; }
    }
}
