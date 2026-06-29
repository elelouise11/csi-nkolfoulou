const express = require('express');
const router = express.Router();
const publicApiController = require('../../controllers/api/publicApiController');

router.get('/services', publicApiController.listerServices);
router.post('/reservation/analyser-motif', publicApiController.analyserMotif);
router.post('/reservation/confirmer-service', publicApiController.confirmerService);
router.post('/reservation/questionnaire', publicApiController.traiterQuestionnaire);
router.post('/reservation/creneau', publicApiController.traiterCreneau);
router.post('/reservation/valider', publicApiController.validerReservation);

module.exports = router;
