const express = require('express');
const router = express.Router();
const { autoriserRoles } = require('../middlewares/auth');
const { ROLES } = require('../config/constants');
const medecinController = require('../controllers/medecinController');

router.use(autoriserRoles(ROLES.MEDECIN));

router.get('/dashboard', medecinController.dashboard);

router.get('/patients', medecinController.listePatients);
router.get('/patients/:id', medecinController.afficherPatient);
router.post('/patients/:id/dossier', medecinController.majDossier);
router.post('/patients/:id/allergies', medecinController.ajouterAllergie);
router.post('/patients/:id/vaccinations', medecinController.ajouterVaccination);

router.get('/patients/:id/consultations/nouvelle', medecinController.afficherNouvelleConsultation);
router.post('/patients/:id/consultations', medecinController.creerConsultation);
router.get('/api/suggestion-diagnostic', medecinController.suggestionDiagnosticAjax);

router.get('/patients/:id/ordonnances/nouvelle', medecinController.afficherNouvelleOrdonnance);
router.post('/patients/:id/ordonnances', medecinController.creerOrdonnance);

router.get('/patients/:id/examens/nouveau', medecinController.afficherNouvelExamen);
router.post('/patients/:id/examens', medecinController.creerExamen);

router.get('/consultations', (req, res) => res.redirect('/medecin/patients'));
router.get('/ordonnances', (req, res) => res.redirect('/medecin/patients'));

router.get('/rendez-vous', medecinController.mesRendezVous);
router.post('/rendez-vous/:id/confirmer', medecinController.confirmerRdvRoute);
router.post('/rendez-vous/:id/refuser', medecinController.refuserRdvRoute);
router.post('/rendez-vous/:rdvId/teleconsultation/demarrer', medecinController.demarrerTeleconsultation);

router.get('/hospitalisations', medecinController.hospitalisations);
router.get('/patients/:id/hospitalisations/nouvelle', medecinController.afficherNouvelleHospitalisation);
router.post('/patients/:id/hospitalisations', medecinController.creerHospitalisation);
router.post('/hospitalisations/:id/sortie', medecinController.sortieHospitalisation);

module.exports = router;
