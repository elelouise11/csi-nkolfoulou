const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

router.get('/', publicController.afficherAccueil);

router.get('/reservation/motif', publicController.afficherEtapeMotif);
router.post('/reservation/analyser-motif', publicController.analyserMotif);
router.post('/reservation/confirmer-service', publicController.confirmerService);
router.post('/reservation/questionnaire', publicController.traiterQuestionnaire);
router.post('/reservation/creneau', publicController.traiterCreneauEtCoordonnees);
router.post('/reservation/valider', publicController.validerReservation);

module.exports = router;
