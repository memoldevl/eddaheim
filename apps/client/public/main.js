const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const partyEl = document.querySelector("#party");
const targetEl = document.querySelector("#target");
const hotbarEl = document.querySelector("#hotbar");
const statusEl = document.querySelector("#status-panel");
const inventoryEl = document.querySelector("#inventory-panel");
const partyInfoEl = document.querySelector("#party-info");
const partyCodeInput = document.querySelector("#party-code");
const questEl = document.querySelector("#quest-panel");
const logEl = document.querySelector("#log");
const shop = document.querySelector("#shop");
const shopGrid = document.querySelector("#shop-grid");
const setupEl = document.querySelector("#character-setup");
const characterForm = document.querySelector("#character-form");
const authTitle = document.querySelector("#auth-title");
const authStatus = document.querySelector("#auth-status");
const loginPanel = document.querySelector("#login-panel");
const registerPanel = document.querySelector("#register-panel");
const characterListPanel = document.querySelector("#character-list-panel");
const createCharacterPanel = document.querySelector("#create-character-panel");
const loginUsernameInput = document.querySelector("#login-username");
const loginPasswordInput = document.querySelector("#login-password");
const registerUsernameInput = document.querySelector("#register-username");
const registerPasswordInput = document.querySelector("#register-password");
const registerConfirmPasswordInput = document.querySelector("#register-confirm-password");
const characterListEl = document.querySelector("#character-list");
const characterName = document.querySelector("#character-name");
const accessCodeInput = document.querySelector("#access-code");
const characterGender = document.querySelector("#character-gender");
const characterFaction = document.querySelector("#character-faction");
const characterJob = document.querySelector("#character-job");
const classPreview = document.querySelector("#class-preview");
const questDialog = document.querySelector("#quest-dialog");
const questDialogTitle = document.querySelector("#quest-dialog-title");
const questDialogBody = document.querySelector("#quest-dialog-body");
const downedDialog = document.querySelector("#downed-dialog");
const downedCopy = document.querySelector("#downed-copy");
const downedWait = document.querySelector("#downed-wait");
const downedRespawn = document.querySelector("#downed-respawn");

const TILE_W = 64;
const TILE_H = 32;
const MAP_W = 20;
const MAP_H = 20;
const ACCOUNT_ID_KEY = "eddaheim.accountId";
const ACCESS_CODE_KEY = "eddaheim.accessCode";
const CHARACTER_DRAFT_KEY = "eddaheim.characterDraft";
const USERNAME_KEY = "eddaheim.username";

const state = {
  time: 0,
  last: performance.now(),
  networkId: null,
  networkStatus: "offline",
  networkTimer: 0,
  questRenderCache: "",
  questDialogRenderCache: "",
  activeQuestGiverId: null,
  inventoryFilter: "items",
  inventoryRenderCache: "",
  currentZone: null,
  mapId: "midgard_front",
  maps: window.GameData.maps || [],
  warps: window.GameData.warps || [],
  questClaimLock: 0,
  lootTimer: 0,
  selected: null,
  moveTo: null,
  pendingCombatAction: null,
  buildMode: null,
  pvp: false,
  pvpZone: { xMin: 12, yMin: 12 },
  zones: window.GameData.zones || [],
  gold: 160,
  factionItem: 0,
  potions: 3,
  exp: 0,
  expToNext: 80,
  equipment: [],
  effectiveStats: null,
  inventory: [],
  quests: [],
  partyId: null,
  partyCode: null,
  lootBags: [],
  questGivers: window.GameData.questGivers || [],
  nearbyQuestGiverId: null,
  pendingQuestGiverId: null,
  trackedQuestId: null,
  downedDialogDismissedUntil: 0,
  structures: [],
  projectiles: [],
  effects: [],
  logs: [],
  remotePlayers: new Map(),
  started: false,
  authenticated: false,
  characters: [],
  authCredentials: null,
  pendingDeleteCharacterId: null,
};

const classes = window.GameData.classes;
const questGivers = window.GameData.questGivers || [];
const quests = window.GameData.quests;
const recipes = window.GameData.recipes;
const shopItems = window.GameData.shopItems || [];
const maps = window.GameData.maps || [];
const warps = window.GameData.warps || [];
const zones = window.GameData.zones || [];
const inventoryFilters = [
  { id: "items", label: "Items" },
  { id: "equipment", label: "Equipment" },
  { id: "material", label: "Material" },
];
const zoneThemes = {
  spawn_sanctuary: {
    fillA: "#17342a",
    fillB: "#1b3c30",
    stroke: "#8ff0a4",
    grid: "#24483a",
    label: "Safe Zone",
    pattern: "sanctuary",
  },
  human_ruins: {
    fillA: "#1a2f34",
    fillB: "#1d363c",
    stroke: "#8fc7ff",
    grid: "#29464d",
    label: "Human Front",
    pattern: "ruins",
  },
  abyss_front: {
    fillA: "#351d25",
    fillB: "#3d222b",
    stroke: "#df5b61",
    grid: "#57303a",
    label: "Demon Front",
    pattern: "abyss",
  },
  pvp_shrine: {
    fillA: "#292832",
    fillB: "#302d38",
    stroke: "#e0b84f",
    grid: "#4b4240",
    label: "PvP Arena",
    pattern: "shrine",
  },
  rift_camp: {
    fillA: "#172d35",
    fillB: "#1b3540",
    stroke: "#9fd3ff",
    grid: "#294650",
    label: "Rift Camp",
    pattern: "sanctuary",
  },
  rift_crossing: {
    fillA: "#1d2c3a",
    fillB: "#223342",
    stroke: "#9fd3ff",
    grid: "#31495a",
    label: "Rift Crossing",
    pattern: "shrine",
  },
  ash_field: {
    fillA: "#302732",
    fillB: "#382d3a",
    stroke: "#9a7d8f",
    grid: "#4b3c4e",
    label: "Ash Field",
    pattern: "abyss",
  },
  rift_wilds: {
    fillA: "#1a2930",
    fillB: "#1d3038",
    stroke: "#45606b",
    grid: "#2a4048",
    label: "Rift Wilds",
    pattern: "wilds",
  },
  depths_entry: {
    fillA: "#172d35",
    fillB: "#1b3540",
    stroke: "#9fd3ff",
    grid: "#294650",
    label: "Depths Entry",
    pattern: "sanctuary",
  },
  anomaly_core: {
    fillA: "#2a2138",
    fillB: "#322743",
    stroke: "#c69cff",
    grid: "#4a3b5d",
    label: "Anomaly Core",
    pattern: "shrine",
  },
  depths_wilds: {
    fillA: "#1d2633",
    fillB: "#222b3a",
    stroke: "#5f6f93",
    grid: "#303b4c",
    label: "Rift Depths",
    pattern: "wilds",
  },
  wilds: {
    fillA: "#1a2e28",
    fillB: "#1d342d",
    stroke: "#3d5a50",
    grid: "#253b35",
    label: "Wilds",
    pattern: "wilds",
  },
};

const player = createUnit("Ari", "Human", "Swordsman", 9, 11, true);
const units = [
  player,
  createUnit("Nyx", "Demon", "Mage", 8, 12, true),
  createUnit("Vale", "Human", "Acolyte", 10, 12, true),
  createUnit("Korr", "Demon", "Archer", 8, 10, true),
];

let monsters = window.GameData.monsters.map((monster) => createMonster(monster));

function createUnit(name, faction, job, x, y, isParty) {
  const base = classes[job];
  return {
    id: crypto.randomUUID(),
    name,
    faction,
    job,
    mapId: "midgard_front",
    x,
    y,
    tx: x,
    ty: y,
    hp: base.hp,
    maxHp: base.hp,
    mp: base.mp,
    maxMp: base.mp,
    atk: base.atk,
    matk: base.matk,
    def: base.def,
    range: base.range,
    color: base.color,
    isParty,
    level: 1,
    exp: 0,
    expToNext: 80,
    dead: false,
    downed: false,
    reviveUntil: 0,
    cooldown: 0,
    skillCooldown: 0,
    target: null,
  };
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
    target: null,
  };
}

function showAuthScreen(screen) {
  authTitle.textContent = {
    login: "Login",
    register: "Register",
    characters: "Select Character",
    create: "Create Character",
  }[screen] || "Login";
  loginPanel.classList.toggle("hidden", screen !== "login");
  registerPanel.classList.toggle("hidden", screen !== "register");
  characterListPanel.classList.toggle("hidden", screen !== "characters");
  createCharacterPanel.classList.toggle("hidden", screen !== "create");
}

function setAuthStatus(message) {
  authStatus.textContent = message || "";
}

function loginAccount() {
  const username = loginUsernameInput.value.trim();
  const password = loginPasswordInput.value;
  if (!username || !password) {
    setAuthStatus("Username and password are required.");
    return;
  }

  state.authCredentials = { username, password };
  localStorage.setItem(USERNAME_KEY, username);
  setAuthStatus("Logging in...");
  connectNetwork({ type: "listCharacters", username, password });
}

function registerAccount() {
  const username = registerUsernameInput.value.trim();
  const password = registerPasswordInput.value;
  const confirmPassword = registerConfirmPasswordInput.value;
  const accessCode = accessCodeInput.value.trim();
  if (!username || !password || !confirmPassword || !accessCode) {
    setAuthStatus("Username, password, confirm password, and access code are required.");
    return;
  }

  state.authCredentials = { username, password };
  saveCharacterDraft({ ...loadCharacterDraft(), accessCode, username });
  setAuthStatus("Creating account...");
  connectNetwork({ type: "register", username, password, confirmPassword, accessCode });
}

function renderCharacterList(characters) {
  state.characters = characters || [];
  state.pendingDeleteCharacterId = null;
  characterListEl.innerHTML = state.characters.length
    ? state.characters.map((character) => `
        <div class="character-option">
          <div>
            <b>Lv${character.level || 1} ${character.name || "Unnamed"}</b>
            <p class="muted">${character.gender === "Male" ? "Male" : "Female"} / ${character.faction || "Human"} ${character.job || "Swordsman"}</p>
          </div>
          <button type="button" data-character-id="${character.characterId}">Play</button>
          <button type="button" data-character-delete="${character.characterId}">Delete</button>
        </div>
      `).join("")
    : `<p class="muted">No characters found. Create one.</p>`;
  document.querySelector("#show-create-character").disabled = state.characters.length >= 5;
  showAuthScreen("characters");
  setAuthStatus(state.characters.length >= 5 ? "Character limit reached (5). Delete one to create a new character." : "");
}

function startGame(characterId = "") {
  const name = characterName.value.trim().replace(/[^\w -]/g, "").slice(0, 18) || "Ari";
  const gender = characterGender.value === "Male" ? "Male" : "Female";
  const faction = characterFaction.value === "Demon" ? "Demon" : "Human";
  const job = classes[characterJob.value] ? characterJob.value : "Swordsman";
  const credentials = state.authCredentials || {
    username: loginUsernameInput.value.trim(),
    password: loginPasswordInput.value,
  };
  if (!credentials.username || !credentials.password) {
    setAuthStatus("Login first.");
    showAuthScreen("login");
    return;
  }

  saveCharacterDraft({ ...loadCharacterDraft(), username: credentials.username, name, gender, faction, job });
  applyPlayerBuild({ name, faction, job });
  state.started = true;
  setupEl.classList.add("hidden");
  log(`${player.name} enters as ${player.faction} ${player.job}.`);
  connectNetwork({
    type: "join",
    username: credentials.username,
    password: credentials.password,
    characterId,
    name,
    gender,
    faction,
    job,
  });
}

function playExistingCharacter(characterId) {
  const character = state.characters.find((entry) => entry.characterId === characterId);
  if (!character) return;
  const credentials = state.authCredentials;
  if (!credentials) return;
  applyPlayerBuild({
    name: character.name || "Ari",
    faction: character.faction || "Human",
    job: character.job || "Swordsman",
  });
  state.started = true;
  setupEl.classList.add("hidden");
  log(`${player.name} enters as ${player.faction} ${player.job}.`);
  connectNetwork({
    type: "join",
    username: credentials.username,
    password: credentials.password,
    characterId,
  });
}

function deleteCharacter(characterId) {
  const character = state.characters.find((entry) => entry.characterId === characterId);
  const credentials = state.authCredentials;
  if (!character || !credentials) return;
  if (state.pendingDeleteCharacterId !== characterId) {
    state.pendingDeleteCharacterId = characterId;
    setAuthStatus(`Click Delete again to remove ${character.name || "this character"}.`);
    return;
  }

  state.pendingDeleteCharacterId = null;
  setAuthStatus("Deleting character...");
  connectNetwork({
    type: "deleteCharacter",
    username: credentials.username,
    password: credentials.password,
    characterId,
  });
}

function applyPlayerBuild({ name, faction, job }) {
  const base = classes[job] || classes.Swordsman;
  player.name = name;
  player.faction = faction;
  player.job = job;
  player.hp = base.hp;
  player.maxHp = base.hp;
  player.mp = base.mp;
  player.maxMp = base.mp;
  player.atk = base.atk;
  player.matk = base.matk;
  player.def = base.def;
  player.range = base.range;
  player.color = base.color;
  player.mapId = "midgard_front";
  player.x = 9;
  player.y = 11;
  player.tx = 9;
  player.ty = 11;
  player.renderX = 9;
  player.renderY = 11;
  player.downed = false;
  player.reviveUntil = 0;
}

function renderClassPreview() {
  const job = characterJob.value;
  const base = classes[job] || classes.Swordsman;
  classPreview.innerHTML = `
    <div><b>${job}</b> - ${base.role}</div>
    <div>Skill: ${base.skill} - ${base.skillHelp}</div>
    <div>HP ${base.hp} / MP ${base.mp} / Range ${base.range}</div>
    <div>ATK ${base.atk} / MATK ${base.matk} / DEF ${base.def}</div>
    <div>Faction: ${characterFaction.value}</div>
  `;
}

function getAccountId() {
  let accountId = localStorage.getItem(ACCOUNT_ID_KEY);
  if (!accountId) {
    accountId = crypto.randomUUID();
    localStorage.setItem(ACCOUNT_ID_KEY, accountId);
  }
  return accountId;
}

function getAccessCode() {
  return accessCodeInput.value.trim();
}

function saveCharacterDraft(character) {
  if (character.accessCode) localStorage.setItem(ACCESS_CODE_KEY, character.accessCode);
  localStorage.setItem(CHARACTER_DRAFT_KEY, JSON.stringify(character));
}

function loadCharacterDraft() {
  try {
    return JSON.parse(localStorage.getItem(CHARACTER_DRAFT_KEY) || "null");
  } catch {
    return null;
  }
}

function log(message) {
  state.logs.unshift(message);
  state.logs = state.logs.slice(0, 12);
}

function isoToScreen(x, y) {
  const originX = canvas.width * 0.5;
  const originY = 70;
  return {
    x: originX + (x - y) * (TILE_W / 2),
    y: originY + (x + y) * (TILE_H / 2),
  };
}

function screenToIso(sx, sy) {
  const originX = canvas.width * 0.5;
  const originY = 70;
  const dx = sx - originX;
  const dy = sy - originY;
  const x = dy / TILE_H + dx / TILE_W;
  const y = dy / TILE_H - dx / TILE_W;
  return { x, y };
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clampMap(point) {
  const map = currentMap();
  return {
    x: Math.max(0.4, Math.min((map.width || MAP_W) - 0.4, point.x)),
    y: Math.max(0.4, Math.min((map.height || MAP_H) - 0.4, point.y)),
  };
}

function isQuestGiverScreenHit(point, sx, sy, name) {
  const iconHit = Math.abs(point.x - sx) <= 18 && Math.abs((point.y - 10) - sy) <= 20;
  const labelHalfWidth = Math.min(82, Math.max(34, name.length * 4.2));
  const labelHit = Math.abs(point.x - sx) <= labelHalfWidth && sy >= point.y - 46 && sy <= point.y - 24;
  return iconHit || labelHit;
}

canvas.addEventListener("click", (event) => {
  if (!state.started) return;
  if (player.downed && isOnline()) {
    log("You are down. Wait for revive or press R to respawn with penalty.");
    return;
  }

  const rect = canvas.getBoundingClientRect();
  const sx = (event.clientX - rect.left) * (canvas.width / rect.width);
  const sy = (event.clientY - rect.top) * (canvas.height / rect.height);
  const clickedTile = clampMap(screenToIso(sx, sy));
  const clickedWarp = currentWarps().find((warp) => {
    const p = isoToScreen(warp.x, warp.y);
    return Math.hypot(p.x - sx, p.y - sy) < 30;
  });
  if (clickedWarp) {
    if (dist(player, clickedWarp) <= 1.2) useNearbyWarp(clickedWarp.id);
    else {
      player.tx = clickedWarp.x;
      player.ty = clickedWarp.y;
      log(`Moving to ${clickedWarp.name} (${warpDestinationName(clickedWarp)}).`);
    }
    return;
  }

  const clickedGiver = currentQuestGivers().find((giver) => {
    const p = isoToScreen(giver.x, giver.y);
    return isQuestGiverScreenHit(p, sx, sy, giver.name);
  });
  if (clickedGiver) {
    state.pendingQuestGiverId = clickedGiver.id;
    if (dist(player, clickedGiver) <= 1.8) openQuestDialog(clickedGiver);
    else {
      player.tx = clickedGiver.x;
      player.ty = clickedGiver.y;
      log(`Move closer to ${clickedGiver.name}.`);
    }
    return;
  }

  const selectableUnits = isOnline() ? [player, ...visibleRemotePlayers()] : visiblePartyUnits();
  const clicked = [...visibleMonsters(), ...selectableUnits].filter((u) => !u.dead).find((u) => {
    const p = isoToScreen(u.x, u.y);
    return Math.hypot(p.x - sx, p.y - sy) < 28;
  });

  if (clicked && clicked !== player) {
    state.selected = clicked;
    player.target = clicked;
    state.pendingCombatAction = null;
    log(`Targeting ${clicked.name}.`);
    return;
  }

  if (state.buildMode) {
    buildStructure(state.buildMode, clickedTile.x, clickedTile.y);
    state.buildMode = null;
    return;
  }

  state.pendingCombatAction = null;
  player.tx = clickedTile.x;
  player.ty = clickedTile.y;
});

window.addEventListener("keydown", (event) => {
  if (!state.started) return;
  if (isTextInput(event.target)) return;
  if (event.key === "1") basicAttack(player);
  if (event.key === "2") useClassSkill(player);
  if (event.key.toLowerCase() === "q") useAdvancedSkill(player);
  if (event.key.toLowerCase() === "z") usePotion();
  if (event.key.toLowerCase() === "e") {
    if (state.nearbyQuestGiverId) talkToNearestQuestGiver();
    else useNearbyWarp();
  }
  if (event.key.toLowerCase() === "g") pickupNearbyLoot();
  if (event.key === "3") reviveNearest(player);
  if (event.key.toLowerCase() === "r") respawnSelf();
  if (event.key === "4") {
    state.buildMode = "Wall";
    log("Select a tile to build a wall.");
  }
  if (event.key === "5") {
    state.buildMode = "Turret";
    log("Select a tile to build a turret.");
  }
  if (event.key.toLowerCase() === "b") shop.showModal();
  if (event.key.toLowerCase() === "f") changeFaction();
  if (event.key.toLowerCase() === "p") {
    log("PvP is active inside the southeast shrine when both factions enter.");
  }
});

function handleQuestActionEvent(event) {
  const questButton = event.target.closest("[data-quest-claim]");
  const acceptButton = event.target.closest("[data-quest-accept]");
  const trackButton = event.target.closest("[data-quest-track]");
  const questTalkButton = event.target.closest("[data-quest-talk]");
  if (!questButton && !acceptButton && !trackButton && !questTalkButton) return false;
  event.preventDefault();
  event.stopPropagation();
  if (questButton) claimQuest(questButton.dataset.questClaim);
  if (acceptButton) {
    acceptQuest(acceptButton.dataset.questAccept);
    setTrackedQuest(acceptButton.dataset.questAccept);
  }
  if (trackButton) setTrackedQuest(trackButton.dataset.questTrack);
  if (questTalkButton) talkToQuestGiver(questTalkButton.dataset.questTalk);
  if (questDialog.contains(event.target)) state.questDialogRenderCache = "";
  return true;
}

function isTextInput(target) {
  return Boolean(target?.closest?.("input, select, textarea, button, dialog"));
}

document.addEventListener("click", (event) => {
  if (handleQuestActionEvent(event)) return;

  const equipButton = event.target.closest("[data-equip]");
  if (equipButton) {
    equipItem(equipButton.dataset.equip);
    return;
  }
  const unequipButton = event.target.closest("[data-unequip]");
  if (unequipButton) {
    unequipSlot(unequipButton.dataset.unequip);
    return;
  }
  const inventoryTab = event.target.closest("[data-inventory-filter]");
  if (inventoryTab) {
    setInventoryFilter(inventoryTab.dataset.inventoryFilter);
    return;
  }
  const sellButton = event.target.closest("[data-sell]");
  if (sellButton) {
    sellItem(sellButton.dataset.sell);
    return;
  }
  const button = event.target.closest("[data-craft]");
  if (button) {
    craftRecipe(button.dataset.craft);
    return;
  }
  const shopButton = event.target.closest("[data-shop-buy]");
  if (shopButton) {
    const item = shopItems.find((entry) => entry.id === shopButton.dataset.shopBuy);
    if (item) buy(item.id, item.cost);
    return;
  }
  const potionButton = event.target.closest("[data-use-potion]");
  if (potionButton) {
    usePotion();
    return;
  }
  const lootButton = event.target.closest("[data-loot-nearby]");
  if (lootButton) {
    pickupNearbyLoot();
    return;
  }
  const warpButton = event.target.closest("[data-warp-nearby]");
  if (warpButton) {
    useNearbyWarp();
    return;
  }
});

document.addEventListener("dragstart", (event) => {
  const item = event.target.closest("[data-inventory-item]");
  if (!item || !item.dataset.itemSlot) return;
  event.dataTransfer.setData("text/plain", item.dataset.inventoryItem);
  event.dataTransfer.effectAllowed = "move";
});

document.addEventListener("dragover", (event) => {
  const slot = event.target.closest("[data-equipment-slot]");
  if (!slot) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "move";
  slot.classList.add("drag-over");
});

document.addEventListener("dragleave", (event) => {
  const slot = event.target.closest("[data-equipment-slot]");
  if (slot) slot.classList.remove("drag-over");
});

document.addEventListener("drop", (event) => {
  const slot = event.target.closest("[data-equipment-slot]");
  if (!slot) return;
  event.preventDefault();
  slot.classList.remove("drag-over");
  const itemId = event.dataTransfer.getData("text/plain");
  const item = state.inventory.find((entry) => entry.id === itemId);
  if (!item?.slot) return;
  if (item.slot !== slot.dataset.equipmentSlot) {
    log(`${item.name} goes in ${item.slot}, not ${slot.dataset.equipmentSlot}.`);
    return;
  }
  equipItem(itemId);
});

document.querySelector("#create-party").addEventListener("click", createParty);
document.querySelector("#join-party").addEventListener("click", joinParty);
document.querySelector("#leave-party").addEventListener("click", leaveParty);
downedWait.addEventListener("click", () => {
  state.downedDialogDismissedUntil = player.reviveUntil || Date.now();
});
downedRespawn.addEventListener("click", () => {
  state.downedDialogDismissedUntil = 0;
  respawnSelf();
  downedDialog.close();
});
questDialog.addEventListener("close", () => {
  state.activeQuestGiverId = null;
  state.questDialogRenderCache = "";
});
characterForm.addEventListener("submit", (event) => {
  event.preventDefault();
});
document.querySelector("#login-submit").addEventListener("click", loginAccount);
document.querySelector("#show-register").addEventListener("click", () => {
  registerUsernameInput.value = loginUsernameInput.value;
  showAuthScreen("register");
  setAuthStatus("");
});
document.querySelector("#register-submit").addEventListener("click", registerAccount);
document.querySelector("#back-login").addEventListener("click", () => {
  showAuthScreen("login");
  setAuthStatus("");
});
document.querySelector("#show-create-character").addEventListener("click", () => {
  if (state.characters.length >= 5) {
    setAuthStatus("Character limit reached (5). Delete one to create a new character.");
    return;
  }
  showAuthScreen("create");
  setAuthStatus("");
});
document.querySelector("#logout-account").addEventListener("click", () => {
  state.authCredentials = null;
  state.characters = [];
  showAuthScreen("login");
  setAuthStatus("");
});
document.querySelector("#create-character-submit").addEventListener("click", () => startGame());
document.querySelector("#back-character-list").addEventListener("click", () => {
  showAuthScreen("characters");
  setAuthStatus("");
});
characterListEl.addEventListener("click", (event) => {
  const playButton = event.target.closest("[data-character-id]");
  if (playButton) playExistingCharacter(playButton.dataset.characterId);
  const deleteButton = event.target.closest("[data-character-delete]");
  if (deleteButton) deleteCharacter(deleteButton.dataset.characterDelete);
});
characterJob.addEventListener("change", renderClassPreview);
characterFaction.addEventListener("change", renderClassPreview);

function buy(type, cost) {
  const item = shopItems.find((entry) => entry.id === type);
  if (!item || !shopItemAllowedForFaction(item, player.faction)) {
    log(`${item?.name || "Item"} is not sold to ${player.faction}.`);
    return;
  }
  if (!isOnline()) {
    log("Shop purchases require online server mode.");
    return;
  }
  if (state.gold < cost) {
    log("Not enough gold.");
    return;
  }
  sendAction({ type: "shopBuy", itemId: item.id });
  log(`Requested ${item.name}.`);
}

function usePotion() {
  if (player.downed) {
    log("You cannot use potions while downed.");
    return;
  }
  if (state.potions <= 0) {
    log("No potions left.");
    return;
  }
  if (player.hp >= player.maxHp) {
    log("HP is already full.");
    return;
  }
  if (!isOnline()) {
    state.potions -= 1;
    player.hp = Math.min(player.maxHp, player.hp + Math.ceil(player.maxHp * 0.35));
    log("Used a potion.");
    return;
  }
  sendAction({ type: "usePotion" });
  log("Using potion.");
}

function changeFaction() {
  if (state.factionItem <= 0) {
    log("Faction change requires an Oathbreaker Sigil from the shop.");
    return;
  }
  log("Requested faction change.");
  if (isOnline()) sendAction({ type: "factionChange" });
  else log("Faction change requires online server mode.");
}

function useNearbyWarp(warpId = null) {
  const warp = warpId
    ? currentWarps().find((item) => item.id === warpId)
    : currentWarps().find((item) => dist(player, item) <= 1.2);
  if (!warp || dist(player, warp) > 1.2) {
    log("Move closer to a warp gate.");
    return;
  }
  if (player.downed) {
    log("You cannot warp while downed.");
    return;
  }
  if (hostileNearPlayer(3.2)) {
    log("Cannot warp while enemies are nearby.");
    return;
  }
  addWarpEffect(player.x, player.y);
  if (isOnline()) {
    sendAction({ type: "warp", warpId: warp.id });
    return;
  }
  player.mapId = warp.toMapId;
  state.mapId = warp.toMapId;
  player.x = warp.toX;
  player.y = warp.toY;
  player.tx = warp.toX;
  player.ty = warp.toY;
  player.renderX = warp.toX;
  player.renderY = warp.toY;
  state.selected = null;
  state.pendingCombatAction = null;
  log(`Warped to ${currentMap().name}.`);
  addWarpEffect(player.x, player.y);
}

function hostileNearPlayer(radius) {
  return visibleMonsters().some((monster) => (
    !monster.dead &&
    isHostileFaction(player.faction, monster.faction) &&
    dist(player, monster) < radius
  )) || visibleRemotePlayers().some((unit) => (
    !unit.downed &&
    canDamageOnlineTarget(unit) &&
    dist(player, unit) < radius
  ));
}

function addWarpEffect(x, y) {
  state.effects.push({
    type: "impact",
    visual: "magic",
    color: "#9fd3ff",
    x,
    y,
    life: 0.45,
    maxLife: 0.45,
  });
}

function addTelegraphEffect(x, y, radius, label, color, duration) {
  state.effects.push({
    type: "telegraph",
    color,
    label,
    radius,
    x,
    y,
    life: duration,
    maxLife: duration,
  });
}

function buildStructure(type, x, y) {
  if (isOnline()) {
    sendAction({ type: "build", structureType: type, x, y });
    log(`Requested ${type} placement.`);
    return;
  }

  const cap = type === "Turret" ? 2 : 6;
  if (state.structures.filter((s) => s.type === type).length >= cap) {
    log(`${type} limit reached.`);
    return;
  }
  const cost = type === "Turret" ? 60 : 25;
  if (state.gold < cost) {
    log(`Need ${cost}g to build ${type}.`);
    return;
  }
  state.gold -= cost;
  state.structures.push({
    id: crypto.randomUUID(),
    type,
    mapId: currentMapId(),
    x,
    y,
    hp: type === "Turret" ? 90 : 140,
    maxHp: type === "Turret" ? 90 : 140,
    cooldown: 0,
  });
  log(`Built ${type}.`);
}

function craftRecipe(recipeId) {
  if (!isOnline()) {
    log("Crafting requires online server mode.");
    return;
  }
  const recipe = recipes[recipeId];
  if (!recipe || !canCraft(recipe)) {
    log("Missing crafting materials.");
    return;
  }
  sendAction({ type: "craft", recipeId });
}

function equipItem(itemId) {
  if (!isOnline()) {
    log("Equipment changes require online server mode.");
    return;
  }
  sendAction({ type: "equip", itemId });
  log(`Equipping ${itemName(itemId)}.`);
}

function unequipSlot(slot) {
  if (!isOnline()) {
    log("Equipment changes require online server mode.");
    return;
  }
  sendAction({ type: "unequip", slot });
  log(`Unequipping ${slot}.`);
}

function sellItem(itemId) {
  if (!isOnline()) {
    log("Selling requires online server mode.");
    return;
  }
  sendAction({ type: "shopSell", itemId });
  log(`Selling ${itemName(itemId)}.`);
}

function setInventoryFilter(filterId) {
  if (!inventoryFilters.some((filter) => filter.id === filterId)) return;
  state.inventoryFilter = filterId;
  state.inventoryRenderCache = "";
}

function createParty() {
  if (!isOnline()) {
    log("Party requires online server mode.");
    return;
  }
  sendAction({ type: "partyCreate" });
}

function joinParty() {
  if (!isOnline()) {
    log("Party requires online server mode.");
    return;
  }
  const code = partyCodeInput.value.trim().toUpperCase();
  if (!code) {
    log("Enter a party code.");
    return;
  }
  sendAction({ type: "partyJoin", code });
}

function leaveParty() {
  if (!isOnline()) return;
  sendAction({ type: "partyLeave" });
}

function claimQuest(questId) {
  if (!isOnline()) return;
  const now = performance.now();
  if (now - state.questClaimLock < 350) return;
  state.questClaimLock = now;
  sendAction({ type: "questClaim", questId });
}

function acceptQuest(questId) {
  if (!isOnline()) return;
  if (!questAllowedForFaction(quests[questId], player.faction)) {
    log(`${quests[questId]?.name || "Quest"} is not available to ${player.faction}.`);
    return;
  }
  if (!questPrerequisitesMet(quests[questId])) {
    log(`${quests[questId]?.name || "Quest"} requires an earlier quest.`);
    return;
  }
  sendAction({ type: "questAccept", questId });
}

function basicAttack(unit) {
  if (unit.dead || unit.downed || getAttackCooldown(unit) > 0) return;
  const target = unit.target || state.selected;
  if (!target || target.dead) return;
  if (dist(unit, target) > unit.range) {
    if (unit === player) approachTargetForAction("attack", target, unit.range);
    return;
  }
  if (unit === player && isOnline()) {
    if (canDamageOnlineTarget(target)) sendAction({ type: "attack", targetId: target.id });
    return;
  }
  if (!canDamageLocalTarget(unit, target)) return;
  const damage = calculateLocalDamage(unit, target, unit.atk).amount;
  applyDamage(target, damage, unit);
  unit.cooldown = 0.9;
}

function useClassSkill(unit) {
  if (unit.dead || unit.downed || getSkillCooldown(unit) > 0) return;
  const base = classes[unit.job];
  if (unit.mp < skillCost(unit.job)) return;

  if (unit === player && isOnline() && unit.job === "Acolyte") {
    const target = unit.target || state.selected;
    const targetId = target && canDamageOnlineTarget(target) ? target.id : undefined;
    if (targetId && dist(unit, target) > unit.range + 0.8) {
      approachTargetForAction("skill1", target, unit.range + 0.8);
      return;
    }
    sendAction({ type: "skill", targetId });
    log(`${unit.name} casts ${base.skill}.`);
    return;
  }

  if (unit.job === "Acolyte") {
    const enemy = unit.target || state.selected;
    if (enemy && !enemy.dead && canDamageLocalTarget(unit, enemy) && dist(unit, enemy) <= unit.range + 0.8) {
      unit.mp -= skillCost(unit.job);
      unit.skillCooldown = primarySkillCooldown(unit.job) / 1000;
      const damage = calculateLocalDamage(unit, enemy, unit.matk + 16, { element: "Holy" }).amount;
      applyDamage(enemy, damage, unit);
      const ally = units
        .filter((u) => !u.dead && !u.downed && dist(unit, u) < unit.range)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (ally && ally.hp < ally.maxHp) {
        const amount = Math.max(22, Math.ceil(unit.matk * 1.2));
        ally.hp = Math.min(ally.maxHp, ally.hp + amount);
        addCombatImpact(ally, null, "#8ff0a4", "holy");
        floatText(ally, `+${amount}`, "#8ff0a4");
      }
      log(`${unit.name} casts Sanctuary.`);
      return;
    }
    const ally = units
      .filter((u) => !u.dead && !u.downed && dist(unit, u) < unit.range)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] || unit;
    if (ally.hp >= ally.maxHp) return;
    unit.mp -= skillCost(unit.job);
    unit.skillCooldown = primarySkillCooldown(unit.job) / 1000;
    const amount = Math.max(52, unit.matk + 42);
    ally.hp = Math.min(ally.maxHp, ally.hp + amount);
    addCombatImpact(ally, null, "#8ff0a4", "holy");
    floatText(ally, `+${amount}`, "#8ff0a4");
    log(`${unit.name} casts Sanctuary on ${ally.name}.`);
    return;
  }

  const target = unit.target || state.selected;
  if (!target || target.dead) return;
  if (dist(unit, target) > unit.range + 0.8) {
    if (unit === player) approachTargetForAction("skill1", target, unit.range + 0.8);
    return;
  }
  if (unit === player && isOnline()) {
    if (canDamageOnlineTarget(target)) {
      sendAction({ type: "skill", targetId: target.id });
      log(`${unit.name} uses ${base.skill}.`);
    }
    return;
  }
  if (!canDamageLocalTarget(unit, target)) return;
  unit.mp -= skillCost(unit.job);
  unit.skillCooldown = primarySkillCooldown(unit.job) / 1000;
  const skillOptions = unit.job === "Archer"
    ? { critChanceBonus: 0.32, defensePierce: 0.25, element: "Wind" }
    : unit.job === "Mage"
      ? { element: "Fire" }
      : unit.job === "Swordsman"
        ? { defensePierce: 0.45 }
        : {};
  const rawDamage = unit.job === "Mage" ? unit.matk + 22 : unit.job === "Archer" ? unit.atk + 22 : unit.atk + 16;
  const damage = calculateLocalDamage(unit, target, rawDamage, skillOptions).amount;
  applyDamage(target, damage, unit);
  if (unit.job === "Swordsman") {
    const amount = Math.max(16, Math.ceil(unit.atk * 0.55));
    unit.hp = Math.min(unit.maxHp, unit.hp + amount);
    addCombatImpact(unit, null, "#8ff0a4", "holy");
    floatText(unit, `+${amount}`, "#8ff0a4");
  }
  log(`${unit.name} uses ${base.skill}.`);
}

function useAdvancedSkill(unit) {
  if (unit.dead || unit.downed || getSkill2Cooldown(unit) > 0) return;
  const base = classes[unit.job];
  const skill = base.skill2;
  if (!skill || unit.level < skill.unlockLevel) {
    log(`${skill?.name || "Advanced skill"} unlocks at Lv.${skill?.unlockLevel || 3}.`);
    return;
  }
  if (unit.mp < skill.cost) return;

  if (unit === player && isOnline()) {
    const target = unit.target || state.selected;
    if (unit.job !== "Acolyte" && (!target || target.dead || !canDamageOnlineTarget(target))) return;
    const range = advancedSkillRange(unit);
    if (unit.job !== "Acolyte" && dist(unit, target) > range) {
      approachTargetForAction("skill2", target, range);
      return;
    }
    sendAction({ type: "skill", slot: 2, targetId: target?.id });
    log(`${unit.name} uses ${skill.name}.`);
    return;
  }
}

function advancedSkillRange(unit) {
  if (unit.job === "Archer") return unit.range + 1.6;
  if (unit.job === "Mage") return unit.range + 1;
  return unit.range + 0.4;
}

function approachTargetForAction(action, target, range) {
  if (!target || target.dead || !canDamageOnlineTarget(target)) return;
  state.pendingCombatAction = { action, targetId: target.id, range };
  const anchor = closestCombatApproachPoint(player, target, range);
  player.tx = anchor.x;
  player.ty = anchor.y;
  log(`Moving into range for ${target.name}.`);
}

function updatePendingCombatAction() {
  const action = state.pendingCombatAction;
  if (!action) return;
  if (player.dead || player.downed) {
    state.pendingCombatAction = null;
    return;
  }
  const target = findEntityById(action.targetId);
  if (!target || target.dead || !canDamageOnlineTarget(target)) {
    state.pendingCombatAction = null;
    return;
  }
  if (dist(player, target) > action.range) {
    const anchor = closestCombatApproachPoint(player, target, action.range);
    player.tx = anchor.x;
    player.ty = anchor.y;
    return;
  }
  state.pendingCombatAction = null;
  if (action.action === "attack") basicAttack(player);
  if (action.action === "skill1") useClassSkill(player);
  if (action.action === "skill2") useAdvancedSkill(player);
}

function closestCombatApproachPoint(actor, target, range) {
  const stopRadius = Math.max(0.65, range * 0.86);
  const dx = actor.x - target.x;
  const dy = actor.y - target.y;
  const length = Math.hypot(dx, dy) || 1;
  return clampMap({
    x: target.x + (dx / length) * stopRadius,
    y: target.y + (dy / length) * stopRadius,
  });
}

function reviveNearest(unit) {
  if (unit === player && isOnline()) {
    sendAction({ type: "revive" });
    return;
  }

  const ally = units.find((u) => u.downed && dist(u, unit) < 1.7);
  if (!ally) return;
  ally.downed = false;
  ally.hp = Math.ceil(ally.maxHp * 0.35);
  ally.reviveUntil = 0;
  log(`${unit.name} revived ${ally.name}.`);
}

function respawnSelf() {
  if (!player.downed) return;
  if (isOnline()) {
    sendAction({ type: "respawn" });
    return;
  }
  returnToSpawn(player);
}

function applyDamage(target, amount, source) {
  if (target.dead || target.downed) return;
  if (target.faction && !target.isParty && source?.isParty) {
    target.retaliateTargetId = source.id;
    target.retaliateUntil = state.time + 10;
  }
  const finalAmount = Math.max(0, Math.ceil(amount));
  target.hp -= finalAmount;
  const color = finalAmount > 0 ? "#fff1a8" : "#9aa3aa";
  addCombatImpact(target, source, color, combatVisualForSource(source));
  floatText(target, finalAmount > 0 ? `-${finalAmount}` : "Immune", color);
  if (target.hp <= 0) {
    if (target.isParty) downPartyMember(target);
    else killMonster(target, source);
  }
}

function calculateLocalDamage(source, target, rawDamage, options = {}) {
  const attackElement = options.element || source.element || "Neutral";
  const targetElement = target.element || "Neutral";
  const elementMultiplier = elementMultiplierFor(attackElement, targetElement);
  const critical = Math.random() < Math.max(0, Math.min(0.75, (source.critChance || 0) + (options.critChanceBonus || 0)));
  const critMultiplier = critical ? (source.critDamage || 1.5) + (options.critDamageBonus || 0) : 1;
  const defense = Math.max(0, (target.def || 0) * (1 - (options.defensePierce || 0)));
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

function playerAttackElement() {
  return (state.effectiveStats || classRuntimeStats(player.job, player.level)).element || "Neutral";
}

function targetElement(target) {
  return target?.element || "Neutral";
}

function elementMatchupMultiplier(target) {
  return elementMultiplierFor(playerAttackElement(), targetElement(target));
}

function elementMatchupText(target) {
  const multiplier = elementMatchupMultiplier(target);
  if (multiplier > 1.05) return `Advantage x${multiplier.toFixed(2)}`;
  if (multiplier < 0.95) return `Resist x${multiplier.toFixed(2)}`;
  return "Neutral x1.00";
}

function elementMatchupClass(target) {
  const multiplier = elementMatchupMultiplier(target);
  if (multiplier > 1.05) return "matchup-advantage";
  if (multiplier < 0.95) return "matchup-resist";
  return "matchup-neutral";
}

function damageEventColor(event) {
  if (event.blocked || event.amount <= 0) return "#9aa3aa";
  if (event.critical) return "#ffd166";
  if ((event.elementMultiplier || 1) > 1.05) return "#8ff0a4";
  if ((event.elementMultiplier || 1) < 0.95) return "#df5b61";
  return "#fff1a8";
}

function floatText(target, text, color) {
  state.projectiles.push({ text, color, x: target.x, y: target.y, life: 0.8 });
}

function addCombatImpact(target, source, color = "#fff1a8", visual = "impact") {
  target.hitFlash = 0.18;
  state.effects.push({
    type: "impact",
    visual,
    color,
    x: target.x,
    y: target.y,
    life: 0.24,
    maxLife: 0.24,
  });
  if (source && Number.isFinite(source.x) && Number.isFinite(source.y)) {
    state.effects.push({
      type: "strike",
      visual,
      color,
      x: source.x,
      y: source.y,
      tx: target.x,
      ty: target.y,
      life: 0.18,
      maxLife: 0.18,
    });
  }
}

function findEntityById(id) {
  if (!id) return null;
  return [player, ...monsters, ...units, ...state.remotePlayers.values()].find((entity) => entity.id === id) || null;
}

function currentMapId() {
  return player.mapId || state.mapId || "midgard_front";
}

function sameMap(a, b) {
  return (a?.mapId || "midgard_front") === (b?.mapId || "midgard_front");
}

function currentMap() {
  return (state.maps || maps).find((map) => map.id === currentMapId()) || { id: currentMapId(), name: currentMapId(), width: MAP_W, height: MAP_H };
}

function mapNameForId(mapId) {
  return (state.maps || maps).find((map) => map.id === mapId)?.name || mapId || "Unknown";
}

function currentWarps() {
  return (state.warps || warps).filter((warp) => warp.fromMapId === currentMapId());
}

function warpDestinationName(warp) {
  return (state.maps || maps).find((map) => map.id === warp?.toMapId)?.name || warp?.toMapId || "Unknown";
}

function currentQuestGivers() {
  return (state.questGivers || questGivers).filter((giver) => (giver.mapId || "midgard_front") === currentMapId());
}

function visibleMonsters() {
  return monsters.filter((monster) => (monster.mapId || "midgard_front") === currentMapId());
}

function visibleRemotePlayers() {
  return [...state.remotePlayers.values()].filter((unit) => sameMap(player, unit));
}

function combatVisualForSource(source) {
  if (!source) return "impact";
  if (source.type === "Turret") return "turret";
  if (source.job === "Archer") return "arrow";
  if (source.job === "Mage") return "magic";
  if (source.job === "Swordsman") return "slash";
  if (source.job === "Acolyte") return "holy";
  if (source.faction) return "claw";
  return "impact";
}

function downPartyMember(unit) {
  unit.hp = 0;
  unit.downed = true;
  unit.reviveUntil = state.time + 12;
  log(`${unit.name} is down. Revive before penalty.`);
}

function killMonster(monster, source) {
  monster.dead = true;
  monster.hp = 0;
  source.exp += monster.level * 8;
  state.gold += monster.level * 12;
  state.lootBags.push({
    mapId: monster.mapId || currentMapId(),
    x: monster.x,
    y: monster.y,
    owner: "party",
    expiry: state.time + 30,
    items: ["material", monster.name.includes("Herald") ? "boss core" : "rune shard"],
  });
  log(`${monster.name} defeated. Loot bag dropped.`);
}

function update(dt) {
  state.time += dt;
  state.networkTimer += dt;
  state.lootTimer += dt;
  if (state.started) moveUnit(player, dt);
  state.currentZone = zoneAt(player);
  state.pvp = Boolean(state.currentZone.pvp);
  if (state.networkTimer > 0.12) {
    state.networkTimer = 0;
    sendNetworkState();
  }
  if (!isOnline()) {
    updateParty(dt);
    updateMonsters(dt);
    updateStructures(dt);
    updateLootBags();
  }
  updatePendingCombatAction();
  updateNearbyQuestGiver();
  updateDownedDialog();
  updateRenderInterpolation(dt);
  updateCooldowns(dt);
  render();
  renderUi();
  requestAnimationFrame(loop);
}

function moveUnit(unit, dt) {
  if (unit.dead || unit.downed) return;
  const dx = unit.tx - unit.x;
  const dy = unit.ty - unit.y;
  const length = Math.hypot(dx, dy);
  if (length < 0.04) return;
  const speed = 2.5 * dt;
  unit.x += (dx / length) * Math.min(speed, length);
  unit.y += (dy / length) * Math.min(speed, length);
}

function updateParty(dt) {
  units.forEach((unit, index) => {
    if (unit.downed && state.time > unit.reviveUntil) {
      returnToSpawn(unit);
      return;
    }
    if (unit === player) return;
    if (unit.downed || unit.dead) return;
    const target = nearestEnemy(unit);
    unit.target = target;
    if (unit.job === "Acolyte") {
      const injuredAlly = units
        .filter((u) => !u.dead && !u.downed && u.hp < u.maxHp)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (injuredAlly && dist(unit, injuredAlly) > unit.range * 0.7) {
        unit.tx = injuredAlly.x;
        unit.ty = injuredAlly.y;
      }
      moveUnit(unit, dt);
      useClassSkill(unit);
      if (target && dist(unit, target) <= unit.range) basicAttack(unit);
    } else {
      if (target && dist(unit, target) > unit.range * 0.85) {
        unit.tx = target.x + Math.sin(index) * 0.8;
        unit.ty = target.y + Math.cos(index) * 0.8;
      }
      moveUnit(unit, dt);
      if (target && dist(unit, target) <= unit.range) {
        if (unit.skillCooldown <= 0) useClassSkill(unit);
        else basicAttack(unit);
      }
    }
  });
}

function returnToSpawn(unit) {
  unit.downed = false;
  unit.hp = Math.ceil(unit.maxHp * 0.55);
  unit.x = 9;
  unit.y = 11;
  unit.tx = unit.x;
  unit.ty = unit.y;
  unit.exp = Math.max(0, unit.exp - 10);
  state.lootBags.push({ mapId: unit.mapId || currentMapId(), x: unit.x + 0.4, y: unit.y, owner: unit.name, expiry: state.time + 45, items: ["dropped gear"] });
  log(`${unit.name} returned to spawn and dropped a loot bag.`);
}

function nearestEnemy(unit) {
  const aliveMonsters = visibleMonsters().filter((monster) => !monster.dead && isHostileFaction(unit.faction, monster.faction));
  if (state.pvp) {
    const factionEnemy = units.find((u) => u !== unit && !u.downed && u.faction !== unit.faction);
    if (factionEnemy && dist(unit, factionEnemy) < 5) return factionEnemy;
  }
  return aliveMonsters.sort((a, b) => dist(unit, a) - dist(unit, b))[0];
}

function updateMonsters(dt) {
  visibleMonsters().forEach((monster) => {
    if (monster.dead) return;
    const home = { x: monster.spawnX, y: monster.spawnY };
    if (zoneAt(monster).name !== monster.zone || dist(monster, home) > monster.leashRadius) {
      clearMonsterRetaliation(monster);
      monster.tx = home.x;
      monster.ty = home.y;
      monster.hp = Math.min(monster.maxHp, monster.hp + monster.maxHp * dt * 0.2);
      moveMonsterToward(monster, home, dt * 2.75, 0);
      if (dist(monster, home) < 0.2) {
        monster.x = home.x;
        monster.y = home.y;
        monster.tx = home.x;
        monster.ty = home.y;
        monster.hp = monster.maxHp;
        monster.wanderX = home.x;
        monster.wanderY = home.y;
        monster.nextWanderAt = state.time + 1.2;
      }
      return;
    }
    const target = monsterTarget(monster);
    monster.target = target;
    if (!target) {
      wanderMonsterHome(monster, dt);
      return;
    }
    if (monster.name === "Rift Anomaly" && localAnomalyPulseTick(monster)) {
      return;
    }
    if (dist(monster, target) > monster.range) {
      const anchor = combatAnchor(monster, target);
      monster.tx = anchor.x;
      monster.ty = anchor.y;
      moveMonsterToward(monster, anchor, dt * 0.62, 0.12);
      separateUnit(monster, visibleMonsters());
    } else if (monster.cooldown <= 0) {
      keepUnitSpacing(monster, target, monster.range * 0.55);
      applyDamage(target, calculateLocalDamage(monster, target, monster.atk).amount, monster);
      monster.cooldown = monster.boss || monster.name === "Ragnarok Herald" ? 1.8 : 1.15;
    }
  });
}

function localAnomalyPulseTick(monster) {
  if (monster.castEndsAt && state.time >= monster.castEndsAt) {
    localAnomalyPulse(monster);
    return false;
  }
  if (monster.castEndsAt) return true;
  if (state.time < (monster.nextSpecialAt || 0)) return false;
  monster.castEndsAt = state.time + 1.2;
  monster.castLabel = "Ghost Pulse";
  addTelegraphEffect(monster.x, monster.y, 3.6, "Ghost Pulse", "#c69cff", 1.2);
  log("Rift Anomaly begins casting Ghost Pulse.");
  return true;
}

function localAnomalyPulse(monster) {
  monster.nextSpecialAt = state.time + 6.5;
  monster.castEndsAt = 0;
  monster.castLabel = null;
  const targets = units.filter((unit) => (
    sameMap(monster, unit) &&
    !unit.downed &&
    !unit.dead &&
    isHostileFaction(monster.faction, unit.faction) &&
    dist(monster, unit) < 3.6
  ));
  for (const target of targets) {
    applyDamage(target, calculateLocalDamage(monster, target, monster.atk + 12, { element: "Ghost" }).amount, monster);
  }
  log("Rift Anomaly releases Ghost Pulse.");
}

function monsterTarget(monster) {
  if (monster.aggroMode === "retaliate") {
    if (!monster.retaliateTargetId || monster.retaliateUntil <= state.time) {
      clearMonsterRetaliation(monster);
      return null;
    }
    const target = units.find((unit) => unit.id === monster.retaliateTargetId);
    if (!validMonsterTarget(monster, target)) {
      clearMonsterRetaliation(monster);
      return null;
    }
    return target;
  }
  return units
    .filter((unit) => validMonsterTarget(monster, unit))
    .filter((unit) => dist(monster, unit) <= monster.aggroRadius)
    .sort((a, b) => dist(monster, a) - dist(monster, b))[0];
}

function wanderMonsterHome(monster, dt) {
  const home = { x: monster.spawnX, y: monster.spawnY };
  if (dist(monster, home) > Math.min(2.2, monster.leashRadius * 0.35)) {
    monster.tx = home.x;
    monster.ty = home.y;
    monster.hp = Math.min(monster.maxHp, monster.hp + monster.maxHp * dt * 0.08);
    moveMonsterToward(monster, home, dt * 0.25, 0);
    return;
  }
  if (state.time >= (monster.nextWanderAt || 0) || dist(monster, { x: monster.wanderX, y: monster.wanderY }) < 0.18) {
    chooseMonsterWanderPoint(monster);
  }
  monster.tx = monster.wanderX;
  monster.ty = monster.wanderY;
  monster.hp = Math.min(monster.maxHp, monster.hp + monster.maxHp * dt * 0.05);
  moveMonsterToward(monster, { x: monster.wanderX, y: monster.wanderY }, dt * 0.18, 0.08);
}

function chooseMonsterWanderPoint(monster) {
  const home = { x: monster.spawnX, y: monster.spawnY };
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.4 + Math.random() * 1.5;
    const point = clampMap({
      x: home.x + Math.cos(angle) * radius,
      y: home.y + Math.sin(angle) * radius,
    });
    if (zoneAt(point).name === monster.zone) {
      monster.wanderX = point.x;
      monster.wanderY = point.y;
      monster.nextWanderAt = state.time + 2 + Math.random() * 2.5;
      return;
    }
  }
  monster.wanderX = home.x;
  monster.wanderY = home.y;
  monster.nextWanderAt = state.time + 1.5;
}

function validMonsterTarget(monster, unit) {
  return Boolean(
    unit &&
    !unit.downed &&
    !unit.dead &&
    zoneAt(unit).monsterAggro !== false &&
    zoneAt(unit).name === monster.zone &&
    dist({ x: monster.spawnX, y: monster.spawnY }, unit) <= monster.leashRadius &&
    isHostileFaction(monster.faction, unit.faction),
  );
}

function clearMonsterRetaliation(monster) {
  monster.retaliateTargetId = null;
  monster.retaliateUntil = 0;
}

function moveMonsterToward(monster, target, speed, stopDistance) {
  const gap = dist(monster, target) - stopDistance;
  if (gap <= 0) return;
  const candidate = monsterStepCandidate(monster, target, Math.min(speed, gap));
  if (!candidate) return;
  monster.x = candidate.x;
  monster.y = candidate.y;
}

function monsterStepCandidate(monster, target, step) {
  const dx = target.x - monster.x;
  const dy = target.y - monster.y;
  const length = Math.hypot(dx, dy);
  if (length < 0.04) return null;
  const baseAngle = Math.atan2(dy, dx);
  const home = { x: monster.spawnX, y: monster.spawnY, mapId: monster.mapId };
  const currentHomeDistance = dist(monster, home);
  const map = currentMap();
  return [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, Math.PI]
    .map((offset) => {
      const angle = baseAngle + offset;
      const point = {
        ...monster,
        x: Math.max(0.4, Math.min((map.width || MAP_W) - 0.4, monster.x + Math.cos(angle) * step)),
        y: Math.max(0.4, Math.min((map.height || MAP_H) - 0.4, monster.y + Math.sin(angle) * step)),
      };
      return { point, score: dist(point, target) + Math.abs(offset) * 0.2 };
    })
    .filter(({ point }) => validMonsterStep(monster, point, home, currentHomeDistance))
    .sort((a, b) => a.score - b.score)[0]?.point || null;
}

function validMonsterStep(monster, point, home, currentHomeDistance) {
  if (blockedByStructure(monster, point)) return false;
  const pointZone = zoneAt(point);
  if (pointZone.name === monster.zone) return true;
  return dist(point, home) < currentHomeDistance;
}

function blockedByStructure(monster, point) {
  return state.structures.some((structure) => (
    sameMap(monster, structure) &&
    dist(point, structure) < (structure.type === "Wall" ? 0.78 : 0.68)
  ));
}

function separateUnit(unit, others) {
  const map = currentMap();
  for (const other of others) {
    if (other === unit || other.dead) continue;
    const gap = dist(unit, other);
    if (gap <= 0 || gap >= 0.65) continue;
    unit.x = Math.max(0.4, Math.min((map.width || MAP_W) - 0.4, unit.x + ((unit.x - other.x) / gap) * 0.035));
    unit.y = Math.max(0.4, Math.min((map.height || MAP_H) - 0.4, unit.y + ((unit.y - other.y) / gap) * 0.035));
  }
}

function keepUnitSpacing(unit, target, minDistance) {
  const map = currentMap();
  const gap = dist(unit, target);
  if (gap <= 0 || gap >= minDistance) return;
  const push = Math.min(0.5, (minDistance - gap) * 0.8);
  unit.x = Math.max(0.4, Math.min((map.width || MAP_W) - 0.4, unit.x + ((unit.x - target.x) / gap) * push));
  unit.y = Math.max(0.4, Math.min((map.height || MAP_H) - 0.4, unit.y + ((unit.y - target.y) / gap) * push));
}

function combatAnchor(unit, target) {
  const map = currentMap();
  const seed = [...unit.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const angle = (seed % 360) * (Math.PI / 180);
  const radius = Math.max(0.75, unit.range * 0.82);
  return {
    x: Math.max(0.4, Math.min((map.width || MAP_W) - 0.4, target.x + Math.cos(angle) * radius)),
    y: Math.max(0.4, Math.min((map.height || MAP_H) - 0.4, target.y + Math.sin(angle) * radius)),
  };
}

function updateStructures(dt) {
  state.structures.filter((structure) => (structure.mapId || "midgard_front") === currentMapId()).forEach((structure) => {
    structure.cooldown -= dt;
    if (structure.type !== "Turret" || structure.cooldown > 0) return;
    const target = visibleMonsters().filter((m) => !m.dead).sort((a, b) => dist(structure, a) - dist(structure, b))[0];
    if (target && dist(structure, target) < 5.5) {
      applyDamage(target, 18, player);
      structure.cooldown = 1.4;
    }
  });
}

function updateLootBags() {
  state.lootBags = state.lootBags.filter((bag) => bag.expiry > state.time);
}

function pickupNearbyLoot() {
  if (state.lootTimer < 0.5) return;
  const bag = state.lootBags.find((item) => (item.mapId || "midgard_front") === currentMapId() && dist(player, item) < 0.8);
  if (!bag) {
    log("No loot nearby.");
    return;
  }
  state.lootTimer = 0;
  if (isOnline()) {
    sendAction({ type: "loot" });
    return;
  }
  state.gold += 15;
  bag.expiry = 0;
  log(`Looted ${bag.items.join(", ")}.`);
}

function nearbyLootBag() {
  return state.lootBags.find((item) => (item.mapId || "midgard_front") === currentMapId() && dist(player, item) < 0.8);
}

function nearbyWarp() {
  return currentWarps().find((item) => dist(player, item) <= 1.2);
}

function updateNearbyQuestGiver() {
  if (!state.started) return;
  const nearby = currentQuestGivers().find((giver) => dist(player, giver) <= 1.8);
  state.nearbyQuestGiverId = nearby?.id || null;
  if (!nearby || nearby.id !== state.pendingQuestGiverId || questDialog.open) return;
  state.pendingQuestGiverId = null;
  openQuestDialog(nearby);
}

function updateDownedDialog() {
  if (!state.started || !player.downed) {
    state.downedDialogDismissedUntil = 0;
    if (downedDialog.open) downedDialog.close();
    return;
  }
  const seconds = player.reviveUntil ? Math.max(0, Math.ceil((player.reviveUntil - Date.now()) / 1000)) : 0;
  downedCopy.textContent = `Wait for revive or respawn with penalty. Auto respawn in ${seconds}s.`;
  if (state.downedDialogDismissedUntil === (player.reviveUntil || 0)) return;
  if (!downedDialog.open) {
    try {
      downedDialog.showModal();
    } catch (error) {
      log(`Downed dialog failed: ${error.message}`);
      console.error(error);
    }
  }
}

function openQuestDialog(giver) {
  state.activeQuestGiverId = giver.id;
  renderQuestDialog(giver);
  showQuestDialog();
}

function refreshOpenQuestDialog() {
  if (!questDialog.open || !state.activeQuestGiverId) return;
  const giver = currentQuestGivers().find((item) => item.id === state.activeQuestGiverId);
  if (!giver) return;
  renderQuestDialog(giver);
}

function renderQuestDialog(giver) {
  const questRows = giver.quests
    .filter((id) => quests[id])
    .map((id) => {
      const progress = state.quests.find((quest) => quest.id === id);
      const complete = progress && questProgressComplete(progress, quests[id]);
      const factionLocked = !questAllowedForFaction(quests[id], player.faction);
      const prerequisiteLocked = !questPrerequisitesMet(quests[id]);
      return {
        id,
        quest: quests[id],
        progress,
        complete,
        claimed: progress?.claimed || false,
        factionLocked,
        prerequisiteLocked,
      };
    });
  const headerHtml = `
    <section class="npc-dialogue">
      <span>${giver.role || giver.zone || "Quest Giver"}</span>
      <p>${giver.dialogue || "Choose a quest to continue."}</p>
    </section>
  `;
  const bodyHtml = !questRows.length ? `
    ${headerHtml}
    <div class="quest-dialog-item">
      <p class="muted">No quests are available here.</p>
      <menu>
        <button value="close">Close</button>
      </menu>
    </div>
  ` : `
    ${headerHtml}
    <div class="quest-dialog-list">
      ${questRows.map(({ id, quest, progress, complete, claimed, factionLocked, prerequisiteLocked }) => `
        <div class="quest-dialog-item ${factionLocked || prerequisiteLocked ? "locked" : ""}">
          <div class="quest-head">
            <h3>${quest.name}</h3>
            <span>${questDialogStatusText({ progress, complete, claimed, factionLocked, prerequisiteLocked })}</span>
          </div>
          <p>${quest.description}</p>
          ${quest.chain ? `<p class="muted">Chain: ${quest.chain}</p>` : ""}
          <p class="muted">Faction: ${formatQuestFactions(quest)}</p>
          ${prerequisiteLocked ? `<p class="muted">Requires: ${formatQuestRequirements(quest)}</p>` : ""}
          <div class="quest-objective-list">
            ${(progress ? progress.objectives : quest.objectives.map((objective) => ({ ...objective, count: 0 }))).map((objective) => `
              <div class="quest-objective">
                <span>${objective.label}</span>
                <span>${objective.count}/${objective.required}</span>
              </div>
            `).join("")}
          </div>
          <p class="muted">Reward: ${formatQuestReward(quest.rewards)}</p>
          <menu>
            ${progress && !claimed ? `<button type="button" data-quest-track="${id}">${state.trackedQuestId === id ? "Tracking" : "Track"}</button>` : ""}
            ${factionLocked || prerequisiteLocked
              ? `<button type="button" disabled>${factionLocked ? "Unavailable" : "Locked"}</button>`
              : progress
              ? `<button type="button" ${complete && !claimed ? `data-quest-claim="${id}"` : "disabled"}>${claimed ? "Claimed" : complete ? "Complete Quest" : "In progress"}</button>`
              : `<button type="button" data-quest-accept="${id}">Accept Quest</button>`}
            <button value="close">Close</button>
          </menu>
        </div>
      `).join("")}
    </div>
  `;
  const nextCache = `${giver.id}|${bodyHtml}`;
  if (state.questDialogRenderCache === nextCache) return;
  state.questDialogRenderCache = nextCache;
  questDialogTitle.textContent = giver.name;
  questDialogBody.innerHTML = bodyHtml;
}

function questDialogStatusText({ progress, complete, claimed, factionLocked, prerequisiteLocked }) {
  if (factionLocked) return `${player.faction} locked`;
  if (prerequisiteLocked) return "Locked";
  if (claimed) return "Claimed";
  if (progress) return complete ? "Ready to complete" : "Active";
  return "Available";
}

function talkToQuestGiver(giverId) {
  const giver = currentQuestGivers().find((item) => item.id === giverId);
  if (!giver) return;
  openQuestDialog(giver);
}

function talkToNearestQuestGiver() {
  if (!state.nearbyQuestGiverId) {
    log("Move closer to a quest board or NPC.");
    return;
  }
  talkToQuestGiver(state.nearbyQuestGiverId);
}

function setTrackedQuest(questId) {
  if (!questId || state.trackedQuestId === questId) return;
  state.trackedQuestId = questId;
  state.questRenderCache = "";
  const quest = state.quests.find((item) => item.id === questId) || quests[questId];
  log(`Tracking ${quest?.name || "quest"}.`);
}

function trackedQuest() {
  if (!state.trackedQuestId) return null;
  const quest = state.quests.find((item) => item.id === state.trackedQuestId);
  if (quest && !quest.claimed) return quest;
  return null;
}

function trackedObjective() {
  const quest = trackedQuest();
  if (!quest) return null;
  return quest.objectives.find((objective) => objective.count < objective.required) || null;
}

function reconcileTrackedQuest() {
  const active = state.quests.filter((quest) => !quest.claimed);
  if (state.trackedQuestId && active.some((quest) => quest.id === state.trackedQuestId)) return;
  state.trackedQuestId = active[0]?.id || null;
  state.questRenderCache = "";
}

function showQuestDialog() {
  if (questDialog.open) return;
  try {
    questDialog.showModal();
  } catch (error) {
    log(`Quest dialog failed: ${error.message}`);
    console.error(error);
  }
}

function updateCooldowns(dt) {
  [...units.filter((unit) => sameMap(player, unit)), ...visibleMonsters()].forEach((u) => {
    if (Number.isFinite(u.cooldown)) u.cooldown = Math.max(0, u.cooldown - dt);
    if (Number.isFinite(u.skillCooldown)) u.skillCooldown = Math.max(0, u.skillCooldown - dt);
    if (Number.isFinite(u.mp) && Number.isFinite(u.maxMp)) u.mp = Math.min(u.maxMp, u.mp + dt * 2);
  });
  state.projectiles.forEach((p) => (p.life -= dt));
  state.projectiles = state.projectiles.filter((p) => p.life > 0);
  state.effects.forEach((effect) => (effect.life -= dt));
  state.effects = state.effects.filter((effect) => effect.life > 0);
  [...visibleMonsters(), ...units.filter((unit) => sameMap(player, unit)), player, ...visibleRemotePlayers()].forEach((entity) => {
    if (entity.hitFlash) entity.hitFlash = Math.max(0, entity.hitFlash - dt);
  });
}

function reconcileEntities(previousEntities, nextEntities) {
  const previousById = new Map(previousEntities.map((item) => [item.id, item]));
  return nextEntities.map((item) => {
    const previous = previousById.get(item.id);
    return {
      ...item,
      renderX: previous?.renderX ?? item.x,
      renderY: previous?.renderY ?? item.y,
    };
  });
}

function updateRenderInterpolation(dt) {
  const smoothing = isOnline() ? 1 - Math.exp(-dt * 14) : 1;
  for (const entity of [...visibleMonsters(), ...visibleRemotePlayers(), player]) {
    if (!Number.isFinite(entity.x) || !Number.isFinite(entity.y)) continue;
    if (!Number.isFinite(entity.renderX)) entity.renderX = entity.x;
    if (!Number.isFinite(entity.renderY)) entity.renderY = entity.y;

    const gap = Math.hypot(entity.x - entity.renderX, entity.y - entity.renderY);
    if (gap > 2.5 || entity.downed) {
      entity.renderX = entity.x;
      entity.renderY = entity.y;
      continue;
    }

    entity.renderX += (entity.x - entity.renderX) * smoothing;
    entity.renderY += (entity.y - entity.renderY) * smoothing;
  }
}

function drawX(entity) {
  return Number.isFinite(entity.renderX) ? entity.renderX : entity.x;
}

function drawY(entity) {
  return Number.isFinite(entity.renderY) ? entity.renderY : entity.y;
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawMap();
  drawQuestGivers();
  drawTrackedQuestHints();
  const visibleUnits = isOnline() ? [player] : units;
  const drawables = [
    ...state.lootBags.filter((item) => (item.mapId || "midgard_front") === currentMapId()),
    ...state.structures.filter((item) => (item.mapId || "midgard_front") === currentMapId()),
    ...visibleMonsters(),
    ...visibleUnits,
    ...visibleRemotePlayers(),
  ].sort((a, b) => drawX(a) + drawY(a) - (drawX(b) + drawY(b)));
  drawables.forEach((item) => {
    if (item.items) drawLootBag(item);
    else if (item.type) drawStructure(item);
    else drawUnit(item);
  });
  state.effects.forEach(drawCombatEffect);
  state.projectiles.forEach(drawFloatText);
}

function drawTrackedQuestHints() {
  const objective = trackedObjective();
  if (!objective) return;
  if (objective.type === "kill") {
    visibleMonsters()
      .filter((monster) => !monster.dead && monster.name === objective.target)
      .forEach((monster) => drawQuestTargetMarker(drawX(monster), drawY(monster), "Quest"));
  }
  if (objective.type === "loot") {
    state.lootBags
      .filter((bag) => (bag.mapId || "midgard_front") === currentMapId())
      .filter((bag) => bag.items?.includes(objective.target))
      .forEach((bag) => drawQuestTargetMarker(drawX(bag), drawY(bag), "Quest"));
  }
}

function drawQuestTargetMarker(x, y, text) {
  const p = isoToScreen(x, y);
  ctx.save();
  ctx.strokeStyle = "#fff1a8";
  ctx.fillStyle = "#fff1a8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y + 10, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = "700 11px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, p.x, p.y - 50);
  ctx.restore();
}

function drawMap() {
  const map = currentMap();
  const width = map.width || MAP_W;
  const height = map.height || MAP_H;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const p = isoToScreen(x, y);
      const zone = zoneAt({ x, y });
      const theme = zoneTheme(zone);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + TILE_W / 2, p.y + TILE_H / 2);
      ctx.lineTo(p.x, p.y + TILE_H);
      ctx.lineTo(p.x - TILE_W / 2, p.y + TILE_H / 2);
      ctx.closePath();
      ctx.fillStyle = tileColor(zone, x, y);
      ctx.strokeStyle = theme.grid;
      ctx.fill();
      ctx.stroke();
      drawTilePattern(p, zone, x, y);
      drawZoneTileBorder(p, x, y, zone, theme);
    }
  }
  drawMapLabels();
  drawWarps();
  drawSpawnMarkers();
}

function tileColor(zone, x, y) {
  const theme = zoneTheme(zone);
  return (x + y) % 2 ? theme.fillB : theme.fillA;
}

function zoneTheme(zone) {
  return zoneThemes[zone?.id] || zoneThemes.wilds;
}

function drawTilePattern(p, zone, x, y) {
  const theme = zoneTheme(zone);
  ctx.save();
  ctx.globalAlpha = 0.24;
  ctx.strokeStyle = theme.stroke;
  ctx.lineWidth = 1;
  if (theme.pattern === "ruins" && (x + y) % 4 === 0) {
    ctx.beginPath();
    ctx.moveTo(p.x - 12, p.y + 22);
    ctx.lineTo(p.x + 6, p.y + 14);
    ctx.lineTo(p.x + 14, p.y + 22);
    ctx.stroke();
  }
  if (theme.pattern === "abyss" && (x * 2 + y) % 5 === 0) {
    ctx.beginPath();
    ctx.moveTo(p.x - 10, p.y + 18);
    ctx.lineTo(p.x, p.y + 25);
    ctx.lineTo(p.x + 10, p.y + 18);
    ctx.stroke();
  }
  if (theme.pattern === "shrine" && (x + y) % 3 === 0) {
    ctx.beginPath();
    ctx.arc(p.x, p.y + 16, 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (theme.pattern === "sanctuary" && (x + y) % 2 === 0) {
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + 10);
    ctx.lineTo(p.x, p.y + 23);
    ctx.moveTo(p.x - 7, p.y + 16);
    ctx.lineTo(p.x + 7, p.y + 16);
    ctx.stroke();
  }
  ctx.restore();
}

function drawZoneTileBorder(p, x, y, zone, theme) {
  const edges = [
    { neighbor: { x, y: y - 1 }, from: [p.x, p.y], to: [p.x + TILE_W / 2, p.y + TILE_H / 2] },
    { neighbor: { x: x + 1, y }, from: [p.x + TILE_W / 2, p.y + TILE_H / 2], to: [p.x, p.y + TILE_H] },
    { neighbor: { x, y: y + 1 }, from: [p.x, p.y + TILE_H], to: [p.x - TILE_W / 2, p.y + TILE_H / 2] },
    { neighbor: { x: x - 1, y }, from: [p.x - TILE_W / 2, p.y + TILE_H / 2], to: [p.x, p.y] },
  ];
  ctx.save();
  ctx.strokeStyle = theme.stroke;
  ctx.lineWidth = 2.4;
  ctx.globalAlpha = zone.id === "wilds" ? 0.32 : 0.78;
  for (const edge of edges) {
    const map = currentMap();
    const neighborZone = edge.neighbor.x < 0 || edge.neighbor.y < 0 || edge.neighbor.x >= (map.width || MAP_W) || edge.neighbor.y >= (map.height || MAP_H)
      ? null
      : zoneAt(edge.neighbor);
    if (neighborZone?.id === zone.id) continue;
    ctx.beginPath();
    ctx.moveTo(edge.from[0], edge.from[1]);
    ctx.lineTo(edge.to[0], edge.to[1]);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMapLabels() {
  if (currentMapId() === "rift_depths") {
    drawZoneLabel(10, 6, "Anomaly Core", "Boss arena", zoneThemes.anomaly_core.stroke);
    drawZoneLabel(9, 13, "Depths Entry", "No combat", zoneThemes.depths_entry.stroke);
    return;
  }
  if (currentMapId() === "rift_crossing") {
    drawZoneLabel(8, 5, "Rift Crossing", "Ghost field", zoneThemes.rift_crossing.stroke);
    drawZoneLabel(13.5, 9, "Ash Field", "Undead field", zoneThemes.ash_field.stroke);
    drawZoneLabel(8, 10, "Rift Camp", "No combat", zoneThemes.rift_camp.stroke);
    return;
  }
  drawZoneLabel(3, 4, "Human Ruins", "Human Front", zoneThemes.human_ruins.stroke);
  drawZoneLabel(14, 5, "Abyss Front", "Demon Front", zoneThemes.abyss_front.stroke);
  drawZoneLabel(14, 15, state.pvp ? "PvP Shrine Active" : "PvP Shrine", "Faction PvP", zoneThemes.pvp_shrine.stroke);
  drawZoneLabel(8, 10, "Sanctuary", "No combat", zoneThemes.spawn_sanctuary.stroke);
}

function drawZoneLabel(x, y, text, subtitle, color) {
  const p = isoToScreen(x, y);
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "700 14px Inter, sans-serif";
  const width = Math.max(ctx.measureText(text).width + 22, ctx.measureText(subtitle).width + 18);
  ctx.fillStyle = "rgb(17 19 21 / 0.72)";
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(p.x - width / 2, p.y - 42, width, 34, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(text, p.x, p.y - 25);
  ctx.fillStyle = "#c8d0d6";
  ctx.font = "700 10px Inter, sans-serif";
  ctx.fillText(subtitle, p.x, p.y - 12);
  ctx.restore();
}

function drawSpawnMarkers() {
  const camps = new Map();
  for (const monster of visibleMonsters()) {
    const key = `${monster.zone || monster.name}-${monster.faction}`;
    const camp = camps.get(key) || {
      color: monster.color,
      count: 0,
      label: monster.zone || monster.name,
      x: 0,
      y: 0,
    };
    camp.count += 1;
    camp.x += monster.spawnX || monster.x;
    camp.y += monster.spawnY || monster.y;
    camps.set(key, camp);
  }

  for (const camp of camps.values()) {
    drawCampMarker(camp.x / camp.count, camp.y / camp.count, camp.label, camp.color);
  }
}

function drawCampMarker(x, y, text, color) {
  const p = isoToScreen(x, y);
  ctx.save();
  ctx.globalAlpha = 0.88;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 10, 36, 16, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgb(17 19 21 / 0.72)";
  ctx.strokeStyle = "#111315";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(p.x - 44, p.y - 24, 88, 18, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = "700 10px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${text} Camp`, p.x, p.y - 11);
  ctx.restore();
}

function drawWarps() {
  for (const warp of currentWarps()) {
    const p = isoToScreen(warp.x, warp.y);
    const nearby = dist(player, warp) <= 1.2;
    ctx.save();
    ctx.strokeStyle = nearby ? "#fff1a8" : "#9fd3ff";
    ctx.fillStyle = nearby ? "rgb(255 241 168 / 0.18)" : "rgb(159 211 255 / 0.14)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 10, 30, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p.x, p.y - 2, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = nearby ? "#fff1a8" : "#9fd3ff";
    ctx.font = "700 11px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(warp.name, p.x, p.y - 28);
    ctx.font = "700 10px Inter, sans-serif";
    ctx.fillText(`to ${warpDestinationName(warp)}`, p.x, p.y - 15);
    if (nearby) drawInteractionPrompt(p.x, p.y - 52, `E to ${warpDestinationName(warp)}`);
    ctx.restore();
  }
}

function drawQuestGivers() {
  for (const giver of currentQuestGivers()) {
    const p = isoToScreen(giver.x, giver.y);
    const nearby = dist(player, giver) <= 1.8;
    const targeted = state.pendingQuestGiverId === giver.id;
    ctx.save();
    ctx.fillStyle = nearby ? "#f4d35e" : "#c39452";
    ctx.strokeStyle = "#111315";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(p.x - 10, p.y - 20, 20, 20, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = nearby ? "#fff1a8" : "#d7dde2";
    ctx.font = "700 12px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(giver.name, p.x, p.y - 28);
    if (nearby || targeted) {
      drawInteractionPrompt(p.x, p.y - 52, nearby ? "E Talk" : "Moving to NPC");
    }
    ctx.restore();
  }
}

function drawInteractionPrompt(x, y, text) {
  ctx.save();
  ctx.font = "700 11px Inter, sans-serif";
  ctx.textAlign = "center";
  const width = ctx.measureText(text).width + 18;
  ctx.fillStyle = "rgb(17 19 21 / 0.84)";
  ctx.strokeStyle = "#3b4248";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x - width / 2, y - 11, width, 20, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff1a8";
  ctx.fillText(text, x, y + 4);
  ctx.restore();
}

function drawUnit(unit) {
  if (unit.dead) return;
  const p = isoToScreen(drawX(unit), drawY(unit));
  const name = unit.downed ? `${unit.name} DOWN` : unit.remote ? `${unit.name} (${unit.job})` : unit.name;
  const isBoss = unit.boss || unit.name === "Ragnarok Herald";
  const bodyRadius = isBoss ? 24 : unit.remote ? 13 : 16;
  const nameY = isBoss ? p.y - 48 : p.y - 40;
  ctx.save();
  ctx.globalAlpha = unit.downed ? 0.48 : 1;
  ctx.fillStyle = unit === state.selected ? "#ffffff" : unit.color;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 13, 22, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgb(0 0 0 / 0.28)";
  ctx.fill();
  ctx.fillStyle = unit.remote ? "#f0f4f8" : unit.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 5, bodyRadius, 0, Math.PI * 2);
  ctx.fill();
  if (unit.hitFlash > 0) {
    ctx.fillStyle = `rgb(255 241 168 / ${Math.min(0.65, unit.hitFlash * 3.6)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 5, bodyRadius + 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = unit.faction === "Human" ? "#8fc7ff" : unit.faction === "Demon" ? "#df5b61" : "#e0b84f";
  ctx.lineWidth = 3;
  ctx.stroke();
  drawBar(p.x - 24, p.y - 32, 48, 5, unit.hp / unit.maxHp, unit.remote ? "#8fc7ff" : "#df5b61");
  if (unit.castEndsAt && unit.castLabel) {
    const remaining = Math.max(0, (unit.castEndsAt - (isOnline() ? Date.now() : state.time)) / (isOnline() ? 1200 : 1.2));
    const progress = 1 - Math.min(1, remaining);
    ctx.fillStyle = "rgb(17 19 21 / 0.82)";
    ctx.fillRect(p.x - 34, p.y - 44, 68, 6);
    ctx.fillStyle = "#c69cff";
    ctx.fillRect(p.x - 34, p.y - 44, 68 * progress, 6);
    ctx.fillStyle = "#f0e7ff";
    ctx.font = "700 10px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(unit.castLabel, p.x, p.y - 49);
  }
  ctx.fillStyle = "rgb(17 19 21 / 0.72)";
  ctx.fillRect(p.x - Math.min(70, name.length * 3.4), nameY - 12, Math.min(140, name.length * 6.8), 15);
  ctx.fillStyle = "#edf0f2";
  ctx.font = "12px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(name, p.x, nameY);
  ctx.restore();
}

function drawStructure(structure) {
  const p = isoToScreen(drawX(structure), drawY(structure));
  ctx.fillStyle = structure.type === "Turret" ? "#a7b0b8" : "#69737d";
  ctx.fillRect(p.x - 18, p.y - 18, 36, structure.type === "Turret" ? 28 : 18);
  ctx.fillStyle = "#2a3136";
  ctx.fillRect(p.x - 10, p.y - 32, 20, 16);
  drawBar(p.x - 22, p.y - 40, 44, 5, structure.hp / structure.maxHp, "#8fc7ff");
}

function drawLootBag(bag) {
  const p = isoToScreen(drawX(bag), drawY(bag));
  ctx.fillStyle = "#c39452";
  ctx.beginPath();
  ctx.roundRect(p.x - 11, p.y - 11, 22, 20, 5);
  ctx.fill();
  if (dist(player, bag) < 0.9) {
    drawInteractionPrompt(p.x, p.y - 24, "G Loot");
  }
}

function drawFloatText(item) {
  const p = isoToScreen(drawX(item), drawY(item));
  ctx.globalAlpha = Math.max(0, item.life);
  ctx.fillStyle = item.color;
  ctx.font = "700 15px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(item.text, p.x, p.y - 54 - (1 - item.life) * 24);
  ctx.globalAlpha = 1;
}

function drawCombatEffect(effect) {
  const alpha = Math.max(0, effect.life / effect.maxLife);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = effect.color;
  ctx.fillStyle = effect.color;
  if (effect.type === "telegraph") {
    const p = isoToScreen(effect.x, effect.y);
    const radius = (effect.radius || 3) * (TILE_W / 2);
    const pulse = 1 + (1 - alpha) * 0.08;
    ctx.globalAlpha = 0.2 + alpha * 0.18;
    ctx.fillStyle = effect.color;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 8, radius * pulse, radius * 0.48 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = effect.color;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 8, radius * pulse, radius * 0.48 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#f0e7ff";
    ctx.font = "700 12px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(effect.label || "AoE", p.x, p.y - 34);
    ctx.restore();
    return;
  }
  if (effect.type === "strike") {
    const from = isoToScreen(effect.x, effect.y);
    const to = isoToScreen(effect.tx, effect.ty);
    const fx = from.x;
    const fy = from.y - 12;
    const tx = to.x;
    const ty = to.y - 12;
    ctx.lineWidth = effect.visual === "arrow" ? 2 : effect.visual === "turret" ? 4 : 3;
    if (effect.visual === "magic") {
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = "#9fd3ff";
    }
    if (effect.visual === "turret") ctx.strokeStyle = "#f4d35e";
    if (effect.visual === "claw") ctx.strokeStyle = "#df5b61";
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);
    if (effect.visual === "arrow") drawArrowHead(fx, fy, tx, ty, alpha);
  }
  if (effect.type === "impact") {
    const p = isoToScreen(effect.x, effect.y);
    const radius = 10 + (1 - alpha) * 18;
    ctx.lineWidth = 2;
    if (effect.visual === "slash") {
      ctx.strokeStyle = "#fff1a8";
      ctx.beginPath();
      ctx.arc(p.x, p.y - 6, radius, -0.85, 0.95);
      ctx.stroke();
    } else if (effect.visual === "magic") {
      ctx.strokeStyle = "#9fd3ff";
      ctx.beginPath();
      ctx.arc(p.x, p.y - 6, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y - 6, Math.max(3, radius * 0.45), 0, Math.PI * 2);
      ctx.stroke();
    } else if (effect.visual === "holy") {
      ctx.strokeStyle = "#8ff0a4";
      ctx.beginPath();
      ctx.arc(p.x, p.y - 6, radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (effect.visual === "claw") {
      ctx.strokeStyle = "#df5b61";
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(p.x - 10 + i * 7, p.y - 20);
        ctx.lineTo(p.x + 4 + i * 7, p.y + 10);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y - 6, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawArrowHead(fx, fy, tx, ty, alpha) {
  const angle = Math.atan2(ty - fy, tx - fx);
  const size = 8;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#fff1a8";
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx - Math.cos(angle - 0.45) * size, ty - Math.sin(angle - 0.45) * size);
  ctx.lineTo(tx - Math.cos(angle + 0.45) * size, ty - Math.sin(angle + 0.45) * size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBar(x, y, w, h, ratio, color) {
  ctx.fillStyle = "#20262b";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), h);
}

function renderUi() {
  const partyUnits = partyRosterUnits();
  partyEl.innerHTML = partyUnits.map((u) => `
    <div class="party-row ${sameMap(player, u) ? "" : "off-map"}">
      <span>${u.name} Lv.${u.level || 1}<small>${mapNameForId(u.mapId || currentMapId())}</small></span>
      <div>
        <div class="bar"><span class="hp" style="width:${(u.hp / u.maxHp) * 100}%"></span></div>
        <div class="bar"><span class="mp" style="width:${((u.mp || 0) / (u.maxMp || 1)) * 100}%"></span></div>
        ${u === player ? `<div class="bar"><span class="xp" style="width:${((state.exp || 0) / (state.expToNext || 1)) * 100}%"></span></div>` : ""}
      </div>
    </div>
  `).join("") || "<p>No party members.</p>";

  const t = state.selected;
  targetEl.innerHTML = t ? `
    <div class="target-row"><span>Target</span><b>${t.name}</b></div>
    <div class="target-row"><span>Faction</span><span>${t.faction}</span></div>
    <div class="target-row"><span>Element</span><span>${targetElement(t)}</span></div>
    <div class="target-row"><span>DEF</span><span>${Math.floor(t.def || 0)}</span></div>
    <div class="target-row"><span>Matchup</span><span class="${elementMatchupClass(t)}">${elementMatchupText(t)}</span></div>
    <div class="bar"><span class="hp" style="width:${(t.hp / t.maxHp) * 100}%"></span></div>
  ` : "<p>Select a monster or ally.</p>";

  hotbarEl.innerHTML = `
    <div class="skill-row"><span>Role</span><span>${classes[player.job].role}</span></div>
    <div class="skill-row"><span>1 Attack</span><span>${formatCooldown(getAttackCooldown(player))}</span></div>
    <div class="skill-row"><span>2 Skill</span><span>${formatCooldown(getSkillCooldown(player), classes[player.job].skill)}</span></div>
    <div class="skill-row"><span>Q Skill</span><span>${formatAdvancedSkill(player)}</span></div>
    <div class="skill-row"><span>Cost</span><span>${skillCost(player.job)} MP</span></div>
    <div class="skill-row"><span>Effect</span><span>${classes[player.job].skillHelp}</span></div>
    <div class="skill-row"><span>Q Effect</span><span>${classes[player.job].skill2?.help || "None"}</span></div>
    <div class="skill-row"><span>E Warp</span><span>${nearbyWarp() ? `<button type="button" data-warp-nearby>To ${warpDestinationName(nearbyWarp())}</button>` : "No nearby gate"}</span></div>
    <div class="skill-row"><span>Z Potion</span><span>${state.potions} left</span></div>
    <div class="skill-row"><span>G Loot</span><span>${nearbyLootBag() ? `<button type="button" data-loot-nearby>Pick up</button>` : "No nearby loot"}</span></div>
    <div class="skill-row"><span>3 Revive</span><span>Nearby ally</span></div>
    <div class="skill-row"><span>R Respawn</span><span>${player.downed ? "Penalty" : "Only when down"}</span></div>
    <div class="skill-row"><span>4/5 Build</span><span>${state.buildMode || "Wall / Turret"}</span></div>
  `;

  statusEl.innerHTML = `
    <h2>Status</h2>
    <p>Network: <b>${state.networkStatus}</b> | Online: ${state.remotePlayers.size + (state.networkId ? 1 : 0)}</p>
    <p>Life: <b>${player.downed ? "Downed" : "Alive"}</b>${player.downed && player.reviveUntil ? ` | Auto respawn in ${Math.max(0, Math.ceil((player.reviveUntil - Date.now()) / 1000))}s` : ""}</p>
    <p>Map: <b>${currentMap().name}</b></p>
    <p>Zone: <b>${state.currentZone?.name || zoneAt(player).name}</b> ${zoneStatusText(state.currentZone || zoneAt(player))}</p>
    <p>Faction: <b>${player.faction}</b> ${state.pvp ? "(PvP on)" : ""}</p>
    <p>Party: <b>${state.partyCode || "None"}</b></p>
    <p>Class: ${player.job} Lv.${player.level}</p>
    <p>EXP: ${state.exp} / ${state.expToNext}</p>
    <p>${formatStats(state.effectiveStats || classRuntimeStats(player.job))}</p>
    <p>Gold: ${state.gold} | Potions: ${state.potions}</p>
    <p>Oathbreaker Sigil: ${state.factionItem}</p>
    <p>Structures: ${state.structures.length} | Loot bags: ${state.lootBags.length}</p>
    ${renderMinimap()}
  `;

  const questHtml = `
    <h2>Quests</h2>
    ${trackedQuest() ? `
      <div class="quest-tracker">
        <span>Tracking</span>
        <b>${trackedQuest().name}</b>
        ${trackedObjective() ? `<p>${trackedObjective().label}: ${trackedObjective().count}/${trackedObjective().required}</p>` : "<p>Ready to claim.</p>"}
        ${trackedQuestMapHint()}
      </div>
    ` : ""}
    ${state.nearbyQuestGiverId ? `
      <button type="button" data-quest-talk="${state.nearbyQuestGiverId}">Talk / E</button>
    ` : ""}
    ${availableNearbyQuests().length ? `
      <div class="quest-list">
        ${availableNearbyQuests().map(({ giver, id, quest }) => `
          <div class="quest-item available">
            <div class="quest-head">
              <b>${quest.name}</b>
              <span>${giver.name}</span>
            </div>
            <p>${quest.description}</p>
            <p class="muted">Reward: ${formatQuestReward(quest.rewards)}</p>
            <button type="button" data-quest-accept="${id}">Accept</button>
          </div>
        `).join("")}
      </div>
    ` : ""}
    <div class="quest-list">
      ${state.quests.map((quest) => `
        <div class="quest-item ${quest.claimed ? "claimed" : ""}">
          <div class="quest-head">
            <b>${quest.name}</b>
            <span>${quest.claimed ? "Claimed" : quest.complete ? "Complete" : "Active"}</span>
          </div>
          <p>${quest.description}</p>
          ${quest.objectives.map((objective) => `
            <div class="quest-objective">
              <span>${objective.label}</span>
              <span>${objective.count}/${objective.required}</span>
            </div>
          `).join("")}
          <p class="muted">Reward: ${formatQuestReward(quest.rewards)}</p>
          ${!quest.claimed ? `<button type="button" data-quest-track="${quest.id}">${state.trackedQuestId === quest.id ? "Tracking" : "Track"}</button>` : ""}
          ${quest.complete && !quest.claimed ? `<button type="button" data-quest-claim="${quest.id}">Claim</button>` : ""}
        </div>
      `).join("") || "<p>No active quests. Move near a quest board.</p>"}
    </div>
  `;
  if (state.questRenderCache !== questHtml) {
    state.questRenderCache = questHtml;
    questEl.innerHTML = questHtml;
  }
  refreshOpenQuestDialog();

  partyInfoEl.innerHTML = state.partyCode
    ? `Code: <b>${state.partyCode}</b> | Members: ${partyMemberNames().join(", ")}`
    : "No party. Create one or join with a code.";

  const filteredInventory = filteredInventoryItems();
  const inventoryHtml = `
    <div class="inventory-windows">
      <section class="character-window">
        <header class="window-title">
          <span>Character</span>
          <b>${player.name}</b>
        </header>
        <div class="character-paper">
          <div class="paper-slots left">
            ${equipmentSlotHtml("weapon")}
            ${emptyVisualSlot("Head")}
            ${emptyVisualSlot("Accessory")}
          </div>
          <div class="paper-avatar">
            <div class="avatar-crest ${player.faction.toLowerCase()}">${player.job.slice(0, 1)}</div>
            <b>${player.job}</b>
            <span>${player.faction} Lv.${player.level}</span>
            <small>${formatStats(state.effectiveStats || classRuntimeStats(player.job))}</small>
          </div>
          <div class="paper-slots right">
            ${equipmentSlotHtml("armor")}
            ${emptyVisualSlot("Garment")}
            ${emptyVisualSlot("Shoes")}
          </div>
        </div>
        <div class="quick-consumable">
          <span><b>Potions</b> ${state.potions}</span>
          <button type="button" data-use-potion ${state.potions > 0 && !player.downed && player.hp < player.maxHp ? "" : "disabled"}>Use</button>
        </div>
      </section>

      <section class="backpack-window">
        <header class="window-title">
          <span>Backpack</span>
          <b>${state.inventory.reduce((sum, item) => sum + item.count, 0)} items</b>
        </header>
        <div class="inventory-tabs">
          ${inventoryFilters.map((filter) => `
            <button type="button" class="${state.inventoryFilter === filter.id ? "active" : ""}" data-inventory-filter="${filter.id}">
              <span>${filter.label}</span>
              <b>${inventoryFilterCount(filter.id)}</b>
            </button>
          `).join("")}
        </div>
        <div class="backpack-grid">
          ${filteredInventory.length ? filteredInventory.map((item) => inventoryTileHtml(item)).join("") : `<p>No ${inventoryFilterLabel(state.inventoryFilter).toLowerCase()} in backpack.</p>`}
        </div>
        <div class="upgrade-bench">
          <h3>Upgrade Craft</h3>
          <div class="craft-grid">
            ${Object.entries(recipes).map(([id, recipe]) => {
              const ready = canCraft(recipe);
              return `
                <button type="button" data-craft="${id}" ${ready ? "" : "disabled"}>
                  <span>${recipe.name}</span>
                  <small>${formatRecipeSummary(recipe)}</small>
                  <small>${formatIngredients(recipe)}</small>
                </button>
              `;
            }).join("")}
          </div>
        </div>
      </section>
    </div>
  `;
  if (state.inventoryRenderCache !== inventoryHtml) {
    state.inventoryRenderCache = inventoryHtml;
    inventoryEl.innerHTML = inventoryHtml;
  }

  shopGrid.innerHTML = shopItems.map((item) => {
    const allowed = shopItemAllowedForFaction(item, player.faction);
    return `
      <button type="button" data-shop-buy="${item.id}" ${allowed ? "" : "disabled"}>
        <span>${item.name} - ${item.cost}g</span>
        <small>${allowed ? item.description : `Only: ${item.factions.join(" / ")}`}</small>
      </button>
    `;
  }).join("");

  logEl.innerHTML = state.logs.map((entry) => `<div>${entry}</div>`).join("");
}

function connectNetwork(initialMessage) {
  if (!("WebSocket" in window)) {
    state.networkStatus = "no websocket";
    return;
  }

  if (isOnline()) {
    sendAction(initialMessage);
    if (initialMessage?.type === "join") sendNetworkState();
    return;
  }

  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const socket = new WebSocket(`${protocol}//${location.host}/ws`);
  state.socket = socket;
  state.networkStatus = "connecting";

  socket.addEventListener("open", () => {
    state.networkStatus = "online";
    sendAction(initialMessage);
    if (initialMessage?.type === "join") sendNetworkState();
    log("Connected to multiplayer room.");
  });

  socket.addEventListener("message", (event) => {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch {
      return;
    }

    if (message.type === "welcome") {
      state.networkId = message.id;
    }

    if (message.type === "error") {
      state.networkStatus = "error";
      setAuthStatus(message.message || "Server error");
      log(message.message || "Server error");
      return;
    }

    if (message.type === "registered") {
      const credentials = state.authCredentials;
      loginUsernameInput.value = credentials?.username || registerUsernameInput.value.trim();
      loginPasswordInput.value = credentials?.password || registerPasswordInput.value;
      setAuthStatus("Account created. Loading characters...");
      sendAction({ type: "listCharacters", username: loginUsernameInput.value.trim(), password: loginPasswordInput.value });
      return;
    }

    if (message.type === "characterList") {
      renderCharacterList(message.characters || []);
      return;
    }

    if (message.type === "snapshot") {
      if (message.world) {
        const selectedId = state.selected?.id;
        monsters = reconcileEntities(monsters, message.world.monsters || monsters);
        state.structures = message.world.structures || [];
        state.lootBags = message.world.lootBags || [];
        state.zones = message.world.zones || state.zones;
        state.maps = message.world.maps || state.maps;
        state.warps = message.world.warps || state.warps;
        state.questGivers = message.world.questGivers || state.questGivers;
        state.pvpZone = message.world.pvpZone || state.pvpZone;
        state.selected = [...visibleMonsters(), ...units, ...visibleRemotePlayers()].find((item) => item.id === selectedId && sameMap(player, item)) || null;
        if (player.target?.id) player.target = [...visibleMonsters(), ...visibleRemotePlayers()].find((item) => item.id === player.target.id && sameMap(player, item)) || null;
      }

      const previousRemotePlayers = state.remotePlayers;
      state.remotePlayers = new Map();
      for (const remote of message.players || []) {
        if (remote.id === state.networkId) {
          player.hp = remote.hp;
          player.maxHp = remote.maxHp;
          player.mp = remote.mp;
          player.maxMp = remote.maxMp;
          player.attackReadyAt = remote.attackReadyAt || 0;
          player.skillReadyAt = remote.skillReadyAt || 0;
          player.skill2ReadyAt = remote.skill2ReadyAt || 0;
          player.level = remote.level || 1;
          player.exp = remote.exp || 0;
          player.expToNext = remote.expToNext || 1;
          state.exp = player.exp;
          state.expToNext = player.expToNext;
          state.equipment = remote.equipmentList || [];
          state.effectiveStats = remote.effectiveStats || null;
          state.inventory = remote.inventoryList || [];
          state.quests = remote.questList || questListFallback();
          reconcileTrackedQuest();
          state.partyId = remote.partyId || null;
          state.partyCode = remote.partyCode || null;
          player.name = remote.name;
          player.faction = remote.faction;
          player.job = remote.job;
          const previousMapId = player.mapId || state.mapId;
          player.mapId = remote.mapId || "midgard_front";
          state.mapId = player.mapId;
          player.partyId = remote.partyId || null;
          player.partyCode = remote.partyCode || null;
          saveCharacterDraft({ name: player.name, faction: player.faction, job: player.job });
          Object.assign(player, combatRuntimeStats(state.effectiveStats || classRuntimeStats(remote.job, player.level)));
          player.downed = Boolean(remote.downed);
          player.reviveUntil = remote.reviveUntil || 0;
          state.gold = Math.floor(remote.gold || 0);
          state.potions = Math.max(0, Math.floor(remote.potions || 0));
          state.factionItem = Math.max(0, Math.floor(remote.factionItem || 0));
          if (player.downed || previousMapId !== player.mapId) {
            player.x = remote.x;
            player.y = remote.y;
            player.tx = remote.x;
            player.ty = remote.y;
            player.renderX = remote.x;
            player.renderY = remote.y;
            if (previousMapId !== player.mapId) addWarpEffect(player.x, player.y);
          }
          continue;
        }
        const previous = previousRemotePlayers.get(remote.id);
        const remoteStats = combatRuntimeStats(remote.effectiveStats || classRuntimeStats(remote.job, remote.level || 1));
        state.remotePlayers.set(remote.id, {
          ...remote,
          remote: true,
          ...remoteStats,
          color: remote.faction === "Human" ? "#8fc7ff" : "#df5b61",
          renderX: previous?.renderX ?? remote.x,
          renderY: previous?.renderY ?? remote.y,
        });
      }

      for (const event of message.events || []) {
        if (event.type === "log") log(event.message);
        if (event.type === "damage") {
          if ((event.mapId || currentMapId()) !== currentMapId()) continue;
          const target = findEntityById(event.targetId);
          const source = Number.isFinite(event.sourceX) && Number.isFinite(event.sourceY) ? { x: event.sourceX, y: event.sourceY } : null;
          const color = damageEventColor(event);
          addCombatImpact(target || event, source, color, event.visual || "impact");
          const text = event.blocked || event.amount <= 0 ? "Immune" : `${event.critical ? "CRIT " : ""}-${event.amount}`;
          floatText(event, text, color);
        }
        if (event.type === "telegraph" && (event.mapId || currentMapId()) === currentMapId()) {
          addTelegraphEffect(event.x, event.y, event.radius, event.label, event.color || "#c69cff", event.duration || 1.2);
        }
        if (event.type === "heal") {
          if ((event.mapId || currentMapId()) !== currentMapId()) continue;
          const target = findEntityById(event.targetId);
          if (target) addCombatImpact(target, null, "#8ff0a4", "holy");
          floatText(event, `+${event.amount}`, "#8ff0a4");
        }
      }
    }
  });

  socket.addEventListener("close", () => {
    state.networkStatus = "offline";
    state.remotePlayers.clear();
  });

  socket.addEventListener("error", () => {
    state.networkStatus = "offline";
  });
}

function classRuntimeStats(job, level = 1) {
  const base = classes[job] || classes.Swordsman;
  const growth = base.growth || {};
  const levelsGained = Math.max(0, level - 1);
  return {
    hp: Math.floor(base.hp + levelsGained * (growth.hp || 0)),
    mp: Math.floor(base.mp + levelsGained * (growth.mp || 0)),
    atk: Math.floor(base.atk + levelsGained * (growth.atk || 0)),
    matk: Math.floor(base.matk + levelsGained * (growth.matk || 0)),
    def: Math.floor(base.def + levelsGained * (growth.def || 0)),
    element: base.element || "Neutral",
    critChance: base.critChance || 0,
    critDamage: base.critDamage || 1.5,
    range: base.range,
    color: base.color,
  };
}

function combatRuntimeStats(stats) {
  return {
    atk: stats.atk,
    matk: stats.matk,
    def: stats.def,
    element: stats.element || "Neutral",
    critChance: stats.critChance || 0,
    critDamage: stats.critDamage || 1.5,
    range: stats.range,
    color: stats.color,
  };
}

function getAttackCooldown(unit) {
  if (isOnline() && unit.attackReadyAt) return Math.max(0, (unit.attackReadyAt - Date.now()) / 1000);
  return Math.max(0, unit.cooldown || 0);
}

function getSkillCooldown(unit) {
  if (isOnline() && unit.skillReadyAt) return Math.max(0, (unit.skillReadyAt - Date.now()) / 1000);
  return Math.max(0, unit.skillCooldown || 0);
}

function getSkill2Cooldown(unit) {
  if (isOnline() && unit.skill2ReadyAt) return Math.max(0, (unit.skill2ReadyAt - Date.now()) / 1000);
  return Math.max(0, unit.skill2Cooldown || 0);
}

function formatCooldown(seconds, readyLabel = "Ready") {
  return seconds <= 0 ? readyLabel : `${seconds.toFixed(1)}s`;
}

function formatAdvancedSkill(unit) {
  const skill = classes[unit.job]?.skill2;
  if (!skill) return "None";
  if ((unit.level || 1) < skill.unlockLevel) return `Lv.${skill.unlockLevel}: ${skill.name}`;
  return formatCooldown(getSkill2Cooldown(unit), `${skill.name} (${skill.cost} MP)`);
}

function formatStats(stats) {
  return `ATK ${Math.floor(stats.atk || 0)} | MATK ${Math.floor(stats.matk || 0)} | DEF ${Math.floor(stats.def || 0)} | CRI ${Math.round((stats.critChance || 0) * 100)}% | ${stats.element || "Neutral"} | Range ${stats.range || 0}`;
}

function zoneStatusText(zone) {
  if (zone?.protected) return `<span class="matchup-advantage">Safe</span>`;
  if (zone?.pvp) return `<span class="matchup-resist">PvP</span>`;
  if (zone?.monsterAggro === false) return `<span class="muted">No aggro</span>`;
  return `<span class="muted">Monster field</span>`;
}

function renderMinimap() {
  const map = currentMap();
  const markers = minimapMarkers(map);
  return `
    <div class="minimap">
      <div class="minimap-head">
        <b>${map.name}</b>
        <span>${Math.round(player.x)}, ${Math.round(player.y)}</span>
      </div>
      <div class="minimap-field">
        ${markers.map((marker) => `
          <span class="map-marker ${marker.kind}" style="left:${marker.left}%; top:${marker.top}%" title="${marker.label}"></span>
        `).join("")}
      </div>
      <div class="minimap-legend">
        <span><i class="player"></i>You</span>
        <span><i class="party"></i>Party</span>
        <span><i class="warp"></i>Warp</span>
        <span><i class="quest"></i>Quest</span>
      </div>
    </div>
  `;
}

function minimapMarkers(map) {
  const markers = [];
  const push = (kind, entity, label) => {
    if (!entity || (entity.mapId || currentMapId()) !== currentMapId()) return;
    markers.push({
      kind,
      label,
      left: Math.max(2, Math.min(98, (entity.x / (map.width || MAP_W)) * 100)),
      top: Math.max(2, Math.min(98, (entity.y / (map.height || MAP_H)) * 100)),
    });
  };
  push("player", player, player.name);
  visibleRemotePlayers().forEach((unit) => push("party", unit, `${unit.name} (${unit.job})`));
  currentWarps().forEach((warp) => push("warp", warp, `${warp.name} to ${warpDestinationName(warp)}`));
  currentQuestGivers().forEach((giver) => push("npc", giver, giver.name));
  minimapQuestTargets().forEach((target) => push("quest", target, target.label));
  return markers;
}

function minimapQuestTargets() {
  const objective = trackedObjective();
  if (!objective) return [];
  if (objective.type === "kill") {
    return visibleMonsters()
      .filter((monster) => !monster.dead && monster.name === objective.target)
      .map((monster) => ({ ...monster, label: objective.label }));
  }
  if (objective.type === "loot") {
    return state.lootBags
      .filter((bag) => (bag.mapId || "midgard_front") === currentMapId() && bag.items?.includes(objective.target))
      .map((bag) => ({ ...bag, label: objective.label }));
  }
  return [];
}

function trackedQuestMapHint() {
  const targetMapId = trackedObjectiveMapId();
  if (!targetMapId || targetMapId === currentMapId()) return "";
  return `<p class="quest-map-hint">Go to ${mapNameForId(targetMapId)}</p>`;
}

function trackedObjectiveMapId() {
  const objective = trackedObjective();
  if (!objective) return null;
  if (objective.type === "kill") {
    return monsters.find((monster) => monster.name === objective.target)?.mapId || null;
  }
  if (objective.type === "loot") {
    return state.lootBags.find((bag) => bag.items?.includes(objective.target))?.mapId || null;
  }
  return null;
}

function formatItemStats(item) {
  const stats = item?.stats || {};
  const parts = Object.entries(stats).map(([key, value]) => (
    typeof value === "number" ? `+${value} ${key.toUpperCase()}` : `${key.toUpperCase()}: ${value}`
  ));
  return parts.length ? `<span class="muted">${parts.join(", ")}</span>` : "";
}

function formatEquipment(item) {
  if (!item) return `<span class="muted">Empty</span>`;
  return `${item.name} ${formatItemStats(item)} ${formatRecommendedJobs(item)}`;
}

function formatRecommendedJobs(item) {
  if (!item?.recommendedJobs?.length) return "";
  const matched = item.recommendedJobs.includes(player.job);
  return `<span class="job-fit ${matched ? "matched" : "off"}">Best: ${item.recommendedJobs.join(" / ")}${matched ? "" : ` | Current: ${player.job}`}</span>`;
}

function formatEquipmentCompare(item) {
  const equipped = state.equipment.find((entry) => entry.slot === item.slot);
  if (!equipped) return `<span class="compare positive">Upgrade: empty slot</span>`;
  const diffs = statDiffs(item.stats || {}, equipped.stats || {});
  if (!diffs.length) return `<span class="compare neutral">Sidegrade vs ${equipped.name}</span>`;
  return `<span class="compare ${diffs.some((diff) => diff.negative) ? "mixed" : "positive"}">vs ${equipped.name}: ${diffs.map((diff) => diff.text).join(", ")}</span>`;
}

function statDiffs(nextStats, currentStats) {
  const keys = ["atk", "matk", "def", "critChance", "element"];
  return keys.flatMap((key) => {
    const next = nextStats[key];
    const current = currentStats[key];
    if (next === current || (next === undefined && current === undefined)) return [];
    if (key === "element") return [{ text: `${current || "Neutral"} -> ${next || "Neutral"}`, negative: false }];
    const diff = (Number(next) || 0) - (Number(current) || 0);
    if (diff === 0) return [];
    const label = key === "critChance" ? "CRI" : key.toUpperCase();
    const value = key === "critChance" ? `${diff > 0 ? "+" : ""}${Math.round(diff * 100)}%` : `${diff > 0 ? "+" : ""}${diff}`;
    return [{ text: `${value} ${label}`, negative: diff < 0 }];
  });
}

function equipmentSlotHtml(slot) {
  const equipped = state.equipment.find((item) => item.slot === slot);
  return `
    <div class="equipment-slot ${equipped ? rarityClass(equipped) : "empty"}" data-equipment-slot="${slot}">
      <div class="slot-icon">${equipped ? itemIconText(equipped) : "+"}</div>
      <div>
        <span class="slot-label">${slot.toUpperCase()}</span>
        <b>${formatEquipment(equipped)}</b>
      </div>
      ${equipped ? `<button type="button" draggable="false" data-unequip="${slot}">Unequip</button>` : `<span class="muted">Drop ${slot} here</span>`}
    </div>
  `;
}

function emptyVisualSlot(label) {
  return `
    <div class="equipment-slot empty locked">
      <div class="slot-icon">+</div>
      <div>
        <span class="slot-label">${label.toUpperCase()}</span>
        <b><span class="muted">Locked</span></b>
      </div>
    </div>
  `;
}

function inventoryTileHtml(item) {
  return `
    <div class="inventory-tile ${rarityClass(item)} ${item.slot ? "equippable" : ""}" tabindex="0" ${item.slot ? `draggable="true" data-inventory-item="${item.id}" data-item-slot="${item.slot}"` : ""}>
      <div class="tile-icon">${itemIconText(item)}</div>
      <b>${item.name}</b>
      <span class="tile-count">x${item.count}</span>
      <small>${item.rarity}${item.slot ? ` ${item.slot}` : ` ${item.type}`}</small>
      <div class="tile-detail">
        ${formatItemStats(item)}
        ${item.slot ? formatRecommendedJobs(item) : ""}
        ${item.slot ? formatEquipmentCompare(item) : ""}
        <span class="sell-value">Sell: ${itemSellValue(item)}g</span>
      </div>
      <div class="tile-actions">
        ${item.slot ? `<button type="button" draggable="false" data-equip="${item.id}">Equip</button>` : ""}
        <button type="button" draggable="false" data-sell="${item.id}">Sell</button>
      </div>
      ${itemTooltipHtml(item)}
    </div>
  `;
}

function filteredInventoryItems() {
  return state.inventory.filter((item) => inventoryItemMatchesFilter(item, state.inventoryFilter));
}

function inventoryItemMatchesFilter(item, filterId) {
  if (filterId === "material") return item.type === "material";
  if (filterId === "equipment") return Boolean(item.slot) || ["equipment", "weapon", "armor"].includes(item.type);
  return item.type !== "material" && !item.slot && !["equipment", "weapon", "armor"].includes(item.type);
}

function inventoryFilterCount(filterId) {
  return state.inventory
    .filter((item) => inventoryItemMatchesFilter(item, filterId))
    .reduce((sum, item) => sum + item.count, 0);
}

function inventoryFilterLabel(filterId) {
  return inventoryFilters.find((filter) => filter.id === filterId)?.label || "Items";
}

function itemTooltipHtml(item) {
  return `
    <div class="item-tooltip" role="tooltip">
      <header>
        <b>${item.name}</b>
        <span>${item.rarity || "Common"}</span>
      </header>
      <p>${item.description || "No description."}</p>
      <dl>
        <div><dt>Type</dt><dd>${item.slot || item.type || "item"}</dd></div>
        <div><dt>Amount</dt><dd>x${item.count}</dd></div>
        <div><dt>Sell</dt><dd>${itemSellValue(item)}g each</dd></div>
        ${item.stats ? `<div><dt>Stats</dt><dd>${formatPlainStats(item.stats)}</dd></div>` : ""}
        ${item.recommendedJobs?.length ? `<div><dt>Best for</dt><dd>${item.recommendedJobs.join(" / ")}</dd></div>` : ""}
      </dl>
      ${item.slot ? `<div class="tooltip-compare">${formatEquipmentCompare(item)}</div>` : ""}
    </div>
  `;
}

function formatPlainStats(stats = {}) {
  const parts = Object.entries(stats).map(([key, value]) => {
    if (typeof value === "number") {
      const label = key === "critChance" ? "CRI" : key.toUpperCase();
      const amount = key === "critChance" ? `${Math.round(value * 100)}%` : value;
      return `+${amount} ${label}`;
    }
    return `${key.toUpperCase()}: ${value}`;
  });
  return parts.join(", ");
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

function itemIconText(item) {
  if (item.type === "weapon") return item.stats?.matk ? "F" : item.stats?.critChance ? "K" : "W";
  if (item.type === "armor") return "A";
  if (item.type === "building") return "B";
  if (item.id?.includes("core")) return "C";
  if (item.id?.includes("potion")) return "P";
  return (item.name || "?").slice(0, 1);
}

function rarityClass(item) {
  return `rarity-${(item?.rarity || "common").toLowerCase()}`;
}

function formatQuestReward(rewards = {}) {
  const parts = [];
  if (rewards.exp) parts.push(`${rewards.exp} EXP`);
  if (rewards.gold) parts.push(`${rewards.gold}g`);
  if (rewards.items?.length) parts.push(rewards.items.map(itemName).join(", "));
  return parts.join(" / ") || "None";
}

function questProgressComplete(progress, quest) {
  if (!progress || !quest) return false;
  if (typeof progress.complete === "boolean") return progress.complete;
  const progressByKey = new Map((progress.objectives || []).map((objective, index) => [
    objective.key || `${objective.type}:${objective.target}:${index}`,
    objective.count || 0,
  ]));
  return (quest.objectives || []).every((objective, index) => {
    const key = objective.key || `${objective.type}:${objective.target}:${index}`;
    return (progressByKey.get(key) || 0) >= objective.required;
  });
}

function availableNearbyQuests() {
  const activeIds = new Set(state.quests.map((quest) => quest.id));
  return currentQuestGivers().flatMap((giver) => (
    dist(player, giver) <= 1.8
      ? giver.quests
        .filter((id) => quests[id] && !activeIds.has(id) && questAllowedForFaction(quests[id], player.faction) && questPrerequisitesMet(quests[id]))
        .map((id) => ({ giver, id, quest: quests[id] }))
      : []
  ));
}

function questAllowedForFaction(quest, faction) {
  return !quest?.factions?.length || quest.factions.includes(faction);
}

function formatQuestFactions(quest) {
  return quest.factions?.length ? quest.factions.join(" / ") : "All";
}

function shopItemAllowedForFaction(item, faction) {
  return !item.factions?.length || item.factions.includes(faction);
}

function questPrerequisitesMet(quest) {
  return (quest?.requires || []).every((questId) => state.quests.find((item) => item.id === questId)?.claimed);
}

function formatQuestRequirements(quest) {
  return (quest.requires || []).map((questId) => quests[questId]?.name || questId).join(", ");
}

function questListFallback() {
  return [];
}

function inventoryCount(itemId) {
  return state.inventory.find((item) => item.id === itemId)?.count || 0;
}

function canCraft(recipe) {
  return Object.entries(recipe.ingredients || {}).every(([itemId, required]) => inventoryCount(itemId) >= required);
}

function formatIngredients(recipe) {
  return Object.entries(recipe.ingredients || {})
    .map(([itemId, required]) => `${itemName(itemId)} ${inventoryCount(itemId)}/${required}`)
    .join(", ");
}

function formatRecipeSummary(recipe) {
  const item = window.GameData.items[recipe.output];
  if (!item) return recipe.output;
  const stats = formatItemStats(item).replace(/<[^>]+>/g, "");
  const fit = item.recommendedJobs?.length ? ` | Best: ${item.recommendedJobs.join(" / ")}` : "";
  return `${item.rarity || "Common"} ${item.slot || item.type}${stats ? ` | ${stats}` : ""}${fit}`;
}

function itemName(itemId) {
  return window.GameData.items[itemId]?.name || itemId;
}

function visiblePartyUnits() {
  const onlineUnits = [player, ...visibleRemotePlayers()];
  if (isOnline() && state.partyId) return onlineUnits.filter((unit) => unit.partyId === state.partyId);
  return isOnline() ? onlineUnits : units.filter((unit) => sameMap(player, unit));
}

function partyRosterUnits() {
  if (!isOnline()) return units;
  const onlineUnits = [player, ...state.remotePlayers.values()];
  if (state.partyId) return onlineUnits.filter((unit) => unit.partyId === state.partyId);
  return onlineUnits;
}

function partyMemberNames() {
  return partyRosterUnits().map((unit) => `${unit.name} (${mapNameForId(unit.mapId || currentMapId())})`);
}

function canDamageOnlineTarget(target) {
  if (!sameMap(player, target)) return false;
  if (zoneAt(player).protected || zoneAt(target).protected) return false;
  const monster = monsters.find((item) => item.id === target.id && !item.dead);
  if (monster) return isHostileFaction(player.faction, monster.faction);
  return Boolean(target.remote && isEnemyPlayer(target) && isPvpZone(player) && isPvpZone(target));
}

function canDamageLocalTarget(attacker, target) {
  if (!sameMap(attacker, target)) return false;
  if (zoneAt(attacker).protected || zoneAt(target).protected) return false;
  if (!target.faction) return true;
  return isHostileFaction(attacker.faction, target.faction);
}

function isEnemyPlayer(target) {
  return target.faction !== player.faction && !sameOnlineParty(target);
}

function isHostileFaction(attackerFaction, targetFaction) {
  return attackerFaction === "Neutral" || targetFaction === "Neutral" || attackerFaction !== targetFaction;
}

function sameOnlineParty(target) {
  return Boolean(state.partyId && target.partyId === state.partyId);
}

function isPvpZone(entity) {
  return Boolean(zoneAt(entity).pvp);
}

function zoneAt(entity) {
  return (state.zones || zones).find((zone) => (
    (zone.mapId || "midgard_front") === (entity.mapId || currentMapId()) &&
    entity.x >= zone.bounds.xMin &&
    entity.x <= zone.bounds.xMax &&
    entity.y >= zone.bounds.yMin &&
    entity.y <= zone.bounds.yMax
  )) || { id: "wilds", mapId: entity.mapId || currentMapId(), name: "Contested Wilds", pvp: false, monsterAggro: true, protected: false };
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

function isOnline() {
  return state.socket && state.socket.readyState === WebSocket.OPEN;
}

function sendAction(payload) {
  if (!isOnline() || !payload) return;
  state.socket.send(JSON.stringify(payload));
}

function sendNetworkState() {
  if (!state.socket || state.socket.readyState !== WebSocket.OPEN) return;
  state.socket.send(JSON.stringify({
    type: "state",
    x: player.x,
    y: player.y,
  }));
}

function loop(now) {
  const dt = Math.min(0.05, (now - state.last) / 1000);
  state.last = now;
  update(dt);
}

log("Prototype loaded. Click to move, select a monster, press 1/2 to fight.");
const draft = loadCharacterDraft();
if (draft) {
  accessCodeInput.value = draft.accessCode || localStorage.getItem(ACCESS_CODE_KEY) || accessCodeInput.value;
  loginUsernameInput.value = draft.username || localStorage.getItem(USERNAME_KEY) || loginUsernameInput.value;
  registerUsernameInput.value = loginUsernameInput.value;
  characterName.value = draft.name || characterName.value;
  characterGender.value = draft.gender === "Male" ? "Male" : "Female";
  characterFaction.value = draft.faction === "Demon" ? "Demon" : "Human";
  if (classes[draft.job]) characterJob.value = draft.job;
} else {
  loginUsernameInput.value = localStorage.getItem(USERNAME_KEY) || loginUsernameInput.value;
  registerUsernameInput.value = loginUsernameInput.value;
  accessCodeInput.value = localStorage.getItem(ACCESS_CODE_KEY) || accessCodeInput.value;
}
showAuthScreen("login");
renderClassPreview();
requestAnimationFrame(loop);
