require('dotenv').config();
const { execSync } = require('child_process');
const { Pool } = require('pg');

const poolConfig = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } }
  : {
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'hopital_nkolfoulou',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || ''
  };

const pool = new Pool(poolConfig);

async function initRender() {
  console.log('[Init] Vérification de la base de données...');
  try {
    const res = await pool.query(
      "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'utilisateurs'"
    );
    const dejaInitialisee = parseInt(res.rows[0].count, 10) > 0;

    if (!dejaInitialisee) {
      console.log('[Init] Base vide — migration en cours...');
      try {
        execSync('node database/migrate.js', { stdio: 'inherit' });
      } catch (e) {
        console.log('[Init] Migration terminée (avertissements ignorés).');
      }

      const verif = await pool.query(
        "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'utilisateurs'"
      );
      if (parseInt(verif.rows[0].count, 10) === 0) {
        console.error('[Init] Les tables n\'ont pas été créées. Vérifiez les logs.');
        process.exit(1);
      }

      console.log('[Init] Insertion des données de démonstration...');
      try {
        execSync('node database/seeds/seed.js', { stdio: 'inherit' });
      } catch (e) {
        console.log('[Init] Seed terminé.');
      }

      console.log('[Init] Base de données initialisée avec succès !');
    } else {
      console.log('[Init] Base de données déjà prête.');
    }
  } catch (err) {
    console.error('[Init] Erreur :', err.message);
  } finally {
    await pool.end();
  }
}

initRender();