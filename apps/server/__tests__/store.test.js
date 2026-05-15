"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const { createCharacterStore } = require("../store");

describe("character store factory", () => {
  test("TC-S1: JSON store persists and reads serialized character state", () => {
    const filePath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "edda-store-")), "characters.json");
    const store = createCharacterStore(filePath);

    store.save("acc-1", {
      name: "Ari",
      faction: "Human",
      job: "Archer",
      level: 3,
      exp: 44,
      gold: 120,
      potions: 2,
      factionItem: 1,
      inventory: { rune_shard: 2 },
      equipment: { weapon: "blood_fang_bow" },
      quests: { rift_survey: { claimed: false, progress: {} } },
    });

    const saved = store.get("acc-1");
    expect(saved.name).toBe("Ari");
    expect(saved.job).toBe("Archer");
    expect(saved.inventory.rune_shard).toBe(2);
    expect(saved.equipment.weapon).toBe("blood_fang_bow");
  });

  test("TC-S2: JSON store deletes one character without removing siblings", () => {
    const filePath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "edda-store-")), "characters.json");
    const store = createCharacterStore(filePath);

    store.save("acc-1", "char-1", { name: "Ari", faction: "Human", job: "Archer" });
    store.save("acc-1", "char-2", { name: "Memo", faction: "Demon", job: "Mage" });

    expect(store.delete("acc-1", "char-1")).toBe(true);
    expect(store.get("acc-1", "char-1")).toBeNull();
    expect(store.get("acc-1", "char-2").name).toBe("Memo");
    expect(store.list("acc-1")).toHaveLength(1);
  });
});
