function normalizeInventory(value) {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(
    Object.entries(value)
      .map(([itemId, count]) => [itemId, Math.max(0, Math.floor(Number(count) || 0))])
      .filter(([, count]) => count > 0),
  );
}

function addItems(character, itemIds) {
  character.inventory = normalizeInventory(character.inventory);
  for (const itemId of itemIds) {
    character.inventory[itemId] = (character.inventory[itemId] || 0) + 1;
  }
}

function hasItems(character, costs) {
  const inventory = normalizeInventory(character.inventory);
  return Object.entries(costs).every(([itemId, count]) => (inventory[itemId] || 0) >= count);
}

function removeItems(character, costs) {
  if (!hasItems(character, costs)) return false;
  character.inventory = normalizeInventory(character.inventory);
  for (const [itemId, count] of Object.entries(costs)) {
    character.inventory[itemId] -= count;
    if (character.inventory[itemId] <= 0) delete character.inventory[itemId];
  }
  return true;
}

function equipItem(character, itemId, itemDefinitions) {
  const item = itemDefinitions[itemId];
  if (!item?.slot || !removeItems(character, { [itemId]: 1 })) return false;
  character.equipment ||= {};
  if (character.equipment[item.slot]) addItems(character, [character.equipment[item.slot]]);
  character.equipment[item.slot] = itemId;
  return true;
}

function unequipSlot(character, slot) {
  character.equipment ||= {};
  const itemId = character.equipment[slot];
  if (!itemId) return false;
  delete character.equipment[slot];
  addItems(character, [itemId]);
  return true;
}

function equipmentList(equipment, itemDefinitions) {
  return Object.entries(equipment || {}).map(([slot, id]) => ({
    slot,
    id,
    ...(itemDefinitions[id] || { name: id, type: "unknown", rarity: "Common" }),
  }));
}

function inventoryList(inventory, itemDefinitions) {
  return Object.entries(normalizeInventory(inventory)).map(([id, count]) => ({
    id,
    count,
    ...(itemDefinitions[id] || { name: id, type: "unknown", rarity: "Common" }),
  }));
}

module.exports = {
  addItems,
  equipItem,
  equipmentList,
  hasItems,
  inventoryList,
  normalizeInventory,
  removeItems,
  unequipSlot,
};
