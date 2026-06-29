const express = require('express');
const router = express.Router();
const chatbotController = require('../controllers/chatbotController');

// Accessible sans connexion (utile pour aider un visiteur sur la page publique)
router.post('/message', chatbotController.envoyerMessage);

module.exports = router;
