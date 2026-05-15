const crypto = require("crypto");

const count = Math.min(15, Math.max(1, Number(process.argv[2] || 15)));

for (let index = 0; index < count; index += 1) {
  const token = crypto.randomBytes(9).toString("base64url").toUpperCase();
  console.log(`EDDA-${token.slice(0, 4)}-${token.slice(4, 8)}-${token.slice(8, 12)}`);
}
