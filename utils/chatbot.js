/**
 * MOTEUR DU CHATBOT FAQ (par mots-clés, sans IA générative externe)
 * ----------------------------------------------------------------------
 * Cherche dans la table chatbot_faq la question dont les mots-clés
 * correspondent le mieux au message de l'utilisateur, et renvoie la
 * réponse associée. Fonctionne sans connexion internet ni clé API.
 *
 * Si aucune correspondance suffisante n'est trouvée, une réponse de repli
 * invite l'utilisateur à contacter l'accueil ou à reformuler.
 * ----------------------------------------------------------------------
 */
const { pool } = require('../config/database');

function normaliser(texte) {
  return (texte || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const REPONSE_REPLI =
  "Je n'ai pas bien compris votre question. Vous pouvez reformuler, ou contacter directement l'accueil du CSI Nkolfoulou pour une assistance personnalisée.";

/**
 * Trouve la meilleure réponse FAQ pour un message donné.
 * @returns {{ reponse: string, faqId: number|null, trouve: boolean }}
 */
async function repondre(message) {
  const texteNormalise = normaliser(message);

  try {
    const faqRes = await pool.query('SELECT * FROM chatbot_faq WHERE actif = TRUE');

    let meilleurScore = 0;
    let meilleureFaq = null;

    for (const faq of faqRes.rows) {
      let score = 0;
      for (const motCle of faq.mots_cles) {
        if (texteNormalise.includes(normaliser(motCle))) {
          score += 1;
        }
      }
      if (score > meilleurScore) {
        meilleurScore = score;
        meilleureFaq = faq;
      }
    }

    if (meilleureFaq && meilleurScore > 0) {
      return { reponse: meilleureFaq.reponse, faqId: meilleureFaq.id, trouve: true };
    }
    return { reponse: REPONSE_REPLI, faqId: null, trouve: false };
  } catch (err) {
    console.error('[Chatbot] Erreur recherche FAQ :', err.message);
    return { reponse: REPONSE_REPLI, faqId: null, trouve: false };
  }
}

module.exports = { repondre, normaliser };
