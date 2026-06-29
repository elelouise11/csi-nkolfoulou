const express = require('express');
const router = express.Router();
const authApiController = require('../../controllers/api/authApiController');

router.post('/connexion', authApiController.connexion);
router.post('/inscription', authApiController.inscription);
router.post('/deconnexion', authApiController.deconnexion);
router.get('/moi', authApiController.moi);

module.exports = router;
