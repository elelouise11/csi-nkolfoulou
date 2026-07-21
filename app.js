/**
 * ============================================================================
 * CSI NKOLFOULOU - Application de dématérialisation des dossiers médicaux
 * ============================================================================
 * Point d'entrée principal de l'application Express.
 * ============================================================================
 */
require('dotenv').config();

const express = require('express');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const expressLayouts = require('express-ejs-layouts');
const flash = require('connect-flash');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const methodOverride = require('method-override');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');
const rateLimit = require('express-rate-limit');

const { pool, testConnection } = require('./config/database');
const { gererInactivite } = require('./middlewares/sessionTimeout');
const { injecterVariablesVues } = require('./middlewares/viewLocals');
const enregistrerSocketTeleconsultation = require('./utils/socketTeleconsultation');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// ----------------------------------------------------------------------------
// Confiance envers le proxy inverse (Render, Heroku, Railway, etc.)
// ----------------------------------------------------------------------------
// OBLIGATOIRE en production derrière un proxy : sans cette ligne, Express ignore
// les en-têtes X-Forwarded-Proto / X-Forwarded-For envoyés par Render, donc :
//   - il croit que la requête arrive en HTTP (alors qu'elle est en HTTPS pour
//     l'utilisateur final) => le cookie de session "secure: true" n'est jamais
//     correctement transmis => l'utilisateur semble déconnecté juste après
//     s'être connecté (redirection immédiate vers /connexion) ;
//   - express-rate-limit lève une ValidationError (ERR_ERL_UNEXPECTED_X_FORWARDED_FOR)
//     et ne peut pas identifier correctement l'IP réelle du client.
// "1" = on fait confiance au premier proxy directement devant l'app (celui de Render).
app.set('trust proxy', 1);

// ----------------------------------------------------------------------------
// Sécurité HTTP de base
// ----------------------------------------------------------------------------
app.use(helmet({
  contentSecurityPolicy: false // désactivé pour permettre les scripts inline simples des vues EJS
}));
app.use(compression());

// ----------------------------------------------------------------------------
// CORS : autorise le frontend React (dossier /frontend, servi en dev sur un
// port différent, ex: http://localhost:5173) à appeler l'API JSON du backend.
// "credentials: true" est nécessaire pour que le cookie de session circule.
// ----------------------------------------------------------------------------
app.use(cors({
  origin: [process.env.FRONTEND_URL || 'http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));

// ----------------------------------------------------------------------------
// Limitation du débit sur les routes sensibles (anti brute-force connexion)
// ----------------------------------------------------------------------------
const limiteurConnexion = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Trop de tentatives de connexion. Veuillez réessayer dans quelques minutes.',
  standardHeaders: true,
  legacyHeaders: false
});

// ----------------------------------------------------------------------------
// Logs HTTP
// ----------------------------------------------------------------------------
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ----------------------------------------------------------------------------
// Moteur de vues EJS + layout
// ----------------------------------------------------------------------------
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'partials/layout');

// ----------------------------------------------------------------------------
// Fichiers statiques
// ----------------------------------------------------------------------------
app.use(express.static(path.join(__dirname, 'public')));

// ----------------------------------------------------------------------------
// Parsers
// ----------------------------------------------------------------------------
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(methodOverride('_method'));

// ----------------------------------------------------------------------------
// Session persistée en base PostgreSQL (table "session" créée par schema.sql)
// ----------------------------------------------------------------------------
app.use(session({
  store: new pgSession({ pool, tableName: 'session', createTableIfMissing: true }),
  secret: process.env.SESSION_SECRET || 'changez_ce_secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: (parseInt(process.env.SESSION_TIMEOUT_MINUTES, 10) || 15) * 60 * 1000 * 4 // marge cookie vs. timeout applicatif
  }
}));

app.use(flash());
app.use(gererInactivite);
app.use(injecterVariablesVues);

// ----------------------------------------------------------------------------
// Rendre le rate limiter disponible pour les routes d'authentification
// ----------------------------------------------------------------------------
app.set('limiteurConnexion', limiteurConnexion);
app.set('io', io);

// ----------------------------------------------------------------------------
// Routes
// ----------------------------------------------------------------------------
app.use('/', require('./routes/publicRoutes'));
app.use('/', require('./routes/authRoutes'));
app.use('/admin', require('./routes/adminRoutes'));
app.use('/medecin', require('./routes/medecinRoutes'));
app.use('/infirmier', require('./routes/infirmierRoutes'));
app.use('/laborantin', require('./routes/laborantinRoutes'));
app.use('/pharmacien', require('./routes/pharmacienRoutes'));
app.use('/accueil', require('./routes/accueilRoutes'));
app.use('/patient', require('./routes/patientRoutes'));
app.use('/teleconsultation', require('./routes/teleconsultationRoutes'));
app.use('/registre', require('./routes/registreRoutes'));
app.use('/api/notifications', require('./routes/notificationsRoutes'));
app.use('/api/chatbot', require('./routes/chatbotRoutes'));
app.use('/api/public', require('./routes/api/publicApiRoutes'));
app.use('/api/auth', require('./routes/api/authApiRoutes'));

// ----------------------------------------------------------------------------
// Gestion des erreurs 404
// ----------------------------------------------------------------------------
app.use((req, res) => {
  res.status(404).render('errors/404', { title: 'Page non trouvée', layout: false });
});

// ----------------------------------------------------------------------------
// Gestion centralisée des erreurs serveur
// ----------------------------------------------------------------------------
app.use((err, req, res, next) => {
  console.error('[Erreur serveur]', err);
  res.status(err.status || 500).render('errors/500', {
    title: 'Erreur serveur',
    layout: false,
    message: process.env.NODE_ENV === 'development' ? err.message : 'Une erreur inattendue est survenue.'
  });
});

// ----------------------------------------------------------------------------
// WebSockets pour la téléconsultation (chat + signalisation WebRTC)
// ----------------------------------------------------------------------------
enregistrerSocketTeleconsultation(io);

// ----------------------------------------------------------------------------
// Tâches planifiées (sauvegardes automatiques, rappels de RDV)
// ----------------------------------------------------------------------------
require('./utils/scheduler');

// ----------------------------------------------------------------------------
// Démarrage du serveur
// ----------------------------------------------------------------------------
async function demarrer() {
  const connecte = await testConnection();
  if (!connecte) {
    console.error('\n*** Le serveur démarre malgré tout, mais l\'application ne fonctionnera pas tant que la base de données n\'est pas accessible. ***\n');
  }
  server.listen(PORT, () => {
    console.log(`\n========================================================`);
    console.log(`  CSI NKOLFOULOU - Application démarrée avec succès`);
    console.log(`  URL locale : http://localhost:${PORT}`);
    console.log(`  Environnement : ${process.env.NODE_ENV || 'development'}`);
    console.log(`========================================================\n`);
  });
}

demarrer();

module.exports = app;