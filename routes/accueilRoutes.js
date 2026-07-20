const express = require('express');
const router = express.Router();
const { autoriserRoles } = require('../middlewares/auth');
const { ROLES } = require('../config/constants');
const accueilController = require('../controllers/accueilController');

router.use(autoriserRoles(ROLES.ACCUEIL, ROLES.ADMIN));

router.get('/dashboard', accueilController.dashboard);

router.get('/patients', accueilController.listePatients);
router.get('/patients/nouveau', accueilController.afficherFormulairePatient);
router.post('/patients/nouveau', accueilController.creerPatient);
router.get('/patients/scan/:uuid', accueilController.rechercherParQrCode);
router.get('/patients/:id', accueilController.afficherPatient);

router.get('/scanner-dossier', accueilController.afficherScannerDossier);
router.post('/scanner-dossier/generer', accueilController.genererDossierDepuisScan);
router.post('/scanner-dossier/envoyer-medecin', accueilController.envoyerDossierAuMedecin);

router.get('/rendez-vous', accueilController.fileAttente);
router.get('/rendez-vous/tous', accueilController.tousLesRendezVous);
router.get('/rendez-vous/a-router', accueilController.rdvARouter);
router.get('/rendez-vous/:id/router', accueilController.afficherRoutageRdv);
router.post('/rendez-vous/:id/router', accueilController.routerRdv);
router.get('/file-attente', accueilController.fileAttente);
router.post('/rendez-vous/:id/statut', accueilController.changerStatutRdv);

router.get('/paiements', accueilController.afficherPaiements);
router.post('/paiements/encaisser', accueilController.encaisserPaiement);

module.exports = router;