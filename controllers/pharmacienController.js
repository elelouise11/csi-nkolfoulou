/**
 * Contrôleur de l'espace Pharmacien.
 * Gestion du catalogue de médicaments, des stocks (entrées/sorties/alertes),
 * et délivrance des ordonnances.
 */
const { pool } = require('../config/database');
const { genererNumeroSimple } = require('../utils/numerotation');
const { journaliserModification } = require('../utils/audit');
const { notifierPatient, notifierRole } = require('../utils/notifications');

function getPharmacienId(req) { return req.session.utilisateur.id; }

/** Tableau de bord pharmacien */
async function dashboard(req, res) {
  try {
    const statsRes = await pool.query(
      `SELECT
        COUNT(*) FILTER (WHERE quantite_stock <= seuil_alerte) AS alertes_stock,
        COUNT(*) AS total_medicaments
       FROM medicaments WHERE actif = TRUE`
    );
    const ordonnancesAttenteRes = await pool.query(
      `SELECT COUNT(*) AS total FROM ordonnances WHERE statut IN ('creee', 'delivree_partielle')`
    );
    const alertesRes = await pool.query(
      `SELECT * FROM medicaments WHERE actif = TRUE AND quantite_stock <= seuil_alerte ORDER BY quantite_stock ASC LIMIT 10`
    );
    res.render('pharmacien/dashboard', {
      title: 'Tableau de bord pharmacien', layout: 'partials/layout-app',
      stats: { ...statsRes.rows[0], ordonnances_attente: ordonnancesAttenteRes.rows[0].total },
      alertes: alertesRes.rows
    });
  } catch (err) {
    console.error('[Pharmacien] Erreur dashboard :', err);
    res.render('pharmacien/dashboard', {
      title: 'Tableau de bord pharmacien', layout: 'partials/layout-app',
      stats: { alertes_stock: 0, total_medicaments: 0, ordonnances_attente: 0 }, alertes: []
    });
  }
}

/** Liste des ordonnances à servir */
async function ordonnancesAServir(req, res) {
  try {
    const result = await pool.query(
      `SELECT o.*, p.nom, p.prenom, p.numero_dossier, u.nom AS medecin_nom, u.prenom AS medecin_prenom
       FROM ordonnances o
       JOIN patients p ON p.id = o.patient_id
       LEFT JOIN utilisateurs u ON u.id = o.medecin_id
       WHERE o.statut IN ('creee', 'delivree_partielle')
       ORDER BY o.date_emission ASC`
    );
    res.render('pharmacien/ordonnances-attente', { title: 'Ordonnances à servir', layout: 'partials/layout-app', ordonnances: result.rows });
  } catch (err) {
    console.error('[Pharmacien] Erreur ordonnances à servir :', err);
    res.render('pharmacien/ordonnances-attente', { title: 'Ordonnances à servir', layout: 'partials/layout-app', ordonnances: [] });
  }
}

/** Détail d'une ordonnance + formulaire de délivrance */
async function afficherOrdonnance(req, res) {
  try {
    const ordRes = await pool.query(
      `SELECT o.*, p.nom, p.prenom, p.numero_dossier, p.id AS patient_id
       FROM ordonnances o JOIN patients p ON p.id = o.patient_id WHERE o.id = $1`,
      [req.params.id]
    );
    if (ordRes.rowCount === 0) {
      req.flash('erreur', 'Ordonnance introuvable.');
      return res.redirect('/pharmacien/ordonnances');
    }
    const lignesRes = await pool.query(
      `SELECT lo.*, m.nom AS medicament_nom, m.quantite_stock, m.prix_unitaire
       FROM lignes_ordonnance lo LEFT JOIN medicaments m ON m.id = lo.medicament_id
       WHERE lo.ordonnance_id = $1`,
      [req.params.id]
    );
    res.render('pharmacien/ordonnance-detail', {
      title: 'Détail ordonnance', layout: 'partials/layout-app',
      ordonnance: ordRes.rows[0], lignes: lignesRes.rows
    });
  } catch (err) {
    console.error('[Pharmacien] Erreur affichage ordonnance :', err);
    req.flash('erreur', 'Erreur lors du chargement.');
    res.redirect('/pharmacien/ordonnances');
  }
}

/** Délivrance d'une ordonnance (décrémente le stock, génère une facture) */
async function delivrerOrdonnance(req, res) {
  const quantitesDelivrees = req.body.quantite_delivree || {};
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const ordRes = await client.query('SELECT * FROM ordonnances WHERE id = $1', [req.params.id]);
    if (ordRes.rowCount === 0) throw new Error('Ordonnance introuvable');
    const ordonnance = ordRes.rows[0];

    const lignesRes = await client.query('SELECT * FROM lignes_ordonnance WHERE ordonnance_id = $1', [req.params.id]);

    let montantTotal = 0;
    let toutDelivre = true;
    const lignesFacture = [];
    const medicamentsStockCritique = [];

    for (const ligne of lignesRes.rows) {
      const qteDelivree = parseInt(quantitesDelivrees[ligne.id], 10) || 0;
      if (qteDelivree <= 0) { toutDelivre = false; continue; }

      if (ligne.medicament_id) {
        const medRes = await client.query('SELECT * FROM medicaments WHERE id = $1 FOR UPDATE', [ligne.medicament_id]);
        const medicament = medRes.rows[0];
        const qteReelle = Math.min(qteDelivree, medicament.quantite_stock);

        if (qteReelle < ligne.quantite_prescrite - ligne.quantite_delivree) toutDelivre = false;

        const nouveauStock = medicament.quantite_stock - qteReelle;
        await client.query('UPDATE medicaments SET quantite_stock = $1 WHERE id = $2', [nouveauStock, ligne.medicament_id]);

        if (nouveauStock <= medicament.seuil_alerte) {
          medicamentsStockCritique.push({ nom: medicament.nom, stock: nouveauStock, seuil: medicament.seuil_alerte });
        }

        await client.query(
          `INSERT INTO mouvements_stock (medicament_id, type_mouvement, quantite, stock_avant, stock_apres, motif, effectue_par)
           VALUES ($1,'sortie',$2,$3,$4,$5,$6)`,
          [ligne.medicament_id, qteReelle, medicament.quantite_stock, nouveauStock, `Délivrance ordonnance ${ordonnance.numero_ordonnance}`, getPharmacienId(req)]
        );

        await client.query(
          'UPDATE lignes_ordonnance SET quantite_delivree = quantite_delivree + $1 WHERE id = $2',
          [qteReelle, ligne.id]
        );

        const montantLigne = qteReelle * parseFloat(medicament.prix_unitaire);
        montantTotal += montantLigne;
        lignesFacture.push({ designation: medicament.nom, quantite: qteReelle, prix_unitaire: medicament.prix_unitaire, montant: montantLigne });
      } else {
        await client.query('UPDATE lignes_ordonnance SET quantite_delivree = quantite_delivree + $1 WHERE id = $2', [qteDelivree, ligne.id]);
      }
    }

    const nouveauStatut = toutDelivre ? 'delivree' : 'delivree_partielle';
    await client.query('UPDATE ordonnances SET statut = $1 WHERE id = $2', [nouveauStatut, req.params.id]);

    const delivranceRes = await client.query(
      `INSERT INTO delivrances (ordonnance_id, patient_id, delivre_par, montant_total)
       VALUES ($1,$2,$3,$4) RETURNING id`,
      [req.params.id, ordonnance.patient_id, getPharmacienId(req), montantTotal]
    );

    // Facturation de la délivrance (si médicaments du catalogue ont été servis)
    if (montantTotal > 0) {
      const numeroFacture = await genererNumeroSimple('factures', 'numero_facture', 'FACT');
      const factureRes = await client.query(
        `INSERT INTO factures (numero_facture, patient_id, ordonnance_id, montant_total, emise_par)
         VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [numeroFacture, ordonnance.patient_id, req.params.id, montantTotal, getPharmacienId(req)]
      );
      for (const lf of lignesFacture) {
        await client.query(
          `INSERT INTO lignes_facture (facture_id, designation, quantite, prix_unitaire, montant)
           VALUES ($1,$2,$3,$4,$5)`,
          [factureRes.rows[0].id, lf.designation, lf.quantite, lf.prix_unitaire, lf.montant]
        );
      }
    }

    await client.query('COMMIT');

    await journaliserModification({
      utilisateurId: getPharmacienId(req), table: 'ordonnances', enregistrementId: req.params.id,
      action: 'UPDATE', apres: { statut: nouveauStatut }, ip: req.ip
    });

    // Notification au patient que son ordonnance a été (au moins partiellement) délivrée
    await notifierPatient(
      ordonnance.patient_id,
      nouveauStatut === 'delivree' ? 'Ordonnance délivrée' : 'Ordonnance partiellement délivrée',
      `Votre ordonnance ${ordonnance.numero_ordonnance} a été ${nouveauStatut === 'delivree' ? 'entièrement' : 'partiellement'} délivrée à la pharmacie.`,
      '/patient/ordonnances'
    );

    // Alerte stock critique à tous les pharmaciens, pour chaque médicament concerné
    for (const m of medicamentsStockCritique) {
      await notifierRole(
        'pharmacien',
        '⚠️ Stock critique',
        `Le stock de "${m.nom}" est descendu à ${m.stock} (seuil d'alerte : ${m.seuil}). Réapprovisionnement nécessaire.`,
        '/pharmacien/stocks'
      );
    }

    req.flash('succes', `Délivrance enregistrée (${nouveauStatut === 'delivree' ? 'complète' : 'partielle'}). Montant : ${montantTotal.toLocaleString('fr-FR')} FCFA.`);
    res.redirect('/pharmacien/ordonnances');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Pharmacien] Erreur délivrance :', err);
    req.flash('erreur', 'Erreur lors de la délivrance de l\'ordonnance.');
    res.redirect('/pharmacien/ordonnances');
  } finally {
    client.release();
  }
}

/** Liste complète des stocks avec alertes */
async function listeStocks(req, res) {
  try {
    const { q } = req.query;
    let result;
    if (q && q.trim().length > 0) {
      result = await pool.query('SELECT * FROM medicaments WHERE actif = TRUE AND nom ILIKE $1 ORDER BY nom', [`%${q.trim()}%`]);
    } else {
      result = await pool.query('SELECT * FROM medicaments WHERE actif = TRUE ORDER BY nom');
    }
    res.render('pharmacien/stocks', { title: 'Gestion des stocks', layout: 'partials/layout-app', medicaments: result.rows, recherche: q || '' });
  } catch (err) {
    console.error('[Pharmacien] Erreur liste stocks :', err);
    res.render('pharmacien/stocks', { title: 'Gestion des stocks', layout: 'partials/layout-app', medicaments: [], recherche: '' });
  }
}

/** Ajustement manuel du stock (entrée/sortie/ajustement/perte) */
async function ajusterStock(req, res) {
  const { type_mouvement, quantite, motif } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const medRes = await client.query('SELECT * FROM medicaments WHERE id = $1 FOR UPDATE', [req.params.id]);
    if (medRes.rowCount === 0) throw new Error('Médicament introuvable');
    const medicament = medRes.rows[0];

    const qte = parseInt(quantite, 10);
    let nouveauStock = medicament.quantite_stock;
    if (type_mouvement === 'entree') nouveauStock += qte;
    else if (type_mouvement === 'sortie' || type_mouvement === 'perte') nouveauStock -= qte;
    else if (type_mouvement === 'ajustement') nouveauStock = qte;

    nouveauStock = Math.max(0, nouveauStock);

    await client.query('UPDATE medicaments SET quantite_stock = $1 WHERE id = $2', [nouveauStock, req.params.id]);
    await client.query(
      `INSERT INTO mouvements_stock (medicament_id, type_mouvement, quantite, stock_avant, stock_apres, motif, effectue_par)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [req.params.id, type_mouvement, qte, medicament.quantite_stock, nouveauStock, motif || null, getPharmacienId(req)]
    );

    await client.query('COMMIT');

    if (nouveauStock <= medicament.seuil_alerte) {
      await notifierRole(
        'pharmacien',
        '⚠️ Stock critique',
        `Le stock de "${medicament.nom}" est descendu à ${nouveauStock} (seuil d'alerte : ${medicament.seuil_alerte}).`,
        '/pharmacien/stocks'
      );
    }

    req.flash('succes', 'Stock mis à jour avec succès.');
    res.redirect('/pharmacien/stocks');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Pharmacien] Erreur ajustement stock :', err);
    req.flash('erreur', 'Erreur lors de l\'ajustement du stock.');
    res.redirect('/pharmacien/stocks');
  } finally {
    client.release();
  }
}

/** Liste + formulaire de gestion des médicaments du catalogue */
async function listeMedicaments(req, res) {
  try {
    const result = await pool.query('SELECT * FROM medicaments ORDER BY nom');
    res.render('pharmacien/medicaments', { title: 'Catalogue médicaments', layout: 'partials/layout-app', medicaments: result.rows });
  } catch (err) {
    console.error('[Pharmacien] Erreur liste médicaments :', err);
    res.render('pharmacien/medicaments', { title: 'Catalogue médicaments', layout: 'partials/layout-app', medicaments: [] });
  }
}

/** Création d'un nouveau médicament au catalogue */
async function creerMedicament(req, res) {
  const { code, nom, dci, forme, dosage, unite, prix_unitaire, seuil_alerte, quantite_stock, fournisseur } = req.body;
  try {
    await pool.query(
      `INSERT INTO medicaments (code, nom, dci, forme, dosage, unite, prix_unitaire, seuil_alerte, quantite_stock, fournisseur)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [code || null, nom, dci || null, forme || null, dosage || null, unite || 'unité',
        parseFloat(prix_unitaire) || 0, parseInt(seuil_alerte, 10) || 10, parseInt(quantite_stock, 10) || 0, fournisseur || null]
    );
    req.flash('succes', 'Médicament ajouté au catalogue.');
  } catch (err) {
    console.error('[Pharmacien] Erreur création médicament :', err);
    req.flash('erreur', 'Erreur lors de l\'ajout du médicament (code peut-être déjà utilisé).');
  }
  res.redirect('/pharmacien/medicaments');
}

module.exports = {
  dashboard, ordonnancesAServir, afficherOrdonnance, delivrerOrdonnance,
  listeStocks, ajusterStock, listeMedicaments, creerMedicament
};
