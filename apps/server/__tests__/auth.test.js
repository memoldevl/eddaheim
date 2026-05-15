const { createAuthenticator, normalizeAccessCode } = require("../auth");

describe("access code authentication", () => {
  test("normalizes access codes", () => {
    expect(normalizeAccessCode(" test-code-0001 ")).toBe("TEST-CODE-0001");
  });

  test("accepts configured code and maps it to a stable account id", async () => {
    const auth = createAuthenticator({ accessCodes: "alpha,beta" });
    const first = await auth.authenticateJoin({ accessCode: "alpha" });
    const second = await auth.authenticateJoin({ accessCode: "ALPHA" });

    expect(first.ok).toBe(true);
    expect(first.value.accountId).toMatch(/^acct_/);
    expect(second.value.accountId).toBe(first.value.accountId);
  });

  test("rejects missing and invalid codes", async () => {
    const auth = createAuthenticator({ accessCodes: "alpha" });

    await expect(auth.authenticateJoin({})).resolves.toEqual({ ok: false, error: "Access code is required." });
    await expect(auth.authenticateJoin({ accessCode: "beta" })).resolves.toEqual({ ok: false, error: "Invalid access code." });
  });

  test("caps configured code quota at 15 codes", () => {
    const auth = createAuthenticator({ accessCodes: Array.from({ length: 20 }, (_, index) => `code-${index}`).join(",") });

    expect(auth.codeQuota).toBe(15);
  });
});
