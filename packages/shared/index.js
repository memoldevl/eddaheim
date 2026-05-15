const FACTIONS = ["Human", "Demon"];
const JOBS = ["Swordsman", "Archer", "Mage", "Acolyte"];
const ITEM_TYPES = ["material", "equipment", "weapon", "armor", "building", "consumable"];
const RARITIES = ["Common", "Uncommon", "Rare", "Epic"];

const CLIENT_MESSAGE_TYPES = [
  "attack",
  "build",
  "craft",
  "deleteCharacter",
  "equip",
  "factionChange",
  "join",
  "listCharacters",
  "loot",
  "partyCreate",
  "partyJoin",
  "partyLeave",
  "questAccept",
  "questClaim",
  "respawn",
  "revive",
  "register",
  "shopBuy",
  "shopSell",
  "skill",
  "state",
  "unequip",
  "usePotion",
  "warp",
];

function validateClientMessage(message) {
  if (!isRecord(message)) return invalid("Message must be an object.");
  if (!CLIENT_MESSAGE_TYPES.includes(message.type)) return invalid(`Unsupported message type: ${message.type || "unknown"}.`);

  switch (message.type) {
    case "listCharacters":
      return valid({
        type: "listCharacters",
        username: optionalString(message.username, 64),
        password: optionalString(message.password, 128),
        googleIdToken: optionalString(message.googleIdToken, 4096),
      });
    case "register":
      return valid({
        type: "register",
        username: optionalString(message.username, 64),
        password: optionalString(message.password, 128),
        confirmPassword: optionalString(message.confirmPassword, 128),
        accessCode: optionalString(message.accessCode, 64),
      });
    case "join":
      return valid({
        type: "join",
        accountId: optionalString(message.accountId, 64),
        characterId: optionalString(message.characterId, 80),
        username: optionalString(message.username, 64),
        password: optionalString(message.password, 128),
        googleIdToken: optionalString(message.googleIdToken, 4096),
        name: optionalString(message.name, 18),
        gender: optionalString(message.gender, 24),
        faction: FACTIONS.includes(message.faction) ? message.faction : undefined,
        job: JOBS.includes(message.job) ? message.job : undefined,
      });
    case "deleteCharacter":
      return valid({
        type: "deleteCharacter",
        characterId: optionalString(message.characterId, 80),
        username: optionalString(message.username, 64),
        password: optionalString(message.password, 128),
        googleIdToken: optionalString(message.googleIdToken, 4096),
      });
    case "state":
      return valid({ type: "state", x: finiteNumber(message.x), y: finiteNumber(message.y) });
    case "attack":
      return requireId(message, "targetId");
    case "warp":
      return requireId(message, "warpId");
    case "skill":
      return valid({ type: "skill", targetId: optionalString(message.targetId, 80), slot: message.slot === 2 ? 2 : 1 });
    case "build":
      return valid({
        type: "build",
        structureType: message.structureType === "Turret" ? "Turret" : "Wall",
        x: finiteNumber(message.x),
        y: finiteNumber(message.y),
      });
    case "craft":
      return requireId(message, "recipeId");
    case "shopBuy":
    case "shopSell":
    case "equip":
      return requireId(message, "itemId");
    case "unequip":
      return valid({ type: "unequip", slot: optionalString(message.slot, 32) });
    case "questAccept":
    case "questClaim":
      return requireId(message, "questId");
    case "partyJoin":
      return valid({ type: "partyJoin", code: optionalString(message.code, 8).toUpperCase() });
    default:
      return valid({ type: message.type });
  }
}

function requireId(message, key) {
  const id = optionalString(message[key], 80);
  if (!id) return invalid(`${message.type} requires ${key}.`);
  return valid({ type: message.type, [key]: id });
}

function validateGameData(data) {
  assertRecord(data.classes, "classes");
  assertRecord(data.items, "items");
  assertArray(data.maps, "maps");
  assertArray(data.monsters, "monsters");
  assertRecord(data.quests, "quests");
  assertRecord(data.recipes, "recipes");
  assertArray(data.questGivers, "questGivers");
  assertArray(data.shopItems, "shopItems");
  assertArray(data.warps, "warps");
  assertArray(data.zones, "zones");

  for (const [job, definition] of Object.entries(data.classes)) {
    if (!JOBS.includes(job)) throw new Error(`Unknown class job: ${job}`);
    assertNumber(definition.hp, `classes.${job}.hp`);
    assertNumber(definition.mp, `classes.${job}.mp`);
    assertNumber(definition.range, `classes.${job}.range`);
  }

  for (const [itemId, item] of Object.entries(data.items)) {
    if (!ITEM_TYPES.includes(item.type)) throw new Error(`Item ${itemId} has unsupported type ${item.type}.`);
    if (item.rarity && !RARITIES.includes(item.rarity)) throw new Error(`Item ${itemId} has unsupported rarity ${item.rarity}.`);
  }

  return true;
}

function valid(value) {
  return { ok: true, value };
}

function invalid(error) {
  return { ok: false, error };
}

function optionalString(value, maxLength) {
  if (value === undefined || value === null) return "";
  return String(value).slice(0, maxLength);
}

function finiteNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function isRecord(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function assertRecord(value, label) {
  if (!isRecord(value)) throw new Error(`${label} must be an object.`);
}

function assertArray(value, label) {
  if (!Array.isArray(value)) throw new Error(`${label} must be an array.`);
}

function assertNumber(value, label) {
  if (!Number.isFinite(value)) throw new Error(`${label} must be a finite number.`);
}

module.exports = {
  CLIENT_MESSAGE_TYPES,
  FACTIONS,
  ITEM_TYPES,
  JOBS,
  RARITIES,
  validateClientMessage,
  validateGameData,
};
