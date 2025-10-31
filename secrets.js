const express = require('express');
const router = express.Router();
const sqlite3 = require('sqlite3').verbose();
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { encrypt, decrypt } = require('../crypto');

const dbFile = process.env.DATABASE_FILE || './data/cloudvault.sqlite';
const db = new sqlite3.Database(dbFile);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS vaults (
    id TEXT PRIMARY KEY,
    owner_id INTEGER,
    name TEXT
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS secrets (
    id TEXT PRIMARY KEY,
    vault_id TEXT,
    key TEXT,
    value_encrypted TEXT,
    version INTEGER,
    created_at INTEGER
  )`);
});

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'unauthorized' });
  const token = header.split(' ')[1];
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    req.user = payload;
    next();
  } catch (e) {
    res.status(401).json({ error: 'invalid token' });
  }
}

// create a vault
router.post('/vault', auth, async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const id = uuidv4();
  db.run('INSERT INTO vaults (id, owner_id, name) VALUES (?, ?, ?)', [id, req.user.id, name], function(err) {
    if (err) return res.status(500).json({ error: 'db error' });
    res.json({ id, name });
  });
});

// list user's vaults
router.get('/vaults', auth, (req, res) => {
  db.all('SELECT id, name FROM vaults WHERE owner_id = ?', [req.user.id], (err, rows) => {
    if (err) return res.status(500).json({ error: 'db error' });
    res.json({ vaults: rows });
  });
});

// add secret to vault (creates new version)
router.post('/vault/:vaultId/secret', auth, (req, res) => {
  const { vaultId } = req.params;
  const { key, value } = req.body;
  if (!key || !value) return res.status(400).json({ error: 'key and value required' });

  // check vault ownership
  db.get('SELECT * FROM vaults WHERE id = ? AND owner_id = ?', [vaultId, req.user.id], (err, vault) => {
    if (err || !vault) return res.status(403).json({ error: 'forbidden or vault not found' });

    // determine version
    db.get('SELECT MAX(version) as v FROM secrets WHERE vault_id = ? AND key = ?', [vaultId, key], (err, row) => {
      const version = (row && row.v) ? row.v + 1 : 1;
      const id = uuidv4();
      const encrypted = encrypt(value);
      const now = Date.now();
      db.run('INSERT INTO secrets (id, vault_id, key, value_encrypted, version, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [id, vaultId, key, encrypted, version, now], function(err) {
          if (err) return res.status(500).json({ error: 'db error' });
          res.json({ id, key, version, created_at: now });
        });
    });
  });
});

// list secrets in a vault (latest versions only)
router.get('/vault/:vaultId/secrets', auth, (req, res) => {
  const { vaultId } = req.params;
  db.get('SELECT * FROM vaults WHERE id = ? AND owner_id = ?', [vaultId, req.user.id], (err, vault) => {
    if (err || !vault) return res.status(403).json({ error: 'forbidden or vault not found' });
    db.all(`SELECT s.key, s.version, s.created_at, s.id
            FROM secrets s
            JOIN (SELECT key, MAX(version) as mv FROM secrets WHERE vault_id = ? GROUP BY key) m
            ON s.key = m.key AND s.version = m.mv
            WHERE s.vault_id = ?`, [vaultId, vaultId], (err, rows) => {
      if (err) return res.status(500).json({ error: 'db error' });
      res.json({ secrets: rows });
    });
  });
});

// get specific secret (optionally version)
router.get('/vault/:vaultId/secret/:key', auth, (req, res) => {
  const { vaultId, key } = req.params;
  const version = req.query.version ? parseInt(req.query.version) : null;
  db.get('SELECT * FROM vaults WHERE id = ? AND owner_id = ?', [vaultId, req.user.id], (err, vault) => {
    if (err || !vault) return res.status(403).json({ error: 'forbidden or vault not found' });
    const sql = version ? 'SELECT * FROM secrets WHERE vault_id = ? AND key = ? AND version = ?' : 
                          'SELECT * FROM secrets WHERE vault_id = ? AND key = ? ORDER BY version DESC LIMIT 1';
    const params = version ? [vaultId, key, version] : [vaultId, key];
    db.get(sql, params, (err, row) => {
      if (err || !row) return res.status(404).json({ error: 'secret not found' });
      let decrypted;
      try {
        decrypted = decrypt(row.value_encrypted);
      } catch (e) {
        return res.status(500).json({ error: 'decryption failed' });
      }
      res.json({ key: row.key, value: decrypted, version: row.version, created_at: row.created_at });
    });
  });
});

module.exports = router;
