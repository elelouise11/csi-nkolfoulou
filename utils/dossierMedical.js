/**
 * Agrège toutes les données médicales d'un patient (antécédents, allergies,
 * vaccinations, consultations, examens, ordonnances, hospitalisations,
 * recommandations) pour constituer le dossier médical complet, utilisé pour
 * la génération du PDF (scanner de dossier, "Mon dossier" côté patient).
 */
const { pool } = require('../config/database');

async function recupererDossierComplet(patientId) {
    const patientRes = await pool.query('SELECT * FROM patients WHERE id = $1', [patientId]);
    const patient = patientRes.rows[0] || null;

    const dossierRes = await pool.query('SELECT * FROM dossiers_medicaux WHERE patient_id = $1', [patientId]);
    const dossier = dossierRes.rows[0] || null;
    const dossierId = dossier ? dossier.id : null;

    const allergies = dossierId
        ? (await pool.query('SELECT * FROM allergies WHERE dossier_id = $1 ORDER BY created_at DESC', [dossierId])).rows
        : [];
    const vaccinations = dossierId
        ? (await pool.query('SELECT * FROM vaccinations WHERE dossier_id = $1 ORDER BY date_administration DESC', [dossierId])).rows
        : [];
    const maladiesChroniques = dossierId
        ? (await pool.query('SELECT * FROM maladies_chroniques_patient WHERE dossier_id = $1 ORDER BY created_at DESC', [dossierId])).rows
        : [];

    const consultations = (await pool.query(
        `SELECT c.*, u.nom AS medecin_nom, u.prenom AS medecin_prenom, s.nom AS service_nom
     FROM consultations c
     LEFT JOIN utilisateurs u ON u.id = c.medecin_id
     LEFT JOIN services s ON s.id = c.service_id
     WHERE c.patient_id = $1 ORDER BY c.date_consultation DESC`,
        [patientId]
    )).rows;

    const examens = (await pool.query(
        `SELECT e.*, t.nom AS type_examen_nom, t.categorie,
            u1.nom AS demandeur_nom, u1.prenom AS demandeur_prenom
     FROM examens e
     LEFT JOIN types_examens t ON t.id = e.type_examen_id
     LEFT JOIN utilisateurs u1 ON u1.id = e.demande_par
     WHERE e.patient_id = $1 ORDER BY e.date_demande DESC`,
        [patientId]
    )).rows;

    const ordonnancesRes = (await pool.query(
        `SELECT o.*, u.nom AS medecin_nom, u.prenom AS medecin_prenom
     FROM ordonnances o
     LEFT JOIN utilisateurs u ON u.id = o.medecin_id
     WHERE o.patient_id = $1 ORDER BY o.date_emission DESC`,
        [patientId]
    )).rows;

    for (const ordonnance of ordonnancesRes) {
        const lignesRes = await pool.query(
            `SELECT l.*, m.nom AS medicament_nom
       FROM lignes_ordonnance l
       LEFT JOIN medicaments m ON m.id = l.medicament_id
       WHERE l.ordonnance_id = $1`,
            [ordonnance.id]
        );
        ordonnance.lignes = lignesRes.rows;
    }

    const hospitalisations = (await pool.query(
        `SELECT h.*, s.nom AS service_nom, u.nom AS medecin_nom, u.prenom AS medecin_prenom
     FROM hospitalisations h
     LEFT JOIN services s ON s.id = h.service_id
     LEFT JOIN utilisateurs u ON u.id = h.medecin_id
     WHERE h.patient_id = $1 ORDER BY h.date_admission DESC`,
        [patientId]
    )).rows;

    const recommandations = (await pool.query(
        `SELECT r.*, u.nom AS medecin_nom, u.prenom AS medecin_prenom
     FROM recommandations r
     LEFT JOIN utilisateurs u ON u.id = r.medecin_id
     WHERE r.patient_id = $1 ORDER BY r.created_at DESC`,
        [patientId]
    )).rows;

    return {
        patient, dossier, allergies, vaccinations, maladiesChroniques,
        consultations, examens, ordonnances: ordonnancesRes, hospitalisations, recommandations
    };
}

module.exports = { recupererDossierComplet };