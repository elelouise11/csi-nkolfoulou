/**
 * Contrôleur de l'espace Laborantin.
 * Gestion des demandes d'examens, saisie et validation des résultats.
 */
const { pool } = require('../config/database');
const { genererNumeroSimple } = require('../utils/numerotation');
const { journaliserModification } = require('../utils/audit');
const { notifierUtilisateur, notifierPatient } = require('../utils/notifications');

function getLaborantinId(req) { return req.session.utilisateur.id; }

/** Tableau de bord laborantin */
async function dashboard(req, res) {
  try {
    const statsRes = await pool.query(
      `SELECT
        COUNT(*) FILTER (WHERE statut = 'demande') AS en_attente,
        COUNT(*) FILTER (WHERE statut = 'en_cours') AS en_cours,
        COUNT(*) FILTER (WHERE statut = 'resultat_saisi') AS a_valider,
        COUNT(*) FILTER (WHERE date_demande::date = CURRENT_DATE) AS aujourdhui
       FROM examens`
    );
    const examensRecentsRes = await pool.query(
      `SELECT e.*, p.nom, p.prenom, p.numero_dossier, t.nom AS type_nom
       FROM examens e
       JOIN patients p ON p.id = e.patient_id
       LEFT JOIN types_examens t ON t.id = e.type_examen_id
       WHERE e.statut IN ('demande', 'en_cours')
       ORDER BY e.date_demande ASC LIMIT 20`
    );
    res.render('laborantin/dashboard', {
      title: 'Tableau de bord laborantin', layout: 'partials/layout-app',
      stats: statsRes.rows[0], examensRecents: examensRecentsRes.rows
    });
  } catch (err) {
    console.error('[Laborantin] Erreur dashboard :', err);
    res.render('laborantin/dashboard', {
      title: 'Tableau de bord laborantin', layout: 'partials/layout-app',
      stats: { en_attente: 0, en_cours: 0, a_valider: 0, aujourdhui: 0 }, examensRecents: []
    });
  }
}

/** Liste des examens en attente (demande/en_cours) */
async function examensEnAttente(req, res) {
  try {
    const result = await pool.query(
      `SELECT e.*, p.nom, p.prenom, p.numero_dossier, t.nom AS type_nom, t.categorie,
              u.nom AS medecin_nom, u.prenom AS medecin_prenom
       FROM examens e
       JOIN patients p ON p.id = e.patient_id
       LEFT JOIN types_examens t ON t.id = e.type_examen_id
       LEFT JOIN utilisateurs u ON u.id = e.demande_par
       WHERE e.statut IN ('demande', 'en_cours')
       ORDER BY e.date_demande ASC`
    );
    res.render('laborantin/examens-attente', { title: 'Examens en attente', layout: 'partials/layout-app', examens: result.rows });
  } catch (err) {
    console.error('[Laborantin] Erreur examens en attente :', err);
    res.render('laborantin/examens-attente', { title: 'Examens en attente', layout: 'partials/layout-app', examens: [] });
  }
}

/** Prendre en charge un examen (passe en "en_cours") */
async function prendreEnCharge(req, res) {
  try {
    await pool.query(
      "UPDATE examens SET statut = 'en_cours', realise_par = $1 WHERE id = $2",
      [getLaborantinId(req), req.params.id]
    );
    req.flash('succes', 'Examen pris en charge.');
  } catch (err) {
    console.error('[Laborantin] Erreur prise en charge :', err);
    req.flash('erreur', 'Erreur lors de la prise en charge.');
  }
  res.redirect('/laborantin/examens');
}

/** Formulaire de saisie de résultat */
async function afficherSaisieResultat(req, res) {
  try {
    const examRes = await pool.query(
      `SELECT e.*, p.nom, p.prenom, p.numero_dossier, t.nom AS type_nom, t.valeurs_normales
       FROM examens e JOIN patients p ON p.id = e.patient_id
       LEFT JOIN types_examens t ON t.id = e.type_examen_id
       WHERE e.id = $1`,
      [req.params.id]
    );
    if (examRes.rowCount === 0) {
      req.flash('erreur', 'Examen introuvable.');
      return res.redirect('/laborantin/examens');
    }
    res.render('laborantin/resultat-saisie', { title: 'Saisir un résultat', layout: 'partials/layout-app', examen: examRes.rows[0] });
  } catch (err) {
    console.error('[Laborantin] Erreur affichage saisie résultat :', err);
    req.flash('erreur', 'Erreur lors du chargement.');
    res.redirect('/laborantin/examens');
  }
}

/** Enregistrement du résultat d'un examen */
async function enregistrerResultat(req, res) {
  const { resultat, resultat_critique } = req.body;
  try {
    await pool.query(
      `UPDATE examens SET resultat = $1, resultat_critique = $2, statut = 'resultat_saisi',
       date_realisation = NOW(), realise_par = $3 WHERE id = $4`,
      [resultat, resultat_critique === 'on', getLaborantinId(req), req.params.id]
    );

    if (req.file) {
      await pool.query('UPDATE examens SET fichier_resultat_path = $1 WHERE id = $2', [`/uploads/resultats_labo/${req.file.filename}`, req.params.id]);
    }

    await journaliserModification({
      utilisateurId: getLaborantinId(req), table: 'examens', enregistrementId: req.params.id,
      action: 'UPDATE', apres: { resultat }, ip: req.ip
    });

    req.flash('succes', 'Résultat enregistré. En attente de validation.');
    res.redirect('/laborantin/resultats');
  } catch (err) {
    console.error('[Laborantin] Erreur enregistrement résultat :', err);
    req.flash('erreur', 'Erreur lors de l\'enregistrement du résultat.');
    res.redirect('/laborantin/examens');
  }
}

/** Liste des résultats saisis en attente de validation finale */
async function resultatsAValider(req, res) {
  try {
    const result = await pool.query(
      `SELECT e.*, p.nom, p.prenom, p.numero_dossier, t.nom AS type_nom
       FROM examens e JOIN patients p ON p.id = e.patient_id
       LEFT JOIN types_examens t ON t.id = e.type_examen_id
       WHERE e.statut = 'resultat_saisi'
       ORDER BY e.date_realisation DESC`
    );
    res.render('laborantin/resultats-valider', { title: 'Résultats à valider', layout: 'partials/layout-app', examens: result.rows });
  } catch (err) {
    console.error('[Laborantin] Erreur résultats à valider :', err);
    res.render('laborantin/resultats-valider', { title: 'Résultats à valider', layout: 'partials/layout-app', examens: [] });
  }
}

/** Validation finale d'un résultat (rend le résultat visible au médecin/patient) */
async function validerResultat(req, res) {
  try {
    const examRes = await pool.query(
      `UPDATE examens SET statut = 'valide', valide_par = $1, date_validation = NOW()
       WHERE id = $2 RETURNING *`,
      [getLaborantinId(req), req.params.id]
    );

    if (examRes.rowCount > 0) {
      const examen = examRes.rows[0];
      const typeRes = await pool.query('SELECT nom FROM types_examens WHERE id = $1', [examen.type_examen_id]);
      const nomExamen = typeRes.rows[0] ? typeRes.rows[0].nom : 'Examen';
      const messagePatient = `Vos résultats pour "${nomExamen}" sont disponibles dans votre espace.`;

      if (examen.demande_par) {
        await notifierUtilisateur(
          examen.demande_par,
          examen.resultat_critique ? '⚠️ Résultat critique disponible' : 'Résultat d\'examen disponible',
          `Le résultat de "${nomExamen}" pour votre patient est maintenant validé et consultable.${examen.resultat_critique ? ' RÉSULTAT CRITIQUE — vérification urgente recommandée.' : ''}`,
          `/medecin/patients/${examen.patient_id}`
        );
      }
      await notifierPatient(examen.patient_id, 'Résultat disponible', messagePatient, '/patient/dossier');
    }

    req.flash('succes', 'Résultat validé avec succès. Le médecin et le patient ont été notifiés.');
  } catch (err) {
    console.error('[Laborantin] Erreur validation résultat :', err);
    req.flash('erreur', 'Erreur lors de la validation.');
  }
  res.redirect('/laborantin/resultats');
}

module.exports = {
  dashboard, examensEnAttente, prendreEnCharge, afficherSaisieResultat,
  enregistrerResultat, resultatsAValider, validerResultat
};
