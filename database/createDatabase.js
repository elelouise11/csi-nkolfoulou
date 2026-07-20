require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

function getClientConfig() {
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }
    };
  }
  return {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    database: process.env.DB_NAME || 'hopital_nkolfoulou',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
  };
}

async function main() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  const client = new Client(getClientConfig());

  try {
    await client.connect();
    console.log('[Migration] Connecté à la base de données.');
    console.log('[Migration] Application du schéma SQL...');

    const instructions = splitSQL(sql);
    let ok = 0, skip = 0, erreur = 0;

    for (const instruction of instructions) {
      const stmt = instruction.trim();
      if (!stmt) continue;
      try {
        await client.query(stmt);
        ok++;
      } catch (err) {
        const codesOk = ['42710', '42P07', '42701', '23505', '42P06'];
        if (codesOk.includes(err.code)) {
          skip++;
        } else {
          console.error('[Migration] Erreur : ' + err.code + ' — ' + err.message);
          erreur++;
        }
      }
    }

    console.log('[Migration] Terminé : ' + ok + ' OK, ' + skip + ' ignorées, ' + erreur + ' erreurs.');
    if (erreur > 0) process.exitCode = 1;
  } catch (err) {
    console.error('[Migration] ÉCHEC connexion :', err.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

function splitSQL(sql) {
  const instructions = [];
  let current = '';
  let inDollarBlock = false;
  let dollarTag = '';
  const lines = sql.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!inDollarBlock) {
      const dollarMatch = trimmed.match(/\$(\w*)\$/);
      if (dollarMatch && (trimmed.startsWith('DO') || current.toUpperCase().includes('DO '))) {
        inDollarBlock = true;
        dollarTag = '$' + dollarMatch[1] + '$';
      }
    } else {
      if (line.includes(dollarTag)) {
        inDollarBlock = false;
        dollarTag = '';
      }
    }
    current += line + '\n';
    if (!inDollarBlock && trimmed.endsWith(';')) {
      instructions.push(current.trim());
      current = '';
    }
  }
  if (current.trim()) instructions.push(current.trim());
  return instructions;
}

main();