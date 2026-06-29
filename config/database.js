/**
 * Configuration et pool de connexions PostgreSQL.
 * Utilise le module "pg" avec un pool partagé par toute l'application.
 */
const { Pool } = require('pg');
require('dotenv').config();

// Render fournit DATABASE_URL automatiquement (variable d'environnement).
// En local, on utilise les variables séparées du fichier .env.
const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false }, // requis par Render (PostgreSQL managé)
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT, 10) || 5432,
      database: process.env.DB_NAME || 'hopital_nkolfoulou',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000
    };

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('[PostgreSQL] Erreur inattendue du pool de connexions :', err.message);
});

/**
 * Exécute une requête SQL avec paramètres.
 * @param {string} text - Requête SQL paramétrée ($1, $2, ...)
 * @param {Array} params - Paramètres de la requête
 */
async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  if (process.env.NODE_ENV === 'development' && duration > 200) {
    console.log(`[PostgreSQL] Requête lente (${duration}ms): ${text.substring(0, 100)}`);
  }
  return res;
}

/**
 * Récupère un client dédié pour exécuter une transaction.
 * Usage :
 *   const client = await getClient();
 *   try {
 *     await client.query('BEGIN');
 *     ...
 *     await client.query('COMMIT');
 *   } catch (e) {
 *     await client.query('ROLLBACK');
 *     throw e;
 *   } finally {
 *     client.release();
 *   }
 */
async function getClient() {
  return pool.connect();
}

async function testConnection() {
  try {
    const res = await pool.query('SELECT NOW() AS heure_serveur, version() AS version');
    console.log('[PostgreSQL] Connexion réussie. Heure serveur :', res.rows[0].heure_serveur);
    return true;
  } catch (err) {
    console.error('[PostgreSQL] ÉCHEC de connexion à la base de données :', err.message);
    console.error('  -> Vérifiez que PostgreSQL est démarré et que les identifiants du fichier .env sont corrects.');
    return false;
  }
}

module.exports = { pool, query, getClient, testConnection };
