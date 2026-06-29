/**
 * Contrôleur public : page d'accueil et parcours de réservation intelligente.
 * Le parcours de réservation se déroule en plusieurs étapes :
 *  1. Saisie du motif en langage libre -> détection automatique du service
 *  2. Confirmation/ajustement du service par le patient
 *  3. Questionnaire ciblé selon le service détecté
 *  4. Informations patient (ou récupération si déjà inscrit) + choix créneau
 *  5. Récapitulatif et validation
 */
const dayjs = require('dayjs');
const { pool } = require('../config/database');
const { detecterService, QUESTIONNAIRES } = require('../utils/moteurOrientation');
const { envoyerEmail } = require('../utils/email');
const { envoyerSMS } = require('../utils/sms');
const { notifierRole } = require('../utils/notifications');

/** Page d'accueil publique (inspirée Maiia) */
async function afficherAccueil(req, res) {
  try {
    const servicesRes = await pool.query('SELECT * FROM services WHERE actif = TRUE ORDER BY nom');
    res.render('public/accueil', {
      title: 'Accueil',
      layout: 'partials/layout-public',
      services: servicesRes.rows
    });
  } catch (err) {
    console.error('[Public] Erreur chargement accueil :', err);
    res.render('public/accueil', { title: 'Accueil', layout: 'partials/layout-public', services: [] });
  }
}

/** Étape 1 : formulaire de saisie du motif */
function afficherEtapeMotif(req, res) {
  res.render('public/reservation-etape1-motif', {
    title: 'Prendre un rendez-vous',
    layout: 'partials/layout-public'
  });
}

/** Étape 1 -> 2 : analyse du motif et détection du service */
async function analyserMotif(req, res) {
  const { motif } = req.body;

  if (!motif || motif.trim().length < 3) {
    req.flash('erreur', 'Veuillez décrire brièvement le motif de votre consultation.');
    return res.redirect('/reservation/motif');
  }

  const { meilleurService, scores, urgent } = detecterService(motif);

  try {
    const serviceRes = await pool.query(
      'SELECT * FROM services WHERE code = $1',
      [meilleurService]
    );
    const tousServicesRes = await pool.query('SELECT * FROM services WHERE actif = TRUE ORDER BY nom');

    req.session.reservationEnCours = {
      motif: motif.trim(),
      serviceDetecteCode: meilleurService,
      scores,
      urgent
    };

    res.render('public/reservation-etape2-service', {
      title: 'Service suggéré',
      layout: 'partials/layout-public',
      motif: motif.trim(),
      serviceDetecte: serviceRes.rows[0] || null,
      tousServices: tousServicesRes.rows,
      urgent
    });
  } catch (err) {
    console.error('[Réservation] Erreur analyse motif :', err);
    req.flash('erreur', 'Une erreur est survenue. Veuillez réessayer.');
    res.redirect('/reservation/motif');
  }
}

/** Étape 2 -> 3 : confirmation du service, affichage du questionnaire ciblé */
async function confirmerService(req, res) {
  const { service_id } = req.body;

  if (!req.session.reservationEnCours) {
    return res.redirect('/reservation/motif');
  }

  try {
    const serviceRes = await pool.query('SELECT * FROM services WHERE id = $1', [service_id]);
    if (serviceRes.rowCount === 0) {
      req.flash('erreur', 'Service invalide.');
      return res.redirect('/reservation/motif');
    }
    const service = serviceRes.rows[0];
    req.session.reservationEnCours.serviceId = service.id;
    req.session.reservationEnCours.serviceCode = service.code;
    req.session.reservationEnCours.serviceNom = service.nom;

    const questions = QUESTIONNAIRES[service.code] || QUESTIONNAIRES.MEDECINE_GENERALE;

    res.render('public/reservation-etape3-questionnaire', {
      title: 'Questionnaire',
      layout: 'partials/layout-public',
      service,
      questions
    });
  } catch (err) {
    console.error('[Réservation] Erreur confirmation service :', err);
    req.flash('erreur', 'Une erreur est survenue. Veuillez réessayer.');
    res.redirect('/reservation/motif');
  }
}

/** Étape 3 -> 4 : enregistrement des réponses au questionnaire, affichage du formulaire patient + créneaux */
async function traiterQuestionnaire(req, res) {
  if (!req.session.reservationEnCours) {
    return res.redirect('/reservation/motif');
  }

  req.session.reservationEnCours.reponsesQuestionnaire = req.body;

  try {
    // Médecins du service concerné, pour proposer un choix de créneau
    const medecinsRes = await pool.query(
      `SELECT id, nom, prenom, specialite FROM utilisateurs
       WHERE role = 'medecin' AND service_id = $1 AND statut = 'actif'
       ORDER BY nom`,
      [req.session.reservationEnCours.serviceId]
    );

    // CORRECTIF : si le patient est déjà connu (connecté, ou identifié par téléphone lors
    // d'une réservation précédente dans cette session), on récupère sa fiche complète pour
    // pré-remplir TOUS les champs (nom, prénom, téléphone, email, date de naissance) — avant,
    // seuls nom/prénom/email étaient repris, ce qui faisait perdre le téléphone et la date
    // de naissance à chaque nouvelle réservation.
    let patientConnu = null;
    if (req.session.utilisateur && req.session.utilisateur.role === 'patient' && req.session.utilisateur.patientId) {
      const pRes = await pool.query('SELECT * FROM patients WHERE id = $1', [req.session.utilisateur.patientId]);
      patientConnu = pRes.rows[0] || null;
    } else if (req.session.dernierPatientTelephone) {
      const pRes = await pool.query('SELECT * FROM patients WHERE telephone = $1 ORDER BY created_at DESC LIMIT 1', [req.session.dernierPatientTelephone]);
      patientConnu = pRes.rows[0] || null;
    }

    res.render('public/reservation-etape4-creneau', {
      title: 'Choisir un créneau',
      layout: 'partials/layout-public',
      medecins: medecinsRes.rows,
      dateMin: dayjs().format('YYYY-MM-DD'),
      patientConnu
    });
  } catch (err) {
    console.error('[Réservation] Erreur traitement questionnaire :', err);
    req.flash('erreur', 'Une erreur est survenue. Veuillez réessayer.');
    res.redirect('/reservation/motif');
  }
}

/** Étape 4 -> 5 : enregistrement créneau + coordonnées, récapitulatif */
function traiterCreneauEtCoordonnees(req, res) {
  if (!req.session.reservationEnCours) {
    return res.redirect('/reservation/motif');
  }

  const {
    medecin_id, date_rdv, heure_rdv, type_rdv,
    nom, prenom, telephone, email, date_naissance
  } = req.body;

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

  // Mémorise le téléphone dans la session pour pré-remplir automatiquement
  // une éventuelle prochaine réservation (corrige la perte d'info signalée).
  req.session.dernierPatientTelephone = telephone;

  res.render('public/reservation-etape5-recapitulatif', {
    title: 'Récapitulatif',
    layout: 'partials/layout-public',
    reservation: req.session.reservationEnCours
  });
}

/** Étape 5 : validation finale, création du rendez-vous en base */
async function validerReservation(req, res) {
  const r = req.session.reservationEnCours;
  if (!r) {
    return res.redirect('/reservation/motif');
  }

  try {
    // Si l'utilisateur est connecté en tant que patient, on rattache directement son patient_id
    const patientId = (req.session.utilisateur && req.session.utilisateur.role === 'patient')
      ? req.session.utilisateur.patientId
      : null;

    // Calcul du numéro dans la file d'attente du jour pour ce service
    const fileRes = await pool.query(
      `SELECT COUNT(*) AS total FROM rendez_vous
       WHERE service_id = $1 AND date_heure::date = $2::date AND statut != 'annule'`,
      [r.serviceId, r.dateHeure]
    );
    const numeroFile = parseInt(fileRes.rows[0].total, 10) + 1;

    // IMPORTANT : une réservation faite en ligne n'est jamais affectée directement à un
    // médecin. Le médecin éventuellement choisi par le patient est conservé comme
    // "souhait" (medecin_souhaite_id) mais le RDV part avec le statut 'a_router' et
    // SANS medecin_id : c'est l'Accueil qui vérifie la disponibilité réelle du médecin
    // et qui route ensuite vers le médecin effectivement disponible (voir accueilController).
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
        numeroFile, r.medecinId ? `Médecin souhaité par le patient (id ${r.medecinId}) — à confirmer par l'accueil selon disponibilité.` : null
      ]
    );

    const rdvId = insertRes.rows[0].id;
    const heureFormatee = dayjs(r.dateHeure).format('DD/MM/YYYY à HH:mm');
    const messageConfirmation = `CSI Nkolfoulou : Votre demande de rendez-vous au service ${r.serviceNom} pour le ${heureFormatee} est enregistrée. Elle sera confirmée par notre accueil sous peu.`;

    if (r.telephoneProvisoire) {
      await envoyerSMS(r.telephoneProvisoire, messageConfirmation);
    }
    if (r.emailProvisoire) {
      await envoyerEmail(r.emailProvisoire, 'Demande de rendez-vous reçue - CSI Nkolfoulou', `<p>${messageConfirmation}</p>`);
    }

    // L'accueil est notifié qu'une nouvelle réservation en ligne attend d'être routée
    await notifierRole(
      'accueil',
      'Nouvelle réservation en ligne',
      `${r.prenomProvisoire} ${r.nomProvisoire} a réservé en ligne pour le service ${r.serviceNom} (${heureFormatee}). À router vers un médecin disponible.`,
      '/accueil/rendez-vous/a-router'
    );

    delete req.session.reservationEnCours;

    res.render('public/reservation-confirmation', {
      title: 'Demande de rendez-vous envoyée',
      layout: 'partials/layout-public',
      numeroFile,
      dateHeure: heureFormatee,
      serviceNom: r.serviceNom,
      rdvId
    });
  } catch (err) {
    console.error('[Réservation] Erreur validation finale :', err);
    req.flash('erreur', 'Une erreur est survenue lors de l\'enregistrement de votre rendez-vous.');
    res.redirect('/reservation/motif');
  }
}

module.exports = {
  afficherAccueil,
  afficherEtapeMotif,
  analyserMotif,
  confirmerService,
  traiterQuestionnaire,
  traiterCreneauEtCoordonnees,
  validerReservation
};
