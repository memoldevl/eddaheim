const crypto = require("crypto");
const { equipmentList, inventoryList, normalizeInventory } = require("./inventory");
const { cleanText } = require("./utils");

function createWorld(monsterData) {
  return {
    startedAt: Date.now(),
    lootSeq: 1,
    structureSeq: 1,
    monsters: monsterData.map((monster) => createMonster(monster)),
    lootBags: [],
    parties: {},
    partySeq: 1,
    structures: [],
    events: [],
  };
}

function createClient(id, socket, index) {
  return {
    id,
    accountId: null,
    characterId: null,
    socket,
    name: `Player ${index}`,
    faction: "Human",
    job: "Swordsman",
    joined: false,
    mapId: "midgard_front",
    x: 9,
    y: 11,
    hp: 220,
    maxHp: 220,
    mp: 60,
    maxMp: 60,
    level: 1,
    exp: 0,
    expToNext: expToNextLevel(1),
    quests: {},
    downed: false,
    reviveUntil: 0,
    inventory: {},
    equipment: {},
    partyId: null,
    partyCode: null,
    gold: 160,
    potions: 3,
    factionItem: 0,
    lastAttack: 0,
    lastSkill: 0,
    lastSkill2: 0,
    attackReadyAt: 0,
    skillReadyAt: 0,
    skill2ReadyAt: 0,
    lastRevive: 0,
  };
}

async function joinClient(world, classes, client, message, store) {
  if (client.joined) return;
  client.accountId = cleanText(message.accountId, 64) || null;
  client.characterId = cleanText(message.characterId, 80) || `char_${crypto.randomUUID()}`;
  const saved = await store?.get(client.accountId, client.characterId);
  const requestedJob = message.job || saved?.job;
  const job = classes[requestedJob] ? requestedJob : "Swordsman";
  const base = classes[job];
  client.name = cleanText(message.name || saved?.name, 18) || client.name;
  client.faction = (message.faction || saved?.faction) === "Demon" ? "Demon" : "Human";
  client.job = job;
  client.gender = cleanText(message.gender || saved?.gender || "Female", 24) === "Male" ? "Male" : "Female";
  client.joined = true;
  client.level = Math.max(1, Math.floor(saved?.level || 1));
  client.exp = Math.max(0, Math.floor(saved?.exp || 0));
  client.expToNext = expToNextLevel(client.level);
  client.quests = normalizeQuests(saved?.quests);
  const stats = leveledStats(base, client.level);
  client.hp = stats.hp;
  client.maxHp = stats.hp;
  client.mp = stats.mp;
  client.maxMp = stats.mp;
  client.def = stats.def;
  client.gold = Number.isFinite(saved?.gold) ? saved.gold : client.gold;
  client.potions = Math.max(0, Math.floor(Number.isFinite(saved?.potions) ? saved.potions : client.potions));
  client.factionItem = Math.max(0, Math.floor(Number.isFinite(saved?.factionItem) ? saved.factionItem : client.factionItem));
  client.inventory = normalizeInventory(saved?.inventory);
  client.equipment = saved?.equipment || {};
  const spawn = client.faction === "Human"
    ? { mapId: "human_starter_village", x: 8.5, y: 10.5 }
    : { mapId: "midgard_front", x: 9, y: 11 };
  client.mapId = spawn.mapId;
  client.x = spawn.x;
  client.y = spawn.y;
  await store?.save(client.accountId, client.characterId, client);
  world.events.push({ type: "log", message: `${client.name} joined as ${client.faction} ${client.job}.` });
}

function createMonster({ name, mapId, faction, element, zone, x, y, hp, atk, def, critChance, color, aggroRadius, leashRadius, aggroMode, boss }) {
  return {
    id: crypto.randomUUID(),
    name,
    mapId: mapId || "midgard_front",
    faction,
    element: element || "Neutral",
    zone,
    x,
    y,
    tx: x,
    ty: y,
    hp,
    maxHp: hp,
    atk,
    def: Number.isFinite(def) ? def : 2,
    critChance: Number.isFinite(critChance) ? critChance : 0.05,
    critDamage: 1.4,
    range: boss || name === "Ragnarok Herald" ? 4.2 : 1.3,
    color,
    level: boss || name === "Ragnarok Herald" ? 8 : 2,
    boss: Boolean(boss),
    dead: false,
    respawnAt: 0,
    cooldown: 0,
    spawnX: x,
    spawnY: y,
    aggroRadius: aggroRadius || 5.5,
    leashRadius: leashRadius || 7,
    aggroMode: aggroMode || "aggressive",
    retaliateTargetId: null,
    retaliateUntil: 0,
    wanderX: x,
    wanderY: y,
    nextWanderAt: 0,
    nextSpecialAt: 0,
    returning: false,
  };
}

function createSnapshot(world, clients, classes = {}, itemDefinitions = {}, questDefinitions = {}, zones = [], questGivers = [], maps = [], warps = []) {
  const players = [...clients.values()].filter((client) => client.joined).map(({ socket, ...client }) => ({
    ...client,
    equipmentList: equipmentList(client.equipment, itemDefinitions),
    effectiveStats: effectiveStats(client, classes, itemDefinitions),
    inventoryList: inventoryList(client.inventory, itemDefinitions),
    questList: questList(client.quests, questDefinitions),
  }));
  const now = Date.now();
  return {
    type: "snapshot",
    players,
    world: {
      monsters: world.monsters,
      structures: world.structures,
      zones,
      maps,
      warps,
      questGivers,
      lootBags: world.lootBags.map((bag) => ({
        ...bag,
        expiresIn: Math.max(0, Math.ceil((bag.expiresAt - now) / 1000)),
      })),
    },
    events: world.events.splice(0),
  };
}

function normalizeQuests(value) {
  if (!value || typeof value !== "object") return {};
  const result = {};
  for (const [questId, quest] of Object.entries(value)) {
    result[questId] = {
      claimed: Boolean(quest?.claimed),
      progress: Object.fromEntries(
        Object.entries(quest?.progress || {}).map(([key, count]) => [key, Math.max(0, Math.floor(Number(count) || 0))]),
      ),
    };
  }
  return result;
}

function questList(progress, questDefinitions) {
  return Object.entries(progress || {}).map(([id, state]) => {
    const quest = questDefinitions[id];
    if (!quest) return null;
    const objectives = quest.objectives.map((objective, index) => {
      const key = objectiveKey(objective, index);
      const count = Math.min(objective.required, state.progress?.[key] || 0);
      return { ...objective, count, complete: count >= objective.required };
    });
    return {
      id,
      ...quest,
      claimed: Boolean(state.claimed),
      complete: objectives.every((objective) => objective.complete),
      objectives,
    };
  }).filter(Boolean);
}

function objectiveKey(objective, index) {
  return `${objective.type}:${objective.target || "*"}:${index}`;
}

function effectiveStats(client, classes, itemDefinitions) {
  const base = classes[client.job] || classes.Swordsman || {};
  const result = leveledStats(base, client.level || 1);
  for (const itemId of Object.values(client.equipment || {})) {
    const stats = itemDefinitions[itemId]?.stats || {};
    for (const [key, value] of Object.entries(stats)) {
      if (typeof value === "number") result[key] = (result[key] || 0) + value;
      else if (key === "element") result.element = value;
    }
  }
  return result;
}

function leveledStats(base, level) {
  const growth = base.growth || {};
  const levelsGained = Math.max(0, (level || 1) - 1);
  return {
    ...base,
    hp: Math.floor((base.hp || 0) + levelsGained * (growth.hp || 0)),
    mp: Math.floor((base.mp || 0) + levelsGained * (growth.mp || 0)),
    atk: Math.floor((base.atk || 0) + levelsGained * (growth.atk || 0)),
    matk: Math.floor((base.matk || 0) + levelsGained * (growth.matk || 0)),
    def: Math.floor((base.def || 0) + levelsGained * (growth.def || 0)),
  };
}

function expToNextLevel(level) {
  return 45 + level * 35;
}

module.exports = {
  createWorld,
  createClient,
  joinClient,
  createSnapshot,
  expToNextLevel,
  leveledStats,
  normalizeQuests,
  objectiveKey,
};
