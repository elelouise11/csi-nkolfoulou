/**
 * Service d'envoi de SMS.
 * -----------------------------------------------------------------------
 * Par défaut (SMS_PROVIDER=simulate), aucun SMS réel n'est envoyé : le
 * message est simplement écrit dans storage/logs/sms.log et enregistré
 * en base dans la table notifications. Cela permet de démontrer/tester
 * toute la logique applicative sans dépendre d'un compte payant.
 *
 * Pour un envoi réel, créez un compte chez un fournisseur (Twilio, Orange
 * SMS API, Nexmo...), renseignez les clés dans .env, passez SMS_PROVIDER
 * à "twilio" et complétez la branche correspondante ci-dessous.
 * -----------------------------------------------------------------------
 */
const fs = require('fs');
const path = require('path');

const LOG_PATH = path.join(__dirname, '..', 'storage', 'logs', 'sms.log');

function ecrireLog(ligne) {
  fs.mkdirSync(path.dirname(LOG_PATH), { recursive: true });
  fs.appendFileSync(LOG_PATH, ligne + '\n', 'utf8');
}

async function envoyerSMS(numero, message) {
  const provider = process.env.SMS_PROVIDER || 'simulate';

  if (provider === 'twilio') {
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
      console.warn('[SMS] SMS_PROVIDER=twilio mais les clés TWILIO ne sont pas renseignées dans .env. Bascule en simulation.');
    } else {
      try {
        // npm install twilio (non inclus par défaut pour ne pas imposer la dépendance)
        // eslint-disable-next-line global-require
        const twilio = require('twilio');
        const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
        await client.messages.create({
          body: message,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: numero
        });
        return { envoye: true, provider: 'twilio' };
      } catch (err) {
        console.error('[SMS] Erreur envoi Twilio :', err.message);
        ecrireLog(`[ECHEC TWILIO] ${new Date().toISOString()} -> ${numero} : ${message} (${err.message})`);
        return { envoye: false, provider: 'twilio', erreur: err.message };
      }
    }
  }

  // Mode simulation (par défaut)
  const ligne = `[SIMULATION SMS] ${new Date().toISOString()} -> ${numero} : ${message}`;
  ecrireLog(ligne);
  console.log(ligne);
  return { envoye: true, provider: 'simulate' };
}

module.exports = { envoyerSMS };
