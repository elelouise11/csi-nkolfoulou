-- ==========================================================================
-- CSI NKOLFOULOU - SCHEMA DE BASE DE DONNEES (PostgreSQL 18)
-- ==========================================================================
-- Application de dématérialisation des dossiers médicaux
-- Centre de Santé Intégré
-- ==========================================================================
-- Ce script crée toutes les tables, contraintes, index et fonctions
-- nécessaires au fonctionnement complet de l'application.
-- Il est idempotent : il peut être exécuté plusieurs fois sans erreur
-- (utilisation de IF NOT EXISTS / DROP ... CASCADE en tête de script).
-- ==========================================================================

-- Extensions nécessaires (génération d'UUID, recherche non accentuée)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "unaccent";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ==========================================================================
-- TYPES ENUMERES
-- ==========================================================================

DO $$ BEGIN
  CREATE TYPE role_utilisateur AS ENUM (
    'administrateur', 'medecin', 'infirmier', 'laborantin',
    'pharmacien', 'accueil', 'patient'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE statut_compte AS ENUM ('actif', 'inactif', 'suspendu');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE sexe_type AS ENUM ('M', 'F');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE statut_rdv AS ENUM (
    'en_attente', 'confirme', 'en_cours', 'termine', 'annule', 'absent'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE type_rdv AS ENUM ('presentiel', 'teleconsultation');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE statut_hospitalisation AS ENUM ('en_cours', 'sortie', 'transfere');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE statut_lit AS ENUM ('disponible', 'occupe', 'maintenance');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE statut_examen AS ENUM ('demande', 'en_cours', 'resultat_saisi', 'valide', 'annule');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE statut_paiement AS ENUM ('en_attente', 'paye', 'partiel', 'annule', 'rembourse');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE mode_paiement AS ENUM ('especes', 'mobile_money', 'carte', 'assurance', 'virement');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE type_mouvement_stock AS ENUM ('entree', 'sortie', 'ajustement', 'perte');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE statut_ordonnance AS ENUM ('creee', 'validee', 'delivree_partielle', 'delivree', 'annulee');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE canal_notification AS ENUM ('sms', 'email', 'systeme');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE statut_teleconsultation AS ENUM ('programmee', 'en_cours', 'terminee', 'annulee');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ==========================================================================
-- FONCTION UTILITAIRE : mise à jour automatique de "updated_at"
-- ==========================================================================
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==========================================================================
-- 1. SERVICES / DEPARTEMENTS DE L'HOPITAL
-- ==========================================================================
CREATE TABLE IF NOT EXISTS services (
  id SERIAL PRIMARY KEY,
  code VARCHAR(30) UNIQUE NOT NULL,
  nom VARCHAR(100) NOT NULL,
  description TEXT,
  mots_cles TEXT[],                -- mots-clés pour l'orientation automatique
  actif BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================================================
-- 2. UTILISATEURS (tous les rôles, y compris patients ayant un compte)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS utilisateurs (
  id SERIAL PRIMARY KEY,
  uuid UUID DEFAULT gen_random_uuid() UNIQUE,
  role role_utilisateur NOT NULL,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  telephone VARCHAR(30),
  mot_de_passe_hash VARCHAR(255) NOT NULL,
  sexe sexe_type,
  date_naissance DATE,
  adresse TEXT,
  photo_path VARCHAR(255),
  service_id INTEGER REFERENCES services(id) ON DELETE SET NULL, -- pour médecin/infirmier/laborantin/pharmacien
  specialite VARCHAR(150),         -- spécialité du médecin
  matricule VARCHAR(50) UNIQUE,    -- identifiant professionnel interne
  statut statut_compte DEFAULT 'actif',
  cree_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  doit_changer_mdp BOOLEAN DEFAULT FALSE,
  derniere_connexion TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_utilisateurs_role ON utilisateurs(role);
CREATE INDEX IF NOT EXISTS idx_utilisateurs_email ON utilisateurs(email);
DROP TRIGGER IF EXISTS set_updated_at_utilisateurs ON utilisateurs;
CREATE TRIGGER set_updated_at_utilisateurs BEFORE UPDATE ON utilisateurs
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

-- ==========================================================================
-- 3. PATIENTS (fiche administrative complète)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS patients (
  id SERIAL PRIMARY KEY,
  uuid UUID DEFAULT gen_random_uuid() UNIQUE,
  numero_dossier VARCHAR(30) UNIQUE NOT NULL,  -- ex: CSI-2026-000123
  utilisateur_id INTEGER UNIQUE REFERENCES utilisateurs(id) ON DELETE SET NULL, -- compte patient lié (si inscrit en ligne)
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NOT NULL,
  sexe sexe_type NOT NULL,
  date_naissance DATE NOT NULL,
  lieu_naissance VARCHAR(150),
  telephone VARCHAR(30) NOT NULL,
  telephone_secondaire VARCHAR(30),
  email VARCHAR(150),
  adresse TEXT,
  ville VARCHAR(100),
  profession VARCHAR(100),
  situation_matrimoniale VARCHAR(50),
  groupe_sanguin VARCHAR(5),
  personne_a_contacter VARCHAR(150),
  telephone_contact_urgence VARCHAR(30),
  type_piece_identite VARCHAR(50),
  numero_piece_identite VARCHAR(50),
  assurance VARCHAR(100),
  numero_assurance VARCHAR(100),
  qr_code_path VARCHAR(255),       -- chemin de l'image QR code générée
  photo_path VARCHAR(255),
  enregistre_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  actif BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_patients_numero_dossier ON patients(numero_dossier);
CREATE INDEX IF NOT EXISTS idx_patients_nom_prenom ON patients(nom, prenom);
CREATE INDEX IF NOT EXISTS idx_patients_telephone ON patients(telephone);
CREATE INDEX IF NOT EXISTS idx_patients_nom_trgm ON patients USING gin (nom gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_patients_prenom_trgm ON patients USING gin (prenom gin_trgm_ops);
DROP TRIGGER IF EXISTS set_updated_at_patients ON patients;
CREATE TRIGGER set_updated_at_patients BEFORE UPDATE ON patients
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

-- Séquence pour génération du numéro de dossier (par année)
CREATE TABLE IF NOT EXISTS sequence_dossiers (
  annee INTEGER PRIMARY KEY,
  dernier_numero INTEGER NOT NULL DEFAULT 0
);

-- ==========================================================================
-- 4. DOSSIER MEDICAL ELECTRONIQUE (1-1 avec patient)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS dossiers_medicaux (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER UNIQUE NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  antecedents_medicaux TEXT,
  antecedents_chirurgicaux TEXT,
  antecedents_familiaux TEXT,
  maladies_chroniques TEXT,
  observations_generales TEXT,
  cree_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
DROP TRIGGER IF EXISTS set_updated_at_dossiers ON dossiers_medicaux;
CREATE TRIGGER set_updated_at_dossiers BEFORE UPDATE ON dossiers_medicaux
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TABLE IF NOT EXISTS allergies (
  id SERIAL PRIMARY KEY,
  dossier_id INTEGER NOT NULL REFERENCES dossiers_medicaux(id) ON DELETE CASCADE,
  libelle VARCHAR(150) NOT NULL,
  gravite VARCHAR(20) DEFAULT 'moderee', -- legere, moderee, severe
  observations TEXT,
  saisi_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_allergies_dossier ON allergies(dossier_id);

CREATE TABLE IF NOT EXISTS vaccinations (
  id SERIAL PRIMARY KEY,
  dossier_id INTEGER NOT NULL REFERENCES dossiers_medicaux(id) ON DELETE CASCADE,
  vaccin VARCHAR(150) NOT NULL,
  date_administration DATE NOT NULL,
  dose VARCHAR(50),
  prochaine_dose_prevue DATE,
  saisi_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_vaccinations_dossier ON vaccinations(dossier_id);

CREATE TABLE IF NOT EXISTS maladies_chroniques_patient (
  id SERIAL PRIMARY KEY,
  dossier_id INTEGER NOT NULL REFERENCES dossiers_medicaux(id) ON DELETE CASCADE,
  libelle VARCHAR(150) NOT NULL,
  date_diagnostic DATE,
  traitement_en_cours TEXT,
  saisi_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_maladies_chroniques_dossier ON maladies_chroniques_patient(dossier_id);

-- Documents médicaux archivés (examens, radios, ordonnances scannées, etc.)
CREATE TABLE IF NOT EXISTS documents_medicaux (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  categorie VARCHAR(50) NOT NULL,  -- examen, radio, ordonnance, autre
  titre VARCHAR(200) NOT NULL,
  chemin_fichier VARCHAR(255) NOT NULL,
  type_mime VARCHAR(100),
  taille_octets BIGINT,
  televerse_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  consultation_id INTEGER, -- référencé plus bas, FK ajoutée après création de la table consultations
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_documents_patient ON documents_medicaux(patient_id);

-- ==========================================================================
-- 5. PARAMETRES VITAUX (infirmier)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS parametres_vitaux (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  releve_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  temperature NUMERIC(4,1),
  tension_systolique INTEGER,
  tension_diastolique INTEGER,
  pouls INTEGER,
  frequence_respiratoire INTEGER,
  saturation_oxygene INTEGER,
  poids NUMERIC(5,2),
  taille NUMERIC(5,2),
  glycemie NUMERIC(5,2),
  observations TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_param_vitaux_patient ON parametres_vitaux(patient_id);

-- ==========================================================================
-- 6. RENDEZ-VOUS (avec questionnaire intelligent d'orientation)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS rendez_vous (
  id SERIAL PRIMARY KEY,
  uuid UUID DEFAULT gen_random_uuid() UNIQUE,
  patient_id INTEGER REFERENCES patients(id) ON DELETE CASCADE,
  -- informations brutes saisies avant la création du dossier patient (réservation en ligne anonyme)
  nom_provisoire VARCHAR(100),
  prenom_provisoire VARCHAR(100),
  telephone_provisoire VARCHAR(30),
  email_provisoire VARCHAR(150),
  date_naissance_provisoire DATE,
  medecin_id INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
  type_rdv type_rdv DEFAULT 'presentiel',
  date_heure TIMESTAMPTZ NOT NULL,
  duree_minutes INTEGER DEFAULT 20,
  motif TEXT NOT NULL,                 -- motif libre saisi par le patient
  reponses_questionnaire JSONB,        -- réponses du questionnaire ciblé (clé/valeur)
  service_suggere_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
  score_orientation JSONB,             -- détail du score de chaque service (debug/traçabilité IA règles)
  statut statut_rdv DEFAULT 'en_attente',
  numero_file INTEGER,                 -- numéro dans la file d'attente du jour
  cree_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL, -- NULL = réservation en ligne par le patient lui-même
  notes_internes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_rdv_date ON rendez_vous(date_heure);
CREATE INDEX IF NOT EXISTS idx_rdv_medecin ON rendez_vous(medecin_id);
CREATE INDEX IF NOT EXISTS idx_rdv_patient ON rendez_vous(patient_id);
CREATE INDEX IF NOT EXISTS idx_rdv_statut ON rendez_vous(statut);
DROP TRIGGER IF EXISTS set_updated_at_rdv ON rendez_vous;
CREATE TRIGGER set_updated_at_rdv BEFORE UPDATE ON rendez_vous
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

-- ==========================================================================
-- 7. CONSULTATIONS
-- ==========================================================================
CREATE TABLE IF NOT EXISTS consultations (
  id SERIAL PRIMARY KEY,
  uuid UUID DEFAULT gen_random_uuid() UNIQUE,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  medecin_id INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE SET NULL,
  rendez_vous_id INTEGER REFERENCES rendez_vous(id) ON DELETE SET NULL,
  service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
  date_consultation TIMESTAMPTZ DEFAULT NOW(),
  motif TEXT,
  diagnostic TEXT,
  suggestions_ia JSONB,           -- pistes diagnostiques suggérées par le moteur de règles
  traitement_prescrit TEXT,
  observations TEXT,
  rendez_vous_suivi_date DATE,
  est_teleconsultation BOOLEAN DEFAULT FALSE,
  duree_minutes INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_consultations_patient ON consultations(patient_id);
CREATE INDEX IF NOT EXISTS idx_consultations_medecin ON consultations(medecin_id);
CREATE INDEX IF NOT EXISTS idx_consultations_date ON consultations(date_consultation);
DROP TRIGGER IF EXISTS set_updated_at_consultations ON consultations;
CREATE TRIGGER set_updated_at_consultations BEFORE UPDATE ON consultations
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

ALTER TABLE documents_medicaux
  ADD CONSTRAINT fk_documents_consultation
  FOREIGN KEY (consultation_id) REFERENCES consultations(id) ON DELETE SET NULL;

-- ==========================================================================
-- 8. TELECONSULTATION (salons de discussion / visio sécurisés)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS teleconsultations (
  id SERIAL PRIMARY KEY,
  uuid UUID DEFAULT gen_random_uuid() UNIQUE,
  rendez_vous_id INTEGER REFERENCES rendez_vous(id) ON DELETE SET NULL,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  medecin_id INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE SET NULL,
  salon_code VARCHAR(50) UNIQUE NOT NULL, -- identifiant unique de la salle WebRTC
  statut statut_teleconsultation DEFAULT 'programmee',
  date_debut TIMESTAMPTZ,
  date_fin TIMESTAMPTZ,
  consultation_id INTEGER REFERENCES consultations(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_telecons_salon ON teleconsultations(salon_code);

CREATE TABLE IF NOT EXISTS teleconsultation_messages (
  id SERIAL PRIMARY KEY,
  teleconsultation_id INTEGER NOT NULL REFERENCES teleconsultations(id) ON DELETE CASCADE,
  expediteur_id INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE SET NULL,
  expediteur_type VARCHAR(20), -- medecin / patient
  contenu TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_telecons_messages ON teleconsultation_messages(teleconsultation_id);

-- ==========================================================================
-- 9. PRESCRIPTIONS / ORDONNANCES
-- ==========================================================================
CREATE TABLE IF NOT EXISTS ordonnances (
  id SERIAL PRIMARY KEY,
  uuid UUID DEFAULT gen_random_uuid() UNIQUE,
  numero_ordonnance VARCHAR(30) UNIQUE NOT NULL,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  medecin_id INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE SET NULL,
  consultation_id INTEGER REFERENCES consultations(id) ON DELETE SET NULL,
  date_emission TIMESTAMPTZ DEFAULT NOW(),
  statut statut_ordonnance DEFAULT 'creee',
  validee_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  date_validation TIMESTAMPTZ,
  observations TEXT,
  pdf_path VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ordonnances_patient ON ordonnances(patient_id);
CREATE INDEX IF NOT EXISTS idx_ordonnances_medecin ON ordonnances(medecin_id);
DROP TRIGGER IF EXISTS set_updated_at_ordonnances ON ordonnances;
CREATE TRIGGER set_updated_at_ordonnances BEFORE UPDATE ON ordonnances
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

-- ==========================================================================
-- 10. PHARMACIE : MEDICAMENTS, STOCKS, ORDONNANCE-LIGNES, DELIVRANCES
-- ==========================================================================
CREATE TABLE IF NOT EXISTS medicaments (
  id SERIAL PRIMARY KEY,
  code VARCHAR(30) UNIQUE,
  nom VARCHAR(150) NOT NULL,
  dci VARCHAR(150),                 -- dénomination commune internationale
  forme VARCHAR(50),                -- comprimé, sirop, injectable...
  dosage VARCHAR(50),
  unite VARCHAR(30) DEFAULT 'unité',
  prix_unitaire NUMERIC(10,2) NOT NULL DEFAULT 0,
  seuil_alerte INTEGER DEFAULT 10,
  quantite_stock INTEGER DEFAULT 0,
  fournisseur VARCHAR(150),
  actif BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_medicaments_nom ON medicaments(nom);
DROP TRIGGER IF EXISTS set_updated_at_medicaments ON medicaments;
CREATE TRIGGER set_updated_at_medicaments BEFORE UPDATE ON medicaments
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TABLE IF NOT EXISTS lignes_ordonnance (
  id SERIAL PRIMARY KEY,
  ordonnance_id INTEGER NOT NULL REFERENCES ordonnances(id) ON DELETE CASCADE,
  medicament_id INTEGER REFERENCES medicaments(id) ON DELETE SET NULL,
  designation_libre VARCHAR(200),   -- si le médicament n'existe pas dans le catalogue
  posologie VARCHAR(200),
  quantite_prescrite INTEGER NOT NULL DEFAULT 1,
  duree_traitement VARCHAR(100),
  quantite_delivree INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_lignes_ordonnance ON lignes_ordonnance(ordonnance_id);

CREATE TABLE IF NOT EXISTS mouvements_stock (
  id SERIAL PRIMARY KEY,
  medicament_id INTEGER NOT NULL REFERENCES medicaments(id) ON DELETE CASCADE,
  type_mouvement type_mouvement_stock NOT NULL,
  quantite INTEGER NOT NULL,
  stock_avant INTEGER,
  stock_apres INTEGER,
  motif VARCHAR(255),
  effectue_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mouvements_medicament ON mouvements_stock(medicament_id);

CREATE TABLE IF NOT EXISTS delivrances (
  id SERIAL PRIMARY KEY,
  ordonnance_id INTEGER NOT NULL REFERENCES ordonnances(id) ON DELETE CASCADE,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  delivre_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  date_delivrance TIMESTAMPTZ DEFAULT NOW(),
  montant_total NUMERIC(10,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_delivrances_patient ON delivrances(patient_id);

-- ==========================================================================
-- 11. LABORATOIRE : DEMANDES D'EXAMENS ET RESULTATS
-- ==========================================================================
CREATE TABLE IF NOT EXISTS types_examens (
  id SERIAL PRIMARY KEY,
  code VARCHAR(30) UNIQUE,
  nom VARCHAR(150) NOT NULL,
  categorie VARCHAR(100),         -- biologie, imagerie, etc.
  valeurs_normales TEXT,
  prix NUMERIC(10,2) DEFAULT 0,
  actif BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS examens (
  id SERIAL PRIMARY KEY,
  uuid UUID DEFAULT gen_random_uuid() UNIQUE,
  numero_examen VARCHAR(30) UNIQUE NOT NULL,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  type_examen_id INTEGER REFERENCES types_examens(id) ON DELETE SET NULL,
  demande_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,   -- médecin
  consultation_id INTEGER REFERENCES consultations(id) ON DELETE SET NULL,
  realise_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,   -- laborantin
  valide_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  statut statut_examen DEFAULT 'demande',
  resultat TEXT,
  resultat_critique BOOLEAN DEFAULT FALSE,
  fichier_resultat_path VARCHAR(255),
  date_demande TIMESTAMPTZ DEFAULT NOW(),
  date_realisation TIMESTAMPTZ,
  date_validation TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_examens_patient ON examens(patient_id);
CREATE INDEX IF NOT EXISTS idx_examens_statut ON examens(statut);
DROP TRIGGER IF EXISTS set_updated_at_examens ON examens;
CREATE TRIGGER set_updated_at_examens BEFORE UPDATE ON examens
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

-- ==========================================================================
-- 12. HOSPITALISATIONS : SERVICES, CHAMBRES, LITS
-- ==========================================================================
CREATE TABLE IF NOT EXISTS chambres (
  id SERIAL PRIMARY KEY,
  service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
  numero VARCHAR(20) NOT NULL,
  type_chambre VARCHAR(50) DEFAULT 'commune', -- commune, privee, vip
  capacite INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (service_id, numero)
);

CREATE TABLE IF NOT EXISTS lits (
  id SERIAL PRIMARY KEY,
  chambre_id INTEGER NOT NULL REFERENCES chambres(id) ON DELETE CASCADE,
  numero VARCHAR(20) NOT NULL,
  statut statut_lit DEFAULT 'disponible',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (chambre_id, numero)
);
CREATE INDEX IF NOT EXISTS idx_lits_statut ON lits(statut);

CREATE TABLE IF NOT EXISTS hospitalisations (
  id SERIAL PRIMARY KEY,
  uuid UUID DEFAULT gen_random_uuid() UNIQUE,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  lit_id INTEGER REFERENCES lits(id) ON DELETE SET NULL,
  service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
  medecin_id INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  motif_hospitalisation TEXT NOT NULL,
  date_admission TIMESTAMPTZ DEFAULT NOW(),
  date_sortie TIMESTAMPTZ,
  diagnostic_sortie TEXT,
  statut statut_hospitalisation DEFAULT 'en_cours',
  admis_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_hospitalisations_patient ON hospitalisations(patient_id);
CREATE INDEX IF NOT EXISTS idx_hospitalisations_statut ON hospitalisations(statut);
DROP TRIGGER IF EXISTS set_updated_at_hospitalisations ON hospitalisations;
CREATE TRIGGER set_updated_at_hospitalisations BEFORE UPDATE ON hospitalisations
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TABLE IF NOT EXISTS suivis_hospitalisation (
  id SERIAL PRIMARY KEY,
  hospitalisation_id INTEGER NOT NULL REFERENCES hospitalisations(id) ON DELETE CASCADE,
  saisi_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_suivis_hospitalisation ON suivis_hospitalisation(hospitalisation_id);

-- ==========================================================================
-- 13. ACTES MEDICAUX / TARIFICATION ET PAIEMENTS
-- ==========================================================================
CREATE TABLE IF NOT EXISTS actes_medicaux (
  id SERIAL PRIMARY KEY,
  code VARCHAR(30) UNIQUE,
  libelle VARCHAR(150) NOT NULL,
  categorie VARCHAR(100), -- consultation, examen, hospitalisation, pharmacie, autre
  prix NUMERIC(10,2) NOT NULL DEFAULT 0,
  actif BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS factures (
  id SERIAL PRIMARY KEY,
  uuid UUID DEFAULT gen_random_uuid() UNIQUE,
  numero_facture VARCHAR(30) UNIQUE NOT NULL,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  consultation_id INTEGER REFERENCES consultations(id) ON DELETE SET NULL,
  examen_id INTEGER REFERENCES examens(id) ON DELETE SET NULL,
  hospitalisation_id INTEGER REFERENCES hospitalisations(id) ON DELETE SET NULL,
  ordonnance_id INTEGER REFERENCES ordonnances(id) ON DELETE SET NULL,
  montant_total NUMERIC(12,2) NOT NULL DEFAULT 0,
  montant_paye NUMERIC(12,2) NOT NULL DEFAULT 0,
  statut statut_paiement DEFAULT 'en_attente',
  emise_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_factures_patient ON factures(patient_id);
CREATE INDEX IF NOT EXISTS idx_factures_statut ON factures(statut);
DROP TRIGGER IF EXISTS set_updated_at_factures ON factures;
CREATE TRIGGER set_updated_at_factures BEFORE UPDATE ON factures
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TABLE IF NOT EXISTS lignes_facture (
  id SERIAL PRIMARY KEY,
  facture_id INTEGER NOT NULL REFERENCES factures(id) ON DELETE CASCADE,
  acte_id INTEGER REFERENCES actes_medicaux(id) ON DELETE SET NULL,
  designation VARCHAR(200) NOT NULL,
  quantite INTEGER DEFAULT 1,
  prix_unitaire NUMERIC(10,2) NOT NULL DEFAULT 0,
  montant NUMERIC(12,2) NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_lignes_facture ON lignes_facture(facture_id);

CREATE TABLE IF NOT EXISTS paiements (
  id SERIAL PRIMARY KEY,
  uuid UUID DEFAULT gen_random_uuid() UNIQUE,
  numero_recu VARCHAR(30) UNIQUE NOT NULL,
  facture_id INTEGER NOT NULL REFERENCES factures(id) ON DELETE CASCADE,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  montant NUMERIC(12,2) NOT NULL,
  mode mode_paiement NOT NULL DEFAULT 'especes',
  reference_transaction VARCHAR(100),
  encaisse_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  pdf_path VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_paiements_facture ON paiements(facture_id);
CREATE INDEX IF NOT EXISTS idx_paiements_patient ON paiements(patient_id);
CREATE INDEX IF NOT EXISTS idx_paiements_date ON paiements(created_at);

-- ==========================================================================
-- 14. NOTIFICATIONS (SMS / Email / Système)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  destinataire_utilisateur_id INTEGER REFERENCES utilisateurs(id) ON DELETE CASCADE,
  destinataire_patient_id INTEGER REFERENCES patients(id) ON DELETE CASCADE,
  canal canal_notification NOT NULL DEFAULT 'systeme',
  titre VARCHAR(150),
  message TEXT NOT NULL,
  lien VARCHAR(255),
  lue BOOLEAN DEFAULT FALSE,
  envoyee BOOLEAN DEFAULT FALSE,
  date_envoi TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notif_utilisateur ON notifications(destinataire_utilisateur_id);
CREATE INDEX IF NOT EXISTS idx_notif_patient ON notifications(destinataire_patient_id);
CREATE INDEX IF NOT EXISTS idx_notif_lue ON notifications(lue);

-- ==========================================================================
-- 15. SECURITE : JOURNAUX D'AUDIT (connexions + modifications)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS journal_connexions (
  id SERIAL PRIMARY KEY,
  utilisateur_id INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  email_tentative VARCHAR(150),
  succes BOOLEAN NOT NULL,
  adresse_ip VARCHAR(50),
  user_agent VARCHAR(255),
  date_connexion TIMESTAMPTZ DEFAULT NOW(),
  date_deconnexion TIMESTAMPTZ,
  duree_secondes INTEGER
);
CREATE INDEX IF NOT EXISTS idx_journal_connexions_user ON journal_connexions(utilisateur_id);
CREATE INDEX IF NOT EXISTS idx_journal_connexions_date ON journal_connexions(date_connexion);

CREATE TABLE IF NOT EXISTS journal_modifications (
  id SERIAL PRIMARY KEY,
  utilisateur_id INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  table_concernee VARCHAR(100) NOT NULL,
  enregistrement_id INTEGER,
  action VARCHAR(20) NOT NULL,        -- CREATE, UPDATE, DELETE
  donnees_avant JSONB,
  donnees_apres JSONB,
  adresse_ip VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_journal_modif_table ON journal_modifications(table_concernee);
CREATE INDEX IF NOT EXISTS idx_journal_modif_user ON journal_modifications(utilisateur_id);
CREATE INDEX IF NOT EXISTS idx_journal_modif_date ON journal_modifications(created_at);

-- ==========================================================================
-- 16. PARAMETRES SYSTEME (configurable par l'administrateur)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS parametres_systeme (
  cle VARCHAR(100) PRIMARY KEY,
  valeur TEXT,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================================================
-- 17. SAUVEGARDES (journal des sauvegardes effectuées)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS sauvegardes (
  id SERIAL PRIMARY KEY,
  nom_fichier VARCHAR(255) NOT NULL,
  taille_octets BIGINT,
  declenchee_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  type_sauvegarde VARCHAR(20) DEFAULT 'automatique', -- automatique, manuelle
  succes BOOLEAN DEFAULT TRUE,
  message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================================================
-- 18. RECOMMANDATIONS MEDECIN -> PATIENT (espace patient)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS recommandations (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  medecin_id INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  consultation_id INTEGER REFERENCES consultations(id) ON DELETE SET NULL,
  contenu TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_recommandations_patient ON recommandations(patient_id);

-- ==========================================================================
-- 19. QUESTIONNAIRES PAR SERVICE (configurables, utilisés à la réservation)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS questionnaires_service (
  id SERIAL PRIMARY KEY,
  service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  type_reponse VARCHAR(20) DEFAULT 'texte', -- texte, oui_non, choix, nombre, date
  options_choix TEXT[],
  ordre INTEGER DEFAULT 0,
  actif BOOLEAN DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS idx_questionnaires_service ON questionnaires_service(service_id);

-- ==========================================================================
-- TABLE DE SESSIONS (utilisée par connect-pg-simple pour express-session)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS "session" (
  "sid" varchar NOT NULL COLLATE "default",
  "sess" json NOT NULL,
  "expire" timestamp(6) NOT NULL
)
WITH (OIDS=FALSE);

ALTER TABLE "session" DROP CONSTRAINT IF EXISTS "session_pkey";
ALTER TABLE "session" ADD CONSTRAINT "session_pkey" PRIMARY KEY ("sid") NOT DEFERRABLE INITIALLY IMMEDIATE;
CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire");

-- ==========================================================================
-- 20. AFFECTATIONS TEMPORAIRES DE ROLE / REMPLACEMENT
-- ==========================================================================
-- Permet à l'administrateur d'attribuer temporairement un rôle/service à un
-- utilisateur (ex: médecin B remplace médecin A absent du jour X à Y).
CREATE TABLE IF NOT EXISTS affectations_temporaires (
  id SERIAL PRIMARY KEY,
  utilisateur_id INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  remplace_utilisateur_id INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  role_temporaire role_utilisateur NOT NULL,
  service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
  date_debut TIMESTAMPTZ NOT NULL,
  date_fin TIMESTAMPTZ NOT NULL,
  motif TEXT,
  actif BOOLEAN DEFAULT TRUE,
  cree_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_affectations_utilisateur ON affectations_temporaires(utilisateur_id);
CREATE INDEX IF NOT EXISTS idx_affectations_dates ON affectations_temporaires(date_debut, date_fin);

-- ==========================================================================
-- 21. REGISTRE DOCUMENTAIRE CENTRALISE (accueil + admin)
-- ==========================================================================
-- Trace chaque envoi/partage d'un dossier patient entre services, et sert de
-- journal consultable pour retrouver rapidement tout l'historique d'un patient.
CREATE TABLE IF NOT EXISTS registre_documentaire (
  id SERIAL PRIMARY KEY,
  patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  type_action VARCHAR(50) NOT NULL,        -- consultation_dossier, envoi_service, export_pdf, creation_document
  service_destinataire_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
  utilisateur_destinataire_id INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  effectue_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  details TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_registre_patient ON registre_documentaire(patient_id);
CREATE INDEX IF NOT EXISTS idx_registre_date ON registre_documentaire(created_at);

-- ==========================================================================
-- 22. CHATBOT FAQ (questions/réponses du domaine, par mots-clés)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS chatbot_faq (
  id SERIAL PRIMARY KEY,
  question VARCHAR(255) NOT NULL,
  mots_cles TEXT[] NOT NULL,
  reponse TEXT NOT NULL,
  categorie VARCHAR(50) DEFAULT 'general', -- general, rdv, urgence, pharmacie, paiement, dossier
  actif BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chatbot_conversations (
  id SERIAL PRIMARY KEY,
  utilisateur_id INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  session_id VARCHAR(100),
  message_utilisateur TEXT NOT NULL,
  reponse_bot TEXT NOT NULL,
  faq_id INTEGER REFERENCES chatbot_faq(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_chatbot_conv_session ON chatbot_conversations(session_id);

-- ==========================================================================
-- 23. AJOUTS DE COLONNES SUR TABLES EXISTANTES
-- ==========================================================================
-- Statut de disponibilité du médecin (pour le routage accueil -> médecin)
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS disponible BOOLEAN DEFAULT TRUE;
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS mot_de_passe_clair_temp VARCHAR(255); -- mot de passe visible temporairement après réinitialisation admin (purgé après lecture)

-- Rendez-vous : statut intermédiaire de routage par l'accueil avant confirmation médecin
DO $$ BEGIN
  ALTER TYPE statut_rdv ADD VALUE IF NOT EXISTS 'a_router';
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TYPE statut_rdv ADD VALUE IF NOT EXISTS 'route_vers_medecin';
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE rendez_vous ADD COLUMN IF NOT EXISTS route_par INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL;
ALTER TABLE rendez_vous ADD COLUMN IF NOT EXISTS date_routage TIMESTAMPTZ;
ALTER TABLE rendez_vous ADD COLUMN IF NOT EXISTS origine VARCHAR(20) DEFAULT 'en_ligne'; -- en_ligne, accueil

-- Documents médicaux : visibilité multi-service + catégorisation enrichie
ALTER TABLE documents_medicaux ADD COLUMN IF NOT EXISTS service_origine_id INTEGER REFERENCES services(id) ON DELETE SET NULL;
ALTER TABLE documents_medicaux ADD COLUMN IF NOT EXISTS partage_avec_services INTEGER[];

-- ==========================================================================
-- FIN DU SCHEMA
-- ==========================================================================
