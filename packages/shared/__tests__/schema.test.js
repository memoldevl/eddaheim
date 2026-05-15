"use strict";

const { validateClientMessage, validateGameData } = require("../index");
const gameData = require("../../game-data");

describe("shared schema", () => {
  test("TC-SH1: accepts known client messages and normalizes fields", () => {
    const result = validateClientMessage({ type: "skill", slot: 2, targetId: "monster-1" });
    expect(result.ok).toBe(true);
    expect(result.value).toEqual({ type: "skill", slot: 2, targetId: "monster-1" });
  });

  test("TC-SH2: rejects unsupported client messages", () => {
    const result = validateClientMessage({ type: "debugGrantGold" });
    expect(result.ok).toBe(false);
  });

  test("TC-SH3: validates current game data shape", () => {
    expect(validateGameData(gameData)).toBe(true);
  });
});
