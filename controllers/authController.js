/**
 * Contrôleur d'authentification.
 * Gère la connexion (tous rôles), la déconnexion, et l'inscription en ligne
 * réservée aux patients (les autres comptes sont créés par l'Administrateur).
 */
const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const { journaliserConnexion, journaliserDeconnexion } = require('../utils/audit');
const { genererNumeroDossier } = require('../utils/numerotation');
const { genererQRCodePatient } = require('../utils/qrcode');
const { DASHBOARD_PAR_ROLE } = require('../config/constants');

/** Affiche le formulaire de connexion */
function afficherConnexion(req, res) {
  res.render('auth/connexion', {
    title: 'Connexion',
    layout: 'partials/layout-auth',
    sessionExpiree: req.query.expire === '1'
  });
}

/** Traite la soumission du formulaire de connexion */
async function traiterConnexion(req, res) {
  const { email, mot_de_passe } = req.body;
  const ip = req.ip;
  const userAgent = req.headers['user-agent'];

  if (!email || !mot_de_passe) {
    req.flash('erreur', 'Veuillez renseigner votre email et votre mot de passe.');
    return res.redirect('/connexion');
  }

  try {
    const resultat = await pool.query(
      'SELECT * FROM utilisateurs WHERE email = $1',
      [email.trim().toLowerCase()]
    );

    if (resultat.rowCount === 0) {
      await journaliserConnexion({ utilisateurId: null, email, succes: false, ip, userAgent });
      req.flash('erreur', 'Email ou mot de passe incorrect.');
      return res.redirect('/connexion');
    }

    const utilisateur = resultat.rows[0];

    if (utilisateur.statut !== 'actif') {
      await journaliserConnexion({ utilisateurId: utilisateur.id, email, succes: false, ip, userAgent });
      req.flash('erreur', 'Votre compte est inactif ou suspendu. Contactez l\'administration.');
      return res.redirect('/connexion');
    }

    const motDePasseValide = await bcrypt.compare(mot_de_passe, utilisateur.mot_de_passe_hash);

    if (!motDePasseValide) {
      await journaliserConnexion({ utilisateurId: utilisateur.id, email, succes: false, ip, userAgent });
      req.flash('erreur', 'Email ou mot de passe incorrect.');
      return res.redirect('/connexion');
    }

    // Connexion réussie
    const journalId = await journaliserConnexion({ utilisateurId: utilisateur.id, email, succes: true, ip, userAgent });

    req.session.utilisateur = {
      id: utilisateur.id,
      uuid: utilisateur.uuid,
      role: utilisateur.role,
      nom: utilisateur.nom,
      prenom: utilisateur.prenom,
      email: utilisateur.email,
      photo_path: utilisateur.photo_path,
      service_id: utilisateur.service_id,
      doit_changer_mdp: utilisateur.doit_changer_mdp
    };
    req.session.journalConnexionId = journalId;
    req.session.derniereActivite = Date.now();

    await pool.query('UPDATE utilisateurs SET derniere_connexion = NOW() WHERE id = $1', [utilisateur.id]);

    // Si le compte patient est lié à une fiche patient, on la rattache en session pour un accès rapide
    if (utilisateur.role === 'patient') {
      const patientRes = await pool.query('SELECT id, numero_dossier FROM patients WHERE utilisateur_id = $1', [utilisateur.id]);
      if (patientRes.rowCount > 0) {
        req.session.utilisateur.patientId = patientRes.rows[0].id;
        req.session.utilisateur.numeroDossier = patientRes.rows[0].numero_dossier;
      }
    }

    const destination = DASHBOARD_PAR_ROLE[utilisateur.role] || '/';
    return res.redirect(destination);
  } catch (err) {
    console.error('[Auth] Erreur lors de la connexion :', err);
    req.flash('erreur', 'Une erreur est survenue. Veuillez réessayer.');
    return res.redirect('/connexion');
  }
}

/** Déconnexion */
async function deconnexion(req, res) {
  if (req.session.journalConnexionId) {
    await journaliserDeconnexion(req.session.journalConnexionId);
  }
  req.session.destroy(() => {
    res.redirect('/connexion');
  });
}

/** Affiche le formulaire d'inscription en ligne (patients uniquement) */
function afficherInscription(req, res) {
  res.render('auth/inscription', {
    title: 'Créer un compte patient',
    layout: 'partials/layout-auth'
  });
}

/** Traite l'inscription en ligne d'un nouveau patient */
async function traiterInscription(req, res) {
  const {
    nom, prenom, sexe, date_naissance, telephone, email, mot_de_passe, mot_de_passe_confirmation,
    adresse, ville, groupe_sanguin
  } = req.body;

  if (!nom || !prenom || !sexe || !date_naissance || !telephone || !email || !mot_de_passe) {
    req.flash('erreur', 'Tous les champs obligatoires doivent être renseignés.');
    return res.redirect('/inscription');
  }

  if (mot_de_passe !== mot_de_passe_confirmation) {
    req.flash('erreur', 'Les mots de passe ne correspondent pas.');
    return res.redirect('/inscription');
  }

  if (mot_de_passe.length < 8) {
    req.flash('erreur', 'Le mot de passe doit contenir au moins 8 caractères.');
    return res.redirect('/inscription');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const emailExistant = await client.query('SELECT id FROM utilisateurs WHERE email = $1', [email.trim().toLowerCase()]);
    if (emailExistant.rowCount > 0) {
      await client.query('ROLLBACK');
      req.flash('erreur', 'Un compte existe déjà avec cet email.');
      return res.redirect('/inscription');
    }

    const motDePasseHash = await bcrypt.hash(mot_de_passe, 10);

    const resUtilisateur = await client.query(
      `INSERT INTO utilisateurs (role, nom, prenom, email, telephone, mot_de_passe_hash, sexe, date_naissance, adresse)
       VALUES ('patient', $1, $2, $3, $4, $5, $6, $7, $8) RETURNING id, uuid`,
      [nom, prenom, email.trim().toLowerCase(), telephone, motDePasseHash, sexe, date_naissance, adresse || null]
    );
    const utilisateurId = resUtilisateur.rows[0].id;
    const utilisateurUuid = resUtilisateur.rows[0].uuid;

    const numeroDossier = await genererNumeroDossier();

    const resPatient = await client.query(
      `INSERT INTO patients (numero_dossier, utilisateur_id, nom, prenom, sexe, date_naissance, telephone, email, adresse, ville, groupe_sanguin)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id, uuid`,
      [numeroDossier, utilisateurId, nom, prenom, sexe, date_naissance, telephone, email.trim().toLowerCase(), adresse || null, ville || null, groupe_sanguin || null]
    );
    const patientId = resPatient.rows[0].id;
    const patientUuid = resPatient.rows[0].uuid;

    // Création du dossier médical électronique vide associé
    await client.query(
      `INSERT INTO dossiers_medicaux (patient_id) VALUES ($1)`,
      [patientId]
    );

    await client.query('COMMIT');

    // QR code généré après le commit (best-effort, ne doit pas annuler l'inscription en cas d'échec)
    try {
      const qrPath = await genererQRCodePatient(patientUuid, numeroDossier);
      await pool.query('UPDATE patients SET qr_code_path = $1 WHERE id = $2', [qrPath, patientId]);
    } catch (errQr) {
      console.error('[Inscription] Échec génération QR code (non bloquant) :', errQr.message);
    }

    req.flash('succes', `Votre compte a été créé avec succès. Votre numéro de dossier est ${numeroDossier}. Vous pouvez maintenant vous connecter.`);
    return res.redirect('/connexion');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Inscription] Erreur :', err);
    req.flash('erreur', 'Une erreur est survenue lors de la création de votre compte.');
    return res.redirect('/inscription');
  } finally {
    client.release();
  }
}

module.exports = {
  afficherConnexion,
  traiterConnexion,
  deconnexion,
  afficherInscription,
  traiterInscription
};
