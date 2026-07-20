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
const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const { detecterService, QUESTIONNAIRES } = require('../utils/moteurOrientation');
const { envoyerEmail } = require('../utils/email');
const { envoyerSMS } = require('../utils/sms');
const { notifierRole } = require('../utils/notifications');
const { genererNumeroDossier } = require('../utils/numerotation');
const { genererQRCodePatient } = require('../utils/qrcode');


/** Icone affichee pour chaque code de service sur la page d'accueil */
const ICONES_SERVICES = {
  URGENCES: '🚨',
  CARDIOLOGIE: '❤️',
  PEDIATRIE: '👶',
  GYNECOLOGIE: '🤰',
  OPHTALMOLOGIE: '👁️',
  ORTHOPEDIE: '🦴',
  NEUROLOGIE: '🧠',
  PSYCHIATRIE: '💆',
  LABORATOIRE: '🔬',
  MEDECINE_GENERALE: '🩺'
};

/** Services affiches sur l'accueil si la base de donnees n'en renvoie aucun */
const SERVICES_PAR_DEFAUT = [
  { code: 'MEDECINE_GENERALE', nom: 'Medecine generale', description: 'Consultations, bilans, prescriptions' },
  { code: 'GYNECOLOGIE', nom: 'Gynecologie / Maternite', description: 'Suivi grossesse, accouchement' },
  { code: 'PEDIATRIE', nom: 'Pediatrie', description: 'Soins enfants, vaccinations' },
  { code: 'LABORATOIRE', nom: 'Laboratoire', description: 'Analyses biologiques' },
  { code: 'CARDIOLOGIE', nom: 'Cardiologie', description: 'ECG, hypertension' },
  { code: 'ORTHOPEDIE', nom: 'Orthopedie', description: 'Fractures, entorses' }
];

/** Ajoute l'icone correspondante a chaque service, pour l'affichage */
function ajouterIcones(listeServices) {
  return listeServices.map(function (s) {
    return {
      code: s.code,
      nom: s.nom,
      description: s.description,
      icone: ICONES_SERVICES[s.code] || '🏥'
    };
  });
}

/** Page d'accueil publique (inspirée Maiia) */
async function afficherAccueil(req, res) {
  try {
    const servicesRes = await pool.query('SELECT * FROM services WHERE actif = TRUE ORDER BY nom');
    const listeServices = servicesRes.rows.length > 0 ? servicesRes.rows : SERVICES_PAR_DEFAUT;
    res.render('public/accueil', {
      title: 'Accueil',
      layout: 'partials/layout-public',
      services: ajouterIcones(listeServices)
    });
  } catch (err) {
    console.error('[Public] Erreur chargement accueil :', err);
    res.render('public/accueil', {
      title: 'Accueil',
      layout: 'partials/layout-public',
      services: ajouterIcones(SERVICES_PAR_DEFAUT)
    });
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
    nom, prenom, telephone, email, date_naissance, sexe
  } = req.body;

  Object.assign(req.session.reservationEnCours, {
    medecinId: medecin_id || null,
    dateHeure: `${date_rdv}T${heure_rdv}:00`,
    typeRdv: type_rdv || 'presentiel',
    nomProvisoire: nom,
    prenomProvisoire: prenom,
    telephoneProvisoire: telephone,
    emailProvisoire: email,
    dateNaissanceProvisoire: date_naissance,
    sexeProvisoire: sexe || null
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
    let patientId = (req.session.utilisateur && req.session.utilisateur.role === 'patient')
      ? req.session.utilisateur.patientId
      : null;
    let compteAutoCree = null;

    if (!patientId && r.telephoneProvisoire) {
      const existantRes = await pool.query(
        'SELECT id FROM patients WHERE telephone = $1 ORDER BY created_at DESC LIMIT 1',
        [r.telephoneProvisoire]
      );

      if (existantRes.rowCount > 0) {
        patientId = existantRes.rows[0].id;
      } else if (r.emailProvisoire && r.sexeProvisoire) {
        const emailNormalise = r.emailProvisoire.trim().toLowerCase();
        const emailExistant = await pool.query('SELECT id FROM utilisateurs WHERE email = $1', [emailNormalise]);

        if (emailExistant.rowCount === 0) {
          const client = await pool.connect();
          try {
            await client.query('BEGIN');
            const motDePasseGenere = Math.random().toString(36).slice(-10);
            const motDePasseHash = await bcrypt.hash(motDePasseGenere, 10);

            const utilisateurRes = await client.query(
              `INSERT INTO utilisateurs (role, nom, prenom, email, telephone, mot_de_passe_hash, sexe, date_naissance, doit_changer_mdp)
               VALUES ('patient', $1, $2, $3, $4, $5, $6, $7, TRUE) RETURNING id`,
              [r.nomProvisoire, r.prenomProvisoire, emailNormalise, r.telephoneProvisoire, motDePasseHash, r.sexeProvisoire, r.dateNaissanceProvisoire || null]
            );
            const utilisateurId = utilisateurRes.rows[0].id;
            const numeroDossier = await genererNumeroDossier();

            const patientRes = await client.query(
              `INSERT INTO patients (numero_dossier, utilisateur_id, nom, prenom, sexe, date_naissance, telephone, email)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id, uuid`,
              [numeroDossier, utilisateurId, r.nomProvisoire, r.prenomProvisoire, r.sexeProvisoire, r.dateNaissanceProvisoire || null, r.telephoneProvisoire, emailNormalise]
            );
            patientId = patientRes.rows[0].id;
            const patientUuid = patientRes.rows[0].uuid;

            await client.query('INSERT INTO dossiers_medicaux (patient_id) VALUES ($1)', [patientId]);
            await client.query('COMMIT');

            try {
              const qrPath = await genererQRCodePatient(patientUuid, numeroDossier);
              await pool.query('UPDATE patients SET qr_code_path = $1 WHERE id = $2', [qrPath, patientId]);
            } catch (eQr) { console.error('[Réservation] QR code non généré :', eQr.message); }

            compteAutoCree = { email: emailNormalise, motDePasse: motDePasseGenere, numeroDossier };
          } catch (eCreation) {
            await client.query('ROLLBACK');
            console.error('[Réservation] Erreur création automatique du compte patient :', eCreation);
          } finally {
            client.release();
          }
        }
      }
    }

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

    if (r.emailProvisoire) {
      await envoyerEmail(r.emailProvisoire, 'Demande de rendez-vous reçue - CSI Nkolfoulou', `<p>${messageConfirmation}</p>`);
    }

    if (compteAutoCree) {
      const messageCompte = `Un compte patient a été créé automatiquement pour vous sur CSI Nkolfoulou.<br>
        Identifiant : <strong>${compteAutoCree.email}</strong><br>
        Mot de passe temporaire : <strong>${compteAutoCree.motDePasse}</strong><br>
        Numéro de dossier : <strong>${compteAutoCree.numeroDossier}</strong><br>
        Merci de vous connecter et de changer votre mot de passe dès que possible.`;
      await envoyerEmail(compteAutoCree.email, 'Votre compte patient CSI Nkolfoulou', `<p>${messageCompte}</p>`);
    }

    // L'accueil est notifié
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
      rdvId,
      compteAutoCree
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
