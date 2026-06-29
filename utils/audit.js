/**
 * Service de journalisation d'audit :
 * - journal_connexions : qui se connecte, quand, depuis quelle IP
 * - journal_modifications : qui modifie quoi (traçabilité CRUD)
 */
const { pool } = require('../config/database');

async function journaliserConnexion({ utilisateurId, email, succes, ip, userAgent }) {
  try {
    const res = await pool.query(
      `INSERT INTO journal_connexions (utilisateur_id, email_tentative, succes, adresse_ip, user_agent)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [utilisateurId || null, email, succes, ip, userAgent]
    );
    return res.rows[0].id;
  } catch (err) {
    console.error('[Audit] Erreur journalisation connexion :', err.message);
    return null;
  }
}

async function journaliserDeconnexion(journalConnexionId) {
  if (!journalConnexionId) return;
  try {
    await pool.query(
      `UPDATE journal_connexions
       SET date_deconnexion = NOW(),
           duree_secondes = EXTRACT(EPOCH FROM (NOW() - date_connexion))::INTEGER
       WHERE id = $1`,
      [journalConnexionId]
    );
  } catch (err) {
    console.error('[Audit] Erreur journalisation déconnexion :', err.message);
  }
}

async function journaliserModification({ utilisateurId, table, enregistrementId, action, avant, apres, ip }) {
  try {
    await pool.query(
      `INSERT INTO journal_modifications
        (utilisateur_id, table_concernee, enregistrement_id, action, donnees_avant, donnees_apres, adresse_ip)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        utilisateurId || null,
        table,
        enregistrementId || null,
        action,
        avant ? JSON.stringify(avant) : null,
        apres ? JSON.stringify(apres) : null,
        ip || null
      ]
    );
  } catch (err) {
    console.error('[Audit] Erreur journalisation modification :', err.message);
  }
}

module.exports = { journaliserConnexion, journaliserDeconnexion, journaliserModification };
