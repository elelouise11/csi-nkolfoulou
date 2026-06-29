/**
 * Service d'envoi d'emails (confirmations de RDV, notifications de résultats, etc.)
 * Utilise nodemailer en mode SMTP. Si les identifiants ne sont pas configurés,
 * bascule en mode simulation (log uniquement) pour ne jamais bloquer l'application.
 */
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

const LOG_PATH = path.join(__dirname, '..', 'storage', 'logs', 'email.log');

function ecrireLog(ligne) {
  fs.mkdirSync(path.dirname(LOG_PATH), { recursive: true });
  fs.appendFileSync(LOG_PATH, ligne + '\n', 'utf8');
}

function creerTransporteur() {
  if (!process.env.MAIL_USER || !process.env.MAIL_PASSWORD) {
    return null;
  }
  return nodemailer.createTransport({
    host: process.env.MAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.MAIL_PORT, 10) || 587,
    secure: false,
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASSWORD
    }
  });
}

async function envoyerEmail(destinataire, sujet, htmlContenu) {
  const transporteur = creerTransporteur();

  if (!transporteur) {
    const ligne = `[SIMULATION EMAIL] ${new Date().toISOString()} -> ${destinataire} | Sujet: ${sujet}`;
    ecrireLog(ligne);
    console.log(ligne);
    return { envoye: true, provider: 'simulate' };
  }

  try {
    await transporteur.sendMail({
      from: process.env.MAIL_FROM || process.env.MAIL_USER,
      to: destinataire,
      subject: sujet,
      html: htmlContenu
    });
    return { envoye: true, provider: 'smtp' };
  } catch (err) {
    console.error('[Email] Erreur envoi :', err.message);
    ecrireLog(`[ECHEC SMTP] ${new Date().toISOString()} -> ${destinataire} : ${err.message}`);
    return { envoye: false, erreur: err.message };
  }
}

module.exports = { envoyerEmail };
