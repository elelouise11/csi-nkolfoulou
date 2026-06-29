const express = require('express');
const router = express.Router();
const { autoriserRoles } = require('../middlewares/auth');
const { ROLES } = require('../config/constants');
const infirmierController = require('../controllers/infirmierController');

router.use(autoriserRoles(ROLES.INFIRMIER));

router.get('/dashboard', infirmierController.dashboard);
router.get('/patients', infirmierController.listePatientsJour);

router.get('/parametres-vitaux/:id', infirmierController.afficherParametresVitaux);
router.post('/parametres-vitaux/:id', infirmierController.enregistrerParametresVitaux);

router.get('/hospitalisations', infirmierController.hospitalisations);
router.get('/hospitalisations/:id', infirmierController.afficherHospitalisation);
router.post('/hospitalisations/:id/suivi', infirmierController.ajouterSuiviHospitalisation);

module.exports = router;
