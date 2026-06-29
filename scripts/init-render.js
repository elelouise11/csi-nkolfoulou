/**
 * Script d'initialisation automatique pour Render.com
 * Exécuté une seule fois au démarrage si les tables n'existent pas encore.
 */
const { execSync } = require('child_process');
const { Pool } = require('pg');
require('dotenv').config();

const poolConfig = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } }
  : { host: process.env.DB_HOST || 'localhost', database: process.env.DB_NAME || 'hopital_nkolfoulou', user: process.env.DB_USER || 'postgres', password: process.env.DB_PASSWORD || '' };

const pool = new Pool(poolConfig);

async function initRender() {
  console.log('[Init] Vérification de la base de données...');
  try {
    const res = await pool.query(
      "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'utilisateurs'"
    );
    const tableExiste = parseInt(res.rows[0].count, 10) > 0;

    if (!tableExiste) {
      console.log('[Init] Base vide — migration en cours...');
      execSync('node database/migrate.js', { stdio: 'inherit' });
      console.log('[Init] Insertion des données de démo...');
      execSync('node database/seeds/seed.js', { stdio: 'inherit' });
      console.log('[Init] ✅ Base de données initialisée !');
    } else {
      console.log('[Init] ✅ Base de données déjà prête.');
    }
  } catch (err) {
    console.error('[Init] Erreur :', err.message);
  } finally {
    await pool.end();
  }
}

initRender();
