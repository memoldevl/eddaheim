const path = require("path");
const { loadEnv } = require("./env");

loadEnv();

const { classes, items, maps, monsters: monsterData, questGivers, quests, recipes, shopItems, warps, zones } = require("../../packages/game-data");
const { validateClientMessage, validateGameData } = require("../../packages/shared");
const { createAuthenticator } = require("./auth");
const { handleGameMessage, leaveParty, tickWorld } = require("./combat");
const { attachWebSocketServer, broadcast, createStaticServer, send } = require("./net");
const { createCharacterStore } = require("./store");
const { createClient, createSnapshot, createWorld, joinClient } = require("./world");

const PORT = Number(process.env.PORT || 5174);
const TICK_MS = 100;
const WEB_ROOT = path.resolve(__dirname, "../client/public");
const MAX_CHARACTERS_PER_ACCOUNT = 5;

validateGameData({ classes, items, maps, monsters: monsterData, questGivers, quests, recipes, shopItems, warps, zones });
const clients = new Map();
const world = createWorld(monsterData);
const characterStore = createCharacterStore({
  databaseUrl: process.env.DATABASE_URL,
  jsonPath: path.resolve(__dirname, "data/characters.json"),
});
const authenticator = createAuthenticator();
const ctx = {
  classes,
  clients,
  items,
  maps,
  questGivers,
  quests,
  recipes,
  shopItems,
  store: characterStore,
  tickMs: TICK_MS,
  world,
  warps,
  zones,
};

const server = createStaticServer(WEB_ROOT);

function broadcastSnapshot() {
  const joinedClients = new Map([...clients].filter(([, client]) => client.joined));
  if (joinedClients.size === 0) return;
  broadcast(joinedClients, createSnapshot(world, joinedClients, classes, items, quests, zones, questGivers, maps, warps));
}

attachWebSocketServer(server, {
  onConnect(id, socket) {
    const client = createClient(id, socket, clients.size + 1);
    clients.set(id, client);
    send(socket, { type: "welcome", id });
    broadcastSnapshot();
  },

  async onMessage(id, raw) {
    const client = clients.get(id);
    if (!client) return;

    let message;
    try {
      message = JSON.parse(raw);
    } catch {
      return;
    }

    const validation = validateClientMessage(message);
    if (!validation.ok) {
      send(client.socket, { type: "error", message: validation.error });
      return;
    }
    message = validation.value;

    if (message.type === "register") {
      const registered = await authenticator.register(message);
      if (!registered.ok) {
        send(client.socket, { type: "error", message: registered.error });
        return;
      }
      send(client.socket, { type: "registered" });
      return;
    }

    if (message.type === "listCharacters") {
      const auth = await authenticator.authenticateJoin(message);
      if (!auth.ok) {
        send(client.socket, { type: "error", message: auth.error });
        return;
      }
      const characters = await characterStore.list(auth.value.accountId) || [];
      send(client.socket, { type: "characterList", characters });
      return;
    } else if (message.type === "deleteCharacter") {
      const auth = await authenticator.authenticateJoin(message);
      if (!auth.ok) {
        send(client.socket, { type: "error", message: auth.error });
        return;
      }
      if (!message.characterId) {
        send(client.socket, { type: "error", message: "Character id is required." });
        return;
      }
      await characterStore.delete(auth.value.accountId, message.characterId);
      const characters = await characterStore.list(auth.value.accountId) || [];
      send(client.socket, { type: "characterList", characters });
      return;
    } else if (message.type === "join") {
      const auth = await authenticator.authenticateJoin(message);
      if (!auth.ok) {
        send(client.socket, { type: "error", message: auth.error });
        return;
      }
      if (!message.characterId) {
        const characters = await characterStore.list(auth.value.accountId) || [];
        if (characters.length >= MAX_CHARACTERS_PER_ACCOUNT) {
          send(client.socket, { type: "error", message: `Character limit reached (${MAX_CHARACTERS_PER_ACCOUNT}). Delete one before creating a new character.` });
          return;
        }
      }
      message.accountId = auth.value.accountId;
      await joinClient(world, classes, client, message, characterStore);
    } else {
      handleGameMessage(ctx, client, message);
    }

    broadcastSnapshot();
  },

  onClose(id) {
    const client = clients.get(id);
    if (client) leaveParty(ctx, client, false);
    clients.delete(id);
    broadcastSnapshot();
  },
});

setInterval(() => {
  tickWorld(ctx);
  if (clients.size > 0) broadcastSnapshot();
}, TICK_MS);

server.listen(PORT, () => {
  console.log(`Eddaheim prototype server running at http://localhost:${PORT}`);
});
