const express = require('express');
const router = express.Router();
const { autoriserRoles } = require('../middlewares/auth');
const { ROLES } = require('../config/constants');
const pharmacienController = require('../controllers/pharmacienController');

router.use(autoriserRoles(ROLES.PHARMACIEN));

router.get('/dashboard', pharmacienController.dashboard);

router.get('/ordonnances', pharmacienController.ordonnancesAServir);
router.get('/ordonnances/:id', pharmacienController.afficherOrdonnance);
router.post('/ordonnances/:id/delivrer', pharmacienController.delivrerOrdonnance);

router.get('/stocks', pharmacienController.listeStocks);
router.post('/stocks/:id/ajuster', pharmacienController.ajusterStock);

router.get('/medicaments', pharmacienController.listeMedicaments);
router.post('/medicaments', pharmacienController.creerMedicament);

module.exports = router;
