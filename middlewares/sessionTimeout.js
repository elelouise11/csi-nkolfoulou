/**
 * Déconnecte automatiquement l'utilisateur après une période d'inactivité
 * configurable (SESSION_TIMEOUT_MINUTES dans .env, 15 minutes par défaut),
 * conformément à l'exigence de sécurité du cahier des charges.
 */
function gererInactivite(req, res, next) {
  if (req.session && req.session.utilisateur) {
    const maintenant = Date.now();
    const dernierAcces = req.session.derniereActivite || maintenant;
    const timeoutMs = (parseInt(process.env.SESSION_TIMEOUT_MINUTES, 10) || 15) * 60 * 1000;

    if (maintenant - dernierAcces > timeoutMs) {
      const utilisateurNom = req.session.utilisateur.email;
      req.session.destroy(() => {
        console.log(`[Session] Déconnexion automatique pour inactivité : ${utilisateurNom}`);
        res.redirect('/connexion?expire=1');
      });
      return;
    }
    req.session.derniereActivite = maintenant;
  }
  next();
}

module.exports = { gererInactivite };
