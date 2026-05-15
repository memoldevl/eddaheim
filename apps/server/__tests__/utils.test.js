"use strict";

const { clamp, cleanText, distance, moveToward } = require("../utils");

describe("clamp", () => {
  test("TC-U1: value within range returns value unchanged", () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  test("TC-U2: value below min returns min", () => {
    expect(clamp(-1, 0, 10)).toBe(0);
  });

  test("TC-U3: value above max returns max", () => {
    expect(clamp(15, 0, 10)).toBe(10);
  });

  test("TC-U4: NaN returns min", () => {
    expect(clamp(NaN, 0, 10)).toBe(0);
  });

  test("TC-U5: Infinity is non-finite — returns min (same as NaN behaviour)", () => {
    expect(clamp(Infinity, 0, 10)).toBe(0);
  });

  test("TC-U6: -Infinity is non-finite — returns min", () => {
    expect(clamp(-Infinity, 0, 10)).toBe(0);
  });

  test("TC-U7: value exactly at min boundary", () => {
    expect(clamp(0, 0, 10)).toBe(0);
  });

  test("TC-U8: value exactly at max boundary", () => {
    expect(clamp(10, 0, 10)).toBe(10);
  });
});

describe("distance", () => {
  test("TC-U9: 3-4-5 right triangle returns 5", () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });

  test("TC-U10: same point returns 0", () => {
    expect(distance({ x: 5, y: 5 }, { x: 5, y: 5 })).toBe(0);
  });

  test("TC-U11: horizontal distance only", () => {
    expect(distance({ x: 0, y: 0 }, { x: 7, y: 0 })).toBe(7);
  });

  test("TC-U12: vertical distance only", () => {
    expect(distance({ x: 0, y: 0 }, { x: 0, y: 3 })).toBe(3);
  });

  test("TC-U13: symmetric — order of arguments does not change result", () => {
    const a = { x: 1, y: 2 };
    const b = { x: 4, y: 6 };
    expect(distance(a, b)).toBeCloseTo(distance(b, a));
  });
});

describe("cleanText", () => {
  test("TC-U14: strips special characters, keeps word chars and spaces/hyphens", () => {
    expect(cleanText("abc$#@!def", 20)).toBe("abcdef");
  });

  test("TC-U15: truncates to max length", () => {
    expect(cleanText("Hello World!", 10)).toBe("Hello Worl");
  });

  test("TC-U16: null input returns empty string", () => {
    expect(cleanText(null, 10)).toBe("");
  });

  test("TC-U17: undefined input returns empty string", () => {
    expect(cleanText(undefined, 10)).toBe("");
  });

  test("TC-U18: allows letters, digits, spaces, hyphens", () => {
    expect(cleanText("Player-1 Hero", 20)).toBe("Player-1 Hero");
  });

  test("TC-U19: max=0 returns empty string", () => {
    expect(cleanText("abc", 0)).toBe("");
  });
});

describe("moveToward", () => {
  test("TC-U20: moves actor one step toward target along x-axis", () => {
    // start within world bounds (min 0.4) so y stays at 5 unchanged
    const actor = { x: 5, y: 5 };
    moveToward(actor, { x: 15, y: 5 }, 1);
    expect(actor.x).toBeCloseTo(6);
    expect(actor.y).toBeCloseTo(5);
  });

  test("TC-U21: does not overshoot when step > distance", () => {
    const actor = { x: 0, y: 0 };
    moveToward(actor, { x: 0.5, y: 0 }, 5);
    expect(actor.x).toBeCloseTo(0.5);
  });

  test("TC-U22: actor very close to target (gap < 0.05) — no movement", () => {
    const actor = { x: 5, y: 5 };
    moveToward(actor, { x: 5.01, y: 5 }, 1);
    expect(actor.x).toBeCloseTo(5);
  });

  test("TC-U23: clamps result within world bounds (0.4 to 19.6)", () => {
    const actor = { x: 0.4, y: 0.4 };
    moveToward(actor, { x: 0, y: 0 }, 1);
    expect(actor.x).toBeGreaterThanOrEqual(0.4);
    expect(actor.y).toBeGreaterThanOrEqual(0.4);
  });

  test("TC-U24: moves diagonally at correct angle", () => {
    const actor = { x: 0, y: 0 };
    moveToward(actor, { x: 3, y: 4 }, 5);
    expect(actor.x).toBeCloseTo(3, 1);
    expect(actor.y).toBeCloseTo(4, 1);
  });
});
