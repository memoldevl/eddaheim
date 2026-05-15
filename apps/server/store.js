const { createJsonCharacterStore } = require("./stores/json-character-store");
const { createPostgresCharacterStore } = require("./stores/postgres-character-store");

function createCharacterStore(options = {}) {
  const config = typeof options === "string" ? { jsonPath: options } : options;
  if (config.databaseUrl) {
    return createPostgresCharacterStore(config.databaseUrl);
  }
  return createJsonCharacterStore(config.jsonPath);
}

function persistCharacter(store, accountId, character) {
  if (!store || !accountId || !character.characterId) return;
  Promise.resolve(store.save(accountId, character.characterId, character)).catch((error) => {
    console.error(`Failed to persist character ${accountId}/${character.characterId}:`, error);
  });
}

module.exports = {
  createCharacterStore,
  persistCharacter,
};
