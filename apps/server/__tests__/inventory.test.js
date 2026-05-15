"use strict";

const {
  addItems,
  equipItem,
  equipmentList,
  hasItems,
  inventoryList,
  normalizeInventory,
  removeItems,
  unequipSlot,
} = require("../inventory");

const ITEMS = {
  runed_blade: { name: "Runed Blade", type: "weapon", slot: "weapon", rarity: "Rare", stats: { atk: 8 } },
  rune_shard:  { name: "Rune Shard",  type: "material", rarity: "Common" },
};

describe("normalizeInventory", () => {
  test("TC-I1: null returns empty object", () => {
    expect(normalizeInventory(null)).toEqual({});
  });

  test("TC-I2: undefined returns empty object", () => {
    expect(normalizeInventory(undefined)).toEqual({});
  });

  test("TC-I3: floors decimal counts", () => {
    expect(normalizeInventory({ rune_shard: 2.9 })).toEqual({ rune_shard: 2 });
  });

  test("TC-I4: strips items with count <= 0", () => {
    expect(normalizeInventory({ rune_shard: -1, sword: 0 })).toEqual({});
  });

  test("TC-I5: keeps valid positive integer items", () => {
    expect(normalizeInventory({ rune_shard: 3 })).toEqual({ rune_shard: 3 });
  });

  test("TC-I6: coerces string numbers", () => {
    const result = normalizeInventory({ rune_shard: "2" });
    expect(result.rune_shard).toBe(2);
  });

  test("TC-I7: NaN string becomes 0 and is stripped", () => {
    expect(normalizeInventory({ rune_shard: "abc" })).toEqual({});
  });
});

describe("addItems", () => {
  test("TC-I8: adds single item to empty inventory", () => {
    const char = { inventory: {} };
    addItems(char, ["rune_shard"]);
    expect(char.inventory.rune_shard).toBe(1);
  });

  test("TC-I9: increments existing item count", () => {
    const char = { inventory: { rune_shard: 1 } };
    addItems(char, ["rune_shard"]);
    expect(char.inventory.rune_shard).toBe(2);
  });

  test("TC-I10: adding two of the same item in one call", () => {
    const char = { inventory: {} };
    addItems(char, ["rune_shard", "rune_shard"]);
    expect(char.inventory.rune_shard).toBe(2);
  });

  test("TC-I11: adds multiple different items", () => {
    const char = { inventory: {} };
    addItems(char, ["rune_shard", "runed_blade"]);
    expect(char.inventory.rune_shard).toBe(1);
    expect(char.inventory.runed_blade).toBe(1);
  });

  test("TC-I12: empty item list — inventory unchanged", () => {
    const char = { inventory: { rune_shard: 2 } };
    addItems(char, []);
    expect(char.inventory).toEqual({ rune_shard: 2 });
  });
});

describe("hasItems", () => {
  test("TC-I13: returns true when inventory has enough", () => {
    const char = { inventory: { rune_shard: 3 } };
    expect(hasItems(char, { rune_shard: 2 })).toBe(true);
  });

  test("TC-I14: returns true for exact count", () => {
    const char = { inventory: { rune_shard: 2 } };
    expect(hasItems(char, { rune_shard: 2 })).toBe(true);
  });

  test("TC-I15: returns false when insufficient", () => {
    const char = { inventory: { rune_shard: 1 } };
    expect(hasItems(char, { rune_shard: 2 })).toBe(false);
  });

  test("TC-I16: returns false when item key is missing entirely", () => {
    const char = { inventory: {} };
    expect(hasItems(char, { rune_shard: 1 })).toBe(false);
  });

  test("TC-I17: multiple ingredient check — all present", () => {
    const char = { inventory: { rune_shard: 3, rune_plate: 1 } };
    expect(hasItems(char, { rune_shard: 3, rune_plate: 1 })).toBe(true);
  });

  test("TC-I18: multiple ingredient check — one missing", () => {
    const char = { inventory: { rune_shard: 3 } };
    expect(hasItems(char, { rune_shard: 3, rune_plate: 1 })).toBe(false);
  });
});

describe("removeItems", () => {
  test("TC-I19: removes items and returns true", () => {
    const char = { inventory: { rune_shard: 3 } };
    const result = removeItems(char, { rune_shard: 2 });
    expect(result).toBe(true);
    expect(char.inventory.rune_shard).toBe(1);
  });

  test("TC-I20: removes exact count — key deleted", () => {
    const char = { inventory: { rune_shard: 2 } };
    removeItems(char, { rune_shard: 2 });
    expect(char.inventory.rune_shard).toBeUndefined();
  });

  test("TC-I21: insufficient items — returns false, inventory unchanged", () => {
    const char = { inventory: { rune_shard: 1 } };
    const result = removeItems(char, { rune_shard: 2 });
    expect(result).toBe(false);
    expect(char.inventory.rune_shard).toBe(1);
  });

  test("TC-I22: missing item key — returns false", () => {
    const char = { inventory: {} };
    expect(removeItems(char, { rune_shard: 1 })).toBe(false);
  });

  test("TC-I23: removes multiple item types in one call", () => {
    const char = { inventory: { rune_shard: 3, rune_plate: 2 } };
    removeItems(char, { rune_shard: 2, rune_plate: 1 });
    expect(char.inventory.rune_shard).toBe(1);
    expect(char.inventory.rune_plate).toBe(1);
  });
});

describe("equipItem", () => {
  test("TC-I24: item with no slot returns false", () => {
    const char = { inventory: { rune_shard: 1 }, equipment: {} };
    const items = { rune_shard: { name: "Rune Shard", type: "material" } };
    expect(equipItem(char, "rune_shard", items)).toBe(false);
  });

  test("TC-I25: item not in inventory returns false", () => {
    const char = { inventory: {}, equipment: {} };
    expect(equipItem(char, "runed_blade", ITEMS)).toBe(false);
  });

  test("TC-I26: valid item equips — removed from inventory, slot set", () => {
    const char = { inventory: { runed_blade: 1 }, equipment: {} };
    const result = equipItem(char, "runed_blade", ITEMS);
    expect(result).toBe(true);
    expect(char.equipment.weapon).toBe("runed_blade");
    expect(char.inventory.runed_blade).toBeUndefined();
  });

  test("TC-I27: equipping when slot occupied — old item returned to inventory", () => {
    const ITEMS2 = {
      ...ITEMS,
      runed_blade_v2: { name: "Runed Blade v2", type: "weapon", slot: "weapon", rarity: "Epic", stats: { atk: 14 } },
    };
    const char = { inventory: { runed_blade_v2: 1 }, equipment: { weapon: "runed_blade" } };
    equipItem(char, "runed_blade_v2", ITEMS2);
    expect(char.equipment.weapon).toBe("runed_blade_v2");
    expect(char.inventory.runed_blade).toBe(1);
  });

  test("TC-I28: unknown item id returns false", () => {
    const char = { inventory: { mystery: 1 }, equipment: {} };
    expect(equipItem(char, "mystery", ITEMS)).toBe(false);
  });
});

describe("unequipSlot", () => {
  test("TC-I29: empty slot returns false", () => {
    const char = { equipment: {} };
    expect(unequipSlot(char, "weapon")).toBe(false);
  });

  test("TC-I30: occupied slot — returns true, item added to inventory, slot cleared", () => {
    const char = { inventory: {}, equipment: { weapon: "runed_blade" } };
    const result = unequipSlot(char, "weapon");
    expect(result).toBe(true);
    expect(char.equipment.weapon).toBeUndefined();
    expect(char.inventory.runed_blade).toBe(1);
  });

  test("TC-I31: unequipping when same item already in inventory — stacks", () => {
    const char = { inventory: { runed_blade: 1 }, equipment: { weapon: "runed_blade" } };
    unequipSlot(char, "weapon");
    expect(char.inventory.runed_blade).toBe(2);
  });
});

describe("equipmentList", () => {
  test("TC-I32: returns slot/id/item info for each equipped item", () => {
    const equipment = { weapon: "runed_blade" };
    const list = equipmentList(equipment, ITEMS);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ slot: "weapon", id: "runed_blade", name: "Runed Blade" });
  });

  test("TC-I33: unknown item id uses fallback name and type=unknown", () => {
    const equipment = { weapon: "mystery_sword" };
    const list = equipmentList(equipment, ITEMS);
    expect(list[0].name).toBe("mystery_sword");
    expect(list[0].type).toBe("unknown");
  });

  test("TC-I34: empty equipment returns empty array", () => {
    expect(equipmentList({}, ITEMS)).toEqual([]);
  });
});

describe("inventoryList", () => {
  test("TC-I35: returns id/count/item info for each inventory entry", () => {
    const inventory = { rune_shard: 3 };
    const list = inventoryList(inventory, ITEMS);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: "rune_shard", count: 3, name: "Rune Shard" });
  });

  test("TC-I36: strips zero-count items via normalizeInventory", () => {
    const inventory = { rune_shard: 0 };
    expect(inventoryList(inventory, ITEMS)).toHaveLength(0);
  });

  test("TC-I37: unknown item id uses fallback", () => {
    const inventory = { ghost_item: 1 };
    const list = inventoryList(inventory, {});
    expect(list[0].name).toBe("ghost_item");
  });
});
