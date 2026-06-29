const express = require('express');
const router = express.Router();
const { estAuthentifie } = require('../middlewares/auth');
const notificationsController = require('../controllers/notificationsController');

router.use(estAuthentifie);

router.get('/', notificationsController.listerAjax);
router.post('/:id/lue', notificationsController.marquerLueAjax);
router.post('/toutes-lues', notificationsController.marquerToutesLuesAjax);

module.exports = router;
