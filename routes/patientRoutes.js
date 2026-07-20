const express = require('express');
const router = express.Router();
const { autoriserRoles } = require('../middlewares/auth');
const { ROLES } = require('../config/constants');
const patientController = require('../controllers/patientController');

router.use(autoriserRoles(ROLES.PATIENT));

router.get('/dashboard', patientController.dashboard);
router.get('/rendez-vous', patientController.mesRendezVous);
router.post('/rendez-vous/:id/annuler', patientController.annulerRendezVous);
router.get('/rendez-vous/:rdvId/teleconsultation/rejoindre', patientController.rejoindreTeleconsultation);
router.get('/dossier', patientController.monDossier);
router.get('/dossier/telecharger-pdf', patientController.telechargerMonDossierPdf);
router.get('/ordonnances', patientController.mesOrdonnances);
router.get('/factures', patientController.mesFactures);

module.exports = router;