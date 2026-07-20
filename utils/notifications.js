/**
 * Service centralisé de notifications internes (table "notifications").
 * Utilisé partout dans l'application pour informer un utilisateur ou un
 * patient qu'une action vient de se produire (RDV confirmé, résultat prêt,
 * stock critique, ordonnance délivrée, etc.)
 *
 * Les notifications s'affichent dans la cloche de l'interface (voir
 * GET /api/notifications) et peuvent, en plus, déclencher un SMS/email
 * réel via utils/sms.js et utils/email.js si demandé.
 */
const { pool } = require('../config/database');

/**
 * Crée une notification pour un UTILISATEUR (compte interne : médecin, accueil, etc.)
 */
async function notifierUtilisateur(utilisateurId, titre, message, lien = null) {
  if (!utilisateurId) return null;
  try {
    const res = await pool.query(
      `INSERT INTO notifications (destinataire_utilisateur_id, canal, titre, message, lien, envoyee, date_envoi)
       VALUES ($1, 'systeme', $2, $3, $4, TRUE, NOW()) RETURNING id`,
      [utilisateurId, titre, message, lien]
    );
    return res.rows[0].id;
  } catch (err) {
    console.error('[Notifications] Erreur notifierUtilisateur :', err.message);
    return null;
  }
}

/**
 * Crée une notification pour un PATIENT (visible dans son espace).
 */
async function notifierPatient(patientId, titre, message, lien = null) {
  if (!patientId) return null;
  try {
    const res = await pool.query(
      `INSERT INTO notifications (destinataire_patient_id, canal, titre, message, lien, envoyee, date_envoi)
       VALUES ($1, 'systeme', $2, $3, $4, TRUE, NOW()) RETURNING id`,
      [patientId, titre, message, lien]
    );
    return res.rows[0].id;
  } catch (err) {
    console.error('[Notifications] Erreur notifierPatient :', err.message);
    return null;
  }
}

/**
 * Notifie tous les utilisateurs actifs d'un rôle donné (ex: tous les pharmaciens
 * lors d'une rupture de stock, tous les agents d'accueil lors d'une nouvelle
 * réservation en ligne à router).
 */
async function notifierRole(role, titre, message, lien = null) {
  try {
    const usersRes = await pool.query(
      "SELECT id FROM utilisateurs WHERE role = $1 AND statut = 'actif'",
      [role]
    );
    for (const u of usersRes.rows) {
      await notifierUtilisateur(u.id, titre, message, lien);
    }
    return usersRes.rows.length;
  } catch (err) {
    console.error('[Notifications] Erreur notifierRole :', err.message);
    return 0;
  }
}

/** Compte les notifications non lues d'un utilisateur (pour la cloche).
 *  patientId est fourni en plus pour les comptes patients, car certaines notifications
 *  (résultats, RDV confirmé...) sont enregistrées via notifierPatient() sous une colonne différente. */
async function compterNonLues(utilisateurId, patientId = null) {
  try {
    const res = await pool.query(
      `SELECT COUNT(*) AS total FROM notifications
       WHERE lue = FALSE AND (destinataire_utilisateur_id = $1 OR destinataire_patient_id = $2)`,
      [utilisateurId, patientId]
    );
    return parseInt(res.rows[0].total, 10);
  } catch (err) {
    return 0;
  }
}

/** Liste les dernières notifications d'un utilisateur (voir note ci-dessus pour patientId) */
async function listerNotifications(utilisateurId, limite = 20, patientId = null) {
  try {
    const res = await pool.query(
      `SELECT * FROM notifications
       WHERE destinataire_utilisateur_id = $1 OR destinataire_patient_id = $3
       ORDER BY created_at DESC LIMIT $2`,
      [utilisateurId, limite, patientId]
    );
    return res.rows;
  } catch (err) {
    return [];
  }
}

async function marquerLue(notificationId, utilisateurId, patientId = null) {
  try {
    await pool.query(
      `UPDATE notifications SET lue = TRUE
       WHERE id = $1 AND (destinataire_utilisateur_id = $2 OR destinataire_patient_id = $3)`,
      [notificationId, utilisateurId, patientId]
    );
  } catch (err) {
    console.error('[Notifications] Erreur marquerLue :', err.message);
  }
}

async function marquerToutesLues(utilisateurId, patientId = null) {
  try {
    await pool.query(
      `UPDATE notifications SET lue = TRUE
       WHERE lue = FALSE AND (destinataire_utilisateur_id = $1 OR destinataire_patient_id = $2)`,
      [utilisateurId, patientId]
    );
  } catch (err) {
    console.error('[Notifications] Erreur marquerToutesLues :', err.message);
  }
}

module.exports = {
  notifierUtilisateur, notifierPatient, notifierRole,
  compterNonLues, listerNotifications, marquerLue, marquerToutesLues
};