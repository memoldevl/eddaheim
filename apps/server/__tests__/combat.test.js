"use strict";

// combat.js re-exports only handleGameMessage, leaveParty, tickWorld.
// Pure helpers are not exported, so we test them via the exported functions
// or by inspecting side-effects on ctx/client.
// Functions that ARE independently testable are accessed through the module's
// exported surface or factored out here with minimal ctx mocks.

const { handleGameMessage, leaveParty, tickWorld } = require("../combat");
const { classes } = require("../../../packages/game-data/index.js");

// ---------------------------------------------------------------------------
// ctx / client factories
// ---------------------------------------------------------------------------

function makeZones() {
  return [
    { id: "spawn_sanctuary", name: "Spawn Sanctuary", bounds: { xMin: 7.5, xMax: 10.5, yMin: 9.5, yMax: 12.5 }, pvp: false, monsterAggro: false, protected: true },
    { id: "pvp_shrine",      name: "PvP Shrine",      bounds: { xMin: 12,  xMax: 19.6, yMin: 12,  yMax: 19.6 }, pvp: true,  monsterAggro: true,  protected: false },
    { id: "human_ruins",     name: "Human Ruins",     bounds: { xMin: 3,   xMax: 9,    yMin: 3,   yMax: 11   }, pvp: false, monsterAggro: true,  protected: false },
    { id: "abyss_front",     name: "Abyss Front",     bounds: { xMin: 11,  xMax: 17,   yMin: 6,   yMax: 12   }, pvp: false, monsterAggro: true,  protected: false },
  ];
}

function makeClient(overrides = {}) {
  return {
    id: "player-1",
    accountId: "acc-1",
    name: "TestPlayer",
    faction: "Human",
    job: "Swordsman",
    x: 9, y: 11,
    hp: 220, maxHp: 220,
    mp: 60,  maxMp: 60,
    level: 1,
    exp: 0,
    expToNext: 80,
    gold: 100,
    downed: false,
    reviveUntil: 0,
    inventory: {},
    equipment: {},
    partyId: null,
    partyCode: null,
    lastAttack: 0,
    lastSkill: 0,
    lastSkill2: 0,
    attackReadyAt: 0,
    skillReadyAt: 0,
    skill2ReadyAt: 0,
    lastRevive: 0,
    quests: {},
    ...overrides,
  };
}

function makeMonster(overrides = {}) {
  return {
    id: "monster-1",
    name: "Abyss Imp",
    faction: "Demon",
    zone: "Abyss Front",
    x: 14, y: 11,
    hp: 92, maxHp: 92,
    atk: 10,
    def: 2,
    range: 1.3,
    level: 2,
    dead: false,
    respawnAt: 0,
    cooldown: 0,
    spawnX: 14, spawnY: 11,
    aggroRadius: 5.5,
    leashRadius: 7,
    returning: false,
    ...overrides,
  };
}

function makeCtx(overrides = {}) {
  const client = makeClient();
  const clients = new Map([[client.id, client]]);
  return {
    classes,
    items: {
      runed_blade: { name: "Runed Blade", type: "weapon", slot: "weapon", rarity: "Rare", stats: { atk: 8 } },
      wall_kit:    { name: "Wall Kit",    type: "building", rarity: "Common" },
      turret_kit:  { name: "Turret Kit",  type: "building", rarity: "Rare" },
      rune_shard:  { name: "Rune Shard",  type: "material", rarity: "Common" },
      rune_plate:  { name: "Rune Plate",  type: "material", rarity: "Uncommon" },
    },
    recipes: {
      wall_kit: { name: "Wall Kit", output: "wall_kit", ingredients: { rune_shard: 2 } },
    },
    quests: {},
    questGivers: [],
    zones: makeZones(),
    tickMs: 100,
    clients,
    store: null,
    world: {
      monsters: [],
      lootBags: [],
      structures: [],
      parties: {},
      partySeq: 1,
      lootSeq: 1,
      structureSeq: 1,
      events: [],
    },
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Zone / protection helpers (tested via handleGameMessage side-effects)
// ---------------------------------------------------------------------------

describe("Zone & protection (via state message)", () => {
  test("TC-CI1: player in protected zone cannot move via state message when downed", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.downed = true;
    handleGameMessage(ctx, client, { type: "state", x: 15, y: 15 });
    // position should NOT update when downed
    expect(client.x).toBe(9);
    expect(client.y).toBe(11);
  });

  test("TC-CI2: non-downed player position is clamped to world bounds via state", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    handleGameMessage(ctx, client, { type: "state", x: 999, y: -999 });
    expect(client.x).toBeLessThanOrEqual(19.6);
    expect(client.y).toBeGreaterThanOrEqual(0.4);
  });
});

// ---------------------------------------------------------------------------
// attackTarget
// ---------------------------------------------------------------------------

describe("attackTarget (via handleGameMessage)", () => {
  test("TC-CI3: downed client cannot attack", () => {
    const ctx = makeCtx();
    const monster = makeMonster({ x: 9.5, y: 11 });
    ctx.world.monsters.push(monster);
    const client = ctx.clients.get("player-1");
    client.downed = true;
    const hpBefore = monster.hp;
    handleGameMessage(ctx, client, { type: "attack", targetId: monster.id });
    expect(monster.hp).toBe(hpBefore);
  });

  test("TC-CI4: client in protected zone cannot attack", () => {
    const ctx = makeCtx();
    const monster = makeMonster({ x: 9.5, y: 11 });
    ctx.world.monsters.push(monster);
    const client = ctx.clients.get("player-1");
    // client is at (9,11) = inside Spawn Sanctuary (protected)
    const hpBefore = monster.hp;
    handleGameMessage(ctx, client, { type: "attack", targetId: monster.id });
    expect(monster.hp).toBe(hpBefore);
  });

  test("TC-CI5: attack on cooldown is ignored", () => {
    const ctx = makeCtx();
    const monster = makeMonster({ x: 14, y: 11, faction: "Demon" });
    ctx.world.monsters.push(monster);
    const client = ctx.clients.get("player-1");
    client.x = 14; client.y = 11;
    client.lastAttack = Date.now(); // cooldown not expired
    const hpBefore = monster.hp;
    handleGameMessage(ctx, client, { type: "attack", targetId: monster.id });
    expect(monster.hp).toBe(hpBefore);
  });

  test("TC-CI6: target out of range — no damage", () => {
    const ctx = makeCtx();
    const monster = makeMonster({ x: 19, y: 19, faction: "Demon" });
    ctx.world.monsters.push(monster);
    const client = ctx.clients.get("player-1");
    client.x = 14; client.y = 11;
    const hpBefore = monster.hp;
    handleGameMessage(ctx, client, { type: "attack", targetId: monster.id });
    expect(monster.hp).toBe(hpBefore);
  });

  test("TC-CI7: valid attack reduces monster hp and pushes damage event", () => {
    const ctx = makeCtx();
    const monster = makeMonster({ x: 14.5, y: 11, faction: "Demon" });
    ctx.world.monsters.push(monster);
    const client = ctx.clients.get("player-1");
    client.x = 14; client.y = 11;
    client.lastAttack = 0;
    const hpBefore = monster.hp;
    handleGameMessage(ctx, client, { type: "attack", targetId: monster.id });
    expect(monster.hp).toBeLessThan(hpBefore);
    expect(ctx.world.events.some((e) => e.type === "damage")).toBe(true);
  });

  test("TC-CI8: attack kills monster — monster.dead=true, loot bag spawned", () => {
    const ctx = makeCtx();
    const monster = makeMonster({ x: 14.5, y: 11, faction: "Demon", hp: 1 });
    ctx.world.monsters.push(monster);
    const client = ctx.clients.get("player-1");
    client.x = 14; client.y = 11;
    client.lastAttack = 0;
    handleGameMessage(ctx, client, { type: "attack", targetId: monster.id });
    expect(monster.dead).toBe(true);
    expect(ctx.world.lootBags.length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// downPlayer / respawnWithPenalty / reviveNearby
// ---------------------------------------------------------------------------

describe("downPlayer (via monster damage in tickWorld)", () => {
  test("TC-CI9: player hp reaches 0 — downed=true, reviveUntil set", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.x = 14; client.y = 11;
    client.hp = 1;
    // place aggressive Demon monster at same spot
    const monster = makeMonster({
      x: 14, y: 11,
      faction: "Demon",
      zone: "Abyss Front",
      atk: 999,
      cooldown: 0,
      aggroRadius: 10,
    });
    ctx.world.monsters.push(monster);
    tickWorld(ctx);
    expect(client.downed).toBe(true);
    expect(client.reviveUntil).toBeGreaterThan(Date.now());
  });

  test("TC-CI10: already downed player is not double-downed by tickWorld", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.x = 14; client.y = 11;
    client.downed = true;
    client.reviveUntil = Date.now() + 9000;
    const reviveBefore = client.reviveUntil;
    const monster = makeMonster({ x: 14, y: 11, faction: "Demon", zone: "Abyss Front", atk: 999, cooldown: 0 });
    ctx.world.monsters.push(monster);
    tickWorld(ctx);
    // reviveUntil should not reset (player already downed)
    expect(client.reviveUntil).toBe(reviveBefore);
  });
});

describe("respawnWithPenalty (via handleGameMessage)", () => {
  test("TC-CI11: live player cannot respawn", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.downed = false;
    client.x = 5; client.y = 5;
    handleGameMessage(ctx, client, { type: "respawn" });
    expect(client.x).toBe(5); // position unchanged
  });

  test("TC-CI12: downed player respawns at (9,11), hp=55% maxHp, gold-25", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.downed = true;
    client.gold = 100;
    client.maxHp = 220;
    handleGameMessage(ctx, client, { type: "respawn" });
    expect(client.downed).toBe(false);
    expect(client.x).toBe(9);
    expect(client.y).toBe(11);
    expect(client.hp).toBe(Math.ceil(220 * 0.55));
    expect(client.gold).toBe(75);
  });

  test("TC-CI13: gold cannot go below 0 on respawn penalty", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.downed = true;
    client.gold = 10;
    client.maxHp = 220;
    handleGameMessage(ctx, client, { type: "respawn" });
    expect(client.gold).toBe(0);
  });

  test("TC-CI14: respawn drops a loot bag", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.downed = true;
    client.maxHp = 220;
    handleGameMessage(ctx, client, { type: "respawn" });
    expect(ctx.world.lootBags.length).toBe(1);
    expect(ctx.world.lootBags[0].items).toContain("dropped_gear");
  });
});

describe("reviveNearby (via handleGameMessage)", () => {
  test("TC-CI15: downed reviver cannot revive", () => {
    const ctx = makeCtx();
    const reviver = ctx.clients.get("player-1");
    reviver.downed = true;
    const target = makeClient({ id: "player-2", downed: true, x: 9.5, y: 11, reviveUntil: Date.now() + 9000 });
    ctx.clients.set(target.id, target);
    handleGameMessage(ctx, reviver, { type: "revive" });
    expect(target.downed).toBe(true);
  });

  test("TC-CI16: no nearby downed ally — no effect", () => {
    const ctx = makeCtx();
    const reviver = ctx.clients.get("player-1");
    // target too far
    const target = makeClient({ id: "player-2", downed: true, x: 15, y: 15, reviveUntil: Date.now() + 9000 });
    ctx.clients.set(target.id, target);
    handleGameMessage(ctx, reviver, { type: "revive" });
    expect(target.downed).toBe(true);
  });

  test("TC-CI17: valid revive — target.downed=false, hp=35% maxHp", () => {
    const ctx = makeCtx();
    const reviver = ctx.clients.get("player-1");
    reviver.x = 9; reviver.y = 11;
    const target = makeClient({
      id: "player-2",
      faction: "Human",
      downed: true,
      x: 9.5, y: 11,
      maxHp: 200,
      reviveUntil: Date.now() + 9000,
    });
    ctx.clients.set(target.id, target);
    handleGameMessage(ctx, reviver, { type: "revive" });
    expect(target.downed).toBe(false);
    expect(target.hp).toBe(Math.ceil(200 * 0.35));
  });

  test("TC-CI18: revive respects lastRevive cooldown (2500ms)", () => {
    const ctx = makeCtx();
    const reviver = ctx.clients.get("player-1");
    reviver.x = 9; reviver.y = 11;
    reviver.lastRevive = Date.now(); // just revived
    const target = makeClient({
      id: "player-2",
      faction: "Human",
      downed: true,
      x: 9.5, y: 11,
      reviveUntil: Date.now() + 9000,
    });
    ctx.clients.set(target.id, target);
    handleGameMessage(ctx, reviver, { type: "revive" });
    expect(target.downed).toBe(true); // cooldown blocked the revive
  });

  test("TC-CI19: reviveUntil already expired — target not revivable", () => {
    const ctx = makeCtx();
    const reviver = ctx.clients.get("player-1");
    reviver.x = 9; reviver.y = 11;
    const target = makeClient({
      id: "player-2",
      faction: "Human",
      downed: true,
      x: 9.5, y: 11,
      reviveUntil: Date.now() - 1000, // already expired
    });
    ctx.clients.set(target.id, target);
    handleGameMessage(ctx, reviver, { type: "revive" });
    expect(target.downed).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// addExp / level-up
// ---------------------------------------------------------------------------

describe("addExp (via tickWorld level-up after kill)", () => {
  test("TC-CI20: killing monster grants exp and gold to attacker", () => {
    const ctx = makeCtx();
    const monster = makeMonster({ x: 14.5, y: 11, faction: "Demon", hp: 1 });
    ctx.world.monsters.push(monster);
    const client = ctx.clients.get("player-1");
    client.x = 14; client.y = 11;
    client.lastAttack = 0;
    const goldBefore = client.gold;
    handleGameMessage(ctx, client, { type: "attack", targetId: monster.id });
    expect(client.gold).toBeGreaterThan(goldBefore);
    expect(client.exp).toBeGreaterThan(0);
  });

  test("TC-CI21: reaching level threshold triggers level-up event", () => {
    const ctx = makeCtx();
    // give client enough exp to level up with one kill
    const client = ctx.clients.get("player-1");
    client.exp = 78; // 2 short of level-up (80 needed at lv1)
    const monster = makeMonster({ x: 14.5, y: 11, faction: "Demon", hp: 1, level: 1 });
    ctx.world.monsters.push(monster);
    client.x = 14; client.y = 11;
    client.lastAttack = 0;
    handleGameMessage(ctx, client, { type: "attack", targetId: monster.id });
    // level 1 monster gives 22 exp — total = 78+22=100 >= 80 → level up
    expect(client.level).toBe(2);
    expect(ctx.world.events.some((e) => e.type === "log" && e.message.includes("Lv.2"))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Quest: progressQuest / isQuestComplete / claimQuest / acceptQuest
// ---------------------------------------------------------------------------

describe("Quest system", () => {
  function makeQuestCtx() {
    const ctx = makeCtx();
    ctx.quests = {
      abyss_culling: {
        name: "Abyss Culling",
        objectives: [{ type: "kill", target: "Abyss Imp", required: 3, label: "Defeat Abyss Imps" }],
        rewards: { exp: 90, gold: 45, items: ["rune_shard"] },
      },
    };
    ctx.questGivers = [
      { id: "scout_banner", name: "Scout Banner", quests: ["abyss_culling"], x: 12.2, y: 8.4 },
    ];
    return ctx;
  }

  test("TC-CI22: kill progress increments quest objective count", () => {
    const ctx = makeQuestCtx();
    const client = ctx.clients.get("player-1");
    client.x = 12.2; client.y = 8.4;
    client.quests = { abyss_culling: { claimed: false, progress: {} } };

    const monster = makeMonster({ x: 12.5, y: 8.4, faction: "Demon", hp: 1, name: "Abyss Imp" });
    ctx.world.monsters.push(monster);
    client.lastAttack = 0;
    handleGameMessage(ctx, client, { type: "attack", targetId: monster.id });

    const progress = client.quests.abyss_culling.progress["kill:Abyss Imp:0"];
    expect(progress).toBe(1);
  });

  test("TC-CI23: quest progress does not exceed required count", () => {
    const ctx = makeQuestCtx();
    const client = ctx.clients.get("player-1");
    client.x = 12.2; client.y = 8.4;
    client.quests = { abyss_culling: { claimed: false, progress: { "kill:Abyss Imp:0": 3 } } };

    const monster = makeMonster({ x: 12.5, y: 8.4, faction: "Demon", hp: 1, name: "Abyss Imp" });
    ctx.world.monsters.push(monster);
    client.lastAttack = 0;
    handleGameMessage(ctx, client, { type: "attack", targetId: monster.id });

    expect(client.quests.abyss_culling.progress["kill:Abyss Imp:0"]).toBe(3);
  });

  test("TC-CI24: claimQuest on incomplete quest — no reward", () => {
    const ctx = makeQuestCtx();
    const client = ctx.clients.get("player-1");
    client.quests = { abyss_culling: { claimed: false, progress: { "kill:Abyss Imp:0": 1 } } };
    const goldBefore = client.gold;
    handleGameMessage(ctx, client, { type: "questClaim", questId: "abyss_culling" });
    expect(client.gold).toBe(goldBefore);
    expect(client.quests.abyss_culling.claimed).toBe(false);
  });

  test("TC-CI25: claimQuest on completed quest — grants gold, exp, items", () => {
    const ctx = makeQuestCtx();
    const client = ctx.clients.get("player-1");
    const goldBefore = client.gold;
    client.quests = { abyss_culling: { claimed: false, progress: { "kill:Abyss Imp:0": 3 } } };
    handleGameMessage(ctx, client, { type: "questClaim", questId: "abyss_culling" });
    expect(client.quests.abyss_culling.claimed).toBe(true);
    expect(client.gold).toBe(goldBefore + 45);
    expect(client.inventory.rune_shard).toBe(1);
  });

  test("TC-CI26: claimQuest already claimed — no double reward", () => {
    const ctx = makeQuestCtx();
    const client = ctx.clients.get("player-1");
    client.quests = { abyss_culling: { claimed: true, progress: { "kill:Abyss Imp:0": 3 } } };
    const goldBefore = client.gold;
    handleGameMessage(ctx, client, { type: "questClaim", questId: "abyss_culling" });
    expect(client.gold).toBe(goldBefore);
  });

  test("TC-CI27: acceptQuest from near quest giver — quest added to log", () => {
    const ctx = makeQuestCtx();
    const client = ctx.clients.get("player-1");
    client.x = 12.2; client.y = 8.4;
    handleGameMessage(ctx, client, { type: "questAccept", questId: "abyss_culling" });
    expect(client.quests.abyss_culling).toBeDefined();
    expect(client.quests.abyss_culling.claimed).toBe(false);
  });

  test("TC-CI28: acceptQuest from too far away — quest not added", () => {
    const ctx = makeQuestCtx();
    const client = ctx.clients.get("player-1");
    client.x = 1; client.y = 1; // far from quest giver
    handleGameMessage(ctx, client, { type: "questAccept", questId: "abyss_culling" });
    expect(client.quests.abyss_culling).toBeUndefined();
  });

  test("TC-CI29: acceptQuest already in log — not duplicated", () => {
    const ctx = makeQuestCtx();
    const client = ctx.clients.get("player-1");
    client.x = 12.2; client.y = 8.4;
    client.quests = { abyss_culling: { claimed: false, progress: {} } };
    handleGameMessage(ctx, client, { type: "questAccept", questId: "abyss_culling" });
    expect(Object.keys(client.quests)).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// craftRecipe
// ---------------------------------------------------------------------------

describe("craftRecipe (via handleGameMessage)", () => {
  test("TC-CI30: craft with insufficient ingredients — no output", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.inventory = { rune_shard: 1 }; // need 2
    handleGameMessage(ctx, client, { type: "craft", recipeId: "wall_kit" });
    expect(client.inventory.wall_kit).toBeUndefined();
    expect(client.inventory.rune_shard).toBe(1);
  });

  test("TC-CI31: valid craft — ingredients consumed, output added", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.inventory = { rune_shard: 3 };
    handleGameMessage(ctx, client, { type: "craft", recipeId: "wall_kit" });
    expect(client.inventory.wall_kit).toBe(1);
    expect(client.inventory.rune_shard).toBe(1);
  });

  test("TC-CI32: downed player cannot craft", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.downed = true;
    client.inventory = { rune_shard: 2 };
    handleGameMessage(ctx, client, { type: "craft", recipeId: "wall_kit" });
    expect(client.inventory.wall_kit).toBeUndefined();
  });

  test("TC-CI33: unknown recipeId — no crash, no change", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.inventory = { rune_shard: 5 };
    handleGameMessage(ctx, client, { type: "craft", recipeId: "nonexistent" });
    expect(client.inventory.wall_kit).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// shop economy
// ---------------------------------------------------------------------------

describe("Shop economy (via handleGameMessage)", () => {
  test("TC-CI34: valid sell removes one item and adds gold", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.gold = 10;
    client.inventory = { rune_shard: 2 };
    handleGameMessage(ctx, client, { type: "shopSell", itemId: "rune_shard" });
    expect(client.inventory.rune_shard).toBe(1);
    expect(client.gold).toBe(14);
  });

  test("TC-CI35: selling equipment uses higher value", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.gold = 10;
    client.inventory = { runed_blade: 1 };
    handleGameMessage(ctx, client, { type: "shopSell", itemId: "runed_blade" });
    expect(client.inventory.runed_blade).toBeUndefined();
    expect(client.gold).toBe(43);
  });

  test("TC-CI36: cannot sell while downed", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.downed = true;
    client.gold = 10;
    client.inventory = { rune_shard: 1 };
    handleGameMessage(ctx, client, { type: "shopSell", itemId: "rune_shard" });
    expect(client.inventory.rune_shard).toBe(1);
    expect(client.gold).toBe(10);
  });
});

// ---------------------------------------------------------------------------
// buildStructure
// ---------------------------------------------------------------------------

describe("buildStructure (via handleGameMessage)", () => {
  test("TC-CI34: at wall cap (6) — no new structure", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.gold = 200;
    for (let i = 0; i < 6; i++) {
      ctx.world.structures.push({ ownerId: client.id, type: "Wall", hp: 140, expiresAt: Date.now() + 120000 });
    }
    handleGameMessage(ctx, client, { type: "build", structureType: "Wall", x: 9, y: 11 });
    expect(ctx.world.structures.filter((s) => s.ownerId === client.id).length).toBe(6);
  });

  test("TC-CI35: has wall_kit — kit consumed, no gold spent", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.inventory = { wall_kit: 1 };
    const goldBefore = client.gold;
    handleGameMessage(ctx, client, { type: "build", structureType: "Wall", x: 14, y: 11 });
    expect(client.inventory.wall_kit).toBeUndefined();
    expect(client.gold).toBe(goldBefore);
    expect(ctx.world.structures.length).toBe(1);
  });

  test("TC-CI36: no kit but enough gold — gold deducted, wall built", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.gold = 50;
    handleGameMessage(ctx, client, { type: "build", structureType: "Wall", x: 14, y: 11 });
    expect(client.gold).toBe(25); // 50 - 25
    expect(ctx.world.structures.length).toBe(1);
  });

  test("TC-CI37: no kit and not enough gold — nothing built", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.gold = 10; // wall costs 25
    handleGameMessage(ctx, client, { type: "build", structureType: "Wall", x: 14, y: 11 });
    expect(ctx.world.structures.length).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// lootNearby
// ---------------------------------------------------------------------------

describe("lootNearby (via handleGameMessage)", () => {
  test("TC-CI38: no bag within 0.9 range — nothing looted", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    ctx.world.lootBags = [{ id: "loot-1", x: 15, y: 15, items: ["rune_shard"], expiresAt: Date.now() + 30000 }];
    handleGameMessage(ctx, client, { type: "loot" });
    expect(client.inventory.rune_shard).toBeUndefined();
    expect(ctx.world.lootBags).toHaveLength(1);
  });

  test("TC-CI39: bag in range — gold+15, items added, bag removed", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    const goldBefore = client.gold;
    ctx.world.lootBags = [{ id: "loot-1", x: 9.5, y: 11, items: ["rune_shard"], expiresAt: Date.now() + 30000 }];
    handleGameMessage(ctx, client, { type: "loot" });
    expect(client.gold).toBe(goldBefore + 15);
    expect(client.inventory.rune_shard).toBe(1);
    expect(ctx.world.lootBags).toHaveLength(0);
  });

  test("TC-CI40: downed player cannot loot", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.downed = true;
    ctx.world.lootBags = [{ id: "loot-1", x: 9.5, y: 11, items: ["rune_shard"], expiresAt: Date.now() + 30000 }];
    handleGameMessage(ctx, client, { type: "loot" });
    expect(client.inventory.rune_shard).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Party system
// ---------------------------------------------------------------------------

describe("Party system", () => {
  test("TC-CI41: createParty — party created, client gets partyId/code", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    handleGameMessage(ctx, client, { type: "partyCreate" });
    expect(client.partyId).toBeTruthy();
    expect(client.partyCode).toBeTruthy();
    expect(Object.keys(ctx.world.parties)).toHaveLength(1);
  });

  test("TC-CI42: createParty when already in party — no duplicate", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    handleGameMessage(ctx, client, { type: "partyCreate" });
    const firstCode = client.partyCode;
    handleGameMessage(ctx, client, { type: "partyCreate" });
    expect(client.partyCode).toBe(firstCode);
    expect(Object.keys(ctx.world.parties)).toHaveLength(1);
  });

  test("TC-CI43: joinParty with valid code — client joins party", () => {
    const ctx = makeCtx();
    const leader = ctx.clients.get("player-1");
    handleGameMessage(ctx, leader, { type: "partyCreate" });
    const code = leader.partyCode;

    const joiner = makeClient({ id: "player-2", x: 9, y: 11 });
    ctx.clients.set(joiner.id, joiner);
    handleGameMessage(ctx, joiner, { type: "partyJoin", code });
    expect(joiner.partyCode).toBe(code);
  });

  test("TC-CI44: joinParty with invalid code — error event, no party set", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    handleGameMessage(ctx, client, { type: "partyJoin", code: "XXXXXX" });
    expect(client.partyId).toBeNull();
    expect(ctx.world.events.some((e) => e.message.includes("could not find"))).toBe(true);
  });

  test("TC-CI45: leaveParty as sole member — party is deleted", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    handleGameMessage(ctx, client, { type: "partyCreate" });
    const partyId = client.partyId;
    leaveParty(ctx, client);
    expect(client.partyId).toBeNull();
    expect(ctx.world.parties[partyId]).toBeUndefined();
  });

  test("TC-CI46: leaveParty as leader — leadership transferred to next member", () => {
    const ctx = makeCtx();
    const leader = ctx.clients.get("player-1");
    handleGameMessage(ctx, leader, { type: "partyCreate" });
    const code = leader.partyCode;

    const member = makeClient({ id: "player-2", x: 9, y: 11 });
    ctx.clients.set(member.id, member);
    handleGameMessage(ctx, member, { type: "partyJoin", code });

    leaveParty(ctx, leader);
    const party = Object.values(ctx.world.parties)[0];
    expect(party.leaderId).toBe(member.id);
  });
});

// ---------------------------------------------------------------------------
// equip / unequip
// ---------------------------------------------------------------------------

describe("Equip / unequip (via handleGameMessage)", () => {
  test("TC-CI47: equip item in inventory — item moves to equipment slot", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.inventory = { runed_blade: 1 };
    handleGameMessage(ctx, client, { type: "equip", itemId: "runed_blade" });
    expect(client.equipment.weapon).toBe("runed_blade");
    expect(client.inventory.runed_blade).toBeUndefined();
  });

  test("TC-CI48: equip when downed — no change", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.downed = true;
    client.inventory = { runed_blade: 1 };
    handleGameMessage(ctx, client, { type: "equip", itemId: "runed_blade" });
    expect(client.equipment.weapon).toBeUndefined();
  });

  test("TC-CI49: unequip occupied slot — item returned to inventory", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.equipment = { weapon: "runed_blade" };
    handleGameMessage(ctx, client, { type: "unequip", slot: "weapon" });
    expect(client.equipment.weapon).toBeUndefined();
    expect(client.inventory.runed_blade).toBe(1);
  });

  test("TC-CI50: unequip empty slot — no crash, no change", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    handleGameMessage(ctx, client, { type: "unequip", slot: "weapon" });
    expect(client.equipment).toEqual({});
  });
});

// ---------------------------------------------------------------------------
// tickWorld — regen / expiry / monster respawn
// ---------------------------------------------------------------------------

describe("tickWorld", () => {
  test("TC-CI51: non-downed client regenerates mp each tick", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.mp = 0;
    client.maxMp = 60;
    client.x = 9; client.y = 11; // in protected zone (no monster aggro)
    tickWorld(ctx);
    expect(client.mp).toBeGreaterThan(0);
  });

  test("TC-CI52: downed client does NOT regenerate mp", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.downed = true;
    client.mp = 0;
    client.maxMp = 60;
    tickWorld(ctx);
    expect(client.mp).toBe(0);
  });

  test("TC-CI53: expired loot bags are removed", () => {
    const ctx = makeCtx();
    ctx.world.lootBags = [{ id: "loot-1", x: 9, y: 11, items: [], expiresAt: Date.now() - 1 }];
    tickWorld(ctx);
    expect(ctx.world.lootBags).toHaveLength(0);
  });

  test("TC-CI54: expired structures are removed", () => {
    const ctx = makeCtx();
    ctx.world.structures = [{ type: "Wall", hp: 100, ownerId: "player-1", expiresAt: Date.now() - 1 }];
    tickWorld(ctx);
    expect(ctx.world.structures).toHaveLength(0);
  });

  test("TC-CI55: dead monster respawns after respawnAt", () => {
    const ctx = makeCtx();
    const monster = makeMonster({ dead: true, respawnAt: Date.now() - 1, hp: 0 });
    ctx.world.monsters.push(monster);
    tickWorld(ctx);
    expect(monster.dead).toBe(false);
    expect(monster.hp).toBe(monster.maxHp);
  });

  test("TC-CI56: dead monster does not respawn before respawnAt", () => {
    const ctx = makeCtx();
    const monster = makeMonster({ dead: true, respawnAt: Date.now() + 99999, hp: 0 });
    ctx.world.monsters.push(monster);
    tickWorld(ctx);
    expect(monster.dead).toBe(true);
  });

  test("TC-CI57: downed client whose reviveUntil expired is auto-respawned with penalty", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.downed = true;
    client.reviveUntil = Date.now() - 1; // expired
    client.maxHp = 220;
    client.gold = 100;
    tickWorld(ctx);
    expect(client.downed).toBe(false);
    expect(client.gold).toBe(75);
  });
});

// ---------------------------------------------------------------------------
// factionChange
// ---------------------------------------------------------------------------

describe("factionChange (via handleGameMessage)", () => {
  test("TC-CI58: Human switches to Demon", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.faction = "Human";
    handleGameMessage(ctx, client, { type: "factionChange" });
    expect(client.faction).toBe("Demon");
  });

  test("TC-CI59: Demon switches back to Human", () => {
    const ctx = makeCtx();
    const client = ctx.clients.get("player-1");
    client.faction = "Demon";
    handleGameMessage(ctx, client, { type: "factionChange" });
    expect(client.faction).toBe("Human");
  });
});
