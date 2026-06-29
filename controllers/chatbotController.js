/**
 * Contrôleur du chatbot FAQ accessible depuis toutes les pages (widget flottant).
 */
const { pool } = require('../config/database');
const { repondre } = require('../utils/chatbot');
const { v4: uuidv4 } = require('uuid');

async function envoyerMessage(req, res) {
  const { message, session_id } = req.body;
  if (!message || message.trim().length === 0) {
    return res.status(400).json({ erreur: 'Message vide.' });
  }

  const sessionId = session_id || uuidv4();
  const resultat = await repondre(message);

  try {
    await pool.query(
      `INSERT INTO chatbot_conversations (utilisateur_id, session_id, message_utilisateur, reponse_bot, faq_id)
       VALUES ($1,$2,$3,$4,$5)`,
      [req.session.utilisateur ? req.session.utilisateur.id : null, sessionId, message, resultat.reponse, resultat.faqId]
    );
  } catch (err) {
    console.error('[Chatbot] Erreur sauvegarde conversation :', err.message);
  }

  res.json({ reponse: resultat.reponse, sessionId, trouve: resultat.trouve });
}

module.exports = { envoyerMessage };
