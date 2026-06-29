/**
 * Contrôleur de l'espace Accueil.
 * Fonctions : tableau de bord, enregistrement de patients sur place,
 * recherche multicritère, gestion des RDV/file d'attente du jour, paiements.
 */
const dayjs = require('dayjs');
const { pool } = require('../config/database');
const { genererNumeroDossier, genererNumeroSimple } = require('../utils/numerotation');
const { genererQRCodePatient } = require('../utils/qrcode');
const { genererPdfRecu } = require('../utils/pdf');
const { notifierUtilisateur, notifierPatient } = require('../utils/notifications');
const { journaliserModification } = require('../utils/audit');

/** Tableau de bord accueil : RDV du jour, file d'attente, alertes */
async function dashboard(req, res) {
  try {
    const aujourdHui = dayjs().format('YYYY-MM-DD');

    const rdvJourRes = await pool.query(
      `SELECT rv.*, s.nom AS service_nom,
              COALESCE(p.nom, rv.nom_provisoire) AS nom_patient,
              COALESCE(p.prenom, rv.prenom_provisoire) AS prenom_patient
       FROM rendez_vous rv
       LEFT JOIN patients p ON p.id = rv.patient_id
       LEFT JOIN services s ON s.id = rv.service_id
       WHERE rv.date_heure::date = $1
       ORDER BY rv.date_heure ASC`,
      [aujourdHui]
    );

    const statsRes = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE date_heure::date = $1) AS rdv_aujourdhui,
         COUNT(*) FILTER (WHERE date_heure::date = $1 AND statut = 'en_attente') AS en_attente,
         COUNT(*) FILTER (WHERE date_heure::date = $1 AND statut = 'termine') AS termines,
         COUNT(*) FILTER (WHERE statut = 'a_router') AS a_router
       FROM rendez_vous`,
      [aujourdHui]
    );

    const patientsCountRes = await pool.query('SELECT COUNT(*) AS total FROM patients WHERE actif = TRUE');

    res.render('accueil/dashboard', {
      title: 'Tableau de bord accueil',
      layout: 'partials/layout-app',
      rdvJour: rdvJourRes.rows,
      stats: statsRes.rows[0],
      totalPatients: patientsCountRes.rows[0].total
    });
  } catch (err) {
    console.error('[Accueil] Erreur dashboard :', err);
    res.render('accueil/dashboard', {
      title: 'Tableau de bord accueil', layout: 'partials/layout-app',
      rdvJour: [], stats: { rdv_aujourdhui: 0, en_attente: 0, termines: 0, a_router: 0 }, totalPatients: 0
    });
  }
}

/** Liste + recherche multicritère de patients */
async function listePatients(req, res) {
  const { q } = req.query;
  try {
    let resultat;
    if (q && q.trim().length > 0) {
      resultat = await pool.query(
        `SELECT * FROM patients
         WHERE actif = TRUE AND (
           nom ILIKE $1 OR prenom ILIKE $1 OR numero_dossier ILIKE $1 OR telephone ILIKE $1
         )
         ORDER BY created_at DESC LIMIT 50`,
        [`%${q.trim()}%`]
      );
    } else {
      resultat = await pool.query('SELECT * FROM patients WHERE actif = TRUE ORDER BY created_at DESC LIMIT 50');
    }
    res.render('accueil/patients-liste', {
      title: 'Patients', layout: 'partials/layout-app',
      patients: resultat.rows, recherche: q || ''
    });
  } catch (err) {
    console.error('[Accueil] Erreur liste patients :', err);
    req.flash('erreur', 'Erreur lors de la recherche de patients.');
    res.render('accueil/patients-liste', { title: 'Patients', layout: 'partials/layout-app', patients: [], recherche: '' });
  }
}

/** Formulaire d'enregistrement d'un nouveau patient sur place */
function afficherFormulairePatient(req, res) {
  res.render('accueil/patient-nouveau', { title: 'Nouveau patient', layout: 'partials/layout-app' });
}

/** Traitement de l'enregistrement d'un patient sur place (sans compte de connexion) */
async function creerPatient(req, res) {
  const {
    nom, prenom, sexe, date_naissance, lieu_naissance, telephone, telephone_secondaire,
    email, adresse, ville, profession, situation_matrimoniale, groupe_sanguin,
    personne_a_contacter, telephone_contact_urgence, type_piece_identite, numero_piece_identite,
    assurance, numero_assurance
  } = req.body;

  if (!nom || !prenom || !sexe || !date_naissance || !telephone) {
    req.flash('erreur', 'Les champs Nom, Prénom, Sexe, Date de naissance et Téléphone sont obligatoires.');
    return res.redirect('/accueil/patients/nouveau');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const numeroDossier = await genererNumeroDossier();

    const resPatient = await client.query(
      `INSERT INTO patients
        (numero_dossier, nom, prenom, sexe, date_naissance, lieu_naissance, telephone, telephone_secondaire,
         email, adresse, ville, profession, situation_matrimoniale, groupe_sanguin, personne_a_contacter,
         telephone_contact_urgence, type_piece_identite, numero_piece_identite, assurance, numero_assurance,
         enregistre_par)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
       RETURNING id, uuid`,
      [numeroDossier, nom, prenom, sexe, date_naissance, lieu_naissance || null, telephone, telephone_secondaire || null,
        email || null, adresse || null, ville || null, profession || null, situation_matrimoniale || null,
        groupe_sanguin || null, personne_a_contacter || null, telephone_contact_urgence || null,
        type_piece_identite || null, numero_piece_identite || null, assurance || null, numero_assurance || null,
        req.session.utilisateur.id]
    );

    const patientId = resPatient.rows[0].id;
    const patientUuid = resPatient.rows[0].uuid;

    await client.query('INSERT INTO dossiers_medicaux (patient_id, cree_par) VALUES ($1, $2)', [patientId, req.session.utilisateur.id]);

    await client.query('COMMIT');

    try {
      const qrPath = await genererQRCodePatient(patientUuid, numeroDossier);
      await pool.query('UPDATE patients SET qr_code_path = $1 WHERE id = $2', [qrPath, patientId]);
    } catch (e) { console.error('[Accueil] QR code non généré :', e.message); }

    await journaliserModification({
      utilisateurId: req.session.utilisateur.id, table: 'patients', enregistrementId: patientId,
      action: 'CREATE', apres: { numeroDossier, nom, prenom }, ip: req.ip
    });

    req.flash('succes', `Patient enregistré avec succès. Numéro de dossier : ${numeroDossier}`);
    res.redirect(`/accueil/patients/${patientId}`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Accueil] Erreur création patient :', err);
    req.flash('erreur', 'Une erreur est survenue lors de l\'enregistrement du patient.');
    res.redirect('/accueil/patients/nouveau');
  } finally {
    client.release();
  }
}

/** Fiche détaillée d'un patient (vue accueil) */
async function afficherPatient(req, res) {
  try {
    const patientRes = await pool.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    if (patientRes.rowCount === 0) {
      req.flash('erreur', 'Patient introuvable.');
      return res.redirect('/accueil/patients');
    }
    const rdvRes = await pool.query(
      `SELECT rv.*, s.nom AS service_nom FROM rendez_vous rv
       LEFT JOIN services s ON s.id = rv.service_id
       WHERE rv.patient_id = $1 ORDER BY rv.date_heure DESC LIMIT 20`,
      [req.params.id]
    );
    const facturesRes = await pool.query(
      'SELECT * FROM factures WHERE patient_id = $1 ORDER BY created_at DESC LIMIT 20',
      [req.params.id]
    );

    res.render('accueil/patient-fiche', {
      title: 'Fiche patient', layout: 'partials/layout-app',
      patient: patientRes.rows[0], rendezVous: rdvRes.rows, factures: facturesRes.rows
    });
  } catch (err) {
    console.error('[Accueil] Erreur fiche patient :', err);
    req.flash('erreur', 'Erreur lors du chargement de la fiche patient.');
    res.redirect('/accueil/patients');
  }
}

/** Recherche patient par scan QR code (retourne JSON pour usage AJAX) */
async function rechercherParQrCode(req, res) {
  try {
    const result = await pool.query('SELECT id, numero_dossier, nom, prenom FROM patients WHERE uuid = $1', [req.params.uuid]);
    if (result.rowCount === 0) {
      return res.status(404).json({ trouve: false });
    }
    res.json({ trouve: true, patient: result.rows[0] });
  } catch (err) {
    res.status(500).json({ trouve: false, erreur: err.message });
  }
}

/** Liste des rendez-vous du jour avec gestion de la file d'attente */
async function fileAttente(req, res) {
  try {
    const dateFiltre = req.query.date || dayjs().format('YYYY-MM-DD');
    const rdvRes = await pool.query(
      `SELECT rv.*, s.nom AS service_nom,
              COALESCE(p.nom, rv.nom_provisoire) AS nom_patient,
              COALESCE(p.prenom, rv.prenom_provisoire) AS prenom_patient,
              COALESCE(p.telephone, rv.telephone_provisoire) AS telephone_patient
       FROM rendez_vous rv
       LEFT JOIN patients p ON p.id = rv.patient_id
       LEFT JOIN services s ON s.id = rv.service_id
       WHERE rv.date_heure::date = $1 AND rv.statut != 'annule'
       ORDER BY rv.numero_file ASC NULLS LAST, rv.date_heure ASC`,
      [dateFiltre]
    );
    res.render('accueil/file-attente', {
      title: "File d'attente", layout: 'partials/layout-app',
      rendezVous: rdvRes.rows, dateFiltre
    });
  } catch (err) {
    console.error('[Accueil] Erreur file d\'attente :', err);
    res.render('accueil/file-attente', { title: "File d'attente", layout: 'partials/layout-app', rendezVous: [], dateFiltre: dayjs().format('YYYY-MM-DD') });
  }
}

/** Changement de statut d'un rendez-vous (confirmer, en cours, terminé, absent) */
async function changerStatutRdv(req, res) {
  const { statut } = req.body;
  const statutsValides = ['en_attente', 'confirme', 'en_cours', 'termine', 'annule', 'absent'];
  if (!statutsValides.includes(statut)) {
    return res.status(400).json({ succes: false, message: 'Statut invalide.' });
  }
  try {
    await pool.query('UPDATE rendez_vous SET statut = $1 WHERE id = $2', [statut, req.params.id]);
    res.json({ succes: true });
  } catch (err) {
    console.error('[Accueil] Erreur changement statut RDV :', err);
    res.status(500).json({ succes: false, message: err.message });
  }
}

/** Page de gestion des paiements pour un patient */
async function afficherPaiements(req, res) {
  try {
    const facturesEnAttenteRes = await pool.query(
      `SELECT f.*, p.nom, p.prenom, p.numero_dossier FROM factures f
       JOIN patients p ON p.id = f.patient_id
       WHERE f.statut IN ('en_attente', 'partiel')
       ORDER BY f.created_at DESC LIMIT 50`
    );
    res.render('accueil/paiements', {
      title: 'Paiements', layout: 'partials/layout-app',
      factures: facturesEnAttenteRes.rows
    });
  } catch (err) {
    console.error('[Accueil] Erreur affichage paiements :', err);
    res.render('accueil/paiements', { title: 'Paiements', layout: 'partials/layout-app', factures: [] });
  }
}

/** Encaissement d'un paiement (génère un reçu PDF) */
async function encaisserPaiement(req, res) {
  const { facture_id, montant, mode, reference_transaction } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const factureRes = await client.query('SELECT * FROM factures WHERE id = $1 FOR UPDATE', [facture_id]);
    if (factureRes.rowCount === 0) {
      await client.query('ROLLBACK');
      req.flash('erreur', 'Facture introuvable.');
      return res.redirect('/accueil/paiements');
    }
    const facture = factureRes.rows[0];
    const patientRes = await client.query('SELECT * FROM patients WHERE id = $1', [facture.patient_id]);
    const patient = patientRes.rows[0];

    const numeroRecu = await genererNumeroSimple('paiements', 'numero_recu', 'REC');
    const montantPaye = parseFloat(montant);

    const paiementRes = await client.query(
      `INSERT INTO paiements (numero_recu, facture_id, patient_id, montant, mode, reference_transaction, encaisse_par)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [numeroRecu, facture_id, facture.patient_id, montantPaye, mode, reference_transaction || null, req.session.utilisateur.id]
    );
    const paiement = paiementRes.rows[0];

    const nouveauMontantPaye = parseFloat(facture.montant_paye) + montantPaye;
    const nouveauStatut = nouveauMontantPaye >= parseFloat(facture.montant_total) ? 'paye' : 'partiel';

    await client.query(
      'UPDATE factures SET montant_paye = $1, statut = $2 WHERE id = $3',
      [nouveauMontantPaye, nouveauStatut, facture_id]
    );

    const lignesFactureRes = await client.query('SELECT * FROM lignes_facture WHERE facture_id = $1', [facture_id]);

    await client.query('COMMIT');

    // Génération du PDF du reçu (best-effort)
    try {
      const pdfPath = await genererPdfRecu({
        paiement, facture: { ...facture, montant_paye: nouveauMontantPaye, statut: nouveauStatut },
        patient, lignesFacture: lignesFactureRes.rows,
        encaisseurNom: `${req.session.utilisateur.prenom} ${req.session.utilisateur.nom}`
      });
      await pool.query('UPDATE paiements SET pdf_path = $1 WHERE id = $2', [pdfPath, paiement.id]);
    } catch (e) {
      console.error('[Accueil] Erreur génération PDF reçu :', e.message);
    }

    req.flash('succes', `Paiement de ${montantPaye.toLocaleString('fr-FR')} FCFA encaissé avec succès (reçu ${numeroRecu}).`);
    res.redirect('/accueil/paiements');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Accueil] Erreur encaissement :', err);
    req.flash('erreur', 'Erreur lors de l\'encaissement du paiement.');
    res.redirect('/accueil/paiements');
  } finally {
    client.release();
  }
}

/** Liste des réservations en ligne en attente de routage vers un médecin disponible */
async function rdvARouter(req, res) {
  try {
    const result = await pool.query(
      `SELECT rv.*, s.nom AS service_nom,
              COALESCE(p.nom, rv.nom_provisoire) AS nom_patient,
              COALESCE(p.prenom, rv.prenom_provisoire) AS prenom_patient,
              COALESCE(p.telephone, rv.telephone_provisoire) AS telephone_patient
       FROM rendez_vous rv
       LEFT JOIN patients p ON p.id = rv.patient_id
       LEFT JOIN services s ON s.id = rv.service_id
       WHERE rv.statut = 'a_router'
       ORDER BY rv.date_heure ASC`
    );
    res.render('accueil/rdv-a-router', { title: 'Réservations en ligne à router', layout: 'partials/layout-app', rdvs: result.rows });
  } catch (err) {
    console.error('[Accueil] Erreur RDV à router :', err);
    res.render('accueil/rdv-a-router', { title: 'Réservations en ligne à router', layout: 'partials/layout-app', rdvs: [] });
  }
}

/** Formulaire de routage : liste des médecins du service avec leur disponibilité réelle */
async function afficherRoutageRdv(req, res) {
  try {
    const rdvRes = await pool.query(
      `SELECT rv.*, s.nom AS service_nom, s.id AS service_id,
              COALESCE(p.nom, rv.nom_provisoire) AS nom_patient,
              COALESCE(p.prenom, rv.prenom_provisoire) AS prenom_patient
       FROM rendez_vous rv
       LEFT JOIN patients p ON p.id = rv.patient_id
       LEFT JOIN services s ON s.id = rv.service_id
       WHERE rv.id = $1`,
      [req.params.id]
    );
    if (rdvRes.rowCount === 0) {
      req.flash('erreur', 'Réservation introuvable.');
      return res.redirect('/accueil/rendez-vous/a-router');
    }
    const rdv = rdvRes.rows[0];

    // Médecins du service, avec indication de disponibilité (compte affectations temporaires actives + statut "disponible")
    const medecinsRes = await pool.query(
      `SELECT u.*,
        EXISTS (
          SELECT 1 FROM rendez_vous rv2
          WHERE rv2.medecin_id = u.id AND rv2.date_heure::date = $2::date
            AND rv2.statut NOT IN ('annule','termine')
            AND rv2.date_heure BETWEEN $2::timestamptz - INTERVAL '20 minutes' AND $2::timestamptz + INTERVAL '20 minutes'
        ) AS creneau_occupe
       FROM utilisateurs u
       WHERE u.role = 'medecin' AND u.service_id = $1 AND u.statut = 'actif'
       ORDER BY u.disponible DESC, creneau_occupe ASC, u.nom`,
      [rdv.service_id, rdv.date_heure]
    );

    res.render('accueil/rdv-router-formulaire', {
      title: 'Router le rendez-vous', layout: 'partials/layout-app',
      rdv, medecins: medecinsRes.rows
    });
  } catch (err) {
    console.error('[Accueil] Erreur affichage routage :', err);
    req.flash('erreur', 'Erreur lors du chargement.');
    res.redirect('/accueil/rendez-vous/a-router');
  }
}

/** Confirme le routage d'une réservation en ligne vers un médecin disponible */
async function routerRdv(req, res) {
  const { medecin_id } = req.body;
  try {
    const medRes = await pool.query('SELECT * FROM utilisateurs WHERE id = $1', [medecin_id]);
    if (medRes.rowCount === 0) {
      req.flash('erreur', 'Médecin introuvable.');
      return res.redirect(`/accueil/rendez-vous/${req.params.id}/router`);
    }
    const medecin = medRes.rows[0];

    const rdvRes = await pool.query(
      `UPDATE rendez_vous SET medecin_id = $1, statut = 'route_vers_medecin', route_par = $2, date_routage = NOW()
       WHERE id = $3 RETURNING *`,
      [medecin_id, req.session.utilisateur.id, req.params.id]
    );
    const rdv = rdvRes.rows[0];

    // Le médecin choisi est notifié et doit confirmer
    await notifierUtilisateur(
      medecin_id,
      'Nouveau rendez-vous à confirmer',
      `Un rendez-vous vous a été transmis par l'accueil pour le ${dayjs(rdv.date_heure).format('DD/MM/YYYY à HH:mm')}. Merci de le confirmer.`,
      '/medecin/rendez-vous'
    );

    req.flash('succes', `Rendez-vous routé vers Dr. ${medecin.prenom} ${medecin.nom}. Le médecin doit maintenant confirmer.`);
    res.redirect('/accueil/rendez-vous/a-router');
  } catch (err) {
    console.error('[Accueil] Erreur routage RDV :', err);
    req.flash('erreur', 'Erreur lors du routage du rendez-vous.');
    res.redirect('/accueil/rendez-vous/a-router');
  }
}

module.exports = {
  dashboard, listePatients, afficherFormulairePatient, creerPatient, afficherPatient,
  rechercherParQrCode, fileAttente, changerStatutRdv, afficherPaiements, encaisserPaiement,
  rdvARouter, afficherRoutageRdv, routerRdv
};
