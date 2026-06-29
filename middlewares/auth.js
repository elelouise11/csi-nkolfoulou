/**
 * Middlewares d'authentification et de contrôle d'accès basé sur les rôles (RBAC).
 */
const { DASHBOARD_PAR_ROLE } = require('../config/constants');

/** Exige qu'un utilisateur soit connecté (toute session valide). */
function estAuthentifie(req, res, next) {
  if (req.session && req.session.utilisateur) {
    return next();
  }
  req.flash('erreur', 'Veuillez vous connecter pour accéder à cette page.');
  return res.redirect('/connexion');
}

/** Exige que l'utilisateur NE SOIT PAS connecté (pages de connexion/inscription). */
function estInvite(req, res, next) {
  if (req.session && req.session.utilisateur) {
    const dest = DASHBOARD_PAR_ROLE[req.session.utilisateur.role] || '/';
    return res.redirect(dest);
  }
  return next();
}

/**
 * Restreint l'accès à une liste de rôles autorisés.
 * Usage : router.get('/admin/x', autoriserRoles('administrateur'), handler)
 */
function autoriserRoles(...rolesAutorises) {
  return (req, res, next) => {
    if (!req.session || !req.session.utilisateur) {
      req.flash('erreur', 'Veuillez vous connecter pour accéder à cette page.');
      return res.redirect('/connexion');
    }
    if (!rolesAutorises.includes(req.session.utilisateur.role)) {
      return res.status(403).render('errors/403', {
        title: 'Accès refusé',
        layout: false
      });
    }
    return next();
  };
}

module.exports = { estAuthentifie, estInvite, autoriserRoles };
