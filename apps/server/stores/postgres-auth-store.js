const crypto = require("crypto");
const { Pool } = require("pg");

function createPostgresAuthStore(databaseUrl, accessCodes, hashCode) {
  const pool = new Pool({ connectionString: databaseUrl });
  const ready = ensureSchema(pool).then(() => seedAccessCodes(pool, accessCodes, hashCode));

  async function redeemAccessCode(accessCode) {
    await ready;
    const codeHash = hashCode(accessCode);
    const client = await pool.connect();

    try {
      await client.query("begin");
      const codeResult = await client.query(
        `select code_hash, max_uses, used_count, disabled
         from access_codes
         where code_hash = $1
         for update`,
        [codeHash],
      );
      const code = codeResult.rows[0];
      if (!code || code.disabled) {
        await client.query("rollback");
        return invalid("Invalid access code.");
      }

      const existing = await getAccount(client, "accessCode", codeHash);
      if (existing) {
        await client.query("commit");
        return valid(existing);
      }

      if (code.used_count >= code.max_uses) {
        await client.query("rollback");
        return invalid("Access code has already been used.");
      }

      const account = await createAccount(client, {
        provider: "accessCode",
        providerSubject: codeHash,
        accessCodeHash: codeHash,
        displayEmail: "",
      });
      await client.query(
        `update access_codes
         set used_count = used_count + 1, updated_at = now()
         where code_hash = $1`,
        [codeHash],
      );
      await client.query("commit");
      return valid(account);
    } catch (error) {
      await client.query("rollback").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async function upsertGoogleAccount(subject, email) {
    await ready;
    const client = await pool.connect();

    try {
      await client.query("begin");
      const existing = await getAccount(client, "google", subject);
      if (existing) {
        await client.query("commit");
        return valid(existing);
      }

      const account = await createAccount(client, {
        provider: "google",
        providerSubject: subject,
        accessCodeHash: null,
        displayEmail: email || "",
      });
      await client.query("commit");
      return valid(account);
    } catch (error) {
      await client.query("rollback").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async function registerPasswordAccount(username, passwordHash, accessCode) {
    await ready;
    const codeHash = hashCode(accessCode);
    const client = await pool.connect();

    try {
      await client.query("begin");
      const existing = await getAccount(client, "password", username);
      if (existing) {
        await client.query("rollback");
        return invalid("Username is already registered.");
      }

      const codeResult = await client.query(
        `select code_hash, max_uses, used_count, disabled
         from access_codes
         where code_hash = $1
         for update`,
        [codeHash],
      );
      const code = codeResult.rows[0];
      if (!code || code.disabled) {
        await client.query("rollback");
        return invalid("Invalid access code.");
      }
      if (code.used_count >= code.max_uses) {
        await client.query("rollback");
        return invalid("Access code has already been used.");
      }

      const account = await createAccount(client, {
        provider: "password",
        providerSubject: username,
        accessCodeHash: codeHash,
        displayEmail: "",
        passwordHash,
      });
      await client.query(
        `update access_codes
         set used_count = used_count + 1, updated_at = now()
         where code_hash = $1`,
        [codeHash],
      );
      await client.query("commit");
      return valid(account);
    } catch (error) {
      await client.query("rollback").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  async function getPasswordAccount(username) {
    await ready;
    const result = await pool.query(
      `select id, provider, display_email, password_hash
       from accounts
       where provider = 'password' and provider_subject = $1`,
      [username],
    );
    const account = result.rows[0];
    if (!account) return null;
    return {
      accountId: account.id,
      authProvider: account.provider,
      displayEmail: account.display_email || "",
      passwordHash: account.password_hash || "",
    };
  }

  async function close() {
    await pool.end();
  }

  return {
    close,
    codeQuota: accessCodes.length,
    kind: "postgres",
    getPasswordAccount,
    registerPasswordAccount,
    redeemAccessCode,
    upsertGoogleAccount,
  };
}

async function ensureSchema(pool) {
  await pool.query(`
    create table if not exists access_codes (
      code_hash text primary key,
      label text not null default '',
      max_uses integer not null default 1 check (max_uses > 0),
      used_count integer not null default 0 check (used_count >= 0),
      disabled boolean not null default false,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )
  `);

  await pool.query(`
    create table if not exists accounts (
      id text primary key,
      provider text not null,
      provider_subject text not null,
      access_code_hash text references access_codes(code_hash),
      password_hash text not null default '',
      display_email text not null default '',
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      unique (provider, provider_subject)
    )
  `);
  await pool.query("alter table accounts add column if not exists password_hash text not null default ''");
}

async function seedAccessCodes(pool, accessCodes, hashCode) {
  for (const code of accessCodes) {
    await pool.query(
      `insert into access_codes (code_hash, label, max_uses)
       values ($1, $2, 1)
       on conflict (code_hash) do nothing`,
      [hashCode(code), code],
    );
  }
}

async function getAccount(client, provider, providerSubject) {
  const result = await client.query(
    `select id, provider, display_email
     from accounts
     where provider = $1 and provider_subject = $2`,
    [provider, providerSubject],
  );
  const account = result.rows[0];
  if (!account) return null;
  return {
    accountId: account.id,
    authProvider: account.provider,
    displayEmail: account.display_email || "",
  };
}

async function createAccount(client, { provider, providerSubject, accessCodeHash, displayEmail, passwordHash }) {
  const accountId = `acct_${crypto.randomUUID()}`;
  const result = await client.query(
    `insert into accounts (id, provider, provider_subject, access_code_hash, display_email, password_hash)
     values ($1, $2, $3, $4, $5, $6)
     returning id, provider, display_email`,
    [accountId, provider, providerSubject, accessCodeHash, displayEmail || "", passwordHash || ""],
  );
  const account = result.rows[0];
  return {
    accountId: account.id,
    authProvider: account.provider,
    displayEmail: account.display_email || "",
  };
}

function valid(value) {
  return { ok: true, value };
}

function invalid(error) {
  return { ok: false, error };
}

module.exports = {
  createPostgresAuthStore,
};
