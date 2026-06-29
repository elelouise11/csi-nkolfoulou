const express = require('express');
const router = express.Router();
const { estAuthentifie } = require('../middlewares/auth');
const { pool } = require('../config/database');

router.use(estAuthentifie);

router.get('/salon/:code', async (req, res) => {
  let teleconsultationId = null;
  try {
    const result = await pool.query('SELECT id FROM teleconsultations WHERE salon_code = $1', [req.params.code]);
    if (result.rowCount > 0) teleconsultationId = result.rows[0].id;
  } catch (err) {
    console.error('[Téléconsultation] Erreur récupération ID salon :', err.message);
  }
  res.render('teleconsultation/salon', {
    title: 'Téléconsultation',
    layout: 'partials/layout-app',
    salonCode: req.params.code,
    teleconsultationId
  });
});

module.exports = router;
