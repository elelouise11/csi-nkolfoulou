const express = require('express');
const router = express.Router();
const { autoriserRoles } = require('../middlewares/auth');
const { ROLES } = require('../config/constants');
const registreController = require('../controllers/registreController');

// Accessible uniquement à l'Accueil et à l'Administrateur (registre centralisé)
router.use(autoriserRoles(ROLES.ACCUEIL, ROLES.ADMIN));

router.get('/', registreController.accueilRegistre);
router.get('/patient/:id', registreController.traceComplete);
router.get('/patient/:id/export-pdf', registreController.exporterTracePdf);
router.post('/patient/:id/envoyer', registreController.envoyerDossier);

module.exports = router;
