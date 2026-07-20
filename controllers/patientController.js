/**
 * Contrôleur de l'espace Patient.
 * Permet au patient connecté de consulter son dossier, ses RDV, ordonnances,
 * documents et factures, ainsi que de prendre de nouveaux RDV.
 */
const { pool } = require('../config/database');
const { recupererDossierComplet } = require('../utils/dossierMedical');
const { genererPdfDossierMedical } = require('../utils/pdf');

function getPatientId(req) {
  return req.session.utilisateur.patientId;
}

/** Tableau de bord patient */
async function dashboard(req, res) {
  const patientId = getPatientId(req);
  if (!patientId) {
    return res.render('patient/dashboard', {
      title: 'Mon espace', layout: 'partials/layout-app',
      patient: null, prochainRdv: null, dernieresOrdonnances: [], facturesEnAttente: []
    });
  }

  try {
    const patientRes = await pool.query('SELECT * FROM patients WHERE id = $1', [patientId]);
    const prochainRdvRes = await pool.query(
      `SELECT rv.*, s.nom AS service_nom, u.nom AS medecin_nom, u.prenom AS medecin_prenom
       FROM rendez_vous rv
       LEFT JOIN services s ON s.id = rv.service_id
       LEFT JOIN utilisateurs u ON u.id = rv.medecin_id
       WHERE rv.patient_id = $1 AND rv.date_heure > NOW() AND rv.statut IN ('en_attente','confirme')
       ORDER BY rv.date_heure ASC LIMIT 1`,
      [patientId]
    );
    const ordonnancesRes = await pool.query(
      `SELECT o.*, u.nom AS medecin_nom, u.prenom AS medecin_prenom
       FROM ordonnances o LEFT JOIN utilisateurs u ON u.id = o.medecin_id
       WHERE o.patient_id = $1 ORDER BY o.date_emission DESC LIMIT 5`,
      [patientId]
    );
    const facturesRes = await pool.query(
      `SELECT * FROM factures WHERE patient_id = $1 AND statut IN ('en_attente','partiel') ORDER BY created_at DESC`,
      [patientId]
    );

    res.render('patient/dashboard', {
      title: 'Mon espace', layout: 'partials/layout-app',
      patient: patientRes.rows[0],
      prochainRdv: prochainRdvRes.rows[0] || null,
      dernieresOrdonnances: ordonnancesRes.rows,
      facturesEnAttente: facturesRes.rows
    });
  } catch (err) {
    console.error('[Patient] Erreur dashboard :', err);
    res.render('patient/dashboard', {
      title: 'Mon espace', layout: 'partials/layout-app',
      patient: null, prochainRdv: null, dernieresOrdonnances: [], facturesEnAttente: []
    });
  }
}

/** Liste des rendez-vous du patient (passés et à venir) */
async function mesRendezVous(req, res) {
  const patientId = getPatientId(req);
  try {
    const rdvRes = await pool.query(
      `SELECT rv.*, s.nom AS service_nom, u.nom AS medecin_nom, u.prenom AS medecin_prenom
       FROM rendez_vous rv
       LEFT JOIN services s ON s.id = rv.service_id
       LEFT JOIN utilisateurs u ON u.id = rv.medecin_id
       WHERE rv.patient_id = $1
       ORDER BY rv.date_heure DESC`,
      [patientId]
    );
    res.render('patient/rendez-vous', {
      title: 'Mes rendez-vous', layout: 'partials/layout-app',
      rendezVous: rdvRes.rows
    });
  } catch (err) {
    console.error('[Patient] Erreur mes RDV :', err);
    res.render('patient/rendez-vous', { title: 'Mes rendez-vous', layout: 'partials/layout-app', rendezVous: [] });
  }
}

/** Annulation d'un rendez-vous par le patient */
async function annulerRendezVous(req, res) {
  const patientId = getPatientId(req);
  try {
    const rdvRes = await pool.query('SELECT * FROM rendez_vous WHERE id = $1 AND patient_id = $2', [req.params.id, patientId]);
    if (rdvRes.rowCount === 0) {
      req.flash('erreur', 'Rendez-vous introuvable.');
      return res.redirect('/patient/rendez-vous');
    }
    await pool.query('UPDATE rendez_vous SET statut = $1 WHERE id = $2', ['annule', req.params.id]);
    req.flash('succes', 'Votre rendez-vous a été annulé.');
    res.redirect('/patient/rendez-vous');
  } catch (err) {
    console.error('[Patient] Erreur annulation RDV :', err);
    req.flash('erreur', 'Erreur lors de l\'annulation du rendez-vous.');
    res.redirect('/patient/rendez-vous');
  }
}

/** Dossier médical complet (lecture seule pour le patient) */
async function monDossier(req, res) {
  const patientId = getPatientId(req);
  try {
    const dossierRes = await pool.query('SELECT * FROM dossiers_medicaux WHERE patient_id = $1', [patientId]);
    const dossier = dossierRes.rows[0];

    let allergies = [], vaccinations = [], maladiesChroniques = [], consultations = [];
    if (dossier) {
      const allergiesRes = await pool.query('SELECT * FROM allergies WHERE dossier_id = $1 ORDER BY created_at DESC', [dossier.id]);
      const vaccinsRes = await pool.query('SELECT * FROM vaccinations WHERE dossier_id = $1 ORDER BY date_administration DESC', [dossier.id]);
      const maladiesRes = await pool.query('SELECT * FROM maladies_chroniques_patient WHERE dossier_id = $1 ORDER BY created_at DESC', [dossier.id]);
      allergies = allergiesRes.rows;
      vaccinations = vaccinsRes.rows;
      maladiesChroniques = maladiesRes.rows;
    }

    const consultationsRes = await pool.query(
      `SELECT c.*, u.nom AS medecin_nom, u.prenom AS medecin_prenom, s.nom AS service_nom
       FROM consultations c
       LEFT JOIN utilisateurs u ON u.id = c.medecin_id
       LEFT JOIN services s ON s.id = c.service_id
       WHERE c.patient_id = $1 ORDER BY c.date_consultation DESC`,
      [patientId]
    );
    consultations = consultationsRes.rows;

    const documentsRes = await pool.query(
      'SELECT * FROM documents_medicaux WHERE patient_id = $1 ORDER BY created_at DESC',
      [patientId]
    );

    const patientRes = await pool.query('SELECT * FROM patients WHERE id = $1', [patientId]);

    res.render('patient/dossier', {
      title: 'Mon dossier médical', layout: 'partials/layout-app',
      patient: patientRes.rows[0] || null,
      dossier, allergies, vaccinations, maladiesChroniques, consultations,
      documents: documentsRes.rows
    });
  } catch (err) {
    console.error('[Patient] Erreur dossier médical :', err);
    req.flash('erreur', 'Erreur lors du chargement de votre dossier médical.');
    res.redirect('/patient/dashboard');
  }
}

/** Génère et télécharge le dossier médical complet du patient connecté, au format PDF */
async function telechargerMonDossierPdf(req, res) {
  const patientId = getPatientId(req);
  if (!patientId) {
    req.flash('erreur', 'Aucun dossier patient associé à ce compte.');
    return res.redirect('/patient/dashboard');
  }
  try {
    const donnees = await recupererDossierComplet(patientId);
    if (!donnees.patient) {
      req.flash('erreur', 'Dossier introuvable.');
      return res.redirect('/patient/dashboard');
    }
    const pdfPath = await genererPdfDossierMedical(donnees);

    await pool.query(
      `INSERT INTO registre_documentaire (patient_id, type_action, effectue_par, details)
       VALUES ($1, 'export_pdf', $2, $3)`,
      [patientId, req.session.utilisateur.id, `Dossier médical téléchargé par le patient lui-même (N° ${donnees.patient.numero_dossier})`]
    );

    res.redirect(pdfPath);
  } catch (err) {
    console.error('[Patient] Erreur téléchargement dossier PDF :', err);
    req.flash('erreur', 'Erreur lors de la génération de votre dossier médical.');
    res.redirect('/patient/dossier');
  }
}

/** Liste des ordonnances du patient avec lien PDF */
async function mesOrdonnances(req, res) {
  const patientId = getPatientId(req);
  try {
    const ordRes = await pool.query(
      `SELECT o.*, u.nom AS medecin_nom, u.prenom AS medecin_prenom
       FROM ordonnances o LEFT JOIN utilisateurs u ON u.id = o.medecin_id
       WHERE o.patient_id = $1 ORDER BY o.date_emission DESC`,
      [patientId]
    );
    res.render('patient/ordonnances', {
      title: 'Mes ordonnances', layout: 'partials/layout-app',
      ordonnances: ordRes.rows
    });
  } catch (err) {
    console.error('[Patient] Erreur mes ordonnances :', err);
    res.render('patient/ordonnances', { title: 'Mes ordonnances', layout: 'partials/layout-app', ordonnances: [] });
  }
}

/** Liste des factures et paiements du patient */
async function mesFactures(req, res) {
  const patientId = getPatientId(req);
  try {
    const facturesRes = await pool.query(
      'SELECT * FROM factures WHERE patient_id = $1 ORDER BY created_at DESC',
      [patientId]
    );
    const paiementsRes = await pool.query(
      'SELECT * FROM paiements WHERE patient_id = $1 ORDER BY created_at DESC',
      [patientId]
    );
    res.render('patient/factures', {
      title: 'Mes factures', layout: 'partials/layout-app',
      factures: facturesRes.rows, paiements: paiementsRes.rows
    });
  } catch (err) {
    console.error('[Patient] Erreur mes factures :', err);
    res.render('patient/factures', { title: 'Mes factures', layout: 'partials/layout-app', factures: [], paiements: [] });
  }
}

/**
 * Permet au patient de rejoindre sa téléconsultation. Si le salon n'a pas encore
 * été créé par le médecin (n'a pas encore démarré), un message d'attente est
 * affiché plutôt qu'une erreur.
 */
async function rejoindreTeleconsultation(req, res) {
  try {
    const teleRes = await pool.query(
      `SELECT * FROM teleconsultations WHERE rendez_vous_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [req.params.rdvId]
    );
    if (teleRes.rowCount === 0) {
      req.flash('erreur', 'Le médecin n\'a pas encore démarré la téléconsultation. Veuillez patienter et réessayer dans quelques instants.');
      return res.redirect('/patient/rendez-vous');
    }
    res.redirect(`/teleconsultation/salon/${teleRes.rows[0].salon_code}`);
  } catch (err) {
    console.error('[Patient] Erreur jonction téléconsultation :', err);
    req.flash('erreur', 'Erreur lors de la tentative de connexion à la téléconsultation.');
    res.redirect('/patient/rendez-vous');
  }
}

module.exports = {
  dashboard, mesRendezVous, annulerRendezVous, monDossier, telechargerMonDossierPdf, mesOrdonnances, mesFactures,
  rejoindreTeleconsultation
};