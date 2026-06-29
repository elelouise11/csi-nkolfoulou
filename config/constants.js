/**
 * Constantes globales utilisées dans toute l'application.
 */
module.exports = {
  ROLES: {
    ADMIN: 'administrateur',
    MEDECIN: 'medecin',
    INFIRMIER: 'infirmier',
    LABORANTIN: 'laborantin',
    PHARMACIEN: 'pharmacien',
    ACCUEIL: 'accueil',
    PATIENT: 'patient'
  },

  ROLE_LABELS: {
    administrateur: 'Administrateur',
    medecin: 'Médecin',
    infirmier: 'Infirmier(ère)',
    laborantin: 'Laborantin',
    pharmacien: 'Pharmacien',
    accueil: 'Agent d\'accueil',
    patient: 'Patient'
  },

  // URL du tableau de bord par défaut selon le rôle
  DASHBOARD_PAR_ROLE: {
    administrateur: '/admin/dashboard',
    medecin: '/medecin/dashboard',
    infirmier: '/infirmier/dashboard',
    laborantin: '/laborantin/dashboard',
    pharmacien: '/pharmacien/dashboard',
    accueil: '/accueil/dashboard',
    patient: '/patient/dashboard'
  },

  // Rôles que l'on peut créer depuis l'espace Admin (le patient s'inscrit lui-même)
  ROLES_CREABLES_PAR_ADMIN: [
    'administrateur', 'medecin', 'infirmier', 'laborantin', 'pharmacien', 'accueil'
  ],

  SEUIL_STOCK_CRITIQUE_DEFAUT: 10,

  DEVISE: 'FCFA'
};
