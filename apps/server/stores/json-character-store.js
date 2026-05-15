const fs = require("fs");
const path = require("path");

function createJsonCharacterStore(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  let data = readJson(filePath);

  function list(accountId) {
    if (!accountId) return [];
    const bucket = data.characters[accountId];
    if (!bucket) return [];
    const chars = migrateAccount(accountId, bucket);
    return Object.entries(chars).map(([characterId, char]) => ({
      characterId,
      name: char.name || "",
      faction: char.faction || "Human",
      job: char.job || "Swordsman",
      gender: char.gender || "Unspecified",
      level: Math.max(1, Math.floor(char.level || 1)),
    }));
  }

  function get(accountId, characterId) {
    if (!accountId) return null;
    const bucket = data.characters[accountId];
    if (!bucket) return null;
    const chars = migrateAccount(accountId, bucket);
    if (characterId) return chars[characterId] || null;
    return Object.values(chars)[0] || null;
  }

  function remove(accountId, characterId) {
    if (!accountId || !characterId) return false;
    const bucket = data.characters[accountId];
    if (!bucket) return false;
    const chars = migrateAccount(accountId, bucket);
    if (!chars[characterId]) return false;
    delete chars[characterId];
    data.characters[accountId] = chars;
    writeJson(filePath, data);
    return true;
  }

  function save(accountId, characterId, character) {
    if (typeof characterId === "object" && character === undefined) {
      character = characterId;
      characterId = character.characterId || `char_migrated_${accountId.slice(0, 8)}`;
    }
    if (!accountId || !characterId || !character) return;
    const existing = data.characters[accountId];
    const chars = existing ? migrateAccount(accountId, existing) : {};
    chars[characterId] = serializeCharacter(accountId, characterId, character);
    data.characters[accountId] = chars;
    writeJson(filePath, data);
  }

  return { delete: remove, get, kind: "json", list, save };
}

function migrateAccount(accountId, bucket) {
  if (bucket && typeof bucket === "object" && typeof bucket.name === "string") {
    const characterId = bucket.characterId || `char_migrated_${accountId.slice(0, 8)}`;
    return { [characterId]: { ...bucket, characterId } };
  }
  return bucket || {};
}

function serializeCharacter(accountId, characterId, character) {
  return {
    characterId,
    accountId,
    name: character.name,
    faction: character.faction,
    job: character.job,
    gender: character.gender || "Unspecified",
    level: Math.max(1, Math.floor(character.level || 1)),
    exp: Math.max(0, Math.floor(character.exp || 0)),
    gold: Math.floor(character.gold || 0),
    potions: Math.max(0, Math.floor(character.potions || 0)),
    factionItem: Math.max(0, Math.floor(character.factionItem || 0)),
    inventory: character.inventory || {},
    equipment: character.equipment || {},
    quests: character.quests || {},
    updatedAt: new Date().toISOString(),
  };
}

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return { characters: {} };
  }
}

function writeJson(filePath, data) {
  const tempPath = `${filePath}.tmp`;
  fs.writeFileSync(tempPath, `${JSON.stringify(data, null, 2)}\n`);
  fs.renameSync(tempPath, filePath);
}

module.exports = {
  createJsonCharacterStore,
  serializeCharacter,
};
