const crypto = require("crypto");

function createMemoryAuthStore(accessCodes, hashCode) {
  const codes = new Map();
  const accounts = new Map();

  for (const code of accessCodes) {
    codes.set(hashCode(code), {
      codeHash: hashCode(code),
      label: code,
      maxUses: 1,
      usedCount: 0,
      disabled: false,
    });
  }

  async function redeemAccessCode(accessCode) {
    const codeHash = hashCode(accessCode);
    const code = codes.get(codeHash);
    if (!code || code.disabled) return invalid("Invalid access code.");

    const providerSubject = codeHash;
    const existing = accounts.get(`accessCode:${providerSubject}`);
    if (existing) return valid(existing);

    if (code.usedCount >= code.maxUses) return invalid("Access code has already been used.");

    const account = {
      accountId: `acct_${crypto.randomUUID()}`,
      authProvider: "accessCode",
      displayEmail: "",
    };
    accounts.set(`accessCode:${providerSubject}`, account);
    code.usedCount += 1;
    return valid(account);
  }

  async function upsertGoogleAccount(subject, email) {
    const key = `google:${subject}`;
    const existing = accounts.get(key);
    if (existing) return valid(existing);

    const account = {
      accountId: `acct_${crypto.randomUUID()}`,
      authProvider: "google",
      displayEmail: email || "",
    };
    accounts.set(key, account);
    return valid(account);
  }

  async function registerPasswordAccount(username, passwordHash, accessCode) {
    const codeHash = hashCode(accessCode);
    const code = codes.get(codeHash);
    if (!code || code.disabled) return invalid("Invalid access code.");
    if (accounts.has(`password:${username}`)) return invalid("Username is already registered.");
    if (code.usedCount >= code.maxUses) return invalid("Access code has already been used.");

    const account = {
      accountId: `acct_${crypto.randomUUID()}`,
      authProvider: "password",
      displayEmail: "",
      passwordHash,
    };
    accounts.set(`password:${username}`, account);
    code.usedCount += 1;
    return valid(account);
  }

  async function getPasswordAccount(username) {
    return accounts.get(`password:${username}`) || null;
  }

  return {
    codeQuota: codes.size,
    getPasswordAccount,
    kind: "memory",
    registerPasswordAccount,
    redeemAccessCode,
    upsertGoogleAccount,
  };
}

function valid(value) {
  return { ok: true, value };
}

function invalid(error) {
  return { ok: false, error };
}

module.exports = {
  createMemoryAuthStore,
};
