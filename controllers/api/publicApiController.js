/**
 * API JSON publique, consommée par le frontend React (dossier /frontend).
 * Réutilise la même logique métier (pool SQL, moteur d'orientation, sessions)
 * que les contrôleurs EJS existants, mais répond en JSON au lieu de render().
 */
const dayjs = require('dayjs');
const { pool } = require('../../config/database');
const { detecterService, QUESTIONNAIRES } = require('../../utils/moteurOrientation');
const { envoyerEmail } = require('../../utils/email');
const { envoyerSMS } = require('../../utils/sms');
const { notifierRole } = require('../../utils/notifications');

/** GET /api/public/services */
async function listerServices(req, res) {
  try {
    const result = await pool.query('SELECT * FROM services WHERE actif = TRUE ORDER BY nom');
    res.json({ services: result.rows });
  } catch (err) {
    console.error('[API Public] Erreur listerServices :', err);
    res.status(500).json({ erreur: 'Erreur serveur.' });
  }
}

/** POST /api/public/reservation/analyser-motif  { motif } */
async function analyserMotif(req, res) {
  const { motif } = req.body;
  if (!motif || motif.trim().length < 3) {
    return res.status(400).json({ erreur: 'Le motif doit contenir au moins 3 caractères.' });
  }
  try {
    const { meilleurService, scores, urgent } = detecterService(motif);
    const serviceRes = await pool.query('SELECT * FROM services WHERE code = $1', [meilleurService]);
    const tousServicesRes = await pool.query('SELECT * FROM services WHERE actif = TRUE ORDER BY nom');

    req.session.reservationEnCours = { motif: motif.trim(), serviceDetecteCode: meilleurService, scores, urgent };

    res.json({
      motif: motif.trim(),
      serviceDetecte: serviceRes.rows[0] || null,
      tousServices: tousServicesRes.rows,
      urgent
    });
  } catch (err) {
    console.error('[API Public] Erreur analyserMotif :', err);
    res.status(500).json({ erreur: 'Erreur serveur.' });
  }
}

/** POST /api/public/reservation/confirmer-service { service_id } */
async function confirmerService(req, res) {
  const { service_id } = req.body;
  if (!req.session.reservationEnCours) {
    return res.status(400).json({ erreur: 'Aucune réservation en cours. Recommencez à l\'étape 1.' });
  }
  try {
    const serviceRes = await pool.query('SELECT * FROM services WHERE id = $1', [service_id]);
    if (serviceRes.rowCount === 0) {
      return res.status(400).json({ erreur: 'Service invalide.' });
    }
    const service = serviceRes.rows[0];
    req.session.reservationEnCours.serviceId = service.id;
    req.session.reservationEnCours.serviceCode = service.code;
    req.session.reservationEnCours.serviceNom = service.nom;

    const questions = QUESTIONNAIRES[service.code] || QUESTIONNAIRES.MEDECINE_GENERALE;
    res.json({ service, questions });
  } catch (err) {
    console.error('[API Public] Erreur confirmerService :', err);
    res.status(500).json({ erreur: 'Erreur serveur.' });
  }
}

/** POST /api/public/reservation/questionnaire { ...reponses } */
async function traiterQuestionnaire(req, res) {
  if (!req.session.reservationEnCours) {
    return res.status(400).json({ erreur: 'Session de réservation expirée.' });
  }
  req.session.reservationEnCours.reponsesQuestionnaire = req.body;

  try {
    const medecinsRes = await pool.query(
      `SELECT id, nom, prenom, specialite FROM utilisateurs
       WHERE role = 'medecin' AND service_id = $1 AND statut = 'actif' ORDER BY nom`,
      [req.session.reservationEnCours.serviceId]
    );

    let patientConnu = null;
    if (req.session.utilisateur && req.session.utilisateur.role === 'patient' && req.session.utilisateur.patientId) {
      const pRes = await pool.query('SELECT * FROM patients WHERE id = $1', [req.session.utilisateur.patientId]);
      patientConnu = pRes.rows[0] || null;
    } else if (req.session.dernierPatientTelephone) {
      const pRes = await pool.query('SELECT * FROM patients WHERE telephone = $1 ORDER BY created_at DESC LIMIT 1', [req.session.dernierPatientTelephone]);
      patientConnu = pRes.rows[0] || null;
    }

    res.json({ medecins: medecinsRes.rows, dateMin: dayjs().format('YYYY-MM-DD'), patientConnu });
  } catch (err) {
    console.error('[API Public] Erreur traiterQuestionnaire :', err);
    res.status(500).json({ erreur: 'Erreur serveur.' });
  }
}

/** POST /api/public/reservation/creneau */
function traiterCreneau(req, res) {
  if (!req.session.reservationEnCours) {
    return res.status(400).json({ erreur: 'Session de réservation expirée.' });
  }
  const { medecin_id, date_rdv, heure_rdv, type_rdv, nom, prenom, telephone, email, date_naissance } = req.body;

  Object.assign(req.session.reservationEnCours, {
    medecinId: medecin_id || null,
    dateHeure: `${date_rdv}T${heure_rdv}:00`,
    typeRdv: type_rdv || 'presentiel',
    nomProvisoire: nom,
    prenomProvisoire: prenom,
    telephoneProvisoire: telephone,
    emailProvisoire: email,
    dateNaissanceProvisoire: date_naissance
  });
  req.session.dernierPatientTelephone = telephone;

  res.json({ recapitulatif: req.session.reservationEnCours });
}

/** POST /api/public/reservation/valider */
async function validerReservation(req, res) {
  const r = req.session.reservationEnCours;
  if (!r) {
    return res.status(400).json({ erreur: 'Session de réservation expirée.' });
  }

  try {
    const patientId = (req.session.utilisateur && req.session.utilisateur.role === 'patient')
      ? req.session.utilisateur.patientId : null;

    const fileRes = await pool.query(
      `SELECT COUNT(*) AS total FROM rendez_vous WHERE service_id = $1 AND date_heure::date = $2::date AND statut != 'annule'`,
      [r.serviceId, r.dateHeure]
    );
    const numeroFile = parseInt(fileRes.rows[0].total, 10) + 1;

    const insertRes = await pool.query(
      `INSERT INTO rendez_vous
        (patient_id, nom_provisoire, prenom_provisoire, telephone_provisoire, email_provisoire,
         date_naissance_provisoire, medecin_id, service_id, type_rdv, date_heure, motif,
         reponses_questionnaire, service_suggere_id, score_orientation, statut, numero_file, origine, notes_internes)
       VALUES ($1,$2,$3,$4,$5,$6,NULL,$7,$8,$9,$10,$11,$12,$13,'a_router',$14,'en_ligne',$15)
       RETURNING id, uuid`,
      [
        patientId, r.nomProvisoire, r.prenomProvisoire, r.telephoneProvisoire, r.emailProvisoire,
        r.dateNaissanceProvisoire || null, r.serviceId, r.typeRdv, r.dateHeure, r.motif,
        JSON.stringify(r.reponsesQuestionnaire || {}), r.serviceId, JSON.stringify(r.scores || {}),
        numeroFile, r.medecinId ? `Médecin souhaité par le patient (id ${r.medecinId}) — à confirmer par l'accueil.` : null
      ]
    );

    const heureFormatee = dayjs(r.dateHeure).format('DD/MM/YYYY à HH:mm');
    const messageConfirmation = `CSI Nkolfoulou : Votre demande de rendez-vous au service ${r.serviceNom} pour le ${heureFormatee} est enregistrée. Elle sera confirmée par notre accueil sous peu.`;

    if (r.telephoneProvisoire) await envoyerSMS(r.telephoneProvisoire, messageConfirmation);
    if (r.emailProvisoire) await envoyerEmail(r.emailProvisoire, 'Demande de rendez-vous reçue - CSI Nkolfoulou', `<p>${messageConfirmation}</p>`);

    await notifierRole('accueil', 'Nouvelle réservation en ligne',
      `${r.prenomProvisoire} ${r.nomProvisoire} a réservé en ligne pour le service ${r.serviceNom} (${heureFormatee}). À router vers un médecin disponible.`,
      '/accueil/rendez-vous/a-router');

    const reponse = {
      numeroFile, dateHeure: heureFormatee, serviceNom: r.serviceNom,
      rdvId: insertRes.rows[0].id
    };
    delete req.session.reservationEnCours;
    res.json(reponse);
  } catch (err) {
    console.error('[API Public] Erreur validerReservation :', err);
    res.status(500).json({ erreur: 'Erreur lors de l\'enregistrement du rendez-vous.' });
  }
}

module.exports = {
  listerServices, analyserMotif, confirmerService, traiterQuestionnaire, traiterCreneau, validerReservation
};
