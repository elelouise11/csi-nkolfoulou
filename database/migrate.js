/**
 * Applique le schéma SQL complet (database/schema.sql) sur la base de données cible.
 * Usage : npm run db:migrate
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

async function main() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  const clientConfig = process.env.DATABASE_URL
    ? {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false } // requis par Render (PostgreSQL managé)
    }
    : {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT, 10) || 5432,
      database: process.env.DB_NAME || 'hopital_nkolfoulou',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
    };

  const client = new Client(clientConfig);

  try {
    await client.connect();
    console.log('[Migration] Connecté à la base de données.');
    console.log('[Migration] Application du schéma SQL (database/schema.sql)...');
    await client.query(sql);
    console.log('[Migration] Schéma appliqué avec succès : toutes les tables, types et index sont créés.');
  } catch (err) {
    console.error('[Migration] ÉCHEC lors de l\'application du schéma :', err.message);
    console.error(err.detail ? `  Détail : ${err.detail}` : '');
    console.error('  -> Astuce : si l\'erreur concerne un type déjà existant, c\'est normal lors d\'une ré-exécution, le script est conçu pour être idempotent sur les tables/index.');
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

main();