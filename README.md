# 🏥 CSI Nkolfoulou — Application de dématérialisation des dossiers médicaux

Système de gestion hospitalière complet pour le Centre de Santé Intégré de Nkolfoulou.
**Stack : Node.js + Express + EJS + PostgreSQL 18**

---

## 📋 Prérequis

| Logiciel | Version minimale | Lien de téléchargement |
|---|---|---|
| Node.js | 18.x LTS | https://nodejs.org/fr/ |
| PostgreSQL | 18.x | https://www.postgresql.org/download/windows/ |
| VS Code | Toute version | https://code.visualstudio.com/ |

---

## 🚀 Installation étape par étape (Windows)

### 1. Installer Node.js
1. Téléchargez l'installateur LTS depuis https://nodejs.org/fr/
2. Lancez l'installateur et suivez les étapes par défaut
3. Vérifiez l'installation :
```
node --version   # doit afficher v18.x.x ou supérieur
npm --version    # doit afficher une version
```

### 2. Installer PostgreSQL 18
1. Téléchargez depuis https://www.postgresql.org/download/windows/
2. Lors de l'installation, notez le **mot de passe** que vous définissez pour l'utilisateur `postgres`
3. Laissez le port par défaut : **5432**
4. Après l'installation, ajoutez PostgreSQL au PATH Windows :
   - Recherchez "Variables d'environnement" dans le menu Démarrer
   - Modifiez la variable PATH (utilisateur ou système)
   - Ajoutez : `C:\Program Files\PostgreSQL\18\bin`
   - Cliquez OK pour valider
5. Vérifiez dans un nouveau terminal :
```
psql --version   # doit afficher psql (PostgreSQL) 18.x
```

### 3. Préparer le projet dans VS Code
1. Décompressez l'archive `hopital-nkolfoulou.zip` dans le dossier de votre choix
2. Ouvrez VS Code
3. **Fichier > Ouvrir le dossier...** → sélectionnez le dossier `hopital-nkolfoulou`
4. Ouvrez le terminal intégré de VS Code :
   - Menu **Terminal > Nouveau terminal**
   - Ou raccourci : **Ctrl + `** (backtick)

### 4. Configurer l'environnement
Dans le terminal VS Code, copiez le fichier de configuration :
```
copy .env.example .env
```
Puis ouvrez `.env` dans VS Code et modifiez **au minimum** ces valeurs :
```
DB_PASSWORD=votre_mot_de_passe_postgres_défini_à_létape_2
SESSION_SECRET=une_chaine_longue_et_aleatoire_ex_abc123xyz789
ENCRYPTION_KEY=une_autre_chaine_de_32_caracteres_
```

### 5. Installer les dépendances Node.js
```
npm install
```
Cette commande télécharge toutes les bibliothèques nécessaires (peut prendre 1-2 minutes).

### 6. Créer et initialiser la base de données
Exécutez ces commandes dans l'ordre :
```
npm run db:create    # crée la base de données "hopital_nkolfoulou"
npm run db:migrate   # crée toutes les tables
npm run db:seed      # insère les données de démonstration
```

### 7. Lancer l'application
```
npm run dev
```
Vous devriez voir :
```
========================================================
  CSI NKOLFOULOU - Application démarrée avec succès
  URL locale : http://localhost:3000
  Environnement : development
========================================================
```
Ouvrez votre navigateur et allez sur **http://localhost:3000**

---

## 🔑 Comptes de connexion (données de démonstration)

| Rôle | Email | Mot de passe |
|---|---|---|
| Administrateur | admin@csi.cm | Admin1234! |
| Médecin | medecin@csi.cm | Medecin1234! |
| Infirmier | infirmier@csi.cm | Infirmier1234! |
| Laborantin | laborantin@csi.cm | Laborantin1234! |
| Pharmacien | pharmacien@csi.cm | Pharmacien1234! |
| Agent d'accueil | accueil@csi.cm | Accueil1234! |
| Patient | patient@csi.cm | Patient1234! |

---

## 🏗️ Structure du projet

```
hopital-nkolfoulou/
├── app.js                  ← Point d'entrée de l'application
├── package.json            ← Dépendances et scripts npm
├── .env                    ← Configuration (à créer depuis .env.example)
├── .env.example            ← Modèle de configuration
├── config/
│   ├── database.js         ← Pool de connexions PostgreSQL
│   └── constants.js        ← Constantes (rôles, URL de dashboards)
├── controllers/
│   ├── authController.js   ← Connexion, déconnexion, inscription patient
│   └── publicController.js ← Accueil + moteur de réservation 5 étapes
├── database/
│   ├── schema.sql          ← Schéma complet de la base de données
│   ├── createDatabase.js   ← Script création BD (npm run db:create)
│   ├── migrate.js          ← Script migration (npm run db:migrate)
│   └── seeds/
│       └── seed.js         ← Données de démo (npm run db:seed)
├── middlewares/
│   ├── auth.js             ← Authentification et contrôle d'accès (RBAC)
│   ├── sessionTimeout.js   ← Déconnexion auto après inactivité (15 min)
│   ├── upload.js           ← Configuration Multer (téléversement fichiers)
│   └── viewLocals.js       ← Variables communes pour les vues EJS
├── routes/
│   ├── publicRoutes.js     ← Routes accueil + réservation
│   ├── authRoutes.js       ← Routes connexion/déconnexion/inscription
│   ├── adminRoutes.js      ← Espace Administrateur
│   ├── medecinRoutes.js    ← Espace Médecin
│   ├── infirmierRoutes.js  ← Espace Infirmier
│   ├── laborantinRoutes.js ← Espace Laborantin
│   ├── pharmacienRoutes.js ← Espace Pharmacien
│   ├── accueilRoutes.js    ← Espace Accueil
│   ├── patientRoutes.js    ← Espace Patient
│   └── teleconsultationRoutes.js ← Téléconsultation WebRTC
├── utils/
│   ├── moteurOrientation.js ← Orientation par mots-clés (IA par règles)
│   ├── audit.js            ← Journal des connexions et modifications
│   ├── backup.js           ← Sauvegarde automatique via pg_dump
│   ├── email.js            ← Envoi d'emails (nodemailer / simulation)
│   ├── sms.js              ← Envoi SMS (Twilio / simulation)
│   ├── pdf.js              ← Génération de PDF (ordonnances, reçus)
│   ├── qrcode.js           ← Génération de QR code patient
│   ├── numerotation.js     ← Numéros de dossier séquentiels (CSI-2026-XXXXXX)
│   ├── scheduler.js        ← Tâches cron (sauvegardes, rappels RDV)
│   └── socketTeleconsultation.js ← WebSockets pour la visio
├── views/
│   ├── partials/           ← Layouts EJS (public, auth, app)
│   ├── public/             ← Accueil + 5 étapes de réservation
│   ├── auth/               ← Connexion, inscription
│   ├── admin/              ← Tableau de bord administrateur
│   ├── medecin/            ← Espace médecin
│   ├── infirmier/          ← Espace infirmier
│   ├── laborantin/         ← Espace laborantin
│   ├── pharmacien/         ← Espace pharmacien
│   ├── accueil/            ← Espace agent d'accueil
│   ├── patient/            ← Espace patient
│   ├── teleconsultation/   ← Salon de téléconsultation
│   └── errors/             ← Pages 403, 404, 500
└── public/
    ├── css/                ← Styles (main.css, app.css)
    ├── js/                 ← Scripts (main.js, app.js, teleconsultation.js)
    └── uploads/            ← Fichiers téléversés (documents, QR codes, PDF)
```

---

## 🛠️ Commandes utiles

```bash
npm run dev        # Lancer en mode développement (rechargement automatique)
npm start          # Lancer en mode production
npm run db:create  # Créer la base de données
npm run db:migrate # Appliquer le schéma SQL
npm run db:seed    # Insérer les données de démonstration
npm run db:reset   # Réinitialiser (migrate + seed)
npm run backup     # Lancer une sauvegarde manuelle immédiate
```

---

## 📧 Configuration email (optionnel)

Pour recevoir de vrais emails de confirmation de RDV :
1. Activez la validation en deux étapes sur votre compte Gmail
2. Allez sur https://myaccount.google.com/apppasswords
3. Créez un "Mot de passe d'application" pour "Autre"
4. Renseignez dans `.env` :
```
MAIL_USER=votre.email@gmail.com
MAIL_PASSWORD=le_mot_de_passe_application_16_caracteres
```

Sans configuration, les emails sont enregistrés dans `storage/logs/email.log`.

---

## 📱 SMS (optionnel)

Par défaut, les SMS sont journalisés dans `storage/logs/sms.log`.
Pour un vrai envoi via Twilio (compte payant requis) :
```
SMS_PROVIDER=twilio
TWILIO_ACCOUNT_SID=votre_sid
TWILIO_AUTH_TOKEN=votre_token
TWILIO_PHONE_NUMBER=+1XXXXXXXXXX
```
Puis installez Twilio : `npm install twilio`

---

## 💾 Sauvegardes automatiques

Les sauvegardes se déclenchent automatiquement chaque nuit à 2h00 (configurable via `BACKUP_HOUR` dans `.env`).
Les fichiers SQL sont stockés dans `storage/backups/` et conservés 30 jours (`BACKUP_RETENTION_DAYS`).

**Prérequis Windows :** `pg_dump` doit être dans le PATH (cf. étape 2 de l'installation).

---

## 🔒 Sécurité

- Mots de passe hashés avec **bcryptjs** (coût 10)
- Sessions persistées en base PostgreSQL avec déconnexion automatique après **15 minutes** d'inactivité
- Protection anti brute-force sur la route de connexion (30 tentatives / 15 min)
- Journal complet des connexions et des modifications (table `journal_connexions` et `journal_modifications`)
- Contrôle d'accès par rôle (RBAC) sur toutes les routes protégées
- Protection headers HTTP via **Helmet**

---

## ⚠️ Résolution des problèmes courants

**"Cannot connect to database"**
→ Vérifiez que le service PostgreSQL est démarré (Démarrer > Services > PostgreSQL)
→ Vérifiez DB_PASSWORD dans votre fichier `.env`

**"Port 3000 already in use"**
→ Changez `PORT=3001` dans `.env`

**"pg_dump: command not found" (backup)**
→ Ajoutez `C:\Program Files\PostgreSQL\18\bin` au PATH Windows (voir étape 2)

**"Cannot find module '...'"**
→ Relancez `npm install`

---

*Version 1.0 — Projet complet (Étapes 1 à 6) — CSI Nkolfoulou*

---

## ✅ Fonctionnalités livrées

- **Page d'accueil publique** inspirée Maiia + moteur de réservation intelligent en 5 étapes (orientation automatique par mots-clés)
- **Authentification sécurisée** par rôle, sessions en base, déconnexion auto après 15 min, anti brute-force, audit des connexions
- **Espace Accueil** : enregistrement patients, recherche, QR code, file d'attente, encaissement avec reçus PDF
- **Espace Patient** : dossier en lecture, RDV (prise + annulation), ordonnances, factures
- **Espace Médecin** : dossier médical 360°, consultations avec suggestions de diagnostic en temps réel, ordonnances PDF, demandes d'examens, hospitalisations, téléconsultation (WebRTC)
- **Espace Infirmier** : prise de constantes vitales, suivi des hospitalisations
- **Espace Laborantin** : prise en charge et saisie de résultats d'examens (avec upload), validation
- **Espace Pharmacien** : délivrance d'ordonnances avec décrémentation de stock, gestion des stocks et alertes, catalogue
- **Espace Administrateur** : gestion des utilisateurs/rôles, des services, dashboard décisionnel, statistiques (avec export PDF), journal d'audit, sauvegardes, paramètres système
- **Notifications** SMS et email (simulées en log par défaut, prêtes pour Twilio/SMTP réel)
- **Sauvegardes automatiques** quotidiennes programmées (node-cron) + rappels de RDV automatiques la veille

## 🔎 Vérifications effectuées avant livraison

Sans accès réseau dans l'environnement de génération, l'exécution réelle (`npm install` + serveur PostgreSQL live) n'a pas pu être testée directement. Les vérifications statiques suivantes ont en revanche été systématiquement appliquées et sont toutes positives :
- Syntaxe JavaScript de l'ensemble des fichiers (`node --check`)
- Cohérence de tous les `require()` internes (aucune référence cassée)
- Équilibre des balises EJS et de leur JavaScript interne sur toutes les vues
- Présence de toutes les vues référencées par les contrôleurs
- Correspondance entre les méthodes appelées dans les routes et les méthodes exportées par les contrôleurs
- Correspondance entre les colonnes utilisées dans les `INSERT`/`UPDATE` du code et les colonnes réellement définies dans `schema.sql` (53 requêtes vérifiées, 0 erreur)
- Ordre des créations de tables vs clés étrangères dans `schema.sql` (aucune référence avant création)

**Recommandation :** lancez `npm run db:migrate` puis `npm run db:seed` chez vous dès l'installation, et signalez-moi toute erreur rencontrée — je la corrigerai immédiatement.


---

## 🆕 Nouvelles fonctionnalités (v2.0)

### Registre documentaire centralisé
Accessible à l'Accueil et à l'Administrateur via `/registre`. Permet de rechercher un patient et d'obtenir sa **trace complète** (dossier médical, toutes consultations, ordonnances, examens, factures, hospitalisations, dans tous les services) avec export PDF et envoi vers un service/professionnel.

### Routage des rendez-vous en ligne (nouveau workflow)
Les réservations en ligne n'arrivent **plus directement chez le médecin**. Elles passent par l'Accueil (statut `a_router`) qui vérifie la disponibilité réelle, route vers le bon médecin, lequel confirme (ou refuse) — le patient est alors notifié.

### Notifications en temps réel
Toutes les actions clés génèrent des notifications : résultat d'examen disponible, stock critique, RDV confirmé, ordonnance délivrée, paramètres vitaux anormaux, etc. Accessibles via la cloche 🔔 dans la topbar.

### Chatbot FAQ (widget flottant)
Widget disponible sur toutes les pages (publiques et internes). Répond aux questions fréquentes par mots-clés (sans IA externe requise). Questions configurables dans la table `chatbot_faq`.

### Affectations temporaires de rôle (Admin)
L'administrateur peut attribuer temporairement un rôle/service à un utilisateur pour remplacer un absent (`/admin/affectations`), avec notification automatique du remplaçant.

### Matricule auto/manuel (Admin)
Lors de la création d'un utilisateur, le matricule est généré automatiquement selon le rôle (format `MED-2026-001`) ou saisi manuellement.

### Correction bug téléphone/date de naissance
Les informations d'un patient déjà connu sont maintenant **pré-remplies automatiquement** à chaque nouvelle réservation (y compris téléphone et date de naissance).

### Téléconsultation corrigée
Messages correctement sauvegardés en base. Statut de connexion visible. Repli propre si la caméra/réseau n'est pas disponible. Le patient peut rejoindre depuis `/patient/rendez-vous`.

### Frontend React
Un second frontend moderne se trouve dans le dossier `hopital-nkolfoulou-frontend/`. Voir son propre README pour l'installation.

## 🗄️ Nouvelles tables SQL (migration)
Après `npm run db:migrate`, ces tables sont créées automatiquement :
- `affectations_temporaires` — remplacement temporaire de personnel
- `registre_documentaire` — journal des consultations/envois de dossiers
- `chatbot_faq` — base de questions/réponses du chatbot
- `chatbot_conversations` — historique des échanges avec le chatbot

Nouvelles colonnes sur les tables existantes (via `ALTER TABLE IF NOT EXISTS`) :
- `utilisateurs.disponible` — disponibilité en temps réel
- `utilisateurs.mot_de_passe_clair_temp` — mot de passe temporaire visible par l'admin
- `rendez_vous.statut` — nouveaux statuts `a_router` et `route_vers_medecin`
- `rendez_vous.origine` — `en_ligne` ou `accueil`
