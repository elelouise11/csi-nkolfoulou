/**
 * Configuration Multer pour le téléversement de documents médicaux
 * (examens, radios, ordonnances scannées, photos de profil...).
 */
const multer = require('multer');
const path = require('path');
const fs = require('fs');

function creerStockage(sousDossier) {
  const dossierCible = path.join(__dirname, '..', 'public', 'uploads', sousDossier);
  fs.mkdirSync(dossierCible, { recursive: true });

  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, dossierCible),
    filename: (req, file, cb) => {
      const horodatage = Date.now();
      const extension = path.extname(file.originalname);
      const nomBase = path.basename(file.originalname, extension).replace(/[^a-zA-Z0-9_-]/g, '_');
      cb(null, `${nomBase}_${horodatage}${extension}`);
    }
  });
}

const FILTRE_TYPES_AUTORISES = [
  'image/jpeg', 'image/png', 'image/webp', 'application/pdf'
];

function filtreFichiers(req, file, cb) {
  if (FILTRE_TYPES_AUTORISES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Type de fichier non autorisé. Formats acceptés : JPG, PNG, WEBP, PDF.'));
  }
}

const maxSizeOctets = (parseInt(process.env.MAX_UPLOAD_SIZE_MB, 10) || 10) * 1024 * 1024;

function creerUploader(sousDossier) {
  return multer({
    storage: creerStockage(sousDossier),
    fileFilter: filtreFichiers,
    limits: { fileSize: maxSizeOctets }
  });
}

module.exports = {
  uploadDocuments: creerUploader('documents'),
  uploadRadios: creerUploader('radios'),
  uploadOrdonnances: creerUploader('ordonnances'),
  uploadAvatars: creerUploader('avatars'),
  uploadResultatsLabo: creerUploader('resultats_labo')
};
