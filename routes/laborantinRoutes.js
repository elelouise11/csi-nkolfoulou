const express = require('express');
const router = express.Router();
const { autoriserRoles } = require('../middlewares/auth');
const { ROLES } = require('../config/constants');
const { uploadResultatsLabo } = require('../middlewares/upload');
const laborantinController = require('../controllers/laborantinController');

router.use(autoriserRoles(ROLES.LABORANTIN));

router.get('/dashboard', laborantinController.dashboard);

router.get('/examens', laborantinController.examensEnAttente);
router.post('/examens/:id/prendre-en-charge', laborantinController.prendreEnCharge);

router.get('/resultats', laborantinController.resultatsAValider);
router.get('/examens/:id/resultat', laborantinController.afficherSaisieResultat);
router.post('/examens/:id/resultat', uploadResultatsLabo.single('fichier_resultat'), laborantinController.enregistrerResultat);
router.post('/examens/:id/valider', laborantinController.validerResultat);

module.exports = router;
