const { Pool } = require("pg");
const { serializeCharacter } = require("./json-character-store");

function createPostgresCharacterStore(databaseUrl) {
  const pool = new Pool({ connectionString: databaseUrl });
  const ready = ensureSchema(pool);

  async function list(accountId) {
    if (!accountId) return [];
    await ready;
    const result = await pool.query(
      `select id as "characterId", name, faction, job, gender, level
       from characters
       where account_id = $1
       order by updated_at desc, created_at desc`,
      [accountId],
    );
    return result.rows.map((char) => ({
      characterId: char.characterId,
      name: char.name || "",
      faction: char.faction || "Human",
      job: char.job || "Swordsman",
      gender: char.gender || "Female",
      level: Math.max(1, Math.floor(char.level || 1)),
    }));
  }

  async function get(accountId, characterId) {
    if (!accountId) return null;
    await ready;
    const characterResult = characterId
      ? await pool.query(
        `select id, account_id, name, gender, faction, job, level, exp, gold, potions, faction_item,
                map_id, x, y, created_at, updated_at
         from characters
         where account_id = $1 and id = $2`,
        [accountId, characterId],
      )
      : await pool.query(
        `select id, account_id, name, gender, faction, job, level, exp, gold, potions, faction_item,
                map_id, x, y, created_at, updated_at
         from characters
         where account_id = $1
         order by updated_at desc, created_at desc
         limit 1`,
        [accountId],
      );
    const character = characterResult.rows[0];
    if (!character) return null;

    const [inventory, equipment, quests] = await Promise.all([
      loadInventory(character.id),
      loadEquipment(character.id),
      loadQuests(character.id),
    ]);

    return {
      characterId: character.id,
      accountId: character.account_id,
      name: character.name,
      gender: character.gender,
      faction: character.faction,
      job: character.job,
      level: Math.max(1, Math.floor(character.level || 1)),
      exp: Math.max(0, Math.floor(character.exp || 0)),
      gold: Math.max(0, Math.floor(character.gold || 0)),
      potions: Math.max(0, Math.floor(character.potions || 0)),
      factionItem: Math.max(0, Math.floor(character.faction_item || 0)),
      mapId: character.map_id || "midgard_front",
      x: Number(character.x),
      y: Number(character.y),
      inventory,
      equipment,
      quests,
      updatedAt: character.updated_at,
    };
  }

  async function remove(accountId, characterId) {
    if (!accountId || !characterId) return false;
    await ready;
    const result = await pool.query(
      "delete from characters where account_id = $1 and id = $2",
      [accountId, characterId],
    );
    return result.rowCount > 0;
  }

  async function save(accountId, characterId, character) {
    if (typeof characterId === "object" && character === undefined) {
      character = characterId;
      characterId = character.characterId || `char_migrated_${accountId.slice(0, 8)}`;
    }
    if (!accountId || !characterId || !character) return;
    await ready;
    const serialized = serializeCharacter(accountId, characterId, character);
    const client = await pool.connect();

    try {
      await client.query("begin");
      await client.query(
        `insert into characters (
           id, account_id, name, gender, faction, job, level, exp, gold, potions, faction_item,
           map_id, x, y, created_at, updated_at
         )
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, now(), now())
         on conflict (id)
         do update set
           account_id = excluded.account_id,
           name = excluded.name,
           gender = excluded.gender,
           faction = excluded.faction,
           job = excluded.job,
           level = excluded.level,
           exp = excluded.exp,
           gold = excluded.gold,
           potions = excluded.potions,
           faction_item = excluded.faction_item,
           map_id = excluded.map_id,
           x = excluded.x,
           y = excluded.y,
           updated_at = now()`,
        [
          characterId,
          accountId,
          serialized.name || "Unnamed",
          normalizeGender(serialized.gender),
          serialized.faction === "Demon" ? "Demon" : "Human",
          normalizeJob(serialized.job),
          serialized.level,
          serialized.exp,
          serialized.gold,
          serialized.potions,
          serialized.factionItem,
          serialized.mapId || character.mapId || "midgard_front",
          numberOrDefault(serialized.x ?? character.x, 9),
          numberOrDefault(serialized.y ?? character.y, 11),
        ],
      );
      await replaceInventory(client, characterId, serialized.inventory);
      await replaceEquipment(client, characterId, serialized.equipment);
      await replaceQuests(client, characterId, serialized.quests);
      await client.query("commit");
    } catch (error) {
      await client.query("rollback").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async function loadInventory(characterId) {
    const result = await pool.query(
      "select item_id, quantity from character_inventory where character_id = $1",
      [characterId],
    );
    return Object.fromEntries(result.rows.map((row) => [row.item_id, Math.max(0, Math.floor(row.quantity || 0))]));
  }

  async function loadEquipment(characterId) {
    const result = await pool.query(
      "select slot, item_id from character_equipment where character_id = $1",
      [characterId],
    );
    return Object.fromEntries(result.rows.map((row) => [row.slot, row.item_id]));
  }

  async function loadQuests(characterId) {
    const questResult = await pool.query(
      "select quest_id, claimed from character_quests where character_id = $1",
      [characterId],
    );
    if (questResult.rows.length === 0) return {};

    const progressResult = await pool.query(
      "select quest_id, objective_key, count from character_quest_progress where character_id = $1",
      [characterId],
    );
    const quests = {};
    for (const quest of questResult.rows) {
      quests[quest.quest_id] = { claimed: Boolean(quest.claimed), progress: {} };
    }
    for (const progress of progressResult.rows) {
      if (!quests[progress.quest_id]) continue;
      quests[progress.quest_id].progress[progress.objective_key] = Math.max(0, Math.floor(progress.count || 0));
    }
    return quests;
  }

  async function close() {
    await pool.end();
  }

  return { close, delete: remove, get, kind: "postgres", list, save };
}

async function replaceInventory(client, characterId, inventory = {}) {
  await client.query("delete from character_inventory where character_id = $1", [characterId]);
  for (const [itemId, quantity] of Object.entries(inventory || {})) {
    const safeQuantity = Math.max(0, Math.floor(quantity || 0));
    if (!itemId || safeQuantity <= 0) continue;
    await client.query(
      `insert into character_inventory (character_id, item_id, quantity)
       values ($1, $2, $3)`,
      [characterId, itemId, safeQuantity],
    );
  }
}

async function replaceEquipment(client, characterId, equipment = {}) {
  await client.query("delete from character_equipment where character_id = $1", [characterId]);
  for (const [slot, itemId] of Object.entries(equipment || {})) {
    if (!slot || !itemId) continue;
    await client.query(
      `insert into character_equipment (character_id, slot, item_id)
       values ($1, $2, $3)`,
      [characterId, slot, itemId],
    );
  }
}

async function replaceQuests(client, characterId, quests = {}) {
  await client.query("delete from character_quests where character_id = $1", [characterId]);
  for (const [questId, quest] of Object.entries(quests || {})) {
    if (!questId) continue;
    await client.query(
      `insert into character_quests (character_id, quest_id, claimed)
       values ($1, $2, $3)`,
      [characterId, questId, Boolean(quest?.claimed)],
    );
    for (const [objectiveKey, count] of Object.entries(quest?.progress || {})) {
      await client.query(
        `insert into character_quest_progress (character_id, quest_id, objective_key, count)
         values ($1, $2, $3, $4)`,
        [characterId, questId, objectiveKey, Math.max(0, Math.floor(count || 0))],
      );
    }
  }
}

async function ensureSchema(pool) {
  await migrateLegacyCharactersTable(pool);
  await pool.query(`
    create table if not exists characters (
      id text primary key,
      account_id text not null references accounts(id) on delete cascade,
      name text not null,
      gender text not null check (gender in ('Female', 'Male')),
      faction text not null check (faction in ('Human', 'Demon')),
      job text not null check (job in ('Swordsman', 'Archer', 'Mage', 'Acolyte')),
      level integer not null default 1 check (level >= 1),
      exp integer not null default 0 check (exp >= 0),
      gold integer not null default 0 check (gold >= 0),
      potions integer not null default 0 check (potions >= 0),
      faction_item integer not null default 0 check (faction_item >= 0),
      map_id text not null default 'midgard_front',
      x real not null default 9,
      y real not null default 11,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )
  `);
  await pool.query("alter table characters drop constraint if exists characters_account_id_name_key");
  await pool.query("create index if not exists characters_account_id_idx on characters (account_id)");
  await pool.query("create index if not exists characters_account_updated_idx on characters (account_id, updated_at desc)");
  await pool.query(`
    create table if not exists character_inventory (
      character_id text not null references characters(id) on delete cascade,
      item_id text not null,
      quantity integer not null default 0 check (quantity >= 0),
      primary key (character_id, item_id)
    )
  `);
  await pool.query(`
    create table if not exists character_equipment (
      character_id text not null references characters(id) on delete cascade,
      slot text not null,
      item_id text not null,
      primary key (character_id, slot)
    )
  `);
  await pool.query(`
    create table if not exists character_quests (
      character_id text not null references characters(id) on delete cascade,
      quest_id text not null,
      claimed boolean not null default false,
      primary key (character_id, quest_id)
    )
  `);
  await pool.query(`
    create table if not exists character_quest_progress (
      character_id text not null,
      quest_id text not null,
      objective_key text not null,
      count integer not null default 0 check (count >= 0),
      primary key (character_id, quest_id, objective_key),
      foreign key (character_id, quest_id)
        references character_quests(character_id, quest_id)
        on delete cascade
    )
  `);
  await migrateLegacyCharacters(pool);
}

async function migrateLegacyCharactersTable(pool) {
  const result = await pool.query(`
    select exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'characters' and column_name = 'state'
    ) as has_state
  `);
  if (!result.rows[0]?.has_state) return;
  await pool.query("alter table characters rename to characters_legacy");
}

async function migrateLegacyCharacters(pool) {
  const legacyExists = await pool.query("select to_regclass('public.characters_legacy') as name");
  if (!legacyExists.rows[0]?.name) return;

  const rows = await pool.query("select account_id, state, created_at, updated_at from characters_legacy");
  for (const row of rows.rows) {
    const chars = migrateAccount(row.account_id, row.state);
    for (const [characterId, char] of Object.entries(chars)) {
      const serialized = serializeCharacter(row.account_id, characterId, char);
      await pool.query(
        `insert into characters (
           id, account_id, name, gender, faction, job, level, exp, gold, potions, faction_item,
           map_id, x, y, created_at, updated_at
         )
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         on conflict (id) do update set
           account_id = excluded.account_id,
           name = excluded.name,
           gender = excluded.gender,
           faction = excluded.faction,
           job = excluded.job,
           level = excluded.level,
           exp = excluded.exp,
           gold = excluded.gold,
           potions = excluded.potions,
           faction_item = excluded.faction_item,
           map_id = excluded.map_id,
           x = excluded.x,
           y = excluded.y,
           updated_at = excluded.updated_at`,
        [
          characterId,
          row.account_id,
          serialized.name || "Unnamed",
          normalizeGender(serialized.gender),
          serialized.faction === "Demon" ? "Demon" : "Human",
          normalizeJob(serialized.job),
          serialized.level,
          serialized.exp,
          serialized.gold,
          serialized.potions,
          serialized.factionItem,
          serialized.mapId || "midgard_front",
          numberOrDefault(serialized.x, 9),
          numberOrDefault(serialized.y, 11),
          row.created_at,
          row.updated_at,
        ],
      );
      const client = await pool.connect();
      try {
        await client.query("begin");
        await replaceInventory(client, characterId, serialized.inventory);
        await replaceEquipment(client, characterId, serialized.equipment);
        await replaceQuests(client, characterId, serialized.quests);
        await client.query("commit");
      } catch (error) {
        await client.query("rollback").catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    }
  }
  await pool.query("drop table if exists characters_legacy");
}

function migrateAccount(accountId, bucket) {
  if (bucket && typeof bucket === "object" && typeof bucket.name === "string") {
    const characterId = bucket.characterId || `char_migrated_${accountId.slice(0, 8)}`;
    return { [characterId]: { ...bucket, characterId } };
  }
  return bucket || {};
}

function normalizeGender(value) {
  return value === "Male" ? "Male" : "Female";
}

function normalizeJob(value) {
  return ["Swordsman", "Archer", "Mage", "Acolyte"].includes(value) ? value : "Swordsman";
}

function numberOrDefault(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

module.exports = {
  createPostgresCharacterStore,
};
