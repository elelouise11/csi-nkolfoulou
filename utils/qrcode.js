/**
 * Génère un QR Code pour un patient, encodant son UUID et son numéro de dossier.
 * Le QR Code, scanné à l'accueil, permet de retrouver instantanément le dossier
 * via la route GET /accueil/patients/scan/:uuid
 */
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

const DOSSIER_QR = path.join(__dirname, '..', 'public', 'uploads', 'qrcodes');

async function genererQRCodePatient(patientUuid, numeroDossier) {
  fs.mkdirSync(DOSSIER_QR, { recursive: true });
  const nomFichier = `qr_${patientUuid}.png`;
  const cheminComplet = path.join(DOSSIER_QR, nomFichier);

  const contenu = JSON.stringify({
    type: 'patient_csi_nkolfoulou',
    uuid: patientUuid,
    dossier: numeroDossier
  });

  await QRCode.toFile(cheminComplet, contenu, {
    width: 400,
    margin: 2,
    color: { dark: '#0B3D5C', light: '#FFFFFF' }
  });

  // Chemin relatif utilisable depuis les vues EJS (servi via express.static('public'))
  return `/uploads/qrcodes/${nomFichier}`;
}

module.exports = { genererQRCodePatient };
