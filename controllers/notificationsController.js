/**
 * Contrôleur API pour la cloche de notifications (commune à tous les espaces connectés).
 */
const { listerNotifications, compterNonLues, marquerLue, marquerToutesLues } = require('../utils/notifications');

async function listerAjax(req, res) {
  const utilisateurId = req.session.utilisateur.id;
  const patientId = req.session.utilisateur.patientId || null;
  const [notifs, nonLues] = await Promise.all([
    listerNotifications(utilisateurId, 15, patientId),
    compterNonLues(utilisateurId, patientId)
  ]);
  res.json({ notifications: notifs, nonLues });
}

async function marquerLueAjax(req, res) {
  await marquerLue(req.params.id, req.session.utilisateur.id, req.session.utilisateur.patientId || null);
  res.json({ succes: true });
}

async function marquerToutesLuesAjax(req, res) {
  await marquerToutesLues(req.session.utilisateur.id, req.session.utilisateur.patientId || null);
  res.json({ succes: true });
}

module.exports = { listerAjax, marquerLueAjax, marquerToutesLuesAjax };