// Simple AES-256-GCM helper using Node's crypto
const crypto = require('crypto');

// MASTER_KEY should be 32 bytes (256 bits) in hex or base64 in env
const rawKey = process.env.MASTER_KEY || 'default_master_key_32_bytes____';
let key;
try {
  // try hex
  if (/^[0-9a-fA-F]{64}$/.test(rawKey)) {
    key = Buffer.from(rawKey, 'hex');
  } else {
    // treat as base64 or raw; fallback to utf8 pad/truncate (not recommended)
    key = Buffer.from(rawKey, 'base64');
    if (key.length !== 32) {
      key = Buffer.alloc(32);
      Buffer.from(rawKey).copy(key);
    }
  }
} catch (e) {
  key = Buffer.alloc(32);
}

function encrypt(plaintext) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64');
}

function decrypt(payload) {
  const data = Buffer.from(payload, 'base64');
  const iv = data.slice(0, 12);
  const tag = data.slice(12, 28);
  const encrypted = data.slice(28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
}

module.exports = { encrypt, decrypt };
