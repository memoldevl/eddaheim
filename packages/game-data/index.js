const classes = {
  Swordsman: {
    hp: 220,
    mp: 60,
    atk: 18,
    matk: 0,
    def: 8,
    element: "Neutral",
    critChance: 0.08,
    critDamage: 1.5,
    range: 1.2,
    color: "#8fc7ff",
    skill: "Shield Break",
    role: "Tank / melee DPS",
    skillHelp: "Fast melee breaker with high DEF pierce and self-heal.",
    skill2: {
      name: "Provoke Cleave",
      unlockLevel: 3,
      cost: 22,
      cooldown: 6200,
      help: "Melee area strike that forces monsters to retaliate.",
    },
    growth: { hp: 24, mp: 5, atk: 2, matk: 0, def: 1 },
  },
  Archer: {
    hp: 145,
    mp: 80,
    atk: 16,
    matk: 0,
    def: 4,
    element: "Wind",
    critChance: 0.18,
    critDamage: 1.65,
    range: 5.5,
    color: "#78d17b",
    skill: "Piercing Shot",
    role: "Ranged DPS",
    skillHelp: "Long-range single-target shot with high crit pressure.",
    skill2: {
      name: "Arrow Rain",
      unlockLevel: 3,
      cost: 28,
      cooldown: 6800,
      help: "Ranged area shot around the target.",
    },
    growth: { hp: 14, mp: 7, atk: 2, matk: 0, def: 1 },
  },
  Mage: {
    hp: 115,
    mp: 150,
    atk: 7,
    matk: 25,
    def: 2,
    element: "Fire",
    critChance: 0.06,
    critDamage: 1.45,
    range: 4.6,
    color: "#b38cff",
    skill: "Rune Flare",
    role: "Magic AoE DPS",
    skillHelp: "Slower Fire spell that burns groups around the target.",
    skill2: {
      name: "Meteor Brand",
      unlockLevel: 3,
      cost: 42,
      cooldown: 7600,
      help: "Large magic blast around the target.",
    },
    growth: { hp: 10, mp: 12, atk: 1, matk: 3, def: 1 },
  },
  Acolyte: {
    hp: 135,
    mp: 140,
    atk: 8,
    matk: 14,
    def: 4,
    element: "Holy",
    critChance: 0.1,
    critDamage: 1.45,
    range: 3.8,
    color: "#ffd166",
    skill: "Sanctuary",
    role: "Healer / support",
    skillHelp: "Priority heal, or Holy smite plus support heal when targeting enemies.",
    skill2: {
      name: "Radiance",
      unlockLevel: 3,
      cost: 38,
      cooldown: 7200,
      help: "Area heal for allies and Holy pulse around the caster.",
    },
    growth: { hp: 12, mp: 11, atk: 1, matk: 2, def: 1 },
  },
};

const monsters = [
  { name: "Abyss Imp", mapId: "midgard_front", faction: "Demon", element: "Shadow", zone: "Abyss Front", x: 13, y: 8, hp: 92, atk: 10, def: 2, critChance: 0.05, color: "#d95f70", aggroRadius: 5.5, leashRadius: 7, aggroMode: "aggressive" },
  { name: "Blood Wolf", mapId: "midgard_front", faction: "Demon", element: "Shadow", zone: "Abyss Front", x: 14, y: 11, hp: 120, atk: 14, def: 3, critChance: 0.08, color: "#bb4b57", aggroRadius: 5.8, leashRadius: 7, aggroMode: "aggressive" },
  { name: "Rune Golem", mapId: "midgard_front", faction: "Human", element: "Earth", zone: "Human Ruins", x: 6, y: 6, hp: 170, atk: 16, def: 8, critChance: 0.03, color: "#69a8d8", aggroRadius: 5.2, leashRadius: 6.5, aggroMode: "retaliate" },
  { name: "Fallen Soldier", mapId: "midgard_front", faction: "Human", element: "Neutral", zone: "Human Ruins", x: 5, y: 10, hp: 110, atk: 12, def: 4, critChance: 0.06, color: "#8db2c9", aggroRadius: 5.4, leashRadius: 6.5, aggroMode: "retaliate" },
  { name: "Ragnarok Herald", mapId: "midgard_front", faction: "Neutral", element: "Holy", zone: "PvP Shrine", x: 15, y: 15, hp: 360, atk: 24, def: 10, critChance: 0.1, color: "#e0b84f", aggroRadius: 7, leashRadius: 8, aggroMode: "aggressive" },
  { name: "Rift Wisp", mapId: "rift_crossing", faction: "Neutral", element: "Ghost", zone: "Rift Crossing", x: 10, y: 7, hp: 130, atk: 15, def: 3, critChance: 0.08, color: "#9fd3ff", aggroRadius: 5.4, leashRadius: 7, aggroMode: "aggressive" },
  { name: "Ash Revenant", mapId: "rift_crossing", faction: "Demon", element: "Undead", zone: "Ash Field", x: 13, y: 11, hp: 155, atk: 17, def: 5, critChance: 0.05, color: "#9a7d8f", aggroRadius: 5.6, leashRadius: 7, aggroMode: "retaliate" },
  { name: "Rift Anomaly", mapId: "rift_depths", faction: "Neutral", element: "Ghost", zone: "Anomaly Core", x: 10, y: 8.5, hp: 520, atk: 25, def: 9, critChance: 0.09, color: "#c69cff", aggroRadius: 7, leashRadius: 8.5, aggroMode: "aggressive", boss: true },
];

const maps = [
  { id: "human_starter_village", name: "Asterfall Village", width: 20, height: 20, spawn: { x: 8.5, y: 10.5 } },
  { id: "midgard_front", name: "Midgard Front", width: 20, height: 20, spawn: { x: 9, y: 11 } },
  { id: "rift_crossing", name: "Rift Crossing", width: 20, height: 20, spawn: { x: 9, y: 11 } },
  { id: "rift_depths", name: "Rift Depths", width: 20, height: 20, spawn: { x: 10, y: 14 } },
];

const zones = [
  {
    id: "asterfall_square",
    mapId: "human_starter_village",
    name: "Asterfall Square",
    bounds: { xMin: 2.8, xMax: 17.4, yMin: 3.2, yMax: 16.8 },
    color: "#8ff0a4",
    pvp: false,
    monsterAggro: false,
    protected: true,
  },
  {
    id: "spawn_sanctuary",
    mapId: "midgard_front",
    name: "Spawn Sanctuary",
    bounds: { xMin: 7.5, xMax: 10.5, yMin: 9.5, yMax: 12.5 },
    color: "#8ff0a4",
    pvp: false,
    monsterAggro: false,
    protected: true,
  },
  {
    id: "pvp_shrine",
    mapId: "midgard_front",
    name: "PvP Shrine",
    bounds: { xMin: 12, xMax: 19.6, yMin: 12, yMax: 19.6 },
    color: "#e0b84f",
    pvp: true,
    monsterAggro: true,
    protected: false,
  },
  {
    id: "human_ruins",
    mapId: "midgard_front",
    name: "Human Ruins",
    bounds: { xMin: 3, xMax: 9, yMin: 3, yMax: 11 },
    color: "#8fc7ff",
    pvp: false,
    monsterAggro: true,
    protected: false,
  },
  {
    id: "abyss_front",
    mapId: "midgard_front",
    name: "Abyss Front",
    bounds: { xMin: 11, xMax: 17, yMin: 6, yMax: 12 },
    color: "#df5b61",
    pvp: false,
    monsterAggro: true,
    protected: false,
  },
  {
    id: "wilds",
    mapId: "midgard_front",
    name: "Contested Wilds",
    bounds: { xMin: 0, xMax: 19.6, yMin: 0, yMax: 19.6 },
    color: "#88939b",
    pvp: false,
    monsterAggro: true,
    protected: false,
  },
  {
    id: "rift_camp",
    mapId: "rift_crossing",
    name: "Rift Camp",
    bounds: { xMin: 7.5, xMax: 10.5, yMin: 9.5, yMax: 12.5 },
    color: "#9fd3ff",
    pvp: false,
    monsterAggro: false,
    protected: true,
  },
  {
    id: "rift_crossing",
    mapId: "rift_crossing",
    name: "Rift Crossing",
    bounds: { xMin: 5, xMax: 12, yMin: 4, yMax: 10 },
    color: "#9fd3ff",
    pvp: false,
    monsterAggro: true,
    protected: false,
  },
  {
    id: "ash_field",
    mapId: "rift_crossing",
    name: "Ash Field",
    bounds: { xMin: 11, xMax: 17, yMin: 8, yMax: 14 },
    color: "#9a7d8f",
    pvp: false,
    monsterAggro: true,
    protected: false,
  },
  {
    id: "rift_wilds",
    mapId: "rift_crossing",
    name: "Contested Wilds",
    bounds: { xMin: 0, xMax: 19.6, yMin: 0, yMax: 19.6 },
    color: "#88939b",
    pvp: false,
    monsterAggro: true,
    protected: false,
  },
  {
    id: "depths_entry",
    mapId: "rift_depths",
    name: "Depths Entry",
    bounds: { xMin: 8.5, xMax: 11.5, yMin: 12.5, yMax: 15.5 },
    color: "#9fd3ff",
    pvp: false,
    monsterAggro: false,
    protected: true,
  },
  {
    id: "anomaly_core",
    mapId: "rift_depths",
    name: "Anomaly Core",
    bounds: { xMin: 5, xMax: 15, yMin: 4, yMax: 11 },
    color: "#c69cff",
    pvp: false,
    monsterAggro: true,
    protected: false,
  },
  {
    id: "depths_wilds",
    mapId: "rift_depths",
    name: "Rift Depths",
    bounds: { xMin: 0, xMax: 19.6, yMin: 0, yMax: 19.6 },
    color: "#6f5f93",
    pvp: false,
    monsterAggro: true,
    protected: false,
  },
];

const warps = [
  {
    id: "village_to_midgard",
    name: "Frontline Road",
    fromMapId: "human_starter_village",
    x: 18.2,
    y: 10.6,
    toMapId: "midgard_front",
    toX: 9,
    toY: 11,
  },
  {
    id: "midgard_to_village",
    name: "Asterfall Road",
    fromMapId: "midgard_front",
    x: 5.2,
    y: 15.4,
    toMapId: "human_starter_village",
    toX: 8.8,
    toY: 10.7,
  },
  {
    id: "midgard_to_rift",
    name: "Rift Gate",
    fromMapId: "midgard_front",
    x: 9,
    y: 4.5,
    toMapId: "rift_crossing",
    toX: 9,
    toY: 11.5,
  },
  {
    id: "rift_to_midgard",
    name: "Midgard Gate",
    fromMapId: "rift_crossing",
    x: 9,
    y: 12.3,
    toMapId: "midgard_front",
    toX: 9,
    toY: 5.2,
  },
  {
    id: "rift_to_depths",
    name: "Anomaly Gate",
    fromMapId: "rift_crossing",
    x: 14.8,
    y: 7.1,
    toMapId: "rift_depths",
    toX: 10,
    toY: 14,
  },
  {
    id: "depths_to_rift",
    name: "Rift Exit",
    fromMapId: "rift_depths",
    x: 10,
    y: 14.4,
    toMapId: "rift_crossing",
    toX: 14.2,
    toY: 7.5,
  },
];

const items = {
  rune_shard: {
    name: "Rune Shard",
    type: "material",
    rarity: "Common",
    description: "A basic crafting shard from battlefield creatures.",
  },
  boss_core: {
    name: "Boss Core",
    type: "material",
    rarity: "Epic",
    description: "A volatile core used for advanced weapons and structures.",
  },
  turret_salvage: {
    name: "Turret Salvage",
    type: "material",
    rarity: "Uncommon",
    description: "Mechanical parts recovered by automated defenses.",
  },
  dropped_gear: {
    name: "Dropped Gear",
    type: "equipment",
    rarity: "Rare",
    description: "Gear dropped after a risky respawn.",
  },
  imp_sting: {
    name: "Imp Sting",
    type: "weapon",
    slot: "weapon",
    rarity: "Uncommon",
    stats: { atk: 4, critChance: 0.04, element: "Shadow" },
    recommendedJobs: ["Swordsman", "Archer"],
    description: "A quick demonic blade with a small critical bonus.",
  },
  blood_fang_bow: {
    name: "Blood Fang Bow",
    type: "weapon",
    slot: "weapon",
    rarity: "Rare",
    stats: { atk: 7, critChance: 0.08, element: "Shadow" },
    recommendedJobs: ["Archer"],
    description: "A bow carved from Blood Wolf fangs.",
  },
  rune_guard: {
    name: "Rune Guard",
    type: "armor",
    slot: "armor",
    rarity: "Rare",
    stats: { def: 5, element: "Earth" },
    recommendedJobs: ["Swordsman", "Acolyte"],
    description: "Human rune armor that hardens the wearer.",
  },
  soldier_halberd: {
    name: "Soldier Halberd",
    type: "weapon",
    slot: "weapon",
    rarity: "Uncommon",
    stats: { atk: 5, def: 1, element: "Neutral" },
    recommendedJobs: ["Swordsman"],
    description: "A reliable weapon from the Human Ruins.",
  },
  herald_brand: {
    name: "Herald Brand",
    type: "weapon",
    slot: "weapon",
    rarity: "Epic",
    stats: { atk: 10, matk: 8, critChance: 0.1, element: "Holy" },
    recommendedJobs: ["Acolyte", "Mage"],
    description: "An unstable weapon marked by Ragnarok energy.",
  },
  abyss_claw: {
    name: "Abyss Claw",
    type: "material",
    rarity: "Uncommon",
    description: "A demonic crafting component.",
  },
  rune_plate: {
    name: "Rune Plate",
    type: "material",
    rarity: "Uncommon",
    description: "A reinforced human construct fragment.",
  },
  rift_essence: {
    name: "Rift Essence",
    type: "material",
    rarity: "Uncommon",
    description: "A volatile fragment left by ghost creatures in the Rift Crossing.",
  },
  ash_core: {
    name: "Ash Core",
    type: "material",
    rarity: "Rare",
    description: "An undead ember used for anti-rift gear.",
  },
  wisp_knife: {
    name: "Wisp Knife",
    type: "weapon",
    slot: "weapon",
    rarity: "Rare",
    stats: { atk: 5, critChance: 0.06, element: "Ghost" },
    recommendedJobs: ["Archer", "Swordsman"],
    description: "A ghost-touched blade that phases through weak defenses.",
  },
  revenant_mail: {
    name: "Revenant Mail",
    type: "armor",
    slot: "armor",
    rarity: "Rare",
    stats: { def: 4, element: "Undead" },
    recommendedJobs: ["Swordsman", "Acolyte"],
    description: "Ash-stained armor carrying undead resistance.",
  },
  anomaly_core: {
    name: "Anomaly Core",
    type: "material",
    rarity: "Epic",
    description: "A pulsing core torn from a Rift Anomaly.",
  },
  anomaly_brand: {
    name: "Anomaly Brand",
    type: "weapon",
    slot: "weapon",
    rarity: "Epic",
    stats: { atk: 7, matk: 10, critChance: 0.08, element: "Ghost" },
    recommendedJobs: ["Mage", "Acolyte"],
    description: "An unstable Ghost weapon for hybrid builds.",
  },
  rift_edge: {
    name: "Rift Edge",
    type: "weapon",
    slot: "weapon",
    rarity: "Epic",
    stats: { atk: 10, critChance: 0.12, element: "Ghost" },
    recommendedJobs: ["Archer", "Swordsman"],
    description: "An upgraded Wisp Knife tuned for critical Ghost strikes.",
  },
  ashguard_mail: {
    name: "Ashguard Mail",
    type: "armor",
    slot: "armor",
    rarity: "Epic",
    stats: { def: 8, element: "Undead" },
    recommendedJobs: ["Swordsman", "Acolyte"],
    description: "Revenant Mail reinforced with an Anomaly Core.",
  },
  anomaly_focus: {
    name: "Anomaly Focus",
    type: "weapon",
    slot: "weapon",
    rarity: "Epic",
    stats: { matk: 14, critChance: 0.06, element: "Ghost" },
    recommendedJobs: ["Mage", "Acolyte"],
    description: "A caster focus built from a stabilized Rift Anomaly core.",
  },
  wall_kit: {
    name: "Wall Kit",
    type: "building",
    rarity: "Common",
    description: "Consumed to place one defensive wall without gold cost.",
  },
  turret_kit: {
    name: "Turret Kit",
    type: "building",
    rarity: "Rare",
    description: "Consumed to place one turret without gold cost.",
  },
  runed_blade: {
    name: "Runed Blade",
    type: "weapon",
    slot: "weapon",
    rarity: "Rare",
    stats: { atk: 8 },
    recommendedJobs: ["Swordsman"],
    description: "A prototype weapon that increases physical attack.",
  },
  runed_blade_plus: {
    name: "Runed Blade+",
    type: "weapon",
    slot: "weapon",
    rarity: "Epic",
    stats: { atk: 12, def: 2, element: "Neutral" },
    recommendedJobs: ["Swordsman"],
    description: "A strengthened frontline blade using Rift reinforcement.",
  },
};

const recipes = {
  wall_kit: {
    name: "Wall Kit",
    output: "wall_kit",
    ingredients: { rune_shard: 2 },
  },
  turret_kit: {
    name: "Turret Kit",
    output: "turret_kit",
    ingredients: { rune_shard: 2, turret_salvage: 1 },
  },
  runed_blade: {
    name: "Runed Blade",
    output: "runed_blade",
    ingredients: { rune_shard: 3, rune_plate: 1 },
  },
  runed_blade_plus: {
    name: "Runed Blade+",
    output: "runed_blade_plus",
    ingredients: { runed_blade: 1, rift_essence: 2, ash_core: 1 },
  },
  rift_edge: {
    name: "Rift Edge",
    output: "rift_edge",
    ingredients: { wisp_knife: 1, rift_essence: 3, anomaly_core: 1 },
  },
  ashguard_mail: {
    name: "Ashguard Mail",
    output: "ashguard_mail",
    ingredients: { revenant_mail: 1, ash_core: 2, anomaly_core: 1 },
  },
  anomaly_focus: {
    name: "Anomaly Focus",
    output: "anomaly_focus",
    ingredients: { anomaly_brand: 1, boss_core: 1, rift_essence: 2 },
  },
};

const shopItems = [
  { id: "potion", name: "Potion", cost: 25, factions: ["Human", "Demon"], effect: { potions: 1 }, description: "Basic field recovery." },
  { id: "repair", name: "Repair Gear", cost: 40, factions: ["Human"], effect: { repair: true }, description: "Human front-line maintenance." },
  { id: "ward", name: "Sanctuary Ward", cost: 90, factions: ["Human"], effect: { potions: 2 }, description: "Defensive Human supply." },
  { id: "abyss_tonic", name: "Abyss Tonic", cost: 90, factions: ["Demon"], effect: { potions: 2 }, description: "Demon raid stimulant." },
  { id: "sigil", name: "Oathbreaker Sigil", cost: 250, factions: ["Human", "Demon"], effect: { factionItem: 1 }, description: "Change faction at a cost." },
];

const quests = {
  abyss_culling: {
    name: "Abyss Culling",
    factions: ["Human"],
    chain: "Human Front",
    description: "Secure the Abyss Front by defeating demon scouts.",
    objectives: [
      { type: "kill", target: "Abyss Imp", required: 3, label: "Defeat Abyss Imps" },
    ],
    rewards: { exp: 90, gold: 45, items: ["rune_shard"] },
  },
  blood_pack: {
    name: "Break the Blood Pack",
    factions: ["Human"],
    chain: "Human Front",
    requires: ["abyss_culling"],
    description: "Push deeper into the Abyss Front and break the wolf pack guarding the demon route.",
    objectives: [
      { type: "kill", target: "Blood Wolf", required: 2, label: "Defeat Blood Wolves" },
    ],
    rewards: { exp: 120, gold: 60, items: ["turret_salvage"] },
  },
  rune_recovery: {
    name: "Raid the Ruins",
    factions: ["Demon"],
    chain: "Demon Ruins",
    description: "Raid the Human Ruins and cut down the fallen guards protecting old rune stores.",
    objectives: [
      { type: "kill", target: "Fallen Soldier", required: 3, label: "Defeat Fallen Soldiers" },
    ],
    rewards: { exp: 70, gold: 30, items: ["rune_plate"] },
  },
  golem_breaker: {
    name: "Shatter the Golem",
    factions: ["Demon"],
    chain: "Demon Ruins",
    requires: ["rune_recovery"],
    description: "Push deeper into the Human Ruins and destroy a rune guardian before Sanctuary can repair it.",
    objectives: [
      { type: "kill", target: "Rune Golem", required: 1, label: "Defeat a Rune Golem" },
    ],
    rewards: { exp: 120, gold: 60, items: ["abyss_claw"] },
  },
  fortify_front: {
    name: "Fortify the Front",
    factions: ["Human", "Demon"],
    chain: "Frontline Support",
    description: "Craft a wall kit so your party can hold ground.",
    objectives: [
      { type: "craft", target: "wall_kit", required: 1, label: "Craft a Wall Kit" },
    ],
    rewards: { exp: 80, gold: 35, items: ["turret_salvage"] },
  },
  rift_survey: {
    name: "Rift Survey",
    factions: ["Human", "Demon"],
    chain: "Rift Crossing",
    description: "Stabilize the crossing by scattering the ghost wisps gathering near the gate.",
    objectives: [
      { type: "kill", target: "Rift Wisp", required: 2, label: "Defeat Rift Wisps" },
    ],
    rewards: { exp: 110, gold: 55, items: ["rift_essence"] },
  },
  ash_cleanup: {
    name: "Ash Cleanup",
    factions: ["Human", "Demon"],
    chain: "Rift Crossing",
    requires: ["rift_survey"],
    description: "The ash field is raising revenants. Break their cores before they reach the gate.",
    objectives: [
      { type: "kill", target: "Ash Revenant", required: 2, label: "Defeat Ash Revenants" },
    ],
    rewards: { exp: 150, gold: 70, items: ["ash_core"] },
  },
  anomaly_hunt: {
    name: "Anomaly Hunt",
    factions: ["Human", "Demon"],
    chain: "Rift Crossing",
    requires: ["ash_cleanup"],
    description: "A rift anomaly has stabilized near the crossing. Break it before it becomes a permanent breach.",
    objectives: [
      { type: "kill", target: "Rift Anomaly", required: 1, label: "Defeat the Rift Anomaly" },
    ],
    rewards: { exp: 260, gold: 120, items: ["anomaly_core"] },
  },
};

const questGivers = [
  {
    id: "village_elder",
    mapId: "human_starter_village",
    name: "Village Elder",
    role: "Asterfall Guide",
    dialogue: "Asterfall is the last calm road before the front. Learn the watch route, then report to the militia.",
    zone: "Asterfall Square",
    x: 8.2,
    y: 10.1,
    quests: ["fortify_front"],
  },
  {
    id: "militia_captain",
    mapId: "human_starter_village",
    name: "Militia Captain",
    role: "Training Yard Officer",
    dialogue: "The wards hold, but scouts still slip through the outer path. Train here before leaving for Midgard Front.",
    zone: "Militia Yard",
    x: 12.2,
    y: 11.2,
    quests: ["abyss_culling", "blood_pack"],
  },
  {
    id: "village_shop",
    mapId: "human_starter_village",
    name: "Supply Keeper",
    role: "Beginner Supply Shop",
    dialogue: "Potions, repairs, and field packs. Take only what keeps you alive on the road.",
    zone: "Asterfall Square",
    x: 7.1,
    y: 12.3,
    quests: [],
  },
  {
    id: "war_board",
    mapId: "midgard_front",
    name: "War Board",
    role: "Sanctuary Notice Board",
    dialogue: "The front line needs field defenses before the next demon push. Pick a task and report back when it is done.",
    zone: "Spawn Sanctuary",
    x: 9,
    y: 10.4,
    quests: ["fortify_front"],
  },
  {
    id: "scout_banner",
    mapId: "midgard_front",
    name: "Scout Banner",
    role: "Abyss Front Orders",
    dialogue: "Scouts mark every breach along the Abyss Front. Cull the imps before they map a path into Sanctuary.",
    zone: "Abyss Front",
    x: 12.2,
    y: 8.4,
    quests: ["abyss_culling", "blood_pack"],
  },
  {
    id: "rune_archivist",
    mapId: "midgard_front",
    name: "Rune Archivist",
    role: "Human Ruins Scholar",
    dialogue: "The ruins still remember the first Ragnarok. Bring me rune shards and I can recover what the battlefield swallowed.",
    zone: "Human Ruins",
    x: 7,
    y: 7.5,
    quests: ["rune_recovery", "golem_breaker"],
  },
  {
    id: "rift_wayfinder",
    mapId: "rift_crossing",
    name: "Rift Wayfinder",
    role: "Rift Crossing Guide",
    dialogue: "The gate is stable, but the crossing is not. Clear the wisps first, then we can push into the ash field.",
    zone: "Rift Camp",
    x: 8.2,
    y: 10.3,
    quests: ["rift_survey", "ash_cleanup", "anomaly_hunt"],
  },
];

const unityMapData = loadUnityMapData();
const exportedMapIds = new Set((unityMapData.maps || []).map((map) => map.id));
const exportedMaps = mergeById(maps, unityMapData.maps || [], "id");
const exportedZones = mergeByMapId(zones, unityMapData.zones || [], exportedMapIds, "mapId");
const exportedMonsters = mergeByMapId(monsters, unityMapData.monsters || [], exportedMapIds, "mapId");
const exportedQuestGivers = mergeByMapId(questGivers, unityMapData.questGivers || [], exportedMapIds, "mapId");
const exportedWarps = mergeByMapId(warps, unityMapData.warps || [], exportedMapIds, "fromMapId");

if (typeof module !== "undefined") {
  module.exports = {
    classes,
    items,
    maps: exportedMaps,
    monsters: exportedMonsters,
    questGivers: exportedQuestGivers,
    quests,
    recipes,
    shopItems,
    warps: exportedWarps,
    zones: exportedZones,
  };
}

if (typeof window !== "undefined") {
  window.GameData = {
    classes,
    items,
    maps: exportedMaps,
    monsters: exportedMonsters,
    questGivers: exportedQuestGivers,
    quests,
    recipes,
    shopItems,
    warps: exportedWarps,
    zones: exportedZones,
  };
}

function loadUnityMapData() {
  if (typeof require === "undefined") return {};

  try {
    const fs = require("fs");
    const path = require("path");
    const filePath = path.join(__dirname, "unity-maps.generated.json");
    if (!fs.existsSync(filePath)) return {};

    const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
    if (!Array.isArray(data.maps) || data.maps.length === 0) return {};

    return {
      maps: data.maps,
      zones: Array.isArray(data.zones) ? data.zones : [],
      monsters: Array.isArray(data.monsters) ? data.monsters : [],
      questGivers: Array.isArray(data.questGivers) ? data.questGivers : [],
      warps: Array.isArray(data.warps) ? data.warps : [],
    };
  } catch (error) {
    console.warn(`Unable to load Unity map data: ${error.message}`);
    return {};
  }
}

function mergeById(base, generated, key) {
  if (!generated.length) return base;

  const generatedById = new Map(generated.map((item) => [item[key], item]));
  const merged = base.map((item) => generatedById.get(item[key]) || item);
  const baseIds = new Set(base.map((item) => item[key]));

  for (const item of generated) {
    if (!baseIds.has(item[key])) merged.push(item);
  }

  return merged;
}

function mergeByMapId(base, generated, generatedMapIds, key) {
  if (!generated.length) return base;

  return [
    ...base.filter((item) => !generatedMapIds.has(item[key])),
    ...generated,
  ];
}
