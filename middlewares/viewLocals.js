/**
 * Injecte des variables globales dans res.locals, disponibles automatiquement
 * dans toutes les vues EJS sans avoir à les repasser à chaque rendu.
 */
const { ROLE_LABELS } = require('../config/constants');

function injecterVariablesVues(req, res, next) {
  res.locals.utilisateurConnecte = req.session ? req.session.utilisateur : null;
  res.locals.roleLabels = ROLE_LABELS;
  res.locals.messagesErreur = req.flash ? req.flash('erreur') : [];
  res.locals.messagesSucces = req.flash ? req.flash('succes') : [];
  res.locals.cheminActuel = req.path;
  res.locals.appName = process.env.APP_NAME || 'CSI Nkolfoulou';
  next();
}

module.exports = { injecterVariablesVues };
