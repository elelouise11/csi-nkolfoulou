/**
 * Sauvegarde automatique de la base de données via pg_dump.
 * Le fichier généré est stocké dans storage/backups/ avec horodatage.
 * Les sauvegardes plus anciennes que BACKUP_RETENTION_DAYS sont supprimées automatiquement.
 *
 * Prérequis : pg_dump doit être accessible dans le PATH (installé avec PostgreSQL).
 * Sous Windows, si la commande n'est pas reconnue, ajoutez le dossier
 * "C:\Program Files\PostgreSQL\18\bin" à la variable d'environnement PATH.
 */
require('dotenv').config();
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const dayjs = require('dayjs');
const { pool } = require('../config/database');

const DOSSIER_BACKUPS = path.join(__dirname, '..', 'storage', 'backups');

function executerSauvegarde(declencheePar = null) {
  return new Promise((resolve) => {
    fs.mkdirSync(DOSSIER_BACKUPS, { recursive: true });

    const horodatage = dayjs().format('YYYY-MM-DD_HH-mm-ss');
    const nomFichier = `backup_hopital_nkolfoulou_${horodatage}.sql`;
    const cheminComplet = path.join(DOSSIER_BACKUPS, nomFichier);

    const host = process.env.DB_HOST || 'localhost';
    const port = process.env.DB_PORT || 5432;
    const dbName = process.env.DB_NAME || 'hopital_nkolfoulou';
    const user = process.env.DB_USER || 'postgres';

    // Le mot de passe est transmis via la variable d'environnement PGPASSWORD,
    // qui n'apparaît pas dans la commande système (plus sûr que de le passer en argument).
    const env = { ...process.env, PGPASSWORD: process.env.DB_PASSWORD || '' };

    const commande = `pg_dump -h ${host} -p ${port} -U ${user} -d ${dbName} -F p -f "${cheminComplet}"`;

    exec(commande, { env }, async (erreur, stdout, stderr) => {
      let succes = true;
      let message = 'Sauvegarde effectuée avec succès.';
      let tailleOctets = 0;

      if (erreur) {
        succes = false;
        message = `Erreur lors de la sauvegarde : ${erreur.message}`;
        console.error('[Sauvegarde]', message);
      } else {
        try {
          const stats = fs.statSync(cheminComplet);
          tailleOctets = stats.size;
          console.log(`[Sauvegarde] Fichier créé : ${nomFichier} (${(tailleOctets / 1024).toFixed(1)} Ko)`);
        } catch (e) {
          succes = false;
          message = 'Le fichier de sauvegarde n\'a pas pu être vérifié après création.';
        }
      }

      try {
        await pool.query(
          `INSERT INTO sauvegardes (nom_fichier, taille_octets, declenchee_par, type_sauvegarde, succes, message)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [nomFichier, tailleOctets, declencheePar, declencheePar ? 'manuelle' : 'automatique', succes, message]
        );
      } catch (e) {
        console.error('[Sauvegarde] Impossible d\'enregistrer le journal de sauvegarde :', e.message);
      }

      nettoyerAnciennesSauvegardes();
      resolve({ succes, message, nomFichier });
    });
  });
}

function nettoyerAnciennesSauvegardes() {
  const retentionJours = parseInt(process.env.BACKUP_RETENTION_DAYS, 10) || 30;
  const seuil = Date.now() - retentionJours * 24 * 60 * 60 * 1000;

  fs.readdir(DOSSIER_BACKUPS, (err, fichiers) => {
    if (err) return;
    fichiers.forEach((fichier) => {
      const cheminFichier = path.join(DOSSIER_BACKUPS, fichier);
      fs.stat(cheminFichier, (errStat, stats) => {
        if (!errStat && stats.mtimeMs < seuil) {
          fs.unlink(cheminFichier, () => {
            console.log(`[Sauvegarde] Ancienne sauvegarde supprimée : ${fichier}`);
          });
        }
      });
    });
  });
}

// Exécution directe en ligne de commande : npm run backup
if (require.main === module) {
  executerSauvegarde().then((resultat) => {
    console.log(resultat);
    pool.end();
  });
}

module.exports = { executerSauvegarde };
