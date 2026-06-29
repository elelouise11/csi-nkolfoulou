const express = require('express');
const router = express.Router();
const { autoriserRoles } = require('../middlewares/auth');
const { ROLES } = require('../config/constants');
const adminController = require('../controllers/adminController');

router.use(autoriserRoles(ROLES.ADMIN));

router.get('/dashboard', adminController.dashboard);

router.get('/utilisateurs', adminController.listeUtilisateurs);
router.get('/utilisateurs/nouveau', adminController.afficherFormulaireUtilisateur);
router.post('/utilisateurs/nouveau', adminController.creerUtilisateur);
router.get('/utilisateurs/:id', adminController.afficherUtilisateur);
router.post('/utilisateurs/:id', adminController.modifierUtilisateur);
router.post('/utilisateurs/:id/reinitialiser-mdp', adminController.reinitialiserMotDePasse);
router.post('/utilisateurs/:id/mot-de-passe-manuel', adminController.modifierMotDePasseManuel);
router.post('/utilisateurs/:id/infos-sensibles', adminController.modifierInfosSensibles);
router.post('/utilisateurs/:id/toggle-disponibilite', adminController.toggleDisponibilite);

router.get('/patients', adminController.listePatients);

router.get('/services', adminController.listeServices);
router.post('/services', adminController.creerService);
router.post('/services/:id/toggle', adminController.toggleService);
router.get('/services-documentation', adminController.vueServicesDocumentation);

router.get('/affectations', adminController.listeAffectations);
router.post('/affectations', adminController.creerAffectation);
router.post('/affectations/:id/annuler', adminController.annulerAffectation);

router.get('/statistiques', adminController.statistiques);
router.get('/statistiques/export-pdf', adminController.exporterStatistiquesPdf);

router.get('/audit', adminController.journalAudit);

router.get('/sauvegardes', adminController.sauvegardes);
router.post('/sauvegardes/lancer', adminController.lancerSauvegardeManuelle);

router.get('/parametres', adminController.parametres);
router.post('/parametres/:cle', adminController.majParametre);

module.exports = router;
