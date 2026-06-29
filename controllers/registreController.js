/**
 * Contrôleur du REGISTRE DOCUMENTAIRE CENTRALISÉ.
 * Accessible uniquement par l'Accueil et l'Administrateur.
 *
 * Permet de :
 *  - Rechercher un patient et voir TOUTE sa trace : dossier médical complet,
 *    consultations, ordonnances, examens, factures/paiements, hospitalisations,
 *    dans tous les services, avec tous les médecins.
 *  - Exporter cette trace complète en PDF.
 *  - Envoyer/partager le dossier d'un patient vers un service (médecin,
 *    infirmier, laborantin...) pour examen ou vérification.
 *  - Consulter le journal des envois (registre_documentaire).
 */
const dayjs = require('dayjs');
const { pool } = require('../config/database');
const { genererPdfRapport } = require('../utils/pdf');
const { notifierUtilisateur, notifierRole } = require('../utils/notifications');

/** Page d'accueil du registre : recherche d'un patient */
async function accueilRegistre(req, res) {
  try {
    const { q } = req.query;
    let patients = [];
    if (q && q.trim().length > 0) {
      const result = await pool.query(
        `SELECT * FROM patients WHERE actif = TRUE AND (
           nom ILIKE $1 OR prenom ILIKE $1 OR numero_dossier ILIKE $1 OR telephone ILIKE $1
         ) ORDER BY nom LIMIT 30`,
        [`%${q.trim()}%`]
      );
      patients = result.rows;
    }
    res.render('registre/accueil', {
      title: 'Registre documentaire', layout: 'partials/layout-app',
      patients, recherche: q || ''
    });
  } catch (err) {
    console.error('[Registre] Erreur accueil registre :', err);
    res.render('registre/accueil', { title: 'Registre documentaire', layout: 'partials/layout-app', patients: [], recherche: '' });
  }
}

/** Trace complète d'un patient : dossier médical + consultations + ordonnances + examens + factures + hospitalisations */
async function traceComplete(req, res) {
  try {
    const patientRes = await pool.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    if (patientRes.rowCount === 0) {
      req.flash('erreur', 'Patient introuvable.');
      return res.redirect('/registre');
    }
    const patient = patientRes.rows[0];

    const [
      dossierRes, consultationsRes, ordonnancesRes, examensRes,
      facturesRes, paiementsRes, hospitalisationsRes, documentsRes,
      rdvRes, envoisRes, servicesUtilisesRes
    ] = await Promise.all([
      pool.query('SELECT * FROM dossiers_medicaux WHERE patient_id = $1', [patient.id]),
      pool.query(
        `SELECT c.*, u.nom AS medecin_nom, u.prenom AS medecin_prenom, s.nom AS service_nom
         FROM consultations c LEFT JOIN utilisateurs u ON u.id = c.medecin_id
         LEFT JOIN services s ON s.id = c.service_id
         WHERE c.patient_id = $1 ORDER BY c.date_consultation DESC`,
        [patient.id]
      ),
      pool.query(
        `SELECT o.*, u.nom AS medecin_nom, u.prenom AS medecin_prenom
         FROM ordonnances o LEFT JOIN utilisateurs u ON u.id = o.medecin_id
         WHERE o.patient_id = $1 ORDER BY o.date_emission DESC`,
        [patient.id]
      ),
      pool.query(
        `SELECT e.*, t.nom AS type_nom, u.nom AS demandeur_nom, u.prenom AS demandeur_prenom
         FROM examens e LEFT JOIN types_examens t ON t.id = e.type_examen_id
         LEFT JOIN utilisateurs u ON u.id = e.demande_par
         WHERE e.patient_id = $1 ORDER BY e.date_demande DESC`,
        [patient.id]
      ),
      pool.query('SELECT * FROM factures WHERE patient_id = $1 ORDER BY created_at DESC', [patient.id]),
      pool.query('SELECT * FROM paiements WHERE patient_id = $1 ORDER BY created_at DESC', [patient.id]),
      pool.query(
        `SELECT h.*, u.nom AS medecin_nom, u.prenom AS medecin_prenom, s.nom AS service_nom,
                l.numero AS lit_numero, c.numero AS chambre_numero
         FROM hospitalisations h LEFT JOIN utilisateurs u ON u.id = h.medecin_id
         LEFT JOIN services s ON s.id = h.service_id
         LEFT JOIN lits l ON l.id = h.lit_id LEFT JOIN chambres c ON c.id = l.chambre_id
         WHERE h.patient_id = $1 ORDER BY h.date_admission DESC`,
        [patient.id]
      ),
      pool.query('SELECT * FROM documents_medicaux WHERE patient_id = $1 ORDER BY created_at DESC', [patient.id]),
      pool.query(
        `SELECT rv.*, s.nom AS service_nom, u.nom AS medecin_nom, u.prenom AS medecin_prenom
         FROM rendez_vous rv LEFT JOIN services s ON s.id = rv.service_id
         LEFT JOIN utilisateurs u ON u.id = rv.medecin_id
         WHERE rv.patient_id = $1 ORDER BY rv.date_heure DESC`,
        [patient.id]
      ),
      pool.query(
        `SELECT rd.*, s.nom AS service_nom, u.nom AS dest_nom, u.prenom AS dest_prenom, e.nom AS effectue_nom, e.prenom AS effectue_prenom
         FROM registre_documentaire rd
         LEFT JOIN services s ON s.id = rd.service_destinataire_id
         LEFT JOIN utilisateurs u ON u.id = rd.utilisateur_destinataire_id
         LEFT JOIN utilisateurs e ON e.id = rd.effectue_par
         WHERE rd.patient_id = $1 ORDER BY rd.created_at DESC`,
        [patient.id]
      ),
      pool.query(
        `SELECT DISTINCT s.nom FROM consultations c JOIN services s ON s.id = c.service_id WHERE c.patient_id = $1`,
        [patient.id]
      )
    ]);

    // Journalisation de la consultation du registre (traçabilité)
    await pool.query(
      `INSERT INTO registre_documentaire (patient_id, type_action, effectue_par, details)
       VALUES ($1, 'consultation_dossier', $2, 'Consultation de la trace complète via le registre documentaire')`,
      [patient.id, req.session.utilisateur.id]
    );

    const servicesRes = await pool.query('SELECT * FROM services WHERE actif = TRUE ORDER BY nom');
    const medecinsRes = await pool.query("SELECT id, nom, prenom, service_id FROM utilisateurs WHERE role IN ('medecin','infirmier','laborantin') AND statut = 'actif' ORDER BY nom");

    res.render('registre/trace-complete', {
      title: `Trace complète — ${patient.prenom} ${patient.nom}`, layout: 'partials/layout-app',
      patient, dossier: dossierRes.rows[0] || null,
      consultations: consultationsRes.rows, ordonnances: ordonnancesRes.rows,
      examens: examensRes.rows, factures: facturesRes.rows, paiements: paiementsRes.rows,
      hospitalisations: hospitalisationsRes.rows, documents: documentsRes.rows,
      rendezVous: rdvRes.rows, envois: envoisRes.rows,
      servicesUtilises: servicesUtilisesRes.rows,
      services: servicesRes.rows, destinataires: medecinsRes.rows
    });
  } catch (err) {
    console.error('[Registre] Erreur trace complète :', err);
    req.flash('erreur', 'Erreur lors du chargement de la trace du patient.');
    res.redirect('/registre');
  }
}

/** Export PDF de la trace complète d'un patient */
async function exporterTracePdf(req, res) {
  try {
    const patientRes = await pool.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    if (patientRes.rowCount === 0) {
      req.flash('erreur', 'Patient introuvable.');
      return res.redirect('/registre');
    }
    const patient = patientRes.rows[0];

    const [consultationsRes, ordonnancesRes, examensRes, facturesRes] = await Promise.all([
      pool.query(
        `SELECT c.*, u.nom AS medecin_nom, u.prenom AS medecin_prenom FROM consultations c
         LEFT JOIN utilisateurs u ON u.id = c.medecin_id WHERE c.patient_id = $1 ORDER BY c.date_consultation DESC`,
        [patient.id]
      ),
      pool.query('SELECT * FROM ordonnances WHERE patient_id = $1 ORDER BY date_emission DESC', [patient.id]),
      pool.query(
        `SELECT e.*, t.nom AS type_nom FROM examens e LEFT JOIN types_examens t ON t.id = e.type_examen_id
         WHERE e.patient_id = $1 ORDER BY e.date_demande DESC`,
        [patient.id]
      ),
      pool.query('SELECT * FROM factures WHERE patient_id = $1 ORDER BY created_at DESC', [patient.id])
    ]);

    const pdfPath = await genererPdfRapport({
      titre: `Dossier complet — ${patient.prenom} ${patient.nom}`,
      periode: `N° Dossier : ${patient.numero_dossier} | Généré le ${dayjs().format('DD/MM/YYYY')}`,
      sections: [
        {
          titre: 'Informations patient',
          lignes: [
            `Nom complet : ${patient.prenom} ${patient.nom}`,
            `Date de naissance : ${patient.date_naissance ? dayjs(patient.date_naissance).format('DD/MM/YYYY') : 'N/C'}`,
            `Téléphone : ${patient.telephone}`,
            `Groupe sanguin : ${patient.groupe_sanguin || 'N/C'}`
          ]
        },
        {
          titre: `Consultations (${consultationsRes.rows.length})`,
          tableau: {
            entetes: ['Date', 'Médecin', 'Diagnostic'],
            lignes: consultationsRes.rows.map(c => [
              dayjs(c.date_consultation).format('DD/MM/YYYY'),
              c.medecin_nom ? `Dr. ${c.medecin_prenom} ${c.medecin_nom}` : '-',
              c.diagnostic || '-'
            ])
          }
        },
        {
          titre: `Ordonnances (${ordonnancesRes.rows.length})`,
          tableau: {
            entetes: ['N°', 'Date', 'Statut'],
            lignes: ordonnancesRes.rows.map(o => [o.numero_ordonnance, dayjs(o.date_emission).format('DD/MM/YYYY'), o.statut])
          }
        },
        {
          titre: `Examens (${examensRes.rows.length})`,
          tableau: {
            entetes: ['Examen', 'Date', 'Statut'],
            lignes: examensRes.rows.map(e => [e.type_nom || 'Examen', dayjs(e.date_demande).format('DD/MM/YYYY'), e.statut])
          }
        },
        {
          titre: `Factures (${facturesRes.rows.length})`,
          tableau: {
            entetes: ['N°', 'Montant total', 'Payé', 'Statut'],
            lignes: facturesRes.rows.map(f => [
              f.numero_facture,
              Number(f.montant_total).toLocaleString('fr-FR') + ' FCFA',
              Number(f.montant_paye).toLocaleString('fr-FR') + ' FCFA',
              f.statut
            ])
          }
        }
      ]
    });

    await pool.query(
      `INSERT INTO registre_documentaire (patient_id, type_action, effectue_par, details)
       VALUES ($1, 'export_pdf', $2, 'Export PDF de la trace complète')`,
      [patient.id, req.session.utilisateur.id]
    );

    res.redirect(pdfPath);
  } catch (err) {
    console.error('[Registre] Erreur export PDF :', err);
    req.flash('erreur', 'Erreur lors de la génération du PDF.');
    res.redirect(`/registre/patient/${req.params.id}`);
  }
}

/** Envoi/partage du dossier d'un patient vers un service ou un utilisateur précis */
async function envoyerDossier(req, res) {
  const { service_id, utilisateur_id, details } = req.body;
  try {
    await pool.query(
      `INSERT INTO registre_documentaire (patient_id, type_action, service_destinataire_id, utilisateur_destinataire_id, effectue_par, details)
       VALUES ($1, 'envoi_service', $2, $3, $4, $5)`,
      [req.params.id, service_id || null, utilisateur_id || null, req.session.utilisateur.id, details || 'Dossier transmis pour examen/vérification']
    );

    if (utilisateur_id) {
      await notifierUtilisateur(
        utilisateur_id,
        'Dossier patient reçu',
        `${req.session.utilisateur.prenom} ${req.session.utilisateur.nom} (Accueil) vous a transmis un dossier patient pour examen.`,
        `/registre/patient/${req.params.id}`
      );
    }

    req.flash('succes', 'Dossier transmis avec succès. Le service concerné a été notifié.');
    res.redirect(`/registre/patient/${req.params.id}`);
  } catch (err) {
    console.error('[Registre] Erreur envoi dossier :', err);
    req.flash('erreur', 'Erreur lors de l\'envoi du dossier.');
    res.redirect(`/registre/patient/${req.params.id}`);
  }
}

module.exports = { accueilRegistre, traceComplete, exporterTracePdf, envoyerDossier };
