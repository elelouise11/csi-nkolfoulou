/**
 * Contrôleur de l'espace Infirmier.
 * Prise des paramètres vitaux, suivi des patients du jour, suivi des hospitalisations.
 */
const dayjs = require('dayjs');
const { pool } = require('../config/database');
const { notifierRole } = require('../utils/notifications');

function getInfirmierId(req) { return req.session.utilisateur.id; }

/** Tableau de bord infirmier */
async function dashboard(req, res) {
  try {
    const aujourdHui = dayjs().format('YYYY-MM-DD');
    const rdvJourRes = await pool.query(
      `SELECT rv.*, COALESCE(p.nom, rv.nom_provisoire) AS nom_patient,
              COALESCE(p.prenom, rv.prenom_provisoire) AS prenom_patient, p.id AS patient_db_id
       FROM rendez_vous rv LEFT JOIN patients p ON p.id = rv.patient_id
       WHERE rv.date_heure::date = $1 AND rv.statut != 'annule'
       ORDER BY rv.date_heure ASC`,
      [aujourdHui]
    );
    const hospitalisesRes = await pool.query(
      `SELECT COUNT(*) AS total FROM hospitalisations WHERE statut = 'en_cours'`
    );
    res.render('infirmier/dashboard', {
      title: 'Tableau de bord infirmier', layout: 'partials/layout-app',
      rdvJour: rdvJourRes.rows, hospitalisesActifs: hospitalisesRes.rows[0].total
    });
  } catch (err) {
    console.error('[Infirmier] Erreur dashboard :', err);
    res.render('infirmier/dashboard', { title: 'Tableau de bord infirmier', layout: 'partials/layout-app', rdvJour: [], hospitalisesActifs: 0 });
  }
}

/** Liste des patients du jour (pour prise de constantes avant consultation) */
async function listePatientsJour(req, res) {
  try {
    const { q } = req.query;
    let resultat;
    if (q && q.trim().length > 0) {
      resultat = await pool.query(
        `SELECT * FROM patients WHERE actif = TRUE AND (nom ILIKE $1 OR prenom ILIKE $1 OR numero_dossier ILIKE $1) ORDER BY nom LIMIT 50`,
        [`%${q.trim()}%`]
      );
    } else {
      const aujourdHui = dayjs().format('YYYY-MM-DD');
      resultat = await pool.query(
        `SELECT DISTINCT p.* FROM patients p
         JOIN rendez_vous rv ON rv.patient_id = p.id
         WHERE rv.date_heure::date = $1 AND rv.statut != 'annule'`,
        [aujourdHui]
      );
    }
    res.render('infirmier/patients-liste', { title: 'Patients du jour', layout: 'partials/layout-app', patients: resultat.rows, recherche: q || '' });
  } catch (err) {
    console.error('[Infirmier] Erreur liste patients :', err);
    res.render('infirmier/patients-liste', { title: 'Patients du jour', layout: 'partials/layout-app', patients: [], recherche: '' });
  }
}

/** Formulaire + historique des paramètres vitaux d'un patient */
async function afficherParametresVitaux(req, res) {
  try {
    const patientRes = await pool.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    if (patientRes.rowCount === 0) {
      req.flash('erreur', 'Patient introuvable.');
      return res.redirect('/infirmier/patients');
    }
    const historiqueRes = await pool.query(
      'SELECT * FROM parametres_vitaux WHERE patient_id = $1 ORDER BY created_at DESC LIMIT 10',
      [req.params.id]
    );
    res.render('infirmier/parametres-vitaux', {
      title: 'Paramètres vitaux', layout: 'partials/layout-app',
      patient: patientRes.rows[0], historique: historiqueRes.rows
    });
  } catch (err) {
    console.error('[Infirmier] Erreur affichage paramètres vitaux :', err);
    req.flash('erreur', 'Erreur lors du chargement.');
    res.redirect('/infirmier/patients');
  }
}

/** Enregistrement de nouveaux paramètres vitaux */
async function enregistrerParametresVitaux(req, res) {
  const {
    temperature, tension_systolique, tension_diastolique, pouls,
    frequence_respiratoire, saturation_oxygene, poids, taille, glycemie, observations
  } = req.body;

  try {
    await pool.query(
      `INSERT INTO parametres_vitaux
        (patient_id, releve_par, temperature, tension_systolique, tension_diastolique, pouls,
         frequence_respiratoire, saturation_oxygene, poids, taille, glycemie, observations)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [req.params.id, getInfirmierId(req), temperature || null, tension_systolique || null,
        tension_diastolique || null, pouls || null, frequence_respiratoire || null,
        saturation_oxygene || null, poids || null, taille || null, glycemie || null, observations || null]
    );

    // Détection simple de valeurs critiques -> alerte les médecins du service
    const alertes = [];
    if (temperature && parseFloat(temperature) >= 39) alertes.push(`Température élevée : ${temperature}°C`);
    if (saturation_oxygene && parseInt(saturation_oxygene, 10) < 92) alertes.push(`Saturation O2 basse : ${saturation_oxygene}%`);
    if (tension_systolique && parseInt(tension_systolique, 10) >= 180) alertes.push(`Tension systolique élevée : ${tension_systolique}`);
    if (pouls && (parseInt(pouls, 10) > 120 || parseInt(pouls, 10) < 45)) alertes.push(`Pouls anormal : ${pouls} bpm`);

    if (alertes.length > 0) {
      const patientRes = await pool.query('SELECT nom, prenom FROM patients WHERE id = $1', [req.params.id]);
      const patient = patientRes.rows[0];
      await notifierRole(
        'medecin',
        '⚠️ Paramètres vitaux anormaux',
        `${patient ? patient.prenom + ' ' + patient.nom : 'Un patient'} présente des valeurs préoccupantes : ${alertes.join(' | ')}`,
        `/medecin/patients/${req.params.id}`
      );
    }

    req.flash('succes', 'Paramètres vitaux enregistrés.' + (alertes.length > 0 ? ' Les médecins ont été alertés (valeurs anormales détectées).' : ''));
    res.redirect(`/infirmier/parametres-vitaux/${req.params.id}`);
  } catch (err) {
    console.error('[Infirmier] Erreur enregistrement paramètres vitaux :', err);
    req.flash('erreur', 'Erreur lors de l\'enregistrement.');
    res.redirect(`/infirmier/parametres-vitaux/${req.params.id}`);
  }
}

/** Liste des hospitalisations en cours */
async function hospitalisations(req, res) {
  try {
    const result = await pool.query(
      `SELECT h.*, p.nom, p.prenom, p.numero_dossier, l.numero AS lit_numero, c.numero AS chambre_numero,
              u.nom AS medecin_nom, u.prenom AS medecin_prenom
       FROM hospitalisations h
       JOIN patients p ON p.id = h.patient_id
       LEFT JOIN lits l ON l.id = h.lit_id
       LEFT JOIN chambres c ON c.id = l.chambre_id
       LEFT JOIN utilisateurs u ON u.id = h.medecin_id
       WHERE h.statut = 'en_cours'
       ORDER BY h.date_admission DESC`
    );
    res.render('infirmier/hospitalisations', { title: 'Hospitalisations', layout: 'partials/layout-app', hospitalisations: result.rows });
  } catch (err) {
    console.error('[Infirmier] Erreur hospitalisations :', err);
    res.render('infirmier/hospitalisations', { title: 'Hospitalisations', layout: 'partials/layout-app', hospitalisations: [] });
  }
}

/** Détail d'une hospitalisation + ajout de notes de suivi */
async function afficherHospitalisation(req, res) {
  try {
    const hospRes = await pool.query(
      `SELECT h.*, p.nom, p.prenom, p.numero_dossier, l.numero AS lit_numero, c.numero AS chambre_numero
       FROM hospitalisations h JOIN patients p ON p.id = h.patient_id
       LEFT JOIN lits l ON l.id = h.lit_id LEFT JOIN chambres c ON c.id = l.chambre_id
       WHERE h.id = $1`,
      [req.params.id]
    );
    if (hospRes.rowCount === 0) {
      req.flash('erreur', 'Hospitalisation introuvable.');
      return res.redirect('/infirmier/hospitalisations');
    }
    const suivisRes = await pool.query(
      `SELECT s.*, u.nom, u.prenom FROM suivis_hospitalisation s
       LEFT JOIN utilisateurs u ON u.id = s.saisi_par
       WHERE s.hospitalisation_id = $1 ORDER BY s.created_at DESC`,
      [req.params.id]
    );
    res.render('infirmier/hospitalisation-detail', {
      title: 'Suivi hospitalisation', layout: 'partials/layout-app',
      hospitalisation: hospRes.rows[0], suivis: suivisRes.rows
    });
  } catch (err) {
    console.error('[Infirmier] Erreur affichage hospitalisation :', err);
    req.flash('erreur', 'Erreur lors du chargement.');
    res.redirect('/infirmier/hospitalisations');
  }
}

async function ajouterSuiviHospitalisation(req, res) {
  const { note } = req.body;
  try {
    await pool.query(
      'INSERT INTO suivis_hospitalisation (hospitalisation_id, saisi_par, note) VALUES ($1,$2,$3)',
      [req.params.id, getInfirmierId(req), note]
    );
    req.flash('succes', 'Note de suivi ajoutée.');
  } catch (err) {
    console.error('[Infirmier] Erreur ajout suivi :', err);
    req.flash('erreur', 'Erreur lors de l\'ajout de la note.');
  }
  res.redirect(`/infirmier/hospitalisations/${req.params.id}`);
}

module.exports = {
  dashboard, listePatientsJour, afficherParametresVitaux, enregistrerParametresVitaux,
  hospitalisations, afficherHospitalisation, ajouterSuiviHospitalisation
};
