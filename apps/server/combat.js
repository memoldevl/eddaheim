const { clamp, distance } = require("./utils");
const { addItems, equipItem, hasItems, removeItems, unequipSlot } = require("./inventory");
const { persistCharacter } = require("./store");
const { expToNextLevel, leveledStats, objectiveKey } = require("./world");

function handleGameMessage(ctx, client, message) {
  if (message.type === "state") {
    if (!client.downed) {
      client.x = clamp(Number(message.x), 0.4, 19.6);
      client.y = clamp(Number(message.y), 0.4, 19.6);
    }
  }

  if (message.type === "attack") {
    attackTarget(ctx, client, message.targetId, false);
  }

  if (message.type === "skill") {
    useSkill(ctx, client, message.targetId, message.slot || 1);
  }

  if (message.type === "build") {
    buildStructure(ctx, client, message.structureType, Number(message.x), Number(message.y));
  }

  if (message.type === "loot") {
    lootNearby(ctx, client);
  }

  if (message.type === "warp") {
    useWarp(ctx, client, message.warpId);
  }

  if (message.type === "craft") {
    craftRecipe(ctx, client, message.recipeId);
  }

  if (message.type === "shopBuy") {
    buyShopItem(ctx, client, message.itemId);
  }

  if (message.type === "shopSell") {
    sellInventoryItem(ctx, client, message.itemId);
  }

  if (message.type === "usePotion") {
    usePotion(ctx, client);
  }

  if (message.type === "questClaim") {
    claimQuest(ctx, client, message.questId);
  }

  if (message.type === "questAccept") {
    acceptQuest(ctx, client, message.questId);
  }

  if (message.type === "equip") {
    equipRequestedItem(ctx, client, message.itemId);
  }

  if (message.type === "unequip") {
    unequipRequestedSlot(ctx, client, message.slot);
  }

  if (message.type === "partyCreate") {
    createParty(ctx, client);
  }

  if (message.type === "partyJoin") {
    joinParty(ctx, client, message.code);
  }

  if (message.type === "partyLeave") {
    leaveParty(ctx, client);
  }

  if (message.type === "revive") {
    reviveNearby(ctx, client);
  }

  if (message.type === "respawn") {
    respawnWithPenalty(ctx, client);
  }

  if (message.type === "factionChange") {
    if (client.factionItem <= 0) {
      ctx.world.events.push({ type: "log", message: `${client.name} needs an Oathbreaker Sigil to change faction.` });
      return;
    }
    client.factionItem -= 1;
    client.faction = client.faction === "Human" ? "Demon" : "Human";
    persistCharacter(ctx.store, client.accountId, client);
    ctx.world.events.push({ type: "log", message: `${client.name} changed faction to ${client.faction}.` });
  }
}

function attackTarget(ctx, client, targetId, skill) {
  if (client.downed) return;
  if (isProtectedZone(ctx, client)) return;
  const now = Date.now();
  const stats = effectiveStats(ctx, client);
  const cooldown = skill ? 3800 : 850;
  const cooldownKey = skill ? "lastSkill" : "lastAttack";
  if (now - client[cooldownKey] < cooldown) return;

  const target = findDamageTarget(ctx, client, targetId);
  if (!target || distance(client, target.entity) > stats.range + (skill ? 0.8 : 0)) return;

  client[cooldownKey] = now;
  if (skill) client.skillReadyAt = now + cooldown;
  else client.attackReadyAt = now + cooldown;
  const raw = skill ? stats.atk + 18 : stats.atk;
  damageTarget(ctx, target, raw, client);
}

function useSkill(ctx, client, targetId, slot = 1) {
  if (slot === 2) {
    useAdvancedSkill(ctx, client, targetId);
    return;
  }
  if (client.downed) return;
  if (isProtectedZone(ctx, client)) return;
  const now = Date.now();
  const base = ctx.classes[client.job] || ctx.classes.Swordsman;
  const cooldown = primarySkillCooldown(client.job);
  if (now - client.lastSkill < cooldown) return;
  if (client.mp < skillCost(client.job)) return;
  const stats = effectiveStats(ctx, client);

  if (client.job === "Acolyte") {
    const damageTargetRef = findDamageTarget(ctx, client, targetId);
    if (damageTargetRef && distance(client, damageTargetRef.entity) <= base.range + 0.8) {
      client.lastSkill = now;
      client.skillReadyAt = now + cooldown;
      client.mp -= skillCost(client.job);
      damageTarget(ctx, damageTargetRef, stats.matk + 16, client, { element: "Holy" });
      const ally = lowestSupportedAlly(ctx, client, 5);
      if (ally && ally.hp < ally.maxHp) {
        const amount = Math.max(22, Math.ceil(stats.matk * 1.2));
        ally.hp = Math.min(ally.maxHp, ally.hp + amount);
        ctx.world.events.push({ type: "heal", targetId: ally.id, x: ally.x, y: ally.y, amount });
      }
      ctx.world.events.push({ type: "log", message: `${client.name} casts ${base.skill}.` });
      return;
    }

    client.lastSkill = now;
    client.skillReadyAt = now + cooldown;
    client.mp -= skillCost(client.job);
    const target = lowestSupportedAlly(ctx, client, 5) || client;
    const amount = Math.max(52, stats.matk + 42);
    target.hp = Math.min(target.maxHp, target.hp + amount);
    ctx.world.events.push({ type: "heal", targetId: target.id, x: target.x, y: target.y, amount });
    ctx.world.events.push({ type: "log", message: `${client.name} casts ${base.skill} on ${target.name}.` });
    return;
  }

  const target = findDamageTarget(ctx, client, targetId);
  if (!target) return;
  const targetEntity = target.entity;

  if (client.job === "Mage") {
    if (distance(client, targetEntity) > base.range + 0.8) return;
    client.lastSkill = now;
    client.skillReadyAt = now + cooldown;
    client.mp -= skillCost(client.job);
    const targets = areaDamageTargets(ctx, client, targetEntity, 2.25);
    for (const areaTarget of targets) {
      damageTarget(ctx, areaTarget, stats.matk + 22, client, { element: "Fire" });
    }
    ctx.world.events.push({ type: "log", message: `${client.name} casts ${base.skill}.` });
    return;
  }

  if (client.job === "Archer") {
    if (distance(client, targetEntity) > base.range + 1.5) return;
    client.lastSkill = now;
    client.skillReadyAt = now + cooldown;
    client.mp -= skillCost(client.job);
    damageTarget(ctx, target, stats.atk + 22, client, { critChanceBonus: 0.32, defensePierce: 0.25, element: "Wind" });
    ctx.world.events.push({ type: "log", message: `${client.name} uses ${base.skill}.` });
    return;
  }

  if (client.job === "Swordsman") {
    if (distance(client, targetEntity) > base.range + 0.4) return;
    client.lastSkill = now;
    client.skillReadyAt = now + cooldown;
    client.mp -= skillCost(client.job);
    damageTarget(ctx, target, stats.atk + 16, client, { defensePierce: 0.45 });
    const amount = Math.max(16, Math.ceil(stats.atk * 0.55));
    client.hp = Math.min(client.maxHp, client.hp + amount);
    ctx.world.events.push({ type: "heal", targetId: client.id, x: client.x, y: client.y, amount });
    ctx.world.events.push({ type: "log", message: `${client.name} uses ${base.skill}.` });
  }
}

function useAdvancedSkill(ctx, client, targetId) {
  if (client.downed) return;
  if (isProtectedZone(ctx, client)) return;
  const now = Date.now();
  const base = ctx.classes[client.job] || ctx.classes.Swordsman;
  const skill = base.skill2;
  if (!skill || (client.level || 1) < skill.unlockLevel) return;
  if (now - client.lastSkill2 < skill.cooldown) return;
  if (client.mp < skill.cost) return;

  if (client.job === "Acolyte") {
    client.lastSkill2 = now;
    client.skill2ReadyAt = now + skill.cooldown;
    client.mp -= skill.cost;
    const amount = Math.max(28, effectiveStats(ctx, client).matk + 35);
    const targets = [...ctx.clients.values()].filter((player) => (
      !player.downed &&
      canSupport(client, player) &&
      distance(client, player) < 4.5
    ));
    for (const target of targets) {
      target.hp = Math.min(target.maxHp, target.hp + amount);
      ctx.world.events.push({ type: "heal", targetId: target.id, x: target.x, y: target.y, amount });
    }
    for (const areaTarget of areaDamageTargets(ctx, client, client, 3.2)) {
      damageTarget(ctx, areaTarget, effectiveStats(ctx, client).matk + 16, client, { element: "Holy" });
    }
    ctx.world.events.push({ type: "log", message: `${client.name} casts ${skill.name}.` });
    return;
  }

  const target = findDamageTarget(ctx, client, targetId);
  if (!target) return;
  const stats = effectiveStats(ctx, client);
  const rangeBonus = client.job === "Archer" ? 1.6 : client.job === "Mage" ? 1 : 0.4;
  if (distance(client, target.entity) > stats.range + rangeBonus) return;

  client.lastSkill2 = now;
  client.skill2ReadyAt = now + skill.cooldown;
  client.mp -= skill.cost;
  const radius = client.job === "Mage" ? 2.6 : client.job === "Archer" ? 2 : 1.6;
  const rawDamage = client.job === "Mage" ? stats.matk + 28 : stats.atk + (client.job === "Archer" ? 20 : 24);
  for (const areaTarget of areaDamageTargets(ctx, client, target.entity, radius)) {
    const options = client.job === "Archer"
      ? { critChanceBonus: 0.18, defensePierce: 0.2, element: "Wind" }
      : client.job === "Mage"
        ? { element: "Fire" }
        : { defensePierce: 0.25 };
    damageTarget(ctx, areaTarget, rawDamage, client, options);
  }
  ctx.world.events.push({ type: "log", message: `${client.name} uses ${skill.name}.` });
}

function skillCost(job) {
  if (job === "Mage") return 30;
  if (job === "Acolyte") return 26;
  if (job === "Archer") return 20;
  return 16;
}

function primarySkillCooldown(job) {
  if (job === "Mage") return 4200;
  if (job === "Acolyte") return 4000;
  if (job === "Archer") return 3600;
  return 3400;
}

function lowestSupportedAlly(ctx, client, range) {
  return [...ctx.clients.values()]
    .filter((player) => !player.downed && canSupport(client, player) && distance(client, player) < range)
    .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] || client;
}

function effectiveStats(ctx, client) {
  const base = ctx.classes[client.job] || ctx.classes.Swordsman;
  const result = leveledStats(base, client.level || 1);
  for (const itemId of Object.values(client.equipment || {})) {
    const stats = ctx.items?.[itemId]?.stats || {};
    for (const [key, value] of Object.entries(stats)) {
      result[key] = (result[key] || 0) + value;
    }
  }
  return result;
}

function damageMonster(ctx, monster, result, source) {
  monster.hp = Math.max(0, monster.hp - result.amount);
  monster.retaliateTargetId = source?.id || null;
  monster.retaliateUntil = Date.now() + 10000;
  ctx.world.events.push(combatEvent("damage", monster, result, source));

  if (monster.hp <= 0) {
    killMonster(ctx, monster, source, monsterLoot(monster));
  }
}

function damagePlayer(ctx, target, result, source) {
  target.hp = Math.max(0, target.hp - result.amount);
  ctx.world.events.push(combatEvent("damage", target, result, source));
  if (target.hp <= 0) downPlayer(ctx, target, source?.name || "a player");
}

function combatEvent(type, target, result, source) {
  return {
    type,
    mapId: target.mapId || source?.mapId || "midgard_front",
    targetId: target.id,
    x: target.x,
    y: target.y,
    amount: result.amount,
    critical: Boolean(result.critical),
    blocked: Boolean(result.blocked),
    element: result.element || "Neutral",
    elementMultiplier: result.elementMultiplier || 1,
    sourceId: source?.id || null,
    sourceX: Number.isFinite(source?.x) ? source.x : null,
    sourceY: Number.isFinite(source?.y) ? source.y : null,
    visual: combatVisual(source),
  };
}

function combatVisual(source) {
  if (!source) return "impact";
  if (source.type === "Turret") return "turret";
  if (source.job === "Archer") return "arrow";
  if (source.job === "Mage") return "magic";
  if (source.job === "Swordsman") return "slash";
  if (source.job === "Acolyte") return "holy";
  if (source.faction) return "claw";
  return "impact";
}

function calculateDamage(ctx, source, target, rawDamage, options = {}) {
  const sourceStats = source?.job ? effectiveStats(ctx, source) : source || {};
  const attackElement = options.element || sourceStats.element || source?.element || "Neutral";
  const targetElement = target.entity?.element || "Neutral";
  const elementMultiplier = elementMultiplierFor(attackElement, targetElement);
  const critChance = (sourceStats.critChance || source?.critChance || 0) + (options.critChanceBonus || 0);
  const critical = Math.random() < Math.max(0, Math.min(0.75, critChance));
  const critMultiplier = critical ? (sourceStats.critDamage || source?.critDamage || 1.5) + (options.critDamageBonus || 0) : 1;
  const defense = Math.max(0, (target.def || target.entity?.def || 0) * (1 - (options.defensePierce || 0)));
  const defenseMultiplier = 100 / (100 + defense * 5);
  const scaled = rawDamage * elementMultiplier * critMultiplier * defenseMultiplier;
  const floor = Math.max(1, Math.ceil(rawDamage * 0.12));
  const blocked = elementMultiplier <= 0;
  return {
    amount: blocked ? 0 : Math.max(floor, Math.ceil(scaled)),
    critical,
    blocked,
    element: attackElement,
    elementMultiplier,
  };
}

const ELEMENT_MULTIPLIERS = {
  Neutral: { Neutral: 1, Water: 1, Earth: 1, Fire: 1, Wind: 1, Poison: 1, Holy: 1, Shadow: 1, Ghost: 0.25, Undead: 1 },
  Water: { Neutral: 1, Water: 0.25, Earth: 1, Fire: 1.5, Wind: 0.5, Poison: 1, Holy: 0.75, Shadow: 1, Ghost: 1, Undead: 1 },
  Earth: { Neutral: 1, Water: 1, Earth: 0.25, Fire: 0.5, Wind: 1.5, Poison: 1, Holy: 0.75, Shadow: 1, Ghost: 1, Undead: 1 },
  Fire: { Neutral: 1, Water: 0.5, Earth: 1.5, Fire: 0.25, Wind: 1, Poison: 1, Holy: 0.75, Shadow: 1, Ghost: 1, Undead: 1.25 },
  Wind: { Neutral: 1, Water: 1.5, Earth: 0.5, Fire: 1, Wind: 0.25, Poison: 1, Holy: 0.75, Shadow: 1, Ghost: 1, Undead: 1 },
  Poison: { Neutral: 1, Water: 1, Earth: 1, Fire: 1, Wind: 1, Poison: 0, Holy: 0.75, Shadow: 0.5, Ghost: 0.75, Undead: 0 },
  Holy: { Neutral: 1, Water: 0.75, Earth: 0.75, Fire: 0.75, Wind: 0.75, Poison: 0.75, Holy: 0, Shadow: 1.25, Ghost: 1, Undead: 1.5 },
  Shadow: { Neutral: 1, Water: 1, Earth: 1, Fire: 1, Wind: 1, Poison: 0.5, Holy: 1.25, Shadow: 0, Ghost: 1, Undead: 0 },
  Ghost: { Neutral: 0.25, Water: 1, Earth: 1, Fire: 1, Wind: 1, Poison: 0.75, Holy: 1, Shadow: 1, Ghost: 1.25, Undead: 1 },
  Undead: { Neutral: 1, Water: 1, Earth: 1, Fire: 1.25, Wind: 1, Poison: 0, Holy: 1.5, Shadow: 0, Ghost: 1, Undead: 0 },
};

function elementMultiplierFor(attackElement = "Neutral", targetElement = "Neutral") {
  return ELEMENT_MULTIPLIERS[attackElement]?.[targetElement] ?? 1;
}

function damageTarget(ctx, target, rawDamage, source, options = {}) {
  const result = calculateDamage(ctx, source, target, rawDamage, options);
  if (target.kind === "monster") damageMonster(ctx, target.entity, result, source);
  if (target.kind === "player") damagePlayer(ctx, target.entity, result, source);
}

function findDamageTarget(ctx, client, targetId) {
  const monster = ctx.world.monsters.find((item) => item.id === targetId && !item.dead && sameMap(client, item));
  if (monster && !isProtectedZone(ctx, monster) && isHostileFaction(client.faction, monster.faction)) {
    return { kind: "monster", entity: monster, def: monster.def || 0 };
  }

  const player = [...ctx.clients.values()].find((item) => item.id === targetId && item.id !== client.id && !item.downed && sameMap(client, item));
  if (!player || !canPvp(ctx, client, player)) return null;
  return { kind: "player", entity: player, def: effectiveStats(ctx, player).def || 0 };
}

function areaDamageTargets(ctx, client, origin, radius) {
  const monsters = ctx.world.monsters
    .filter((item) => sameMap(client, item) && !item.dead && !isProtectedZone(ctx, item) && isHostileFaction(client.faction, item.faction) && distance(origin, item) < radius)
    .map((item) => ({ kind: "monster", entity: item, def: item.def || 0 }));
  const players = [...ctx.clients.values()]
    .filter((item) => sameMap(client, item) && item.id !== client.id && !item.downed && canPvp(ctx, client, item) && distance(origin, item) < radius)
    .map((item) => ({ kind: "player", entity: item, def: effectiveStats(ctx, item).def || 0 }));
  return [...monsters, ...players];
}

function canPvp(ctx, attacker, target) {
  return (
    sameMap(attacker, target) &&
    attacker.faction !== target.faction &&
    !sameParty(attacker, target) &&
    zoneAllowsPvp(ctx, attacker, target) &&
    !isProtectedZone(ctx, attacker) &&
    !isProtectedZone(ctx, target)
  );
}

function monsterLoot(monster) {
  const items = [];
  if (monster.name.includes("Herald")) {
    items.push("boss_core", "rune_shard");
    if (Math.random() < 0.35) items.push("herald_brand");
    return items;
  }
  if (monster.name === "Rift Wisp") {
    items.push("rune_shard", "rift_essence");
    if (Math.random() < 0.18) items.push("wisp_knife");
    return items;
  }
  if (monster.name === "Ash Revenant") {
    items.push("rift_essence", "ash_core");
    if (Math.random() < 0.16) items.push("revenant_mail");
    return items;
  }
  if (monster.name === "Rift Anomaly") {
    items.push("anomaly_core", "rift_essence", "boss_core");
    if (Math.random() < 0.35) items.push("anomaly_brand");
    return items;
  }
  if (monster.faction === "Demon") {
    items.push("rune_shard", "abyss_claw");
    if (monster.name === "Abyss Imp" && Math.random() < 0.22) items.push("imp_sting");
    if (monster.name === "Blood Wolf" && Math.random() < 0.18) items.push("blood_fang_bow");
    return items;
  }
  if (monster.faction === "Human") {
    items.push("rune_shard", "rune_plate");
    if (monster.name === "Fallen Soldier" && Math.random() < 0.22) items.push("soldier_halberd");
    if (monster.name === "Rune Golem" && Math.random() < 0.2) items.push("rune_guard");
    return items;
  }
  return ["rune_shard"];
}

function killMonster(ctx, monster, source, items) {
  if (monster.dead) return;
  monster.dead = true;
  monster.respawnAt = Date.now() + 18000;
  rewardKill(ctx, source, monster);
  progressQuestGroup(ctx, source, "kill", monster.name, monster);
  ctx.world.lootBags.push({
    id: `loot-${ctx.world.lootSeq++}`,
    mapId: monster.mapId || "midgard_front",
    x: monster.x,
    y: monster.y,
    owner: "party",
    items,
    expiresAt: Date.now() + 30000,
  });
  ctx.world.events.push({ type: "log", message: `${monster.name} defeated by ${source?.name || "a turret"}. Loot bag dropped.` });
}

function buildStructure(ctx, client, type, x, y) {
  if (client.downed) return;
  const structureType = type === "Turret" ? "Turret" : "Wall";
  const cap = structureType === "Turret" ? 2 : 6;
  const cost = structureType === "Turret" ? 60 : 25;
  const kitId = structureType === "Turret" ? "turret_kit" : "wall_kit";
  const count = ctx.world.structures.filter((item) => sameMap(client, item) && item.ownerId === client.id && item.type === structureType).length;

  if (count >= cap) return;

  const usedKit = removeItems(client, { [kitId]: 1 });
  if (!usedKit) {
    if (client.gold < cost) return;
    client.gold -= cost;
  }

  persistCharacter(ctx.store, client.accountId, client);
  ctx.world.structures.push({
    id: `structure-${ctx.world.structureSeq++}`,
    mapId: client.mapId || "midgard_front",
    ownerId: client.id,
    type: structureType,
    x: clamp(x, 0.4, 19.6),
    y: clamp(y, 0.4, 19.6),
    hp: structureType === "Turret" ? 90 : 140,
    maxHp: structureType === "Turret" ? 90 : 140,
    cooldown: 0,
    expiresAt: Date.now() + 120000,
  });
  ctx.world.events.push({ type: "log", message: `${client.name} built ${structureType}${usedKit ? " with a kit" : ""}.` });
}

function craftRecipe(ctx, client, recipeId) {
  if (client.downed) return;
  const recipe = ctx.recipes?.[recipeId];
  if (!recipe || !hasItems(client, recipe.ingredients)) return;
  removeItems(client, recipe.ingredients);
  addItems(client, [recipe.output]);
  progressQuest(client, ctx.quests, "craft", recipe.output);
  persistCharacter(ctx.store, client.accountId, client);
  ctx.world.events.push({ type: "log", message: `${client.name} crafted ${ctx.items?.[recipe.output]?.name || recipe.output}.` });
}

function buyShopItem(ctx, client, itemId) {
  if (client.downed) return;
  const item = (ctx.shopItems || []).find((entry) => entry.id === itemId);
  if (!item) return;
  if (!shopItemAllowedForFaction(item, client.faction)) {
    ctx.world.events.push({ type: "log", message: `${item.name} is not sold to ${client.faction}.` });
    return;
  }
  const cost = Math.max(0, Math.floor(item.cost || 0));
  if (client.gold < cost) {
    ctx.world.events.push({ type: "log", message: `${client.name} needs ${cost}g for ${item.name}.` });
    return;
  }
  client.gold -= cost;
  const effect = item.effect || {};
  if (effect.potions) client.potions = Math.max(0, Math.floor(client.potions || 0) + Math.floor(effect.potions));
  if (effect.factionItem) client.factionItem = Math.max(0, Math.floor(client.factionItem || 0) + Math.floor(effect.factionItem));
  if (effect.repair) {
    client.hp = client.maxHp;
    client.mp = client.maxMp;
  }
  persistCharacter(ctx.store, client.accountId, client);
  ctx.world.events.push({ type: "log", message: `${client.name} purchased ${item.name}.` });
}

function sellInventoryItem(ctx, client, itemId) {
  if (client.downed) return;
  const item = ctx.items?.[itemId];
  if (!item || !removeItems(client, { [itemId]: 1 })) return;
  const value = itemSellValue(item);
  client.gold = Math.max(0, Math.floor(client.gold || 0) + value);
  persistCharacter(ctx.store, client.accountId, client);
  ctx.world.events.push({ type: "log", message: `${client.name} sold ${item.name || itemId} for ${value}g.` });
}

function itemSellValue(item) {
  const rarityBase = {
    Common: 4,
    Uncommon: 9,
    Rare: 22,
    Epic: 55,
  }[item?.rarity || "Common"] || 4;
  const typeMultiplier = item?.slot || ["equipment", "weapon", "armor"].includes(item?.type) ? 1.5 : item?.type === "building" ? 0.85 : 1;
  return Math.max(1, Math.floor(rarityBase * typeMultiplier));
}

function usePotion(ctx, client) {
  if (client.downed) return;
  if ((client.potions || 0) <= 0) {
    ctx.world.events.push({ type: "log", message: `${client.name} has no potions.` });
    return;
  }
  if (client.hp >= client.maxHp) {
    ctx.world.events.push({ type: "log", message: `${client.name} is already healthy.` });
    return;
  }
  client.potions -= 1;
  const amount = Math.ceil(client.maxHp * 0.35);
  client.hp = Math.min(client.maxHp, client.hp + amount);
  persistCharacter(ctx.store, client.accountId, client);
  ctx.world.events.push({ type: "heal", targetId: client.id, x: client.x, y: client.y, amount });
  ctx.world.events.push({ type: "log", message: `${client.name} used a potion.` });
}

function shopItemAllowedForFaction(item, faction) {
  return !item.factions?.length || item.factions.includes(faction);
}

function equipRequestedItem(ctx, client, itemId) {
  if (client.downed || !equipItem(client, itemId, ctx.items || {})) return;
  persistCharacter(ctx.store, client.accountId, client);
  ctx.world.events.push({ type: "log", message: `${client.name} equipped ${ctx.items?.[itemId]?.name || itemId}.` });
}

function unequipRequestedSlot(ctx, client, slot) {
  if (client.downed || !unequipSlot(client, slot)) return;
  persistCharacter(ctx.store, client.accountId, client);
  ctx.world.events.push({ type: "log", message: `${client.name} unequipped ${slot}.` });
}

function createParty(ctx, client) {
  if (client.downed) return;
  if (client.partyId && ctx.world.parties[client.partyId]) return;
  const id = `party-${ctx.world.partySeq++}`;
  const code = nextPartyCode(ctx);
  ctx.world.parties[id] = { id, code, leaderId: client.id };
  client.partyId = id;
  client.partyCode = code;
  ctx.world.events.push({ type: "log", message: `${client.name} created party ${code}.` });
}

function joinParty(ctx, client, code) {
  if (client.downed) return;
  const normalizedCode = String(code || "").trim().toUpperCase().slice(0, 6);
  const party = Object.values(ctx.world.parties).find((item) => item.code === normalizedCode);
  if (!party) {
    ctx.world.events.push({ type: "log", message: `${client.name} could not find party ${normalizedCode || "code"}.` });
    return;
  }
  leaveParty(ctx, client, false);
  client.partyId = party.id;
  client.partyCode = party.code;
  ctx.world.events.push({ type: "log", message: `${client.name} joined party ${party.code}.` });
}

function leaveParty(ctx, client, announce = true) {
  const party = ctx.world.parties[client.partyId];
  if (!party) {
    client.partyId = null;
    client.partyCode = null;
    return;
  }
  const code = party.code;
  client.partyId = null;
  client.partyCode = null;
  const members = partyMembers(ctx, party.id);
  if (members.length === 0) {
    delete ctx.world.parties[party.id];
  } else if (party.leaderId === client.id) {
    party.leaderId = members[0].id;
  }
  if (announce) ctx.world.events.push({ type: "log", message: `${client.name} left party ${code}.` });
}

function lootNearby(ctx, client) {
  if (client.downed) return;
  const bag = ctx.world.lootBags.find((item) => sameMap(client, item) && distance(client, item) < 0.9);
  if (!bag) return;
  client.gold += 15;
  addItems(client, bag.items);
  for (const itemId of bag.items) progressQuest(client, ctx.quests, "loot", itemId);
  persistCharacter(ctx.store, client.accountId, client);
  ctx.world.lootBags = ctx.world.lootBags.filter((item) => item.id !== bag.id);
  ctx.world.events.push({ type: "log", message: `${client.name} looted ${formatItems(ctx, bag.items)}.` });
}

function useWarp(ctx, client, warpId) {
  if (client.downed) {
    ctx.world.events.push({ type: "log", message: `${client.name} cannot warp while downed.` });
    return;
  }
  const warp = (ctx.warps || []).find((item) => (
    item.id === warpId &&
    item.fromMapId === (client.mapId || "midgard_front") &&
    distance(client, item) <= 1.2
  ));
  if (!warp) return;
  if (hostileNearWarp(ctx, client)) {
    ctx.world.events.push({ type: "log", message: `${client.name} cannot warp while enemies are nearby.` });
    return;
  }
  client.mapId = warp.toMapId;
  client.x = clamp(warp.toX, 0.4, 19.6);
  client.y = clamp(warp.toY, 0.4, 19.6);
  persistCharacter(ctx.store, client.accountId, client);
  const mapName = (ctx.maps || []).find((map) => map.id === warp.toMapId)?.name || warp.toMapId;
  ctx.world.events.push({ type: "log", message: `${client.name} warped to ${mapName}.` });
}

function hostileNearWarp(ctx, client) {
  const monsterThreat = ctx.world.monsters.some((monster) => (
    sameMap(client, monster) &&
    !monster.dead &&
    isHostileFaction(client.faction, monster.faction) &&
    distance(client, monster) < 3.2
  ));
  if (monsterThreat) return true;
  return [...ctx.clients.values()].some((player) => (
    player.id !== client.id &&
    !player.downed &&
    canPvp(ctx, client, player) &&
    distance(client, player) < 3.2
  ));
}

function claimQuest(ctx, client, questId) {
  if (client.downed) return;
  const quest = ctx.quests?.[questId];
  if (!quest) return;
  if (!isQuestComplete(client, questId, quest)) {
    ctx.world.events.push({ type: "log", message: `${quest.name} is not complete yet.` });
    return;
  }
  client.quests ||= {};
  client.quests[questId] ||= { claimed: false, progress: {} };
  if (client.quests[questId].claimed) {
    ctx.world.events.push({ type: "log", message: `${quest.name} reward already claimed.` });
    return;
  }

  const rewards = quest.rewards || {};
  client.quests[questId].claimed = true;
  client.gold += Math.floor(rewards.gold || 0);
  if (rewards.exp) addExp(ctx, client, Math.floor(rewards.exp));
  if (rewards.items?.length) addItems(client, rewards.items);
  persistCharacter(ctx.store, client.accountId, client);
  ctx.world.events.push({ type: "log", message: `${client.name} completed ${quest.name}.` });
}

function acceptQuest(ctx, client, questId) {
  if (client.downed) return;
  const quest = ctx.quests?.[questId];
  const giver = (ctx.questGivers || []).find((item) => sameMap(client, item) && item.quests.includes(questId) && distance(client, item) <= 1.8);
  if (!quest || !giver) return;
  if (!questAllowedForFaction(quest, client.faction)) {
    ctx.world.events.push({ type: "log", message: `${quest.name} is not available to ${client.faction}.` });
    return;
  }
  if (!questPrerequisitesMet(client, quest)) {
    ctx.world.events.push({ type: "log", message: `${quest.name} requires earlier quest completion.` });
    return;
  }
  client.quests ||= {};
  if (client.quests[questId]) {
    ctx.world.events.push({ type: "log", message: `${quest.name} is already in your quest log.` });
    return;
  }
  client.quests[questId] = { claimed: false, progress: {} };
  persistCharacter(ctx.store, client.accountId, client);
  ctx.world.events.push({ type: "log", message: `${client.name} accepted ${quest.name} from ${giver.name}.` });
}

function questAllowedForFaction(quest, faction) {
  return !quest.factions?.length || quest.factions.includes(faction);
}

function questPrerequisitesMet(client, quest) {
  return (quest.requires || []).every((questId) => client.quests?.[questId]?.claimed);
}

function reviveNearby(ctx, client) {
  const now = Date.now();
  if (client.downed || now - client.lastRevive < 2500) return;

  const target = [...ctx.clients.values()].find((other) => (
    other.id !== client.id &&
    other.downed &&
    canSupport(client, other) &&
    other.reviveUntil > now &&
    distance(client, other) < 1.8
  ));

  if (!target) return;

  client.lastRevive = now;
  target.downed = false;
  target.reviveUntil = 0;
  target.hp = Math.ceil(target.maxHp * 0.35);
  ctx.world.events.push({ type: "heal", targetId: target.id, x: target.x, y: target.y, amount: target.hp });
  ctx.world.events.push({ type: "log", message: `${client.name} revived ${target.name}.` });
}

function downPlayer(ctx, client, sourceName) {
  if (client.downed) return;
  client.hp = 0;
  client.downed = true;
  client.reviveUntil = Date.now() + 12000;
  ctx.world.events.push({ type: "log", message: `${client.name} was downed by ${sourceName}. Revive before penalty.` });
}

function respawnWithPenalty(ctx, client) {
  if (!client.downed) return;
  const now = Date.now();
  client.downed = false;
  client.reviveUntil = 0;
  client.hp = Math.ceil(client.maxHp * 0.55);
  client.x = 9;
  client.y = 11;
  client.gold = Math.max(0, client.gold - 25);
  persistCharacter(ctx.store, client.accountId, client);
  ctx.world.lootBags.push({
    id: `loot-${ctx.world.lootSeq++}`,
    mapId: client.mapId || "midgard_front",
    x: client.x + 0.4,
    y: client.y,
    owner: client.name,
    items: ["dropped_gear"],
    expiresAt: now + 45000,
  });
  ctx.world.events.push({ type: "log", message: `${client.name} respawned with penalty and dropped a loot bag.` });
}

function tickWorld(ctx) {
  const now = Date.now();

  for (const monster of ctx.world.monsters) {
    if (monster.dead && now >= monster.respawnAt) {
      monster.dead = false;
      monster.hp = monster.maxHp;
      monster.x = monster.spawnX;
      monster.y = monster.spawnY;
      monster.returning = false;
      monster.wanderX = monster.spawnX;
      monster.wanderY = monster.spawnY;
      monster.nextWanderAt = now;
      monster.nextSpecialAt = now + 2500;
      monster.castEndsAt = 0;
      monster.castLabel = null;
      clearMonsterRetaliation(monster);
      ctx.world.events.push({ type: "log", message: `${monster.name} respawned.` });
    }
  }

  for (const client of ctx.clients.values()) {
    const stats = effectiveStats(ctx, client);
    client.maxHp = stats.hp;
    client.maxMp = stats.mp;
    client.expToNext = expToNextLevel(client.level || 1);
    client.hp = Math.min(client.maxHp, client.hp || client.maxHp);
    if (!client.downed) client.mp = Math.min(client.maxMp, (client.mp || 0) + (ctx.tickMs / 1000) * 3.5);
    if (client.downed && client.reviveUntil > 0 && now >= client.reviveUntil) {
      respawnWithPenalty(ctx, client);
    }
  }

  ctx.world.lootBags = ctx.world.lootBags.filter((bag) => bag.expiresAt > now);
  ctx.world.structures = ctx.world.structures.filter((item) => item.expiresAt > now && item.hp > 0);

  for (const monster of ctx.world.monsters) {
    if (monster.dead) continue;
    monster.cooldown = Math.max(0, monster.cooldown - ctx.tickMs / 1000);
    if (returnMonsterHome(ctx, monster)) continue;

    const target = monsterTarget(ctx, monster, now);

    if (!target) {
      wanderMonsterHome(ctx, monster, now);
      continue;
    }

    if (monster.name === "Rift Anomaly" && anomalyPulseTick(ctx, monster, now)) {
      continue;
    }

    if (distance(monster, target) > monster.range) {
      const anchor = combatAnchor(monster, target);
      moveMonsterToward(ctx, monster, anchor, monster.boss || monster.name === "Ragnarok Herald" ? 0.09 : 0.13, 0.12);
      separateMonster(monster, ctx.world.monsters.filter((item) => sameMap(monster, item)));
    } else if (monster.cooldown <= 0) {
      keepCombatSpacing(monster, target, monster.range * 0.55);
      const stats = effectiveStats(ctx, target);
      const result = calculateDamage(ctx, monster, { kind: "player", entity: target, def: stats.def || 0 }, monster.atk);
      target.hp = Math.max(0, target.hp - result.amount);
      monster.cooldown = monster.boss || monster.name === "Ragnarok Herald" ? 1.8 : 1.15;
      ctx.world.events.push(combatEvent("damage", target, result, monster));
      if (target.hp <= 0) downPlayer(ctx, target, monster.name);
    }
  }

  for (const turret of ctx.world.structures.filter((item) => item.type === "Turret")) {
    turret.cooldown = Math.max(0, turret.cooldown - ctx.tickMs / 1000);
    if (turret.cooldown > 0) continue;
    const target = ctx.world.monsters.filter((monster) => sameMap(turret, monster) && !monster.dead).sort((a, b) => distance(turret, a) - distance(turret, b))[0];
    if (target && distance(turret, target) < 5.5) {
      const result = calculateDamage(ctx, turret, { kind: "monster", entity: target, def: target.def || 0 }, 18);
      target.hp = Math.max(0, target.hp - result.amount);
      turret.cooldown = 1.4;
      ctx.world.events.push(combatEvent("damage", target, result, turret));
      if (target.hp <= 0) {
        killMonster(ctx, target, null, ["turret_salvage", ...monsterLoot(target)]);
      }
    }
  }
}

function anomalyPulseTick(ctx, monster, now) {
  if (monster.castEndsAt && now >= monster.castEndsAt) {
    anomalyPulse(ctx, monster, now);
    return false;
  }
  if (monster.castEndsAt) return true;
  if (now < (monster.nextSpecialAt || 0)) return false;
  monster.castEndsAt = now + 1200;
  monster.castLabel = "Ghost Pulse";
  ctx.world.events.push({
    type: "telegraph",
    mapId: monster.mapId || "midgard_front",
    x: monster.x,
    y: monster.y,
    radius: 3.6,
    label: "Ghost Pulse",
    color: "#c69cff",
    duration: 1.2,
  });
  ctx.world.events.push({ type: "log", message: "Rift Anomaly begins casting Ghost Pulse." });
  return true;
}

function anomalyPulse(ctx, monster, now) {
  monster.nextSpecialAt = now + 6500;
  monster.castEndsAt = 0;
  monster.castLabel = null;
  const targets = [...ctx.clients.values()].filter((client) => (
    sameMap(monster, client) &&
    !client.downed &&
    !isProtectedZone(ctx, client) &&
    isHostileFaction(monster.faction, client.faction) &&
    distance(monster, client) < 3.6
  ));
  for (const target of targets) {
    const stats = effectiveStats(ctx, target);
    const result = calculateDamage(ctx, monster, { kind: "player", entity: target, def: stats.def || 0 }, monster.atk + 12, { element: "Ghost" });
    target.hp = Math.max(0, target.hp - result.amount);
    ctx.world.events.push(combatEvent("damage", target, result, monster));
    if (target.hp <= 0) downPlayer(ctx, target, "Rift Anomaly pulse");
  }
  ctx.world.events.push({ type: "log", message: "Rift Anomaly releases Ghost Pulse." });
}

function returnMonsterHome(ctx, monster) {
  const home = { x: monster.spawnX, y: monster.spawnY };
  if (monsterInHomeZone(ctx, monster) && distance(monster, home) <= monster.leashRadius) return false;
  clearMonsterRetaliation(monster);
  if (!monster.returning) {
    monster.returning = true;
    ctx.world.events.push({ type: "log", message: `${monster.name} returns to ${monster.zone || "its camp"}.` });
  }
  moveMonsterToward(ctx, monster, home, monster.boss || monster.name === "Ragnarok Herald" ? 0.12 : 0.18, 0);
  monster.hp = Math.min(monster.maxHp, monster.hp + Math.ceil(monster.maxHp * 0.025));
  if (distance(monster, home) < 0.2) {
    monster.x = monster.spawnX;
    monster.y = monster.spawnY;
    monster.hp = monster.maxHp;
    monster.returning = false;
    monster.wanderX = monster.spawnX;
    monster.wanderY = monster.spawnY;
    monster.nextWanderAt = Date.now() + 1200;
  }
  return true;
}

function wanderMonsterHome(ctx, monster, now) {
  const home = { x: monster.spawnX, y: monster.spawnY };
  if (distance(monster, home) > Math.min(2.2, monster.leashRadius * 0.35)) {
    moveMonsterToward(ctx, monster, home, 0.05, 0);
    monster.hp = Math.min(monster.maxHp, monster.hp + 1);
    return;
  }
  if (now >= (monster.nextWanderAt || 0) || distance(monster, { x: monster.wanderX, y: monster.wanderY }) < 0.18) {
    chooseMonsterWanderPoint(ctx, monster, now);
  }
  moveMonsterToward(ctx, monster, { x: monster.wanderX, y: monster.wanderY }, 0.035, 0.08);
  monster.hp = Math.min(monster.maxHp, monster.hp + 1);
}

function chooseMonsterWanderPoint(ctx, monster, now) {
  const home = { x: monster.spawnX, y: monster.spawnY };
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.4 + Math.random() * 1.5;
    const point = {
      x: Math.max(0.4, Math.min(19.6, home.x + Math.cos(angle) * radius)),
      y: Math.max(0.4, Math.min(19.6, home.y + Math.sin(angle) * radius)),
    };
    if (zoneAt(ctx, point).name === monster.zone) {
      monster.wanderX = point.x;
      monster.wanderY = point.y;
      monster.nextWanderAt = now + 2000 + Math.random() * 2500;
      return;
    }
  }
  monster.wanderX = home.x;
  monster.wanderY = home.y;
  monster.nextWanderAt = now + 1500;
}

function monsterTarget(ctx, monster, now) {
  if (monster.aggroMode === "retaliate") {
    if (!monster.retaliateTargetId || monster.retaliateUntil <= now) {
      clearMonsterRetaliation(monster);
      return null;
    }
    const target = ctx.clients.get(monster.retaliateTargetId);
    if (!validMonsterTarget(ctx, monster, target)) {
      clearMonsterRetaliation(monster);
      return null;
    }
    return target;
  }
  return [...ctx.clients.values()]
    .filter((client) => validMonsterTarget(ctx, monster, client))
    .filter((client) => distance(monster, client) <= monster.aggroRadius)
    .sort((a, b) => distance(monster, a) - distance(monster, b))[0];
}

function validMonsterTarget(ctx, monster, client) {
  return Boolean(
    client &&
    !client.downed &&
    sameMap(monster, client) &&
    zoneAllowsMonsterAggro(ctx, client) &&
    zoneAt(ctx, client).name === monster.zone &&
    distance({ x: monster.spawnX, y: monster.spawnY }, client) <= monster.leashRadius &&
    isHostileFaction(monster.faction, client.faction),
  );
}

function clearMonsterRetaliation(monster) {
  monster.retaliateTargetId = null;
  monster.retaliateUntil = 0;
}

function monsterInHomeZone(ctx, monster) {
  return zoneAt(ctx, monster).name === monster.zone;
}

function moveMonsterToward(ctx, monster, target, step, stopDistance) {
  const gap = distance(monster, target) - stopDistance;
  if (gap <= 0) return;
  const chosen = monsterStepCandidate(ctx, monster, target, Math.min(step, gap));
  if (!chosen) return;
  monster.x = chosen.x;
  monster.y = chosen.y;
}

function monsterStepCandidate(ctx, monster, target, step) {
  const dx = target.x - monster.x;
  const dy = target.y - monster.y;
  const length = Math.hypot(dx, dy);
  if (length < 0.05) return null;
  const baseAngle = Math.atan2(dy, dx);
  const home = { x: monster.spawnX, y: monster.spawnY, mapId: monster.mapId };
  const currentHomeDistance = distance(monster, home);
  const offsets = [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, Math.PI];
  return offsets
    .map((offset) => {
      const angle = baseAngle + offset;
      const point = {
        ...monster,
        x: clamp(monster.x + Math.cos(angle) * step, 0.4, 19.6),
        y: clamp(monster.y + Math.sin(angle) * step, 0.4, 19.6),
      };
      return { point, offset: Math.abs(offset), score: distance(point, target) + Math.abs(offset) * 0.2 };
    })
    .filter(({ point }) => validMonsterStep(ctx, monster, point, home, currentHomeDistance))
    .sort((a, b) => a.score - b.score)[0]?.point || null;
}

function validMonsterStep(ctx, monster, point, home, currentHomeDistance) {
  if (blockedByStructure(ctx, monster, point)) return false;
  const pointZone = zoneAt(ctx, point);
  if (pointZone.name === monster.zone) return true;
  return distance(point, home) < currentHomeDistance;
}

function blockedByStructure(ctx, monster, point) {
  return ctx.world.structures.some((structure) => (
    sameMap(monster, structure) &&
    distance(point, structure) < (structure.type === "Wall" ? 0.78 : 0.68)
  ));
}

function separateMonster(monster, monsters) {
  for (const other of monsters) {
    if (other === monster || other.dead) continue;
    const gap = distance(monster, other);
    if (gap <= 0 || gap >= 0.65) continue;
    monster.x = clamp(monster.x + ((monster.x - other.x) / gap) * 0.035, 0.4, 19.6);
    monster.y = clamp(monster.y + ((monster.y - other.y) / gap) * 0.035, 0.4, 19.6);
  }
}

function keepCombatSpacing(actor, target, minDistance) {
  const gap = distance(actor, target);
  if (gap <= 0 || gap >= minDistance) return;
  const push = Math.min(0.5, (minDistance - gap) * 0.8);
  actor.x = clamp(actor.x + ((actor.x - target.x) / gap) * push, 0.4, 19.6);
  actor.y = clamp(actor.y + ((actor.y - target.y) / gap) * push, 0.4, 19.6);
}

function combatAnchor(monster, target) {
  const seed = [...monster.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const angle = (seed % 360) * (Math.PI / 180);
  const radius = Math.max(0.75, monster.range * 0.82);
  return {
    x: clamp(target.x + Math.cos(angle) * radius, 0.4, 19.6),
    y: clamp(target.y + Math.sin(angle) * radius, 0.4, 19.6),
  };
}

function formatItems(ctx, itemIds) {
  return itemIds.map((itemId) => ctx.items?.[itemId]?.name || itemId).join(", ");
}

function nextPartyCode(ctx) {
  let code;
  do {
    code = Math.random().toString(36).slice(2, 6).toUpperCase();
  } while (Object.values(ctx.world.parties).some((party) => party.code === code));
  return code;
}

function partyMembers(ctx, partyId) {
  if (!partyId) return [];
  return [...ctx.clients.values()].filter((client) => client.partyId === partyId);
}

function sameParty(a, b) {
  return Boolean(a.partyId && a.partyId === b.partyId);
}

function sameMap(a, b) {
  return (a?.mapId || "midgard_front") === (b?.mapId || "midgard_front");
}

function canSupport(actor, target) {
  return sameMap(actor, target) && (actor.id === target.id || actor.faction === target.faction || sameParty(actor, target));
}

function isHostileFaction(attackerFaction, targetFaction) {
  return attackerFaction === "Neutral" || targetFaction === "Neutral" || attackerFaction !== targetFaction;
}

function zoneAt(ctx, entity) {
  return (ctx.zones || []).find((zone) => (
    (zone.mapId || "midgard_front") === (entity.mapId || "midgard_front") &&
    entity.x >= zone.bounds.xMin &&
    entity.x <= zone.bounds.xMax &&
    entity.y >= zone.bounds.yMin &&
    entity.y <= zone.bounds.yMax
  )) || { id: "wilds", mapId: entity.mapId || "midgard_front", name: "Contested Wilds", pvp: false, monsterAggro: true, protected: false };
}

function zoneAllowsPvp(ctx, a, b) {
  return Boolean(zoneAt(ctx, a).pvp && zoneAt(ctx, b).pvp);
}

function zoneAllowsMonsterAggro(ctx, entity) {
  return zoneAt(ctx, entity).monsterAggro !== false;
}

function isProtectedZone(ctx, entity) {
  return Boolean(zoneAt(ctx, entity).protected);
}

function rewardKill(ctx, source, monster) {
  if (source?.gold === undefined) return;
  const gold = monster.level * 12;
  const exp = monster.level * 22;
  const recipients = source.partyId
    ? partyMembers(ctx, source.partyId).filter((member) => !member.downed && distance(member, monster) < 8)
    : [source];
  for (const recipient of recipients) {
    recipient.gold += gold;
    addExp(ctx, recipient, exp);
    persistCharacter(ctx.store, recipient.accountId, recipient);
  }
}

function progressQuestGroup(ctx, source, type, target, origin) {
  if (source?.gold === undefined) return;
  const recipients = source.partyId
    ? partyMembers(ctx, source.partyId).filter((member) => !member.downed && distance(member, origin) < 8)
    : [source];
  for (const recipient of recipients) {
    progressQuest(recipient, ctx.quests, type, target);
    persistCharacter(ctx.store, recipient.accountId, recipient);
  }
}

function progressQuest(client, questDefinitions, type, target) {
  client.quests ||= {};
  let changed = false;
  for (const [questId, quest] of Object.entries(questDefinitions || {})) {
    const state = client.quests[questId];
    if (!state) continue;
    if (state.claimed) continue;
    quest.objectives.forEach((objective, index) => {
      if (objective.type !== type || objective.target !== target) return;
      const key = objectiveKey(objective, index);
      state.progress[key] = Math.min(objective.required, (state.progress[key] || 0) + 1);
      changed = true;
    });
    if (changed) client.quests[questId] = state;
  }
}

function isQuestComplete(client, questId, quest) {
  const state = client.quests?.[questId];
  if (!state || state.claimed) return false;
  return quest.objectives.every((objective, index) => (
    (state.progress?.[objectiveKey(objective, index)] || 0) >= objective.required
  ));
}

function addExp(ctx, client, amount) {
  client.level = Math.max(1, Math.floor(client.level || 1));
  client.exp = Math.max(0, Math.floor(client.exp || 0)) + amount;
  let leveled = false;
  while (client.exp >= expToNextLevel(client.level)) {
    client.exp -= expToNextLevel(client.level);
    client.level += 1;
    leveled = true;
    ctx.world.events.push({ type: "log", message: `${client.name} reached Lv.${client.level}.` });
  }
  client.expToNext = expToNextLevel(client.level);
  if (!leveled) return;
  const stats = effectiveStats(ctx, client);
  client.maxHp = stats.hp;
  client.maxMp = stats.mp;
  client.hp = stats.hp;
  client.mp = stats.mp;
}

module.exports = {
  handleGameMessage,
  leaveParty,
  tickWorld,
};
