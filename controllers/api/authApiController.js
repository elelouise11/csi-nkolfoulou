/**
 * API JSON d'authentification pour le frontend React.
 * Réutilise bcrypt + la même table utilisateurs/patients que l'EJS.
 */
const bcrypt = require('bcryptjs');
const { pool } = require('../../config/database');
const { journaliserConnexion, journaliserDeconnexion } = require('../../utils/audit');
const { genererNumeroDossier } = require('../../utils/numerotation');
const { genererQRCodePatient } = require('../../utils/qrcode');
const { DASHBOARD_PAR_ROLE } = require('../../config/constants');

/** POST /api/auth/connexion { email, mot_de_passe } */
async function connexion(req, res) {
  const { email, mot_de_passe } = req.body;
  const ip = req.ip;
  const userAgent = req.headers['user-agent'];

  if (!email || !mot_de_passe) {
    return res.status(400).json({ erreur: 'Email et mot de passe requis.' });
  }

  try {
    const resultat = await pool.query('SELECT * FROM utilisateurs WHERE email = $1', [email.trim().toLowerCase()]);
    if (resultat.rowCount === 0) {
      await journaliserConnexion({ utilisateurId: null, email, succes: false, ip, userAgent });
      return res.status(401).json({ erreur: 'Email ou mot de passe incorrect.' });
    }
    const utilisateur = resultat.rows[0];

    if (utilisateur.statut !== 'actif') {
      await journaliserConnexion({ utilisateurId: utilisateur.id, email, succes: false, ip, userAgent });
      return res.status(403).json({ erreur: 'Compte inactif ou suspendu.' });
    }

    const motDePasseValide = await bcrypt.compare(mot_de_passe, utilisateur.mot_de_passe_hash);
    if (!motDePasseValide) {
      await journaliserConnexion({ utilisateurId: utilisateur.id, email, succes: false, ip, userAgent });
      return res.status(401).json({ erreur: 'Email ou mot de passe incorrect.' });
    }

    const journalId = await journaliserConnexion({ utilisateurId: utilisateur.id, email, succes: true, ip, userAgent });

    req.session.utilisateur = {
      id: utilisateur.id, uuid: utilisateur.uuid, role: utilisateur.role,
      nom: utilisateur.nom, prenom: utilisateur.prenom, email: utilisateur.email,
      photo_path: utilisateur.photo_path, service_id: utilisateur.service_id,
      doit_changer_mdp: utilisateur.doit_changer_mdp
    };
    req.session.journalConnexionId = journalId;
    req.session.derniereActivite = Date.now();

    await pool.query('UPDATE utilisateurs SET derniere_connexion = NOW() WHERE id = $1', [utilisateur.id]);

    if (utilisateur.role === 'patient') {
      const patientRes = await pool.query('SELECT id, numero_dossier FROM patients WHERE utilisateur_id = $1', [utilisateur.id]);
      if (patientRes.rowCount > 0) {
        req.session.utilisateur.patientId = patientRes.rows[0].id;
        req.session.utilisateur.numeroDossier = patientRes.rows[0].numero_dossier;
      }
    }

    res.json({ utilisateur: req.session.utilisateur, dashboard: DASHBOARD_PAR_ROLE[utilisateur.role] || '/' });
  } catch (err) {
    console.error('[API Auth] Erreur connexion :', err);
    res.status(500).json({ erreur: 'Erreur serveur.' });
  }
}

/** POST /api/auth/inscription */
async function inscription(req, res) {
  const {
    nom, prenom, sexe, date_naissance, telephone, email, mot_de_passe,
    adresse, ville, groupe_sanguin
  } = req.body;

  if (!nom || !prenom || !sexe || !date_naissance || !telephone || !email || !mot_de_passe) {
    return res.status(400).json({ erreur: 'Tous les champs obligatoires doivent être renseignés.' });
  }
  if (mot_de_passe.length < 8) {
    return res.status(400).json({ erreur: 'Le mot de passe doit contenir au moins 8 caractères.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const emailExistant = await client.query('SELECT id FROM utilisateurs WHERE email = $1', [email.trim().toLowerCase()]);
    if (emailExistant.rowCount > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ erreur: 'Un compte existe déjà avec cet email.' });
    }

    const motDePasseHash = await bcrypt.hash(mot_de_passe, 10);
    const resUtilisateur = await client.query(
      `INSERT INTO utilisateurs (role, nom, prenom, email, telephone, mot_de_passe_hash, sexe, date_naissance, adresse)
       VALUES ('patient', $1, $2, $3, $4, $5, $6, $7, $8) RETURNING id, uuid`,
      [nom, prenom, email.trim().toLowerCase(), telephone, motDePasseHash, sexe, date_naissance, adresse || null]
    );
    const utilisateurId = resUtilisateur.rows[0].id;

    const numeroDossier = await genererNumeroDossier();
    const resPatient = await client.query(
      `INSERT INTO patients (numero_dossier, utilisateur_id, nom, prenom, sexe, date_naissance, telephone, email, adresse, ville, groupe_sanguin)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id, uuid`,
      [numeroDossier, utilisateurId, nom, prenom, sexe, date_naissance, telephone, email.trim().toLowerCase(), adresse || null, ville || null, groupe_sanguin || null]
    );
    const patientId = resPatient.rows[0].id;
    const patientUuid = resPatient.rows[0].uuid;

    await client.query('INSERT INTO dossiers_medicaux (patient_id) VALUES ($1)', [patientId]);
    await client.query('COMMIT');

    try {
      const qrPath = await genererQRCodePatient(patientUuid, numeroDossier);
      await pool.query('UPDATE patients SET qr_code_path = $1 WHERE id = $2', [qrPath, patientId]);
    } catch (errQr) {
      console.error('[API Auth] Échec génération QR code (non bloquant) :', errQr.message);
    }

    res.status(201).json({ message: 'Compte créé avec succès.', numeroDossier });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[API Auth] Erreur inscription :', err);
    res.status(500).json({ erreur: 'Erreur lors de la création du compte.' });
  } finally {
    client.release();
  }
}

/** POST /api/auth/deconnexion */
async function deconnexion(req, res) {
  if (req.session.journalConnexionId) {
    await journaliserDeconnexion(req.session.journalConnexionId);
  }
  req.session.destroy(() => {
    res.json({ message: 'Déconnecté.' });
  });
}

/** GET /api/auth/moi — utilisateur courant (pour réhydrater la session côté React) */
function moi(req, res) {
  if (!req.session.utilisateur) {
    return res.status(401).json({ utilisateur: null });
  }
  res.json({ utilisateur: req.session.utilisateur });
}

module.exports = { connexion, inscription, deconnexion, moi };
