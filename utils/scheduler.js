/**
 * Tâches planifiées (cron) :
 *  - Sauvegarde automatique quotidienne de la base de données
 *  - Envoi de rappels de rendez-vous (SMS + email) la veille du RDV
 */
const cron = require('node-cron');
const dayjs = require('dayjs');
const { pool } = require('../config/database');
const { executerSauvegarde } = require('./backup');
const { envoyerSMS } = require('./sms');
const { envoyerEmail } = require('./email');

const heureSauvegarde = parseInt(process.env.BACKUP_HOUR, 10) || 2;

// --- Sauvegarde automatique quotidienne (heure configurable, par défaut 02h00) ---
if (process.env.BACKUP_ENABLED !== 'false') {
  cron.schedule(`0 ${heureSauvegarde} * * *`, async () => {
    console.log('[Planificateur] Lancement de la sauvegarde automatique quotidienne...');
    await executerSauvegarde();
  });
  console.log(`[Planificateur] Sauvegarde automatique programmée chaque jour à ${heureSauvegarde}h00.`);
}

// --- Rappels de rendez-vous : envoyés chaque jour à 8h00 pour les RDV du lendemain ---
cron.schedule('0 8 * * *', async () => {
  console.log('[Planificateur] Vérification des rendez-vous à rappeler...');
  try {
    const demainDebut = dayjs().add(1, 'day').startOf('day').toISOString();
    const demainFin = dayjs().add(1, 'day').endOf('day').toISOString();

    const res = await pool.query(
      `SELECT rv.*, p.nom AS patient_nom, p.prenom AS patient_prenom,
              p.telephone AS patient_telephone, p.email AS patient_email
       FROM rendez_vous rv
       LEFT JOIN patients p ON p.id = rv.patient_id
       WHERE rv.date_heure BETWEEN $1 AND $2
         AND rv.statut IN ('en_attente', 'confirme')`,
      [demainDebut, demainFin]
    );

    for (const rdv of res.rows) {
      const telephone = rdv.patient_telephone || rdv.telephone_provisoire;
      const email = rdv.patient_email || rdv.email_provisoire;
      const nomComplet = rdv.patient_nom
        ? `${rdv.patient_nom} ${rdv.patient_prenom}`
        : `${rdv.nom_provisoire || ''} ${rdv.prenom_provisoire || ''}`.trim();
      const heureFormatee = dayjs(rdv.date_heure).format('DD/MM/YYYY à HH:mm');
      const message = `CSI Nkolfoulou : Bonjour ${nomComplet}, rappel de votre rendez-vous le ${heureFormatee}. Merci de vous présenter 15 min avant.`;

      if (telephone) {
        await envoyerSMS(telephone, message);
      }
      if (email) {
        await envoyerEmail(email, 'Rappel de votre rendez-vous - CSI Nkolfoulou', `<p>${message}</p>`);
      }
    }
    console.log(`[Planificateur] ${res.rows.length} rappel(s) de rendez-vous traité(s).`);
  } catch (err) {
    console.error('[Planificateur] Erreur lors de l\'envoi des rappels de RDV :', err.message);
  }
});

console.log('[Planificateur] Rappels de rendez-vous programmés chaque jour à 8h00.');

module.exports = {};
