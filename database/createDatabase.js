/**
 * Crée la base de données PostgreSQL si elle n'existe pas encore.
 * Se connecte à la base système "postgres" pour pouvoir exécuter CREATE DATABASE,
 * puis se déconnecte (CREATE DATABASE ne peut pas être exécuté dans une transaction
 * ni à l'intérieur d'un script multi-instructions classique).
 *
 * Usage : npm run db:create
 */
require('dotenv').config();
const { Client } = require('pg');

const DB_NAME = process.env.DB_NAME || 'hopital_nkolfoulou';

async function main() {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    database: 'postgres', // base système toujours présente
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
  });

  try {
    await client.connect();
    console.log('[Connexion] Connecté au serveur PostgreSQL avec succès.');

    const checkRes = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [DB_NAME]
    );

    if (checkRes.rowCount > 0) {
      console.log(`[Info] La base de données "${DB_NAME}" existe déjà. Aucune action nécessaire.`);
    } else {
      // Le nom de la base est contrôlé par nous (variable d'environnement), pas par
      // une entrée utilisateur externe non validée : l'interpolation directe est sûre ici.
      await client.query(`CREATE DATABASE "${DB_NAME}" ENCODING 'UTF8'`);
      console.log(`[Succès] Base de données "${DB_NAME}" créée avec succès.`);
    }
  } catch (err) {
    console.error('[Erreur] Impossible de créer la base de données :', err.message);
    console.error('  -> Vérifiez que le service PostgreSQL est démarré et que DB_USER/DB_PASSWORD dans .env sont corrects.');
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

main();
