const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { estInvite, estAuthentifie } = require('../middlewares/auth');

router.get('/connexion', estInvite, authController.afficherConnexion);
router.post('/connexion', estInvite, (req, res, next) => {
  const limiteur = req.app.get('limiteurConnexion');
  return limiteur ? limiteur(req, res, next) : next();
}, authController.traiterConnexion);

router.get('/inscription', estInvite, authController.afficherInscription);
router.post('/inscription', estInvite, authController.traiterInscription);

router.post('/deconnexion', estAuthentifie, authController.deconnexion);
router.get('/deconnexion', estAuthentifie, authController.deconnexion);

module.exports = router;
