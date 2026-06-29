/**
 * Contrôleur de l'espace Médecin.
 * Dossiers médicaux, consultations, prescriptions/ordonnances PDF,
 * hospitalisations, suggestions de diagnostic (moteur de règles), téléconsultation.
 */
const dayjs = require('dayjs');
const { v4: uuidv4 } = require('uuid');
const { pool } = require('../config/database');
const { suggererDiagnostic } = require('../utils/moteurOrientation');
const { genererNumeroSimple } = require('../utils/numerotation');
const { notifierUtilisateur, notifierPatient, notifierRole } = require('../utils/notifications');
const { envoyerSMS } = require('../utils/sms');
const { envoyerEmail } = require('../utils/email');
const { genererPdfOrdonnance } = require('../utils/pdf');
const { journaliserModification } = require('../utils/audit');

function getMedecinId(req) { return req.session.utilisateur.id; }

/** Tableau de bord médecin */
async function dashboard(req, res) {
  const medecinId = getMedecinId(req);
  try {
    const aujourdHui = dayjs().format('YYYY-MM-DD');

    const rdvJourRes = await pool.query(
      `SELECT rv.*, COALESCE(p.nom, rv.nom_provisoire) AS nom_patient,
              COALESCE(p.prenom, rv.prenom_provisoire) AS prenom_patient, s.nom AS service_nom
       FROM rendez_vous rv
       LEFT JOIN patients p ON p.id = rv.patient_id
       LEFT JOIN services s ON s.id = rv.service_id
       WHERE rv.medecin_id = $1 AND rv.date_heure::date = $2 AND rv.statut != 'annule'
       ORDER BY rv.date_heure ASC`,
      [medecinId, aujourdHui]
    );

    const statsRes = await pool.query(
      `SELECT
        COUNT(*) FILTER (WHERE date_consultation::date = $2) AS consultations_jour,
        (SELECT COUNT(*) FROM hospitalisations WHERE medecin_id = $1 AND statut = 'en_cours') AS hospitalises_actifs
       FROM consultations WHERE medecin_id = $1`,
      [medecinId, aujourdHui]
    );

    res.render('medecin/dashboard', {
      title: 'Tableau de bord médecin', layout: 'partials/layout-app',
      rdvJour: rdvJourRes.rows, stats: statsRes.rows[0] || { consultations_jour: 0, hospitalises_actifs: 0 }
    });
  } catch (err) {
    console.error('[Medecin] Erreur dashboard :', err);
    res.render('medecin/dashboard', { title: 'Tableau de bord médecin', layout: 'partials/layout-app', rdvJour: [], stats: { consultations_jour: 0, hospitalises_actifs: 0 } });
  }
}

/** Liste de tous les patients déjà vus par ce médecin (ou recherche globale) */
async function listePatients(req, res) {
  const { q } = req.query;
  try {
    let resultat;
    if (q && q.trim().length > 0) {
      resultat = await pool.query(
        `SELECT DISTINCT p.* FROM patients p
         WHERE p.actif = TRUE AND (p.nom ILIKE $1 OR p.prenom ILIKE $1 OR p.numero_dossier ILIKE $1)
         ORDER BY p.nom LIMIT 50`,
        [`%${q.trim()}%`]
      );
    } else {
      resultat = await pool.query(
        `SELECT DISTINCT p.* FROM patients p
         JOIN consultations c ON c.patient_id = p.id
         WHERE c.medecin_id = $1
         ORDER BY p.nom LIMIT 50`,
        [getMedecinId(req)]
      );
    }
    res.render('medecin/patients-liste', { title: 'Mes patients', layout: 'partials/layout-app', patients: resultat.rows, recherche: q || '' });
  } catch (err) {
    console.error('[Medecin] Erreur liste patients :', err);
    res.render('medecin/patients-liste', { title: 'Mes patients', layout: 'partials/layout-app', patients: [], recherche: '' });
  }
}

/** Vue 360° d'un patient pour le médecin (dossier complet + historique) */
async function afficherPatient(req, res) {
  try {
    const patientRes = await pool.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    if (patientRes.rowCount === 0) {
      req.flash('erreur', 'Patient introuvable.');
      return res.redirect('/medecin/patients');
    }
    const patient = patientRes.rows[0];

    const dossierRes = await pool.query('SELECT * FROM dossiers_medicaux WHERE patient_id = $1', [patient.id]);
    let dossier = dossierRes.rows[0];
    if (!dossier) {
      const creeRes = await pool.query('INSERT INTO dossiers_medicaux (patient_id, cree_par) VALUES ($1,$2) RETURNING *', [patient.id, getMedecinId(req)]);
      dossier = creeRes.rows[0];
    }

    const [allergies, vaccinations, maladies, consultations, examens, ordonnances, parametresVitaux] = await Promise.all([
      pool.query('SELECT * FROM allergies WHERE dossier_id = $1 ORDER BY created_at DESC', [dossier.id]),
      pool.query('SELECT * FROM vaccinations WHERE dossier_id = $1 ORDER BY date_administration DESC', [dossier.id]),
      pool.query('SELECT * FROM maladies_chroniques_patient WHERE dossier_id = $1 ORDER BY created_at DESC', [dossier.id]),
      pool.query(`SELECT c.*, u.nom AS medecin_nom, u.prenom AS medecin_prenom FROM consultations c LEFT JOIN utilisateurs u ON u.id = c.medecin_id WHERE c.patient_id = $1 ORDER BY c.date_consultation DESC`, [patient.id]),
      pool.query(`SELECT e.*, t.nom AS type_nom FROM examens e LEFT JOIN types_examens t ON t.id = e.type_examen_id WHERE e.patient_id = $1 ORDER BY e.date_demande DESC`, [patient.id]),
      pool.query('SELECT * FROM ordonnances WHERE patient_id = $1 ORDER BY date_emission DESC', [patient.id]),
      pool.query('SELECT * FROM parametres_vitaux WHERE patient_id = $1 ORDER BY created_at DESC LIMIT 5', [patient.id])
    ]);

    res.render('medecin/patient-fiche', {
      title: 'Dossier patient', layout: 'partials/layout-app',
      patient, dossier,
      allergies: allergies.rows, vaccinations: vaccinations.rows, maladiesChroniques: maladies.rows,
      consultations: consultations.rows, examens: examens.rows, ordonnances: ordonnances.rows,
      parametresVitaux: parametresVitaux.rows
    });
  } catch (err) {
    console.error('[Medecin] Erreur fiche patient :', err);
    req.flash('erreur', 'Erreur lors du chargement du dossier patient.');
    res.redirect('/medecin/patients');
  }
}

/** Mise à jour des antécédents du dossier médical */
async function majDossier(req, res) {
  const { antecedents_medicaux, antecedents_chirurgicaux, antecedents_familiaux, observations_generales } = req.body;
  try {
    await pool.query(
      `UPDATE dossiers_medicaux SET antecedents_medicaux=$1, antecedents_chirurgicaux=$2,
       antecedents_familiaux=$3, observations_generales=$4 WHERE patient_id=$5`,
      [antecedents_medicaux || null, antecedents_chirurgicaux || null, antecedents_familiaux || null, observations_generales || null, req.params.id]
    );
    req.flash('succes', 'Dossier médical mis à jour.');
    res.redirect(`/medecin/patients/${req.params.id}`);
  } catch (err) {
    console.error('[Medecin] Erreur MAJ dossier :', err);
    req.flash('erreur', 'Erreur lors de la mise à jour du dossier.');
    res.redirect(`/medecin/patients/${req.params.id}`);
  }
}

/** Ajout d'une allergie */
async function ajouterAllergie(req, res) {
  const { libelle, gravite, observations } = req.body;
  try {
    const dossierRes = await pool.query('SELECT id FROM dossiers_medicaux WHERE patient_id = $1', [req.params.id]);
    await pool.query(
      'INSERT INTO allergies (dossier_id, libelle, gravite, observations, saisi_par) VALUES ($1,$2,$3,$4,$5)',
      [dossierRes.rows[0].id, libelle, gravite || 'moderee', observations || null, getMedecinId(req)]
    );
    req.flash('succes', 'Allergie ajoutée.');
  } catch (err) {
    console.error('[Medecin] Erreur ajout allergie :', err);
    req.flash('erreur', 'Erreur lors de l\'ajout de l\'allergie.');
  }
  res.redirect(`/medecin/patients/${req.params.id}`);
}

/** Ajout d'une vaccination */
async function ajouterVaccination(req, res) {
  const { vaccin, date_administration, dose, prochaine_dose_prevue } = req.body;
  try {
    const dossierRes = await pool.query('SELECT id FROM dossiers_medicaux WHERE patient_id = $1', [req.params.id]);
    await pool.query(
      'INSERT INTO vaccinations (dossier_id, vaccin, date_administration, dose, prochaine_dose_prevue, saisi_par) VALUES ($1,$2,$3,$4,$5,$6)',
      [dossierRes.rows[0].id, vaccin, date_administration, dose || null, prochaine_dose_prevue || null, getMedecinId(req)]
    );
    req.flash('succes', 'Vaccination ajoutée.');
  } catch (err) {
    console.error('[Medecin] Erreur ajout vaccination :', err);
    req.flash('erreur', 'Erreur lors de l\'ajout de la vaccination.');
  }
  res.redirect(`/medecin/patients/${req.params.id}`);
}

/** Formulaire de nouvelle consultation pour un patient */
async function afficherNouvelleConsultation(req, res) {
  try {
    const patientRes = await pool.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    if (patientRes.rowCount === 0) {
      req.flash('erreur', 'Patient introuvable.');
      return res.redirect('/medecin/patients');
    }
    const rdvId = req.query.rdv_id || null;
    let rdv = null;
    if (rdvId) {
      const rdvRes = await pool.query('SELECT * FROM rendez_vous WHERE id = $1', [rdvId]);
      rdv = rdvRes.rows[0];
    }
    res.render('medecin/consultation-nouvelle', {
      title: 'Nouvelle consultation', layout: 'partials/layout-app',
      patient: patientRes.rows[0], rdv
    });
  } catch (err) {
    console.error('[Medecin] Erreur affichage nouvelle consultation :', err);
    req.flash('erreur', 'Erreur lors du chargement du formulaire.');
    res.redirect('/medecin/patients');
  }
}

/** Suggestion de diagnostic en AJAX (moteur de règles) pendant la saisie */
function suggestionDiagnosticAjax(req, res) {
  const { motif, diagnostic_partiel } = req.query;
  const suggestions = suggererDiagnostic(motif, diagnostic_partiel);
  res.json({ suggestions });
}

/** Enregistrement d'une consultation */
async function creerConsultation(req, res) {
  const { motif, diagnostic, traitement_prescrit, observations, rendez_vous_id, rendez_vous_suivi_date, est_teleconsultation } = req.body;
  const medecinId = getMedecinId(req);

  try {
    const suggestions = suggererDiagnostic(motif, diagnostic);

    const consultRes = await pool.query(
      `INSERT INTO consultations
        (patient_id, medecin_id, rendez_vous_id, motif, diagnostic, suggestions_ia, traitement_prescrit,
         observations, rendez_vous_suivi_date, est_teleconsultation)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id, uuid`,
      [req.params.id, medecinId, rendez_vous_id || null, motif || null, diagnostic || null,
        JSON.stringify(suggestions), traitement_prescrit || null, observations || null,
        rendez_vous_suivi_date || null, est_teleconsultation === 'on']
    );

    if (rendez_vous_id) {
      await pool.query("UPDATE rendez_vous SET statut = 'termine' WHERE id = $1", [rendez_vous_id]);
    }

    // Création automatique d'une facture de consultation
    const acteRes = await pool.query("SELECT * FROM actes_medicaux WHERE code = 'CONS_GEN' LIMIT 1");
    if (acteRes.rowCount > 0) {
      const acte = acteRes.rows[0];
      const numeroFacture = await genererNumeroSimple('factures', 'numero_facture', 'FACT');
      const factureRes = await pool.query(
        `INSERT INTO factures (numero_facture, patient_id, consultation_id, montant_total, emise_par)
         VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [numeroFacture, req.params.id, consultRes.rows[0].id, acte.prix, medecinId]
      );
      await pool.query(
        `INSERT INTO lignes_facture (facture_id, acte_id, designation, quantite, prix_unitaire, montant)
         VALUES ($1,$2,$3,1,$4,$4)`,
        [factureRes.rows[0].id, acte.id, acte.libelle, acte.prix]
      );
    }

    await journaliserModification({
      utilisateurId: medecinId, table: 'consultations', enregistrementId: consultRes.rows[0].id,
      action: 'CREATE', apres: { diagnostic }, ip: req.ip
    });

    req.flash('succes', 'Consultation enregistrée avec succès.');
    res.redirect(`/medecin/patients/${req.params.id}`);
  } catch (err) {
    console.error('[Medecin] Erreur création consultation :', err);
    req.flash('erreur', 'Erreur lors de l\'enregistrement de la consultation.');
    res.redirect(`/medecin/patients/${req.params.id}`);
  }
}

/** Formulaire de nouvelle ordonnance */
async function afficherNouvelleOrdonnance(req, res) {
  try {
    const patientRes = await pool.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    const medicamentsRes = await pool.query('SELECT * FROM medicaments WHERE actif = TRUE ORDER BY nom');
    res.render('medecin/ordonnance-nouvelle', {
      title: 'Nouvelle ordonnance', layout: 'partials/layout-app',
      patient: patientRes.rows[0], medicaments: medicamentsRes.rows
    });
  } catch (err) {
    console.error('[Medecin] Erreur affichage nouvelle ordonnance :', err);
    req.flash('erreur', 'Erreur lors du chargement du formulaire.');
    res.redirect('/medecin/patients');
  }
}

/** Création d'une ordonnance avec génération du PDF */
async function creerOrdonnance(req, res) {
  const medecinId = getMedecinId(req);
  const { observations } = req.body;
  // Les lignes arrivent sous forme de tableaux parallèles (formulaire dynamique)
  const designations = [].concat(req.body.designation || []);
  const posologies = [].concat(req.body.posologie || []);
  const quantites = [].concat(req.body.quantite || []);
  const durees = [].concat(req.body.duree || []);
  const medicamentIds = [].concat(req.body.medicament_id || []);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const numeroOrdonnance = await genererNumeroSimple('ordonnances', 'numero_ordonnance', 'ORD');

    const ordRes = await client.query(
      `INSERT INTO ordonnances (numero_ordonnance, patient_id, medecin_id, observations, statut)
       VALUES ($1,$2,$3,$4,'creee') RETURNING *`,
      [numeroOrdonnance, req.params.id, medecinId, observations || null]
    );
    const ordonnance = ordRes.rows[0];

    const lignesPourPdf = [];
    for (let i = 0; i < designations.length; i++) {
      if (!designations[i] && !medicamentIds[i]) continue;
      const ligneRes = await client.query(
        `INSERT INTO lignes_ordonnance (ordonnance_id, medicament_id, designation_libre, posologie, quantite_prescrite, duree_traitement)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [ordonnance.id, medicamentIds[i] || null, designations[i] || null, posologies[i] || null, parseInt(quantites[i], 10) || 1, durees[i] || null]
      );
      lignesPourPdf.push(ligneRes.rows[0]);
    }

    await client.query('COMMIT');

    const patientRes = await pool.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    const medecinRes = await pool.query('SELECT * FROM utilisateurs WHERE id = $1', [medecinId]);

    try {
      const pdfPath = await genererPdfOrdonnance({
        ordonnance, patient: patientRes.rows[0], medecin: medecinRes.rows[0], lignes: lignesPourPdf
      });
      await pool.query('UPDATE ordonnances SET pdf_path = $1 WHERE id = $2', [pdfPath, ordonnance.id]);
    } catch (e) {
      console.error('[Medecin] Erreur génération PDF ordonnance :', e.message);
    }

    req.flash('succes', `Ordonnance ${numeroOrdonnance} créée avec succès.`);
    res.redirect(`/medecin/patients/${req.params.id}`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Medecin] Erreur création ordonnance :', err);
    req.flash('erreur', 'Erreur lors de la création de l\'ordonnance.');
    res.redirect(`/medecin/patients/${req.params.id}`);
  } finally {
    client.release();
  }
}

/** Liste des rendez-vous du médecin */
async function mesRendezVous(req, res) {
  try {
    const rdvRes = await pool.query(
      `SELECT rv.*, COALESCE(p.nom, rv.nom_provisoire) AS nom_patient,
              COALESCE(p.prenom, rv.prenom_provisoire) AS prenom_patient, p.id AS patient_db_id
       FROM rendez_vous rv LEFT JOIN patients p ON p.id = rv.patient_id
       WHERE rv.medecin_id = $1 ORDER BY rv.date_heure DESC LIMIT 100`,
      [getMedecinId(req)]
    );
    res.render('medecin/rendez-vous', { title: 'Mes rendez-vous', layout: 'partials/layout-app', rendezVous: rdvRes.rows });
  } catch (err) {
    console.error('[Medecin] Erreur mes RDV :', err);
    res.render('medecin/rendez-vous', { title: 'Mes rendez-vous', layout: 'partials/layout-app', rendezVous: [] });
  }
}

/**
 * Confirmation par le médecin d'un rendez-vous qui lui a été routé par l'accueil.
 * C'est SEULEMENT à cette étape que le patient est notifié que son rendez-vous
 * est définitivement confirmé (et non plus dès la réservation en ligne).
 */
async function confirmerRdvRoute(req, res) {
  try {
    const rdvRes = await pool.query(
      `UPDATE rendez_vous SET statut = 'confirme' WHERE id = $1 AND medecin_id = $2 RETURNING *`,
      [req.params.id, getMedecinId(req)]
    );
    if (rdvRes.rowCount === 0) {
      req.flash('erreur', 'Rendez-vous introuvable ou non assigné à vous.');
      return res.redirect('/medecin/rendez-vous');
    }
    const rdv = rdvRes.rows[0];
    const heureFormatee = dayjs(rdv.date_heure).format('DD/MM/YYYY à HH:mm');
    const medecin = req.session.utilisateur;
    const messageConfirmation = `CSI Nkolfoulou : Votre rendez-vous du ${heureFormatee} est confirmé avec Dr. ${medecin.prenom} ${medecin.nom}.`;

    if (rdv.patient_id) {
      await notifierPatient(rdv.patient_id, 'Rendez-vous confirmé', messageConfirmation, '/patient/rendez-vous');
    }
    const telephone = rdv.telephone_provisoire;
    const email = rdv.email_provisoire;
    if (telephone) await envoyerSMS(telephone, messageConfirmation);
    if (email) await envoyerEmail(email, 'Rendez-vous confirmé - CSI Nkolfoulou', `<p>${messageConfirmation}</p>`);

    req.flash('succes', 'Rendez-vous confirmé. Le patient a été notifié.');
    res.redirect('/medecin/rendez-vous');
  } catch (err) {
    console.error('[Medecin] Erreur confirmation RDV routé :', err);
    req.flash('erreur', 'Erreur lors de la confirmation.');
    res.redirect('/medecin/rendez-vous');
  }
}

/** Le médecin refuse un RDV routé (par ex. indisponible finalement) : retourne à l'accueil pour re-routage */
async function refuserRdvRoute(req, res) {
  try {
    const rdvRes = await pool.query(
      `UPDATE rendez_vous SET statut = 'a_router', medecin_id = NULL WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    if (rdvRes.rowCount > 0) {
      await notifierRole('accueil', 'Rendez-vous refusé par le médecin',
        `Le rendez-vous du ${dayjs(rdvRes.rows[0].date_heure).format('DD/MM/YYYY à HH:mm')} doit être re-routé vers un autre médecin.`,
        '/accueil/rendez-vous/a-router');
    }
    req.flash('succes', 'Rendez-vous refusé, renvoyé à l\'accueil pour re-routage.');
    res.redirect('/medecin/rendez-vous');
  } catch (err) {
    console.error('[Medecin] Erreur refus RDV :', err);
    req.flash('erreur', 'Erreur lors du refus.');
    res.redirect('/medecin/rendez-vous');
  }
}

/** Liste des hospitalisations en cours suivies par ce médecin */
async function hospitalisations(req, res) {
  try {
    const res1 = await pool.query(
      `SELECT h.*, p.nom, p.prenom, p.numero_dossier, l.numero AS lit_numero, c.numero AS chambre_numero
       FROM hospitalisations h
       JOIN patients p ON p.id = h.patient_id
       LEFT JOIN lits l ON l.id = h.lit_id
       LEFT JOIN chambres c ON c.id = l.chambre_id
       WHERE h.medecin_id = $1 ORDER BY h.date_admission DESC`,
      [getMedecinId(req)]
    );
    res.render('medecin/hospitalisations', { title: 'Hospitalisations', layout: 'partials/layout-app', hospitalisations: res1.rows });
  } catch (err) {
    console.error('[Medecin] Erreur hospitalisations :', err);
    res.render('medecin/hospitalisations', { title: 'Hospitalisations', layout: 'partials/layout-app', hospitalisations: [] });
  }
}

/** Formulaire + création d'une nouvelle hospitalisation */
async function afficherNouvelleHospitalisation(req, res) {
  try {
    const patientRes = await pool.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    const litsRes = await pool.query(
      `SELECT l.*, c.numero AS chambre_numero, c.type_chambre FROM lits l
       JOIN chambres c ON c.id = l.chambre_id WHERE l.statut = 'disponible' ORDER BY c.numero, l.numero`
    );
    res.render('medecin/hospitalisation-nouvelle', {
      title: 'Nouvelle hospitalisation', layout: 'partials/layout-app',
      patient: patientRes.rows[0], lits: litsRes.rows
    });
  } catch (err) {
    console.error('[Medecin] Erreur affichage nouvelle hospitalisation :', err);
    req.flash('erreur', 'Erreur lors du chargement du formulaire.');
    res.redirect('/medecin/patients');
  }
}

async function creerHospitalisation(req, res) {
  const { lit_id, motif_hospitalisation } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const hospRes = await client.query(
      `INSERT INTO hospitalisations (patient_id, lit_id, medecin_id, motif_hospitalisation, admis_par)
       VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [req.params.id, lit_id, getMedecinId(req), motif_hospitalisation, getMedecinId(req)]
    );
    await client.query("UPDATE lits SET statut = 'occupe' WHERE id = $1", [lit_id]);
    await client.query('COMMIT');
    req.flash('succes', 'Hospitalisation enregistrée.');
    res.redirect(`/medecin/patients/${req.params.id}`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Medecin] Erreur création hospitalisation :', err);
    req.flash('erreur', 'Erreur lors de l\'enregistrement de l\'hospitalisation.');
    res.redirect(`/medecin/patients/${req.params.id}`);
  } finally {
    client.release();
  }
}

/** Sortie d'hospitalisation */
async function sortieHospitalisation(req, res) {
  const { diagnostic_sortie } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const hospRes = await client.query('SELECT * FROM hospitalisations WHERE id = $1', [req.params.id]);
    if (hospRes.rowCount === 0) throw new Error('Hospitalisation introuvable');
    const hosp = hospRes.rows[0];

    await client.query(
      "UPDATE hospitalisations SET statut = 'sortie', date_sortie = NOW(), diagnostic_sortie = $1 WHERE id = $2",
      [diagnostic_sortie || null, req.params.id]
    );
    if (hosp.lit_id) {
      await client.query("UPDATE lits SET statut = 'disponible' WHERE id = $1", [hosp.lit_id]);
    }
    await client.query('COMMIT');
    req.flash('succes', 'Sortie du patient enregistrée.');
    res.redirect('/medecin/hospitalisations');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Medecin] Erreur sortie hospitalisation :', err);
    req.flash('erreur', 'Erreur lors de l\'enregistrement de la sortie.');
    res.redirect('/medecin/hospitalisations');
  } finally {
    client.release();
  }
}

/** Démarrer une téléconsultation (crée le salon) */
async function demarrerTeleconsultation(req, res) {
  try {
    const rdvRes = await pool.query('SELECT * FROM rendez_vous WHERE id = $1', [req.params.rdvId]);
    if (rdvRes.rowCount === 0) {
      req.flash('erreur', 'Rendez-vous introuvable.');
      return res.redirect('/medecin/rendez-vous');
    }
    const rdv = rdvRes.rows[0];
    const salonCode = uuidv4();

    const teleRes = await pool.query(
      `INSERT INTO teleconsultations (rendez_vous_id, patient_id, medecin_id, salon_code, statut, date_debut)
       VALUES ($1,$2,$3,$4,'en_cours',NOW()) RETURNING *`,
      [rdv.id, rdv.patient_id, getMedecinId(req), salonCode]
    );

    res.redirect(`/teleconsultation/salon/${salonCode}`);
  } catch (err) {
    console.error('[Medecin] Erreur démarrage téléconsultation :', err);
    req.flash('erreur', 'Erreur lors du démarrage de la téléconsultation.');
    res.redirect('/medecin/rendez-vous');
  }
}

/** Formulaire de demande d'examen de laboratoire */
async function afficherNouvelExamen(req, res) {
  try {
    const patientRes = await pool.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    const typesExamensRes = await pool.query('SELECT * FROM types_examens WHERE actif = TRUE ORDER BY categorie, nom');
    res.render('medecin/examen-nouveau', {
      title: 'Demander un examen', layout: 'partials/layout-app',
      patient: patientRes.rows[0], typesExamens: typesExamensRes.rows
    });
  } catch (err) {
    console.error('[Medecin] Erreur affichage nouvel examen :', err);
    req.flash('erreur', 'Erreur lors du chargement du formulaire.');
    res.redirect('/medecin/patients');
  }
}

/** Création d'une demande d'examen de laboratoire */
async function creerExamen(req, res) {
  const { type_examen_id } = req.body;
  try {
    const numeroExamen = await genererNumeroSimple('examens', 'numero_examen', 'EXM');
    await pool.query(
      `INSERT INTO examens (numero_examen, patient_id, type_examen_id, demande_par, statut)
       VALUES ($1,$2,$3,$4,'demande')`,
      [numeroExamen, req.params.id, type_examen_id, getMedecinId(req)]
    );

    // Facturation de l'examen
    const typeRes = await pool.query('SELECT * FROM types_examens WHERE id = $1', [type_examen_id]);
    if (typeRes.rowCount > 0 && parseFloat(typeRes.rows[0].prix) > 0) {
      const type = typeRes.rows[0];
      const numeroFacture = await genererNumeroSimple('factures', 'numero_facture', 'FACT');
      const factureRes = await pool.query(
        `INSERT INTO factures (numero_facture, patient_id, montant_total, emise_par)
         VALUES ($1,$2,$3,$4) RETURNING id`,
        [numeroFacture, req.params.id, type.prix, getMedecinId(req)]
      );
      await pool.query(
        `INSERT INTO lignes_facture (facture_id, designation, quantite, prix_unitaire, montant)
         VALUES ($1,$2,1,$3,$3)`,
        [factureRes.rows[0].id, type.nom, type.prix]
      );
    }

    req.flash('succes', `Demande d'examen ${numeroExamen} créée. Le patient peut se rendre au laboratoire.`);
    res.redirect(`/medecin/patients/${req.params.id}`);
  } catch (err) {
    console.error('[Medecin] Erreur création examen :', err);
    req.flash('erreur', 'Erreur lors de la création de la demande d\'examen.');
    res.redirect(`/medecin/patients/${req.params.id}`);
  }
}

module.exports = {
  dashboard, listePatients, afficherPatient, majDossier, ajouterAllergie, ajouterVaccination,
  afficherNouvelleConsultation, suggestionDiagnosticAjax, creerConsultation,
  afficherNouvelleOrdonnance, creerOrdonnance, mesRendezVous, confirmerRdvRoute, refuserRdvRoute,
  hospitalisations, afficherNouvelleHospitalisation, creerHospitalisation, sortieHospitalisation,
  demarrerTeleconsultation, afficherNouvelExamen, creerExamen
};
