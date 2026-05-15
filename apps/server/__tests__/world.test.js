"use strict";

const {
  expToNextLevel,
  leveledStats,
  normalizeQuests,
  objectiveKey,
} = require("../world");

const SWORDSMAN = {
  hp: 220, mp: 60, atk: 18, matk: 0, def: 8, range: 1.2,
  growth: { hp: 24, mp: 5, atk: 2, matk: 0, def: 1 },
};

const MAGE = {
  hp: 115, mp: 150, atk: 7, matk: 25, def: 2, range: 4.6,
  growth: { hp: 10, mp: 12, atk: 1, matk: 3, def: 1 },
};

describe("expToNextLevel", () => {
  test("TC-W1: level 1 requires 80 exp", () => {
    expect(expToNextLevel(1)).toBe(80);
  });

  test("TC-W2: level 5 requires 220 exp", () => {
    expect(expToNextLevel(5)).toBe(220);
  });

  test("TC-W3: each level adds 35 exp to threshold", () => {
    expect(expToNextLevel(2) - expToNextLevel(1)).toBe(35);
    expect(expToNextLevel(10) - expToNextLevel(9)).toBe(35);
  });

  test("TC-W4: level 10 requires 395 exp", () => {
    expect(expToNextLevel(10)).toBe(395);
  });
});

describe("leveledStats", () => {
  test("TC-W5: level 1 returns base stats unchanged", () => {
    const stats = leveledStats(SWORDSMAN, 1);
    expect(stats.hp).toBe(220);
    expect(stats.atk).toBe(18);
    expect(stats.def).toBe(8);
  });

  test("TC-W6: level 3 applies 2 growth cycles", () => {
    const stats = leveledStats(SWORDSMAN, 3);
    expect(stats.hp).toBe(268);   // 220 + 2*24
    expect(stats.atk).toBe(22);  // 18  + 2*2
    expect(stats.def).toBe(10);  // 8   + 2*1
  });

  test("TC-W7: Mage matk grows correctly at level 5", () => {
    const stats = leveledStats(MAGE, 5);
    expect(stats.matk).toBe(25 + 4 * 3); // 37
  });

  test("TC-W8: base with no growth field — no crash, returns base stats", () => {
    const base = { hp: 100, atk: 10 };
    const stats = leveledStats(base, 5);
    expect(stats.hp).toBe(100);
    expect(stats.atk).toBe(10);
  });

  test("TC-W9: stats are floored (no decimals)", () => {
    const base = { hp: 100, growth: { hp: 1.7 } };
    const stats = leveledStats(base, 2);
    expect(Number.isInteger(stats.hp)).toBe(true);
  });

  test("TC-W10: level 0 treated same as level 1 (no negative growth)", () => {
    const stats = leveledStats(SWORDSMAN, 0);
    expect(stats.hp).toBe(220);
  });
});

describe("normalizeQuests", () => {
  test("TC-W11: null returns empty object", () => {
    expect(normalizeQuests(null)).toEqual({});
  });

  test("TC-W12: undefined returns empty object", () => {
    expect(normalizeQuests(undefined)).toEqual({});
  });

  test("TC-W13: non-object returns empty object", () => {
    expect(normalizeQuests("bad")).toEqual({});
  });

  test("TC-W14: claimed is coerced to boolean", () => {
    const result = normalizeQuests({ q1: { claimed: 1, progress: {} } });
    expect(result.q1.claimed).toBe(true);
  });

  test("TC-W15: progress counts are floored", () => {
    const result = normalizeQuests({ q1: { claimed: false, progress: { "kill:Abyss Imp:0": 2.9 } } });
    expect(result.q1.progress["kill:Abyss Imp:0"]).toBe(2);
  });

  test("TC-W16: negative progress clamped to 0", () => {
    const result = normalizeQuests({ q1: { claimed: false, progress: { "kill:Abyss Imp:0": -5 } } });
    expect(result.q1.progress["kill:Abyss Imp:0"]).toBe(0);
  });

  test("TC-W17: missing progress defaults to empty object", () => {
    const result = normalizeQuests({ q1: { claimed: false } });
    expect(result.q1.progress).toEqual({});
  });

  test("TC-W18: multiple quests all normalized", () => {
    const result = normalizeQuests({
      q1: { claimed: true,  progress: { "kill:X:0": 3 } },
      q2: { claimed: false, progress: { "loot:Y:0": 1 } },
    });
    expect(Object.keys(result)).toHaveLength(2);
    expect(result.q1.claimed).toBe(true);
    expect(result.q2.claimed).toBe(false);
  });
});

describe("objectiveKey", () => {
  test("TC-W19: formats kill objective with target and index", () => {
    expect(objectiveKey({ type: "kill", target: "Abyss Imp" }, 0)).toBe("kill:Abyss Imp:0");
  });

  test("TC-W20: formats loot objective at index 1", () => {
    expect(objectiveKey({ type: "loot", target: "rune_shard" }, 1)).toBe("loot:rune_shard:1");
  });

  test("TC-W21: objective with no target uses wildcard *", () => {
    expect(objectiveKey({ type: "kill" }, 0)).toBe("kill:*:0");
  });

  test("TC-W22: index distinguishes duplicate objectives of same type+target", () => {
    const key0 = objectiveKey({ type: "kill", target: "Abyss Imp" }, 0);
    const key1 = objectiveKey({ type: "kill", target: "Abyss Imp" }, 1);
    expect(key0).not.toBe(key1);
  });
});
