const crypto = require("crypto");
const fs = require("fs");
const { createMemoryAuthStore } = require("./stores/memory-auth-store");
const { createPostgresAuthStore } = require("./stores/postgres-auth-store");

function createAuthenticator(options = {}) {
  const accessCodes = parseAccessCodes(resolveAccessCodeSource(options));
  const googleClientId = options.googleClientId || process.env.GOOGLE_CLIENT_ID || "";
  const databaseUrl = options.databaseUrl || process.env.DATABASE_URL || "";
  const store = options.store || (databaseUrl
    ? createPostgresAuthStore(databaseUrl, [...accessCodes], hashAccessCode)
    : createMemoryAuthStore([...accessCodes], hashAccessCode));
  const allowGoogle = Boolean(googleClientId);

  async function authenticateJoin(message) {
    const username = normalizeUsername(message.username);
    const password = clean(message.password, 128);
    if (username || password) return authenticatePassword(username, password);

    const googleIdToken = clean(message.googleIdToken, 4096);
    if (googleIdToken) {
      if (!allowGoogle) return invalid("Google login is not configured on this server.");
      return verifyGoogleIdToken(googleIdToken, googleClientId, store);
    }

    const accessCode = normalizeAccessCode(message.accessCode);
    if (!accessCode) return invalid("Access code is required.");
    return store.redeemAccessCode(accessCode);
  }

  async function register(message) {
    const username = normalizeUsername(message.username);
    const password = clean(message.password, 128);
    const confirmPassword = clean(message.confirmPassword, 128);
    const accessCode = normalizeAccessCode(message.accessCode);
    const validationError = validateCredentials(username, password);
    if (validationError) return invalid(validationError);
    if (password !== confirmPassword) return invalid("Passwords do not match.");
    if (!accessCode) return invalid("Access code is required.");
    return store.registerPasswordAccount(username, hashPassword(password), accessCode);
  }

  async function authenticatePassword(username, password) {
    const validationError = validateCredentials(username, password);
    if (validationError) return invalid(validationError);

    const account = await store.getPasswordAccount(username);
    if (!account || !verifyPassword(password, account.passwordHash)) return invalid("Invalid username or password.");
    return valid({
      accountId: account.accountId,
      authProvider: account.authProvider,
      displayEmail: account.displayEmail || "",
    });
  }

  return {
    authenticateJoin,
    register,
    codeQuota: store.codeQuota,
    googleEnabled: allowGoogle,
    storeKind: store.kind,
  };
}

function parseAccessCodes(value) {
  const source = value ? String(value).split(/[,\s]+/) : [];
  return new Set(source.map(normalizeAccessCode).filter(Boolean).slice(0, 15));
}

function resolveAccessCodeSource(options) {
  if (options.accessCodes !== undefined) return options.accessCodes;
  if (process.env.EDDAHEIM_ACCESS_CODES) return process.env.EDDAHEIM_ACCESS_CODES;

  const filePath = options.accessCodesFile || process.env.EDDAHEIM_ACCESS_CODES_FILE;
  if (!filePath) return "";

  try {
    return fs.readFileSync(filePath, "utf8");
  } catch (error) {
    console.warn(`Unable to read EDDAHEIM_ACCESS_CODES_FILE ${filePath}: ${error.message}`);
    return "";
  }
}

function normalizeAccessCode(value) {
  return clean(value, 64).toUpperCase().replace(/\s+/g, "");
}

function normalizeUsername(value) {
  return clean(value, 64).toLowerCase();
}

function validateCredentials(username, password) {
  if (!/^[a-z0-9_.@-]{3,64}$/.test(username)) return "Username must be 3-64 chars: letters, numbers, dot, underscore, hyphen, or @.";
  if (password.length < 8) return "Password must be at least 8 characters.";
  return "";
}

async function verifyGoogleIdToken(idToken, googleClientId, store) {
  const url = `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`;
  const response = await fetch(url);
  if (!response.ok) return invalid("Google token verification failed.");

  const payload = await response.json();
  if (payload.aud !== googleClientId) return invalid("Google token audience mismatch.");
  if (!payload.sub) return invalid("Google token is missing subject.");

  return store.upsertGoogleAccount(payload.sub, clean(payload.email, 120));
}

function clean(value, maxLength) {
  if (value === undefined || value === null) return "";
  return String(value).trim().slice(0, maxLength);
}

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function hashAccessCode(accessCode) {
  return sha256(normalizeAccessCode(accessCode));
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 120000, 32, "sha256").toString("hex");
  return `pbkdf2_sha256$120000$${salt}$${hash}`;
}

function verifyPassword(password, encoded) {
  const [algorithm, iterations, salt, expected] = String(encoded || "").split("$");
  if (algorithm !== "pbkdf2_sha256" || !iterations || !salt || !expected) return false;
  const actual = crypto.pbkdf2Sync(password, salt, Number(iterations), 32, "sha256");
  const expectedBuffer = Buffer.from(expected, "hex");
  return expectedBuffer.length === actual.length && crypto.timingSafeEqual(actual, expectedBuffer);
}

function valid(value) {
  return { ok: true, value };
}

function invalid(error) {
  return { ok: false, error };
}

module.exports = {
  createAuthenticator,
  hashAccessCode,
  hashPassword,
  normalizeAccessCode,
  normalizeUsername,
  parseAccessCodes,
  verifyPassword,
};
