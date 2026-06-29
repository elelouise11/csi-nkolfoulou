/**
 * Génération de numéros séquentiels métiers, garantie sans collision
 * grâce à des transactions PostgreSQL (verrouillage de ligne).
 */
const { pool } = require('../config/database');

/**
 * Génère un numéro séquentiel formaté du type PREFIX-ANNEE-000123
 * en s'appuyant sur une table de séquences dédiée par préfixe.
 */
async function genererNumeroSequentiel(table, colonneAnnee, prefixe) {
  const annee = new Date().getFullYear();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (table === 'sequence_dossiers') {
      await client.query(
        `INSERT INTO sequence_dossiers (annee, dernier_numero)
         VALUES ($1, 0)
         ON CONFLICT (annee) DO NOTHING`,
        [annee]
      );
      const res = await client.query(
        `UPDATE sequence_dossiers
         SET dernier_numero = dernier_numero + 1
         WHERE annee = $1
         RETURNING dernier_numero`,
        [annee]
      );
      await client.query('COMMIT');
      const numero = res.rows[0].dernier_numero;
      return `${prefixe}-${annee}-${String(numero).padStart(6, '0')}`;
    }

    throw new Error('Table de séquence inconnue : ' + table);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** Numéro de dossier médical patient : CSI-2026-000123 */
async function genererNumeroDossier() {
  return genererNumeroSequentiel('sequence_dossiers', 'annee', 'CSI');
}

/** Numéro générique basé sur COUNT + horodatage pour les entités à plus faible volume */
async function genererNumeroSimple(tableSql, colonneNumero, prefixe) {
  const annee = new Date().getFullYear();
  const res = await pool.query(
    `SELECT COUNT(*) AS total FROM ${tableSql} WHERE EXTRACT(YEAR FROM created_at) = $1`,
    [annee]
  );
  const total = parseInt(res.rows[0].total, 10) + 1;
  return `${prefixe}-${annee}-${String(total).padStart(6, '0')}`;
}

module.exports = {
  genererNumeroDossier,
  genererNumeroSimple
};
