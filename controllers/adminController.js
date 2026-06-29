/**
 * Contrôleur de l'espace Administrateur.
 * Gestion des utilisateurs/rôles, des services, dashboard décisionnel,
 * statistiques médicales, journal d'audit, sauvegardes, paramètres système.
 */
const bcrypt = require('bcryptjs');
const dayjs = require('dayjs');
const { pool } = require('../config/database');
const { ROLES_CREABLES_PAR_ADMIN } = require('../config/constants');
const { journaliserModification } = require('../utils/audit');
const { notifierUtilisateur } = require('../utils/notifications');
const { executerSauvegarde } = require('../utils/backup');
const { genererPdfRapport } = require('../utils/pdf');
const fs = require('fs');
const path = require('path');

/** Dashboard décisionnel global */
async function dashboard(req, res) {
  try {
    const aujourdHui = dayjs().format('YYYY-MM-DD');
    const debutMois = dayjs().startOf('month').format('YYYY-MM-DD');

    const [
      utilisateursRes, patientsRes, rdvJourRes, consultationsMoisRes,
      facturesMoisRes, hospitalisesRes, stockAlerteRes, repartitionRolesRes
    ] = await Promise.all([
      pool.query("SELECT COUNT(*) AS total FROM utilisateurs WHERE statut = 'actif'"),
      pool.query('SELECT COUNT(*) AS total FROM patients WHERE actif = TRUE'),
      pool.query('SELECT COUNT(*) AS total FROM rendez_vous WHERE date_heure::date = $1', [aujourdHui]),
      pool.query('SELECT COUNT(*) AS total FROM consultations WHERE date_consultation >= $1', [debutMois]),
      pool.query("SELECT COALESCE(SUM(montant),0) AS total FROM paiements WHERE created_at >= $1", [debutMois]),
      pool.query("SELECT COUNT(*) AS total FROM hospitalisations WHERE statut = 'en_cours'"),
      pool.query('SELECT COUNT(*) AS total FROM medicaments WHERE quantite_stock <= seuil_alerte AND actif = TRUE'),
      pool.query("SELECT role, COUNT(*) AS total FROM utilisateurs WHERE statut = 'actif' GROUP BY role")
    ]);

    const servicesPopulairesRes = await pool.query(
      `SELECT s.nom, COUNT(rv.id) AS total FROM rendez_vous rv
       JOIN services s ON s.id = rv.service_id
       WHERE rv.date_heure >= $1
       GROUP BY s.nom ORDER BY total DESC LIMIT 5`,
      [debutMois]
    );

    res.render('admin/dashboard', {
      title: 'Tableau de bord administrateur', layout: 'partials/layout-app',
      stats: {
        utilisateurs: utilisateursRes.rows[0].total,
        patients: patientsRes.rows[0].total,
        rdvJour: rdvJourRes.rows[0].total,
        consultationsMois: consultationsMoisRes.rows[0].total,
        recettesMois: facturesMoisRes.rows[0].total,
        hospitalises: hospitalisesRes.rows[0].total,
        stockAlerte: stockAlerteRes.rows[0].total
      },
      repartitionRoles: repartitionRolesRes.rows,
      servicesPopulaires: servicesPopulairesRes.rows
    });
  } catch (err) {
    console.error('[Admin] Erreur dashboard :', err);
    res.render('admin/dashboard', {
      title: 'Tableau de bord administrateur', layout: 'partials/layout-app',
      stats: { utilisateurs: 0, patients: 0, rdvJour: 0, consultationsMois: 0, recettesMois: 0, hospitalises: 0, stockAlerte: 0 },
      repartitionRoles: [], servicesPopulaires: []
    });
  }
}

/* ============================== UTILISATEURS ============================== */

async function listeUtilisateurs(req, res) {
  try {
    const { q, role } = req.query;
    let sql = 'SELECT * FROM utilisateurs WHERE 1=1';
    const params = [];
    if (q && q.trim()) {
      params.push(`%${q.trim()}%`);
      sql += ` AND (nom ILIKE $${params.length} OR prenom ILIKE $${params.length} OR email ILIKE $${params.length})`;
    }
    if (role) {
      params.push(role);
      sql += ` AND role = $${params.length}`;
    }
    sql += ' ORDER BY created_at DESC LIMIT 100';
    const result = await pool.query(sql, params);
    res.render('admin/utilisateurs-liste', {
      title: 'Utilisateurs', layout: 'partials/layout-app',
      utilisateurs: result.rows, recherche: q || '', roleFiltre: role || ''
    });
  } catch (err) {
    console.error('[Admin] Erreur liste utilisateurs :', err);
    res.render('admin/utilisateurs-liste', { title: 'Utilisateurs', layout: 'partials/layout-app', utilisateurs: [], recherche: '', roleFiltre: '' });
  }
}

async function afficherFormulaireUtilisateur(req, res) {
  try {
    const servicesRes = await pool.query('SELECT * FROM services WHERE actif = TRUE ORDER BY nom');
    res.render('admin/utilisateur-nouveau', {
      title: 'Nouvel utilisateur', layout: 'partials/layout-app',
      services: servicesRes.rows, rolesCreables: ROLES_CREABLES_PAR_ADMIN
    });
  } catch (err) {
    console.error('[Admin] Erreur affichage formulaire utilisateur :', err);
    res.render('admin/utilisateur-nouveau', { title: 'Nouvel utilisateur', layout: 'partials/layout-app', services: [], rolesCreables: ROLES_CREABLES_PAR_ADMIN });
  }
}

/** Préfixes de matricule par rôle, pour la génération automatique */
const PREFIXES_MATRICULE = {
  administrateur: 'ADM', medecin: 'MED', infirmier: 'INF',
  laborantin: 'LAB', pharmacien: 'PHA', accueil: 'ACC'
};

async function genererMatriculeAuto(role) {
  const prefixe = PREFIXES_MATRICULE[role] || 'USR';
  const annee = new Date().getFullYear();
  const res = await pool.query(
    "SELECT COUNT(*) AS total FROM utilisateurs WHERE role = $1 AND matricule LIKE $2",
    [role, `${prefixe}-${annee}-%`]
  );
  const total = parseInt(res.rows[0].total, 10) + 1;
  return `${prefixe}-${annee}-${String(total).padStart(3, '0')}`;
}

async function creerUtilisateur(req, res) {
  const { role, nom, prenom, email, telephone, sexe, mot_de_passe, service_id, specialite, matricule, generation_matricule } = req.body;

  if (!ROLES_CREABLES_PAR_ADMIN.includes(role)) {
    req.flash('erreur', 'Rôle invalide.');
    return res.redirect('/admin/utilisateurs/nouveau');
  }

  try {
    // Matricule : généré automatiquement si demandé (ou si laissé vide), sinon saisie manuelle respectée
    let matriculeFinal = matricule && matricule.trim() ? matricule.trim() : null;
    if (!matriculeFinal || generation_matricule === 'auto') {
      matriculeFinal = await genererMatriculeAuto(role);
    }

    const motDePasseFinal = mot_de_passe && mot_de_passe.trim() ? mot_de_passe.trim() : 'ChangeMoi1234!';
    const motDePasseHash = await bcrypt.hash(motDePasseFinal, 10);
    const result = await pool.query(
      `INSERT INTO utilisateurs (role, nom, prenom, email, telephone, sexe, mot_de_passe_hash, service_id, specialite, matricule, cree_par, doit_changer_mdp, mot_de_passe_clair_temp)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,TRUE,$12) RETURNING id`,
      [role, nom, prenom, email.trim().toLowerCase(), telephone || null, sexe || null, motDePasseHash,
        service_id || null, specialite || null, matriculeFinal, req.session.utilisateur.id, motDePasseFinal]
    );

    await journaliserModification({
      utilisateurId: req.session.utilisateur.id, table: 'utilisateurs', enregistrementId: result.rows[0].id,
      action: 'CREATE', apres: { role, nom, prenom, email, matricule: matriculeFinal }, ip: req.ip
    });

    req.flash('succes', `Compte ${role} créé pour ${prenom} ${nom}. Matricule : ${matriculeFinal}. Mot de passe initial : ${motDePasseFinal}`);
    res.redirect('/admin/utilisateurs');
  } catch (err) {
    console.error('[Admin] Erreur création utilisateur :', err);
    req.flash('erreur', 'Erreur lors de la création (email ou matricule peut-être déjà utilisé).');
    res.redirect('/admin/utilisateurs/nouveau');
  }
}


async function afficherUtilisateur(req, res) {
  try {
    const result = await pool.query('SELECT * FROM utilisateurs WHERE id = $1', [req.params.id]);
    if (result.rowCount === 0) {
      req.flash('erreur', 'Utilisateur introuvable.');
      return res.redirect('/admin/utilisateurs');
    }
    const servicesRes = await pool.query('SELECT * FROM services WHERE actif = TRUE ORDER BY nom');
    res.render('admin/utilisateur-detail', {
      title: 'Détail utilisateur', layout: 'partials/layout-app',
      utilisateur: result.rows[0], services: servicesRes.rows
    });
  } catch (err) {
    console.error('[Admin] Erreur affichage utilisateur :', err);
    req.flash('erreur', 'Erreur lors du chargement.');
    res.redirect('/admin/utilisateurs');
  }
}

async function modifierUtilisateur(req, res) {
  const { nom, prenom, telephone, service_id, specialite, statut } = req.body;
  try {
    const avantRes = await pool.query('SELECT * FROM utilisateurs WHERE id = $1', [req.params.id]);
    await pool.query(
      `UPDATE utilisateurs SET nom=$1, prenom=$2, telephone=$3, service_id=$4, specialite=$5, statut=$6 WHERE id=$7`,
      [nom, prenom, telephone || null, service_id || null, specialite || null, statut, req.params.id]
    );
    await journaliserModification({
      utilisateurId: req.session.utilisateur.id, table: 'utilisateurs', enregistrementId: req.params.id,
      action: 'UPDATE', avant: avantRes.rows[0], apres: { nom, prenom, statut }, ip: req.ip
    });
    req.flash('succes', 'Utilisateur mis à jour.');
    res.redirect(`/admin/utilisateurs/${req.params.id}`);
  } catch (err) {
    console.error('[Admin] Erreur modification utilisateur :', err);
    req.flash('erreur', 'Erreur lors de la mise à jour.');
    res.redirect(`/admin/utilisateurs/${req.params.id}`);
  }
}

async function reinitialiserMotDePasse(req, res) {
  const nouveauMdp = 'ChangeMoi' + Math.floor(1000 + Math.random() * 9000) + '!';
  try {
    const hash = await bcrypt.hash(nouveauMdp, 10);
    await pool.query(
      'UPDATE utilisateurs SET mot_de_passe_hash = $1, doit_changer_mdp = TRUE, mot_de_passe_clair_temp = $2 WHERE id = $3',
      [hash, nouveauMdp, req.params.id]
    );
    req.flash('succes', `Mot de passe réinitialisé (généré automatiquement) : ${nouveauMdp} (à communiquer à l'utilisateur)`);
  } catch (err) {
    console.error('[Admin] Erreur réinitialisation mot de passe :', err);
    req.flash('erreur', 'Erreur lors de la réinitialisation.');
  }
  res.redirect(`/admin/utilisateurs/${req.params.id}`);
}

/**
 * Permet à l'administrateur de définir MANUELLEMENT le mot de passe réel
 * d'un utilisateur (et pas seulement de le réinitialiser à une valeur aléatoire).
 * Corrige le manque signalé : il était impossible de fixer un mot de passe précis.
 */
async function modifierMotDePasseManuel(req, res) {
  const { nouveau_mot_de_passe } = req.body;
  if (!nouveau_mot_de_passe || nouveau_mot_de_passe.length < 6) {
    req.flash('erreur', 'Le mot de passe doit contenir au moins 6 caractères.');
    return res.redirect(`/admin/utilisateurs/${req.params.id}`);
  }
  try {
    const hash = await bcrypt.hash(nouveau_mot_de_passe, 10);
    await pool.query(
      'UPDATE utilisateurs SET mot_de_passe_hash = $1, doit_changer_mdp = FALSE, mot_de_passe_clair_temp = $2 WHERE id = $3',
      [hash, nouveau_mot_de_passe, req.params.id]
    );
    await journaliserModification({
      utilisateurId: req.session.utilisateur.id, table: 'utilisateurs', enregistrementId: req.params.id,
      action: 'UPDATE', apres: { action: 'changement_mot_de_passe_manuel' }, ip: req.ip
    });
    req.flash('succes', `Mot de passe défini manuellement avec succès : ${nouveau_mot_de_passe}`);
  } catch (err) {
    console.error('[Admin] Erreur modification mot de passe manuel :', err);
    req.flash('erreur', 'Erreur lors de la modification du mot de passe.');
  }
  res.redirect(`/admin/utilisateurs/${req.params.id}`);
}

/** Modification de l'email et du matricule d'un utilisateur (infos sensibles, séparées du formulaire général) */
async function modifierInfosSensibles(req, res) {
  const { email, matricule } = req.body;
  try {
    await pool.query(
      'UPDATE utilisateurs SET email = $1, matricule = $2 WHERE id = $3',
      [email.trim().toLowerCase(), matricule || null, req.params.id]
    );
    req.flash('succes', 'Email et matricule mis à jour.');
  } catch (err) {
    console.error('[Admin] Erreur modification infos sensibles :', err);
    req.flash('erreur', 'Erreur lors de la mise à jour (email déjà utilisé ?).');
  }
  res.redirect(`/admin/utilisateurs/${req.params.id}`);
}

/* ============================== PATIENTS (vue admin) ============================== */

async function listePatients(req, res) {
  try {
    const { q } = req.query;
    let result;
    if (q && q.trim()) {
      result = await pool.query(
        `SELECT * FROM patients WHERE nom ILIKE $1 OR prenom ILIKE $1 OR numero_dossier ILIKE $1 ORDER BY created_at DESC LIMIT 100`,
        [`%${q.trim()}%`]
      );
    } else {
      result = await pool.query('SELECT * FROM patients ORDER BY created_at DESC LIMIT 100');
    }
    res.render('admin/patients-liste', { title: 'Patients', layout: 'partials/layout-app', patients: result.rows, recherche: q || '' });
  } catch (err) {
    console.error('[Admin] Erreur liste patients :', err);
    res.render('admin/patients-liste', { title: 'Patients', layout: 'partials/layout-app', patients: [], recherche: '' });
  }
}

/* ============================== SERVICES ============================== */

async function listeServices(req, res) {
  try {
    const result = await pool.query('SELECT * FROM services ORDER BY nom');
    res.render('admin/services', { title: 'Services', layout: 'partials/layout-app', services: result.rows });
  } catch (err) {
    console.error('[Admin] Erreur liste services :', err);
    res.render('admin/services', { title: 'Services', layout: 'partials/layout-app', services: [] });
  }
}

async function creerService(req, res) {
  const { code, nom, description, mots_cles } = req.body;
  try {
    const motsArray = mots_cles ? mots_cles.split(',').map(m => m.trim()).filter(Boolean) : [];
    await pool.query(
      'INSERT INTO services (code, nom, description, mots_cles) VALUES ($1,$2,$3,$4)',
      [code.toUpperCase().replace(/\s+/g, '_'), nom, description || null, motsArray]
    );
    req.flash('succes', 'Service créé avec succès.');
  } catch (err) {
    console.error('[Admin] Erreur création service :', err);
    req.flash('erreur', 'Erreur lors de la création du service (code peut-être déjà utilisé).');
  }
  res.redirect('/admin/services');
}

async function toggleService(req, res) {
  try {
    await pool.query('UPDATE services SET actif = NOT actif WHERE id = $1', [req.params.id]);
  } catch (err) {
    console.error('[Admin] Erreur toggle service :', err);
  }
  res.redirect('/admin/services');
}

/* ============================== STATISTIQUES ============================== */

async function statistiques(req, res) {
  try {
    const debutMois = dayjs().startOf('month').format('YYYY-MM-DD');
    const finMois = dayjs().endOf('month').format('YYYY-MM-DD');

    const [parServiceRes, parJourRes, parMedecinRes, recettesParModeRes] = await Promise.all([
      pool.query(
        `SELECT s.nom, COUNT(c.id) AS total FROM consultations c
         JOIN services s ON s.id = c.service_id WHERE c.date_consultation BETWEEN $1 AND $2
         GROUP BY s.nom ORDER BY total DESC`,
        [debutMois, finMois]
      ),
      pool.query(
        `SELECT date_consultation::date AS jour, COUNT(*) AS total FROM consultations
         WHERE date_consultation BETWEEN $1 AND $2 GROUP BY jour ORDER BY jour`,
        [debutMois, finMois]
      ),
      pool.query(
        `SELECT u.nom, u.prenom, COUNT(c.id) AS total FROM consultations c
         JOIN utilisateurs u ON u.id = c.medecin_id WHERE c.date_consultation BETWEEN $1 AND $2
         GROUP BY u.nom, u.prenom ORDER BY total DESC LIMIT 10`,
        [debutMois, finMois]
      ),
      pool.query(
        `SELECT mode, COALESCE(SUM(montant),0) AS total FROM paiements
         WHERE created_at BETWEEN $1 AND $2 GROUP BY mode`,
        [debutMois, finMois]
      )
    ]);

    res.render('admin/statistiques', {
      title: 'Statistiques', layout: 'partials/layout-app',
      parService: parServiceRes.rows, parJour: parJourRes.rows,
      parMedecin: parMedecinRes.rows, recettesParMode: recettesParModeRes.rows,
      periode: dayjs().format('MMMM YYYY')
    });
  } catch (err) {
    console.error('[Admin] Erreur statistiques :', err);
    res.render('admin/statistiques', { title: 'Statistiques', layout: 'partials/layout-app', parService: [], parJour: [], parMedecin: [], recettesParMode: [], periode: '' });
  }
}

/** Export PDF du rapport statistique mensuel */
async function exporterStatistiquesPdf(req, res) {
  try {
    const debutMois = dayjs().startOf('month').format('YYYY-MM-DD');
    const finMois = dayjs().endOf('month').format('YYYY-MM-DD');

    const parServiceRes = await pool.query(
      `SELECT s.nom, COUNT(c.id) AS total FROM consultations c
       JOIN services s ON s.id = c.service_id WHERE c.date_consultation BETWEEN $1 AND $2
       GROUP BY s.nom ORDER BY total DESC`,
      [debutMois, finMois]
    );
    const recettesRes = await pool.query(
      'SELECT COALESCE(SUM(montant),0) AS total FROM paiements WHERE created_at BETWEEN $1 AND $2',
      [debutMois, finMois]
    );

    const pdfPath = await genererPdfRapport({
      titre: 'Rapport statistique mensuel',
      periode: dayjs().format('MMMM YYYY'),
      sections: [
        {
          titre: 'Consultations par service',
          tableau: {
            entetes: ['Service', 'Nombre de consultations'],
            lignes: parServiceRes.rows.map(r => [r.nom, r.total])
          }
        },
        {
          titre: 'Recettes du mois',
          lignes: [`Total encaissé : ${Number(recettesRes.rows[0].total).toLocaleString('fr-FR')} FCFA`]
        }
      ]
    });

    res.redirect(pdfPath);
  } catch (err) {
    console.error('[Admin] Erreur export PDF statistiques :', err);
    req.flash('erreur', 'Erreur lors de la génération du rapport PDF.');
    res.redirect('/admin/statistiques');
  }
}

/* ============================== AUDIT ============================== */

async function journalAudit(req, res) {
  try {
    const connexionsRes = await pool.query(
      `SELECT jc.*, u.nom, u.prenom FROM journal_connexions jc
       LEFT JOIN utilisateurs u ON u.id = jc.utilisateur_id
       ORDER BY jc.date_connexion DESC LIMIT 100`
    );
    const modificationsRes = await pool.query(
      `SELECT jm.*, u.nom, u.prenom FROM journal_modifications jm
       LEFT JOIN utilisateurs u ON u.id = jm.utilisateur_id
       ORDER BY jm.created_at DESC LIMIT 100`
    );
    res.render('admin/audit', {
      title: "Journal d'audit", layout: 'partials/layout-app',
      connexions: connexionsRes.rows, modifications: modificationsRes.rows
    });
  } catch (err) {
    console.error('[Admin] Erreur journal audit :', err);
    res.render('admin/audit', { title: "Journal d'audit", layout: 'partials/layout-app', connexions: [], modifications: [] });
  }
}

/* ============================== SAUVEGARDES ============================== */

async function sauvegardes(req, res) {
  try {
    const result = await pool.query(
      `SELECT s.*, u.nom, u.prenom FROM sauvegardes s LEFT JOIN utilisateurs u ON u.id = s.declenchee_par ORDER BY s.created_at DESC LIMIT 50`
    );
    res.render('admin/sauvegardes', { title: 'Sauvegardes', layout: 'partials/layout-app', sauvegardes: result.rows });
  } catch (err) {
    console.error('[Admin] Erreur affichage sauvegardes :', err);
    res.render('admin/sauvegardes', { title: 'Sauvegardes', layout: 'partials/layout-app', sauvegardes: [] });
  }
}

async function lancerSauvegardeManuelle(req, res) {
  try {
    const resultat = await executerSauvegarde(req.session.utilisateur.id);
    if (resultat.succes) {
      req.flash('succes', `Sauvegarde manuelle effectuée : ${resultat.nomFichier}`);
    } else {
      req.flash('erreur', `Échec de la sauvegarde : ${resultat.message}`);
    }
  } catch (err) {
    console.error('[Admin] Erreur sauvegarde manuelle :', err);
    req.flash('erreur', 'Erreur lors du lancement de la sauvegarde.');
  }
  res.redirect('/admin/sauvegardes');
}

/* ============================== PARAMETRES ============================== */

async function parametres(req, res) {
  try {
    const result = await pool.query('SELECT * FROM parametres_systeme ORDER BY cle');
    res.render('admin/parametres', { title: 'Paramètres système', layout: 'partials/layout-app', parametres: result.rows });
  } catch (err) {
    console.error('[Admin] Erreur affichage paramètres :', err);
    res.render('admin/parametres', { title: 'Paramètres système', layout: 'partials/layout-app', parametres: [] });
  }
}

async function majParametre(req, res) {
  const { valeur } = req.body;
  try {
    await pool.query('UPDATE parametres_systeme SET valeur = $1, updated_at = NOW() WHERE cle = $2', [valeur, req.params.cle]);
    req.flash('succes', 'Paramètre mis à jour.');
  } catch (err) {
    console.error('[Admin] Erreur MAJ paramètre :', err);
    req.flash('erreur', 'Erreur lors de la mise à jour.');
  }
  res.redirect('/admin/parametres');
}

/* ============================== AFFECTATIONS TEMPORAIRES DE ROLE ============================== */
/**
 * Permet à l'administrateur d'attribuer temporairement un rôle/service à un
 * utilisateur (ex: un infirmier ou un autre médecin remplace un médecin absent
 * du jour X à Y). Pendant la période active, le remplaçant hérite de l'accès
 * au planning et aux patients du remplacé (voir middleware d'affectation).
 */
async function listeAffectations(req, res) {
  try {
    const result = await pool.query(
      `SELECT at.*, u.nom AS utilisateur_nom, u.prenom AS utilisateur_prenom,
              r.nom AS remplace_nom, r.prenom AS remplace_prenom, s.nom AS service_nom
       FROM affectations_temporaires at
       JOIN utilisateurs u ON u.id = at.utilisateur_id
       LEFT JOIN utilisateurs r ON r.id = at.remplace_utilisateur_id
       LEFT JOIN services s ON s.id = at.service_id
       ORDER BY at.date_debut DESC LIMIT 50`
    );
    const utilisateursRes = await pool.query(
      "SELECT id, nom, prenom, role, service_id FROM utilisateurs WHERE role IN ('medecin','infirmier','laborantin','pharmacien') AND statut = 'actif' ORDER BY nom"
    );
    res.render('admin/affectations', {
      title: 'Affectations temporaires', layout: 'partials/layout-app',
      affectations: result.rows, utilisateurs: utilisateursRes.rows
    });
  } catch (err) {
    console.error('[Admin] Erreur liste affectations :', err);
    res.render('admin/affectations', { title: 'Affectations temporaires', layout: 'partials/layout-app', affectations: [], utilisateurs: [] });
  }
}

async function creerAffectation(req, res) {
  const { utilisateur_id, remplace_utilisateur_id, role_temporaire, service_id, date_debut, date_fin, motif } = req.body;
  try {
    await pool.query(
      `INSERT INTO affectations_temporaires
        (utilisateur_id, remplace_utilisateur_id, role_temporaire, service_id, date_debut, date_fin, motif, cree_par)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [utilisateur_id, remplace_utilisateur_id || null, role_temporaire, service_id || null, date_debut, date_fin, motif || null, req.session.utilisateur.id]
    );

    // Si un médecin est remplacé, on le marque indisponible et on notifie le remplaçant
    if (remplace_utilisateur_id) {
      await pool.query('UPDATE utilisateurs SET disponible = FALSE WHERE id = $1', [remplace_utilisateur_id]);
    }
    await notifierUtilisateur(
      utilisateur_id,
      'Nouvelle affectation temporaire',
      `Vous avez été affecté temporairement en tant que ${role_temporaire} du ${dayjs(date_debut).format('DD/MM/YYYY HH:mm')} au ${dayjs(date_fin).format('DD/MM/YYYY HH:mm')}.`,
      '/medecin/dashboard'
    );

    req.flash('succes', 'Affectation temporaire créée avec succès.');
    res.redirect('/admin/affectations');
  } catch (err) {
    console.error('[Admin] Erreur création affectation :', err);
    req.flash('erreur', 'Erreur lors de la création de l\'affectation.');
    res.redirect('/admin/affectations');
  }
}

async function annulerAffectation(req, res) {
  try {
    const affRes = await pool.query('SELECT * FROM affectations_temporaires WHERE id = $1', [req.params.id]);
    if (affRes.rowCount > 0) {
      await pool.query('UPDATE affectations_temporaires SET actif = FALSE WHERE id = $1', [req.params.id]);
      const aff = affRes.rows[0];
      if (aff.remplace_utilisateur_id) {
        await pool.query('UPDATE utilisateurs SET disponible = TRUE WHERE id = $1', [aff.remplace_utilisateur_id]);
      }
    }
    req.flash('succes', 'Affectation annulée.');
  } catch (err) {
    console.error('[Admin] Erreur annulation affectation :', err);
    req.flash('erreur', 'Erreur lors de l\'annulation.');
  }
  res.redirect('/admin/affectations');
}

/** Basculer la disponibilité d'un médecin/infirmier (absence ponctuelle déclarée par l'admin) */
async function toggleDisponibilite(req, res) {
  try {
    await pool.query('UPDATE utilisateurs SET disponible = NOT disponible WHERE id = $1', [req.params.id]);
    req.flash('succes', 'Disponibilité mise à jour.');
  } catch (err) {
    console.error('[Admin] Erreur toggle disponibilité :', err);
    req.flash('erreur', 'Erreur lors de la mise à jour.');
  }
  res.redirect(req.get('Referrer') || '/admin/utilisateurs');
}

/* ============================== ACCES TOUS SERVICES (vue globale documentation) ============================== */
/** Vue d'ensemble pour l'admin : accès à la documentation de tous les services */
async function vueServicesDocumentation(req, res) {
  try {
    const result = await pool.query(
      `SELECT s.id, s.nom,
        (SELECT COUNT(*) FROM consultations c WHERE c.service_id = s.id) AS total_consultations,
        (SELECT COUNT(*) FROM examens e JOIN types_examens t ON t.id = e.type_examen_id WHERE t.categorie = s.nom) AS total_examens,
        (SELECT COUNT(*) FROM utilisateurs u WHERE u.service_id = s.id AND u.statut = 'actif') AS effectif
       FROM services s WHERE s.actif = TRUE ORDER BY s.nom`
    );
    res.render('admin/services-documentation', { title: 'Documentation par service', layout: 'partials/layout-app', services: result.rows });
  } catch (err) {
    console.error('[Admin] Erreur vue services documentation :', err);
    res.render('admin/services-documentation', { title: 'Documentation par service', layout: 'partials/layout-app', services: [] });
  }
}

module.exports = {
  dashboard, listeUtilisateurs, afficherFormulaireUtilisateur, creerUtilisateur,
  afficherUtilisateur, modifierUtilisateur, reinitialiserMotDePasse,
  modifierMotDePasseManuel, modifierInfosSensibles,
  listePatients, listeServices, creerService, toggleService,
  statistiques, exporterStatistiquesPdf, journalAudit,
  sauvegardes, lancerSauvegardeManuelle, parametres, majParametre,
  listeAffectations, creerAffectation, annulerAffectation, toggleDisponibilite,
  vueServicesDocumentation
};
