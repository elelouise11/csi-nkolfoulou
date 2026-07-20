--
-- PostgreSQL database dump
--

\restrict YhtWlCx8CHS6HEJMVhvcmOlXaF6QfsfdTADynRrrvfnrVzQa2yiZtmJaT6aBHXo

-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pg_trgm; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;


--
-- Name: EXTENSION pg_trgm; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pg_trgm IS 'text similarity measurement and index searching based on trigrams';


--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: unaccent; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA public;


--
-- Name: EXTENSION unaccent; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION unaccent IS 'text search dictionary that removes accents';


--
-- Name: canal_notification; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.canal_notification AS ENUM (
    'sms',
    'email',
    'systeme'
);


ALTER TYPE public.canal_notification OWNER TO postgres;

--
-- Name: mode_paiement; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.mode_paiement AS ENUM (
    'especes',
    'mobile_money',
    'carte',
    'assurance',
    'virement'
);


ALTER TYPE public.mode_paiement OWNER TO postgres;

--
-- Name: role_utilisateur; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.role_utilisateur AS ENUM (
    'administrateur',
    'medecin',
    'infirmier',
    'laborantin',
    'pharmacien',
    'accueil',
    'patient'
);


ALTER TYPE public.role_utilisateur OWNER TO postgres;

--
-- Name: sexe_type; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.sexe_type AS ENUM (
    'M',
    'F'
);


ALTER TYPE public.sexe_type OWNER TO postgres;

--
-- Name: statut_compte; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.statut_compte AS ENUM (
    'actif',
    'inactif',
    'suspendu'
);


ALTER TYPE public.statut_compte OWNER TO postgres;

--
-- Name: statut_examen; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.statut_examen AS ENUM (
    'demande',
    'en_cours',
    'resultat_saisi',
    'valide',
    'annule'
);


ALTER TYPE public.statut_examen OWNER TO postgres;

--
-- Name: statut_hospitalisation; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.statut_hospitalisation AS ENUM (
    'en_cours',
    'sortie',
    'transfere'
);


ALTER TYPE public.statut_hospitalisation OWNER TO postgres;

--
-- Name: statut_lit; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.statut_lit AS ENUM (
    'disponible',
    'occupe',
    'maintenance'
);


ALTER TYPE public.statut_lit OWNER TO postgres;

--
-- Name: statut_ordonnance; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.statut_ordonnance AS ENUM (
    'creee',
    'validee',
    'delivree_partielle',
    'delivree',
    'annulee'
);


ALTER TYPE public.statut_ordonnance OWNER TO postgres;

--
-- Name: statut_paiement; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.statut_paiement AS ENUM (
    'en_attente',
    'paye',
    'partiel',
    'annule',
    'rembourse'
);


ALTER TYPE public.statut_paiement OWNER TO postgres;

--
-- Name: statut_rdv; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.statut_rdv AS ENUM (
    'en_attente',
    'confirme',
    'en_cours',
    'termine',
    'annule',
    'absent',
    'a_router',
    'route_vers_medecin'
);


ALTER TYPE public.statut_rdv OWNER TO postgres;

--
-- Name: statut_teleconsultation; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.statut_teleconsultation AS ENUM (
    'programmee',
    'en_cours',
    'terminee',
    'annulee'
);


ALTER TYPE public.statut_teleconsultation OWNER TO postgres;

--
-- Name: type_mouvement_stock; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.type_mouvement_stock AS ENUM (
    'entree',
    'sortie',
    'ajustement',
    'perte'
);


ALTER TYPE public.type_mouvement_stock OWNER TO postgres;

--
-- Name: type_rdv; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public.type_rdv AS ENUM (
    'presentiel',
    'teleconsultation'
);


ALTER TYPE public.type_rdv OWNER TO postgres;

--
-- Name: trigger_set_updated_at(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.trigger_set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION public.trigger_set_updated_at() OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: actes_medicaux; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.actes_medicaux (
    id integer NOT NULL,
    code character varying(30),
    libelle character varying(150) NOT NULL,
    categorie character varying(100),
    prix numeric(10,2) DEFAULT 0 NOT NULL,
    actif boolean DEFAULT true
);


ALTER TABLE public.actes_medicaux OWNER TO postgres;

--
-- Name: actes_medicaux_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.actes_medicaux_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.actes_medicaux_id_seq OWNER TO postgres;

--
-- Name: actes_medicaux_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.actes_medicaux_id_seq OWNED BY public.actes_medicaux.id;


--
-- Name: affectations_temporaires; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.affectations_temporaires (
    id integer NOT NULL,
    utilisateur_id integer NOT NULL,
    remplace_utilisateur_id integer,
    role_temporaire public.role_utilisateur NOT NULL,
    service_id integer,
    date_debut timestamp with time zone NOT NULL,
    date_fin timestamp with time zone NOT NULL,
    motif text,
    actif boolean DEFAULT true,
    cree_par integer,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.affectations_temporaires OWNER TO postgres;

--
-- Name: affectations_temporaires_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.affectations_temporaires_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.affectations_temporaires_id_seq OWNER TO postgres;

--
-- Name: affectations_temporaires_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.affectations_temporaires_id_seq OWNED BY public.affectations_temporaires.id;


--
-- Name: allergies; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.allergies (
    id integer NOT NULL,
    dossier_id integer NOT NULL,
    libelle character varying(150) NOT NULL,
    gravite character varying(20) DEFAULT 'moderee'::character varying,
    observations text,
    saisi_par integer,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.allergies OWNER TO postgres;

--
-- Name: allergies_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.allergies_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.allergies_id_seq OWNER TO postgres;

--
-- Name: allergies_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.allergies_id_seq OWNED BY public.allergies.id;


--
-- Name: chambres; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chambres (
    id integer NOT NULL,
    service_id integer,
    numero character varying(20) NOT NULL,
    type_chambre character varying(50) DEFAULT 'commune'::character varying,
    capacite integer DEFAULT 1,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.chambres OWNER TO postgres;

--
-- Name: chambres_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.chambres_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.chambres_id_seq OWNER TO postgres;

--
-- Name: chambres_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.chambres_id_seq OWNED BY public.chambres.id;


--
-- Name: chatbot_conversations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chatbot_conversations (
    id integer NOT NULL,
    utilisateur_id integer,
    session_id character varying(100),
    message_utilisateur text NOT NULL,
    reponse_bot text NOT NULL,
    faq_id integer,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.chatbot_conversations OWNER TO postgres;

--
-- Name: chatbot_conversations_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.chatbot_conversations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.chatbot_conversations_id_seq OWNER TO postgres;

--
-- Name: chatbot_conversations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.chatbot_conversations_id_seq OWNED BY public.chatbot_conversations.id;


--
-- Name: chatbot_faq; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chatbot_faq (
    id integer NOT NULL,
    question character varying(255) NOT NULL,
    mots_cles text[] NOT NULL,
    reponse text NOT NULL,
    categorie character varying(50) DEFAULT 'general'::character varying,
    actif boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.chatbot_faq OWNER TO postgres;

--
-- Name: chatbot_faq_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.chatbot_faq_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.chatbot_faq_id_seq OWNER TO postgres;

--
-- Name: chatbot_faq_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.chatbot_faq_id_seq OWNED BY public.chatbot_faq.id;


--
-- Name: consultations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.consultations (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid(),
    patient_id integer NOT NULL,
    medecin_id integer NOT NULL,
    rendez_vous_id integer,
    service_id integer,
    date_consultation timestamp with time zone DEFAULT now(),
    motif text,
    diagnostic text,
    suggestions_ia jsonb,
    traitement_prescrit text,
    observations text,
    rendez_vous_suivi_date date,
    est_teleconsultation boolean DEFAULT false,
    duree_minutes integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.consultations OWNER TO postgres;

--
-- Name: consultations_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.consultations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.consultations_id_seq OWNER TO postgres;

--
-- Name: consultations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.consultations_id_seq OWNED BY public.consultations.id;


--
-- Name: delivrances; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.delivrances (
    id integer NOT NULL,
    ordonnance_id integer NOT NULL,
    patient_id integer NOT NULL,
    delivre_par integer,
    date_delivrance timestamp with time zone DEFAULT now(),
    montant_total numeric(10,2) DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.delivrances OWNER TO postgres;

--
-- Name: delivrances_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.delivrances_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.delivrances_id_seq OWNER TO postgres;

--
-- Name: delivrances_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.delivrances_id_seq OWNED BY public.delivrances.id;


--
-- Name: documents_medicaux; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.documents_medicaux (
    id integer NOT NULL,
    patient_id integer NOT NULL,
    categorie character varying(50) NOT NULL,
    titre character varying(200) NOT NULL,
    chemin_fichier character varying(255) NOT NULL,
    type_mime character varying(100),
    taille_octets bigint,
    televerse_par integer,
    consultation_id integer,
    created_at timestamp with time zone DEFAULT now(),
    service_origine_id integer,
    partage_avec_services integer[]
);


ALTER TABLE public.documents_medicaux OWNER TO postgres;

--
-- Name: documents_medicaux_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.documents_medicaux_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.documents_medicaux_id_seq OWNER TO postgres;

--
-- Name: documents_medicaux_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.documents_medicaux_id_seq OWNED BY public.documents_medicaux.id;


--
-- Name: dossiers_medicaux; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.dossiers_medicaux (
    id integer NOT NULL,
    patient_id integer NOT NULL,
    antecedents_medicaux text,
    antecedents_chirurgicaux text,
    antecedents_familiaux text,
    maladies_chroniques text,
    observations_generales text,
    cree_par integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.dossiers_medicaux OWNER TO postgres;

--
-- Name: dossiers_medicaux_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.dossiers_medicaux_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.dossiers_medicaux_id_seq OWNER TO postgres;

--
-- Name: dossiers_medicaux_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.dossiers_medicaux_id_seq OWNED BY public.dossiers_medicaux.id;


--
-- Name: examens; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.examens (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid(),
    numero_examen character varying(30) NOT NULL,
    patient_id integer NOT NULL,
    type_examen_id integer,
    demande_par integer,
    consultation_id integer,
    realise_par integer,
    valide_par integer,
    statut public.statut_examen DEFAULT 'demande'::public.statut_examen,
    resultat text,
    resultat_critique boolean DEFAULT false,
    fichier_resultat_path character varying(255),
    date_demande timestamp with time zone DEFAULT now(),
    date_realisation timestamp with time zone,
    date_validation timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.examens OWNER TO postgres;

--
-- Name: examens_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.examens_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.examens_id_seq OWNER TO postgres;

--
-- Name: examens_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.examens_id_seq OWNED BY public.examens.id;


--
-- Name: factures; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.factures (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid(),
    numero_facture character varying(30) NOT NULL,
    patient_id integer NOT NULL,
    consultation_id integer,
    examen_id integer,
    hospitalisation_id integer,
    ordonnance_id integer,
    montant_total numeric(12,2) DEFAULT 0 NOT NULL,
    montant_paye numeric(12,2) DEFAULT 0 NOT NULL,
    statut public.statut_paiement DEFAULT 'en_attente'::public.statut_paiement,
    emise_par integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.factures OWNER TO postgres;

--
-- Name: factures_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.factures_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.factures_id_seq OWNER TO postgres;

--
-- Name: factures_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.factures_id_seq OWNED BY public.factures.id;


--
-- Name: hospitalisations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hospitalisations (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid(),
    patient_id integer NOT NULL,
    lit_id integer,
    service_id integer,
    medecin_id integer,
    motif_hospitalisation text NOT NULL,
    date_admission timestamp with time zone DEFAULT now(),
    date_sortie timestamp with time zone,
    diagnostic_sortie text,
    statut public.statut_hospitalisation DEFAULT 'en_cours'::public.statut_hospitalisation,
    admis_par integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.hospitalisations OWNER TO postgres;

--
-- Name: hospitalisations_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.hospitalisations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.hospitalisations_id_seq OWNER TO postgres;

--
-- Name: hospitalisations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.hospitalisations_id_seq OWNED BY public.hospitalisations.id;


--
-- Name: journal_connexions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.journal_connexions (
    id integer NOT NULL,
    utilisateur_id integer,
    email_tentative character varying(150),
    succes boolean NOT NULL,
    adresse_ip character varying(50),
    user_agent character varying(255),
    date_connexion timestamp with time zone DEFAULT now(),
    date_deconnexion timestamp with time zone,
    duree_secondes integer
);


ALTER TABLE public.journal_connexions OWNER TO postgres;

--
-- Name: journal_connexions_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.journal_connexions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.journal_connexions_id_seq OWNER TO postgres;

--
-- Name: journal_connexions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.journal_connexions_id_seq OWNED BY public.journal_connexions.id;


--
-- Name: journal_modifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.journal_modifications (
    id integer NOT NULL,
    utilisateur_id integer,
    table_concernee character varying(100) NOT NULL,
    enregistrement_id integer,
    action character varying(20) NOT NULL,
    donnees_avant jsonb,
    donnees_apres jsonb,
    adresse_ip character varying(50),
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.journal_modifications OWNER TO postgres;

--
-- Name: journal_modifications_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.journal_modifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.journal_modifications_id_seq OWNER TO postgres;

--
-- Name: journal_modifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.journal_modifications_id_seq OWNED BY public.journal_modifications.id;


--
-- Name: lignes_facture; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lignes_facture (
    id integer NOT NULL,
    facture_id integer NOT NULL,
    acte_id integer,
    designation character varying(200) NOT NULL,
    quantite integer DEFAULT 1,
    prix_unitaire numeric(10,2) DEFAULT 0 NOT NULL,
    montant numeric(12,2) DEFAULT 0 NOT NULL
);


ALTER TABLE public.lignes_facture OWNER TO postgres;

--
-- Name: lignes_facture_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.lignes_facture_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lignes_facture_id_seq OWNER TO postgres;

--
-- Name: lignes_facture_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.lignes_facture_id_seq OWNED BY public.lignes_facture.id;


--
-- Name: lignes_ordonnance; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lignes_ordonnance (
    id integer NOT NULL,
    ordonnance_id integer NOT NULL,
    medicament_id integer,
    designation_libre character varying(200),
    posologie character varying(200),
    quantite_prescrite integer DEFAULT 1 NOT NULL,
    duree_traitement character varying(100),
    quantite_delivree integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.lignes_ordonnance OWNER TO postgres;

--
-- Name: lignes_ordonnance_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.lignes_ordonnance_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lignes_ordonnance_id_seq OWNER TO postgres;

--
-- Name: lignes_ordonnance_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.lignes_ordonnance_id_seq OWNED BY public.lignes_ordonnance.id;


--
-- Name: lits; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.lits (
    id integer NOT NULL,
    chambre_id integer NOT NULL,
    numero character varying(20) NOT NULL,
    statut public.statut_lit DEFAULT 'disponible'::public.statut_lit,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.lits OWNER TO postgres;

--
-- Name: lits_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.lits_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.lits_id_seq OWNER TO postgres;

--
-- Name: lits_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.lits_id_seq OWNED BY public.lits.id;


--
-- Name: maladies_chroniques_patient; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.maladies_chroniques_patient (
    id integer NOT NULL,
    dossier_id integer NOT NULL,
    libelle character varying(150) NOT NULL,
    date_diagnostic date,
    traitement_en_cours text,
    saisi_par integer,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.maladies_chroniques_patient OWNER TO postgres;

--
-- Name: maladies_chroniques_patient_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.maladies_chroniques_patient_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.maladies_chroniques_patient_id_seq OWNER TO postgres;

--
-- Name: maladies_chroniques_patient_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.maladies_chroniques_patient_id_seq OWNED BY public.maladies_chroniques_patient.id;


--
-- Name: medicaments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.medicaments (
    id integer NOT NULL,
    code character varying(30),
    nom character varying(150) NOT NULL,
    dci character varying(150),
    forme character varying(50),
    dosage character varying(50),
    unite character varying(30) DEFAULT 'unité'::character varying,
    prix_unitaire numeric(10,2) DEFAULT 0 NOT NULL,
    seuil_alerte integer DEFAULT 10,
    quantite_stock integer DEFAULT 0,
    fournisseur character varying(150),
    actif boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.medicaments OWNER TO postgres;

--
-- Name: medicaments_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.medicaments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.medicaments_id_seq OWNER TO postgres;

--
-- Name: medicaments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.medicaments_id_seq OWNED BY public.medicaments.id;


--
-- Name: mouvements_stock; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.mouvements_stock (
    id integer NOT NULL,
    medicament_id integer NOT NULL,
    type_mouvement public.type_mouvement_stock NOT NULL,
    quantite integer NOT NULL,
    stock_avant integer,
    stock_apres integer,
    motif character varying(255),
    effectue_par integer,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.mouvements_stock OWNER TO postgres;

--
-- Name: mouvements_stock_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.mouvements_stock_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.mouvements_stock_id_seq OWNER TO postgres;

--
-- Name: mouvements_stock_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.mouvements_stock_id_seq OWNED BY public.mouvements_stock.id;


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notifications (
    id integer NOT NULL,
    destinataire_utilisateur_id integer,
    destinataire_patient_id integer,
    canal public.canal_notification DEFAULT 'systeme'::public.canal_notification NOT NULL,
    titre character varying(150),
    message text NOT NULL,
    lien character varying(255),
    lue boolean DEFAULT false,
    envoyee boolean DEFAULT false,
    date_envoi timestamp with time zone,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.notifications OWNER TO postgres;

--
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.notifications_id_seq OWNER TO postgres;

--
-- Name: notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;


--
-- Name: ordonnances; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ordonnances (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid(),
    numero_ordonnance character varying(30) NOT NULL,
    patient_id integer NOT NULL,
    medecin_id integer NOT NULL,
    consultation_id integer,
    date_emission timestamp with time zone DEFAULT now(),
    statut public.statut_ordonnance DEFAULT 'creee'::public.statut_ordonnance,
    validee_par integer,
    date_validation timestamp with time zone,
    observations text,
    pdf_path character varying(255),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.ordonnances OWNER TO postgres;

--
-- Name: ordonnances_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.ordonnances_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ordonnances_id_seq OWNER TO postgres;

--
-- Name: ordonnances_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.ordonnances_id_seq OWNED BY public.ordonnances.id;


--
-- Name: paiements; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.paiements (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid(),
    numero_recu character varying(30) NOT NULL,
    facture_id integer NOT NULL,
    patient_id integer NOT NULL,
    montant numeric(12,2) NOT NULL,
    mode public.mode_paiement DEFAULT 'especes'::public.mode_paiement NOT NULL,
    reference_transaction character varying(100),
    encaisse_par integer,
    pdf_path character varying(255),
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.paiements OWNER TO postgres;

--
-- Name: paiements_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.paiements_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.paiements_id_seq OWNER TO postgres;

--
-- Name: paiements_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.paiements_id_seq OWNED BY public.paiements.id;


--
-- Name: parametres_systeme; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.parametres_systeme (
    cle character varying(100) NOT NULL,
    valeur text,
    description text,
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.parametres_systeme OWNER TO postgres;

--
-- Name: parametres_vitaux; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.parametres_vitaux (
    id integer NOT NULL,
    patient_id integer NOT NULL,
    releve_par integer,
    temperature numeric(4,1),
    tension_systolique integer,
    tension_diastolique integer,
    pouls integer,
    frequence_respiratoire integer,
    saturation_oxygene integer,
    poids numeric(5,2),
    taille numeric(5,2),
    glycemie numeric(5,2),
    observations text,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.parametres_vitaux OWNER TO postgres;

--
-- Name: parametres_vitaux_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.parametres_vitaux_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.parametres_vitaux_id_seq OWNER TO postgres;

--
-- Name: parametres_vitaux_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.parametres_vitaux_id_seq OWNED BY public.parametres_vitaux.id;


--
-- Name: patients; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.patients (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid(),
    numero_dossier character varying(30) NOT NULL,
    utilisateur_id integer,
    nom character varying(100) NOT NULL,
    prenom character varying(100) NOT NULL,
    sexe public.sexe_type NOT NULL,
    date_naissance date NOT NULL,
    lieu_naissance character varying(150),
    telephone character varying(30) NOT NULL,
    telephone_secondaire character varying(30),
    email character varying(150),
    adresse text,
    ville character varying(100),
    profession character varying(100),
    situation_matrimoniale character varying(50),
    groupe_sanguin character varying(5),
    personne_a_contacter character varying(150),
    telephone_contact_urgence character varying(30),
    type_piece_identite character varying(50),
    numero_piece_identite character varying(50),
    assurance character varying(100),
    numero_assurance character varying(100),
    qr_code_path character varying(255),
    photo_path character varying(255),
    enregistre_par integer,
    actif boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.patients OWNER TO postgres;

--
-- Name: patients_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.patients_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.patients_id_seq OWNER TO postgres;

--
-- Name: patients_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.patients_id_seq OWNED BY public.patients.id;


--
-- Name: questionnaires_service; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.questionnaires_service (
    id integer NOT NULL,
    service_id integer NOT NULL,
    question text NOT NULL,
    type_reponse character varying(20) DEFAULT 'texte'::character varying,
    options_choix text[],
    ordre integer DEFAULT 0,
    actif boolean DEFAULT true
);


ALTER TABLE public.questionnaires_service OWNER TO postgres;

--
-- Name: questionnaires_service_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.questionnaires_service_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.questionnaires_service_id_seq OWNER TO postgres;

--
-- Name: questionnaires_service_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.questionnaires_service_id_seq OWNED BY public.questionnaires_service.id;


--
-- Name: recommandations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.recommandations (
    id integer NOT NULL,
    patient_id integer NOT NULL,
    medecin_id integer,
    consultation_id integer,
    contenu text NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.recommandations OWNER TO postgres;

--
-- Name: recommandations_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.recommandations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.recommandations_id_seq OWNER TO postgres;

--
-- Name: recommandations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.recommandations_id_seq OWNED BY public.recommandations.id;


--
-- Name: registre_documentaire; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.registre_documentaire (
    id integer NOT NULL,
    patient_id integer NOT NULL,
    type_action character varying(50) NOT NULL,
    service_destinataire_id integer,
    utilisateur_destinataire_id integer,
    effectue_par integer,
    details text,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.registre_documentaire OWNER TO postgres;

--
-- Name: registre_documentaire_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.registre_documentaire_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.registre_documentaire_id_seq OWNER TO postgres;

--
-- Name: registre_documentaire_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.registre_documentaire_id_seq OWNED BY public.registre_documentaire.id;


--
-- Name: rendez_vous; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rendez_vous (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid(),
    patient_id integer,
    nom_provisoire character varying(100),
    prenom_provisoire character varying(100),
    telephone_provisoire character varying(30),
    email_provisoire character varying(150),
    date_naissance_provisoire date,
    medecin_id integer,
    service_id integer,
    type_rdv public.type_rdv DEFAULT 'presentiel'::public.type_rdv,
    date_heure timestamp with time zone NOT NULL,
    duree_minutes integer DEFAULT 20,
    motif text NOT NULL,
    reponses_questionnaire jsonb,
    service_suggere_id integer,
    score_orientation jsonb,
    statut public.statut_rdv DEFAULT 'en_attente'::public.statut_rdv,
    numero_file integer,
    cree_par integer,
    notes_internes text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    route_par integer,
    date_routage timestamp with time zone,
    origine character varying(20) DEFAULT 'en_ligne'::character varying
);


ALTER TABLE public.rendez_vous OWNER TO postgres;

--
-- Name: rendez_vous_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.rendez_vous_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.rendez_vous_id_seq OWNER TO postgres;

--
-- Name: rendez_vous_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.rendez_vous_id_seq OWNED BY public.rendez_vous.id;


--
-- Name: sauvegardes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sauvegardes (
    id integer NOT NULL,
    nom_fichier character varying(255) NOT NULL,
    taille_octets bigint,
    declenchee_par integer,
    type_sauvegarde character varying(20) DEFAULT 'automatique'::character varying,
    succes boolean DEFAULT true,
    message text,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.sauvegardes OWNER TO postgres;

--
-- Name: sauvegardes_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.sauvegardes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.sauvegardes_id_seq OWNER TO postgres;

--
-- Name: sauvegardes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.sauvegardes_id_seq OWNED BY public.sauvegardes.id;


--
-- Name: sequence_dossiers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sequence_dossiers (
    annee integer NOT NULL,
    dernier_numero integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.sequence_dossiers OWNER TO postgres;

--
-- Name: services; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.services (
    id integer NOT NULL,
    code character varying(30) NOT NULL,
    nom character varying(100) NOT NULL,
    description text,
    mots_cles text[],
    actif boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.services OWNER TO postgres;

--
-- Name: services_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.services_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.services_id_seq OWNER TO postgres;

--
-- Name: services_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.services_id_seq OWNED BY public.services.id;


--
-- Name: session; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.session (
    sid character varying NOT NULL,
    sess json NOT NULL,
    expire timestamp(6) without time zone NOT NULL
);


ALTER TABLE public.session OWNER TO postgres;

--
-- Name: suivis_hospitalisation; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.suivis_hospitalisation (
    id integer NOT NULL,
    hospitalisation_id integer NOT NULL,
    saisi_par integer,
    note text NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.suivis_hospitalisation OWNER TO postgres;

--
-- Name: suivis_hospitalisation_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.suivis_hospitalisation_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.suivis_hospitalisation_id_seq OWNER TO postgres;

--
-- Name: suivis_hospitalisation_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.suivis_hospitalisation_id_seq OWNED BY public.suivis_hospitalisation.id;


--
-- Name: teleconsultation_messages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.teleconsultation_messages (
    id integer NOT NULL,
    teleconsultation_id integer NOT NULL,
    expediteur_id integer NOT NULL,
    expediteur_type character varying(20),
    contenu text NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.teleconsultation_messages OWNER TO postgres;

--
-- Name: teleconsultation_messages_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.teleconsultation_messages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.teleconsultation_messages_id_seq OWNER TO postgres;

--
-- Name: teleconsultation_messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.teleconsultation_messages_id_seq OWNED BY public.teleconsultation_messages.id;


--
-- Name: teleconsultations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.teleconsultations (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid(),
    rendez_vous_id integer,
    patient_id integer NOT NULL,
    medecin_id integer NOT NULL,
    salon_code character varying(50) NOT NULL,
    statut public.statut_teleconsultation DEFAULT 'programmee'::public.statut_teleconsultation,
    date_debut timestamp with time zone,
    date_fin timestamp with time zone,
    consultation_id integer,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.teleconsultations OWNER TO postgres;

--
-- Name: teleconsultations_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.teleconsultations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.teleconsultations_id_seq OWNER TO postgres;

--
-- Name: teleconsultations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.teleconsultations_id_seq OWNED BY public.teleconsultations.id;


--
-- Name: types_examens; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.types_examens (
    id integer NOT NULL,
    code character varying(30),
    nom character varying(150) NOT NULL,
    categorie character varying(100),
    valeurs_normales text,
    prix numeric(10,2) DEFAULT 0,
    actif boolean DEFAULT true
);


ALTER TABLE public.types_examens OWNER TO postgres;

--
-- Name: types_examens_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.types_examens_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.types_examens_id_seq OWNER TO postgres;

--
-- Name: types_examens_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.types_examens_id_seq OWNED BY public.types_examens.id;


--
-- Name: utilisateurs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.utilisateurs (
    id integer NOT NULL,
    uuid uuid DEFAULT gen_random_uuid(),
    role public.role_utilisateur NOT NULL,
    nom character varying(100) NOT NULL,
    prenom character varying(100) NOT NULL,
    email character varying(150) NOT NULL,
    telephone character varying(30),
    mot_de_passe_hash character varying(255) NOT NULL,
    sexe public.sexe_type,
    date_naissance date,
    adresse text,
    photo_path character varying(255),
    service_id integer,
    specialite character varying(150),
    matricule character varying(50),
    statut public.statut_compte DEFAULT 'actif'::public.statut_compte,
    cree_par integer,
    doit_changer_mdp boolean DEFAULT false,
    derniere_connexion timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    disponible boolean DEFAULT true,
    mot_de_passe_clair_temp character varying(255)
);


ALTER TABLE public.utilisateurs OWNER TO postgres;

--
-- Name: utilisateurs_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.utilisateurs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.utilisateurs_id_seq OWNER TO postgres;

--
-- Name: utilisateurs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.utilisateurs_id_seq OWNED BY public.utilisateurs.id;


--
-- Name: vaccinations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.vaccinations (
    id integer NOT NULL,
    dossier_id integer NOT NULL,
    vaccin character varying(150) NOT NULL,
    date_administration date NOT NULL,
    dose character varying(50),
    prochaine_dose_prevue date,
    saisi_par integer,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.vaccinations OWNER TO postgres;

--
-- Name: vaccinations_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

CREATE SEQUENCE public.vaccinations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.vaccinations_id_seq OWNER TO postgres;

--
-- Name: vaccinations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: postgres
--

ALTER SEQUENCE public.vaccinations_id_seq OWNED BY public.vaccinations.id;


--
-- Name: actes_medicaux id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.actes_medicaux ALTER COLUMN id SET DEFAULT nextval('public.actes_medicaux_id_seq'::regclass);


--
-- Name: affectations_temporaires id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.affectations_temporaires ALTER COLUMN id SET DEFAULT nextval('public.affectations_temporaires_id_seq'::regclass);


--
-- Name: allergies id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.allergies ALTER COLUMN id SET DEFAULT nextval('public.allergies_id_seq'::regclass);


--
-- Name: chambres id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chambres ALTER COLUMN id SET DEFAULT nextval('public.chambres_id_seq'::regclass);


--
-- Name: chatbot_conversations id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_conversations ALTER COLUMN id SET DEFAULT nextval('public.chatbot_conversations_id_seq'::regclass);


--
-- Name: chatbot_faq id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_faq ALTER COLUMN id SET DEFAULT nextval('public.chatbot_faq_id_seq'::regclass);


--
-- Name: consultations id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.consultations ALTER COLUMN id SET DEFAULT nextval('public.consultations_id_seq'::regclass);


--
-- Name: delivrances id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.delivrances ALTER COLUMN id SET DEFAULT nextval('public.delivrances_id_seq'::regclass);


--
-- Name: documents_medicaux id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents_medicaux ALTER COLUMN id SET DEFAULT nextval('public.documents_medicaux_id_seq'::regclass);


--
-- Name: dossiers_medicaux id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dossiers_medicaux ALTER COLUMN id SET DEFAULT nextval('public.dossiers_medicaux_id_seq'::regclass);


--
-- Name: examens id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.examens ALTER COLUMN id SET DEFAULT nextval('public.examens_id_seq'::regclass);


--
-- Name: factures id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.factures ALTER COLUMN id SET DEFAULT nextval('public.factures_id_seq'::regclass);


--
-- Name: hospitalisations id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hospitalisations ALTER COLUMN id SET DEFAULT nextval('public.hospitalisations_id_seq'::regclass);


--
-- Name: journal_connexions id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.journal_connexions ALTER COLUMN id SET DEFAULT nextval('public.journal_connexions_id_seq'::regclass);


--
-- Name: journal_modifications id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.journal_modifications ALTER COLUMN id SET DEFAULT nextval('public.journal_modifications_id_seq'::regclass);


--
-- Name: lignes_facture id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lignes_facture ALTER COLUMN id SET DEFAULT nextval('public.lignes_facture_id_seq'::regclass);


--
-- Name: lignes_ordonnance id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lignes_ordonnance ALTER COLUMN id SET DEFAULT nextval('public.lignes_ordonnance_id_seq'::regclass);


--
-- Name: lits id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lits ALTER COLUMN id SET DEFAULT nextval('public.lits_id_seq'::regclass);


--
-- Name: maladies_chroniques_patient id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.maladies_chroniques_patient ALTER COLUMN id SET DEFAULT nextval('public.maladies_chroniques_patient_id_seq'::regclass);


--
-- Name: medicaments id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medicaments ALTER COLUMN id SET DEFAULT nextval('public.medicaments_id_seq'::regclass);


--
-- Name: mouvements_stock id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mouvements_stock ALTER COLUMN id SET DEFAULT nextval('public.mouvements_stock_id_seq'::regclass);


--
-- Name: notifications id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);


--
-- Name: ordonnances id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ordonnances ALTER COLUMN id SET DEFAULT nextval('public.ordonnances_id_seq'::regclass);


--
-- Name: paiements id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.paiements ALTER COLUMN id SET DEFAULT nextval('public.paiements_id_seq'::regclass);


--
-- Name: parametres_vitaux id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parametres_vitaux ALTER COLUMN id SET DEFAULT nextval('public.parametres_vitaux_id_seq'::regclass);


--
-- Name: patients id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients ALTER COLUMN id SET DEFAULT nextval('public.patients_id_seq'::regclass);


--
-- Name: questionnaires_service id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.questionnaires_service ALTER COLUMN id SET DEFAULT nextval('public.questionnaires_service_id_seq'::regclass);


--
-- Name: recommandations id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.recommandations ALTER COLUMN id SET DEFAULT nextval('public.recommandations_id_seq'::regclass);


--
-- Name: registre_documentaire id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registre_documentaire ALTER COLUMN id SET DEFAULT nextval('public.registre_documentaire_id_seq'::regclass);


--
-- Name: rendez_vous id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rendez_vous ALTER COLUMN id SET DEFAULT nextval('public.rendez_vous_id_seq'::regclass);


--
-- Name: sauvegardes id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sauvegardes ALTER COLUMN id SET DEFAULT nextval('public.sauvegardes_id_seq'::regclass);


--
-- Name: services id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.services ALTER COLUMN id SET DEFAULT nextval('public.services_id_seq'::regclass);


--
-- Name: suivis_hospitalisation id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.suivis_hospitalisation ALTER COLUMN id SET DEFAULT nextval('public.suivis_hospitalisation_id_seq'::regclass);


--
-- Name: teleconsultation_messages id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teleconsultation_messages ALTER COLUMN id SET DEFAULT nextval('public.teleconsultation_messages_id_seq'::regclass);


--
-- Name: teleconsultations id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teleconsultations ALTER COLUMN id SET DEFAULT nextval('public.teleconsultations_id_seq'::regclass);


--
-- Name: types_examens id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.types_examens ALTER COLUMN id SET DEFAULT nextval('public.types_examens_id_seq'::regclass);


--
-- Name: utilisateurs id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.utilisateurs ALTER COLUMN id SET DEFAULT nextval('public.utilisateurs_id_seq'::regclass);


--
-- Name: vaccinations id; Type: DEFAULT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vaccinations ALTER COLUMN id SET DEFAULT nextval('public.vaccinations_id_seq'::regclass);


--
-- Data for Name: actes_medicaux; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.actes_medicaux (id, code, libelle, categorie, prix, actif) FROM stdin;
1	CONS_GEN	Consultation de médecine générale	consultation	3000.00	t
2	CONS_SPEC	Consultation de spécialiste	consultation	5000.00	t
3	CONS_URGENCE	Consultation en urgence	consultation	7500.00	t
4	HOSPIT_JOUR	Hospitalisation (par jour)	hospitalisation	15000.00	t
5	PANSE	Pansement simple	acte_infirmier	1500.00	t
6	INJECT_IM	Injection intramusculaire	acte_infirmier	1000.00	t
7	INJECT_IV	Perfusion intraveineuse	acte_infirmier	2500.00	t
8	ECG	Électrocardiogramme	examen	5000.00	t
\.


--
-- Data for Name: affectations_temporaires; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.affectations_temporaires (id, utilisateur_id, remplace_utilisateur_id, role_temporaire, service_id, date_debut, date_fin, motif, actif, cree_par, created_at) FROM stdin;
1	2	3	medecin	\N	2026-07-01 00:02:00+01	2026-10-11 00:03:00+01	conges 	t	1	2026-07-01 00:03:20.902067+01
2	2	3	medecin	\N	2026-07-15 07:39:00+01	2026-07-15 07:38:00+01	douleurs	t	1	2026-07-15 07:39:21.201679+01
\.


--
-- Data for Name: allergies; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.allergies (id, dossier_id, libelle, gravite, observations, saisi_par, created_at) FROM stdin;
\.


--
-- Data for Name: chambres; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.chambres (id, service_id, numero, type_chambre, capacite, created_at) FROM stdin;
1	2	101	commune	4	2026-06-25 17:37:27.204548+01
2	2	102	commune	4	2026-06-25 17:37:27.204548+01
3	2	201	privee	1	2026-06-25 17:37:27.204548+01
\.


--
-- Data for Name: chatbot_conversations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.chatbot_conversations (id, utilisateur_id, session_id, message_utilisateur, reponse_bot, faq_id, created_at) FROM stdin;
1	\N	c1425639-089a-4c57-854f-da6acf0ffc70	dsDSs<	Je n'ai pas bien compris votre question. Vous pouvez reformuler, ou contacter directement l'accueil du CSI Nkolfoulou pour une assistance personnalisée.	\N	2026-06-25 17:50:29.944984+01
2	1	8371adf6-ce5f-49b6-acd0-5cf1d0b531ab	"'(-è_çà	Je n'ai pas bien compris votre question. Vous pouvez reformuler, ou contacter directement l'accueil du CSI Nkolfoulou pour une assistance personnalisée.	\N	2026-06-25 17:54:09.35895+01
3	\N	7298374e-9a03-4042-beee-20e17d53d62d	xrtxtrxtexr	Je n'ai pas bien compris votre question. Vous pouvez reformuler, ou contacter directement l'accueil du CSI Nkolfoulou pour une assistance personnalisée.	\N	2026-06-25 18:57:33.391846+01
4	\N	ee22744a-4645-4f85-8cbf-d71eccd39cee	BONSOIR	Je n'ai pas bien compris votre question. Vous pouvez reformuler, ou contacter directement l'accueil du CSI Nkolfoulou pour une assistance personnalisée.	\N	2026-06-29 18:06:19.099188+01
5	\N	ee22744a-4645-4f85-8cbf-d71eccd39cee	TU FAIS QUOI EXACTEMENT	Je n'ai pas bien compris votre question. Vous pouvez reformuler, ou contacter directement l'accueil du CSI Nkolfoulou pour une assistance personnalisée.	\N	2026-06-29 18:06:44.243876+01
6	\N	bf15a403-7694-4d41-bdba-d9330b0d347d	rendez-vous	Vous pouvez prendre rendez-vous directement depuis la page d'accueil en cliquant sur "Prendre rendez-vous", ou en vous connectant à votre espace patient. Décrivez votre motif et le système vous orientera automatiquement vers le bon service.	1	2026-07-03 14:23:35.5513+01
\.


--
-- Data for Name: chatbot_faq; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.chatbot_faq (id, question, mots_cles, reponse, categorie, actif, created_at) FROM stdin;
1	Comment prendre un rendez-vous ?	{rendez-vous,rdv,prendre,reserver,reservation}	Vous pouvez prendre rendez-vous directement depuis la page d'accueil en cliquant sur "Prendre rendez-vous", ou en vous connectant à votre espace patient. Décrivez votre motif et le système vous orientera automatiquement vers le bon service.	rdv	t	2026-06-25 17:37:27.204548+01
2	Comment annuler un rendez-vous ?	{annuler,annulation,"supprimer rendez-vous"}	Connectez-vous à votre espace patient, allez dans "Mes rendez-vous" et cliquez sur "Annuler" en face du rendez-vous concerné.	rdv	t	2026-06-25 17:37:27.204548+01
3	Quels sont les horaires d'ouverture ?	{horaire,ouverture,ferme,heure}	Le CSI Nkolfoulou est ouvert du lundi au vendredi de 07h30 à 18h00, le samedi de 07h30 à 13h00. Les urgences sont prises en charge 24h/24.	general	t	2026-06-25 17:37:27.204548+01
4	Comment récupérer mes résultats d'analyses ?	{resultat,analyse,labo,laboratoire}	Vos résultats d'analyses sont disponibles dans votre espace patient une fois validés par le laboratoire. Vous recevrez également une notification.	dossier	t	2026-06-25 17:37:27.204548+01
5	Comment payer ma facture ?	{payer,paiement,facture,regler}	Les paiements se font directement à l'accueil du CSI (espèces, mobile money, carte). Un reçu PDF vous sera remis et disponible dans votre espace patient.	paiement	t	2026-06-25 17:37:27.204548+01
6	J'ai une urgence médicale, que faire ?	{urgence,grave,accident,urgent}	En cas d'urgence vitale, rendez-vous directement au service des Urgences du CSI ou appelez immédiatement les secours. Ne passez pas par la réservation en ligne classique.	urgence	t	2026-06-25 17:37:27.204548+01
7	Comment consulter mon dossier médical ?	{"dossier medical","mon dossier","historique medical"}	Votre dossier médical complet (antécédents, consultations, ordonnances, examens) est consultable dans votre espace patient, rubrique "Mon dossier".	dossier	t	2026-06-25 17:37:27.204548+01
8	Qu'est-ce qu'une téléconsultation ?	{teleconsultation,"consultation a distance",video,visio}	La téléconsultation vous permet de consulter un médecin à distance par chat et vidéo, directement depuis votre espace patient, sans vous déplacer.	rdv	t	2026-06-25 17:37:27.204548+01
9	Comment obtenir mon QR code patient ?	{"qr code",qrcode,"carte patient"}	Votre QR code patient est généré automatiquement lors de votre inscription et visible dans votre espace patient. Présentez-le à l'accueil pour retrouver votre dossier instantanément.	dossier	t	2026-06-25 17:37:27.204548+01
10	Où récupérer mes médicaments ?	{medicament,pharmacie,"ordonnance retirer"}	Présentez votre ordonnance (papier ou via votre espace patient) directement au comptoir de la pharmacie du CSI Nkolfoulou.	pharmacie	t	2026-06-25 17:37:27.204548+01
\.


--
-- Data for Name: consultations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.consultations (id, uuid, patient_id, medecin_id, rendez_vous_id, service_id, date_consultation, motif, diagnostic, suggestions_ia, traitement_prescrit, observations, rendez_vous_suivi_date, est_teleconsultation, duree_minutes, created_at, updated_at) FROM stdin;
1	3a1d9baa-4d77-4867-9850-9e328c12da5a	1	2	3	2	2026-06-18 09:37:27.961+01	Douleurs abdominales	Gastrite probable	\N	Paracétamol 500mg, Oméprazole 20mg pendant 7 jours	\N	\N	f	\N	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01
2	faeb2edd-bdb5-4609-80ef-4c904fa34485	1	2	\N	\N	2026-06-26 09:56:47.905816+01	maux de  tête depuis 3 jours 	paludisme simple	[]	paracétamol 500mg*3jr, TDR a faire	patient a declare une alergie a l amoxiciline.TA:12/8.	2026-06-26	f	\N	2026-06-26 09:56:47.905816+01	2026-06-26 09:56:47.905816+01
3	6c3d145c-f90e-4016-9e86-ea4f7b4bcfea	2	2	2	\N	2026-06-26 10:07:55.397976+01	Consultation de routine	forte fièvre	[]	un sirop matin et sois; paracétamol 	dois reste au repos	2026-06-26	t	\N	2026-06-26 10:07:55.397976+01	2026-06-26 10:07:55.397976+01
\.


--
-- Data for Name: delivrances; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.delivrances (id, ordonnance_id, patient_id, delivre_par, date_delivrance, montant_total, created_at) FROM stdin;
1	1	1	11	2026-06-26 10:43:14.695249+01	300.00	2026-06-26 10:43:14.695249+01
2	1	1	11	2026-06-26 10:59:52.748443+01	300.00	2026-06-26 10:59:52.748443+01
3	2	8	11	2026-07-01 00:29:41.895201+01	0.00	2026-07-01 00:29:41.895201+01
4	3	13	11	2026-07-15 07:59:58.146304+01	0.00	2026-07-15 07:59:58.146304+01
\.


--
-- Data for Name: documents_medicaux; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.documents_medicaux (id, patient_id, categorie, titre, chemin_fichier, type_mime, taille_octets, televerse_par, consultation_id, created_at, service_origine_id, partage_avec_services) FROM stdin;
\.


--
-- Data for Name: dossiers_medicaux; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.dossiers_medicaux (id, patient_id, antecedents_medicaux, antecedents_chirurgicaux, antecedents_familiaux, maladies_chroniques, observations_generales, cree_par, created_at, updated_at) FROM stdin;
1	1	\N	\N	\N	\N	\N	\N	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01
2	2	\N	\N	\N	\N	\N	\N	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01
3	3	\N	\N	\N	\N	\N	\N	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01
4	4	\N	\N	\N	\N	\N	6	2026-06-25 18:29:41.547774+01	2026-06-25 18:29:41.547774+01
8	8	\N	\N	\N	\N	\N	\N	2026-06-30 18:08:14.519674+01	2026-06-30 18:08:14.519674+01
9	9	\N	\N	\N	\N	\N	\N	2026-07-05 13:54:06.320379+01	2026-07-05 13:54:06.320379+01
10	10	\N	\N	\N	\N	\N	6	2026-07-05 17:34:47.588477+01	2026-07-05 17:34:47.588477+01
11	11	\N	\N	\N	\N	\N	\N	2026-07-06 08:02:30.814052+01	2026-07-06 08:02:30.814052+01
12	12	\N	\N	\N	\N	\N	6	2026-07-14 22:49:22.845787+01	2026-07-14 22:49:22.845787+01
13	13	\N	\N	\N	\N	\N	\N	2026-07-15 07:34:38.384413+01	2026-07-15 07:34:38.384413+01
\.


--
-- Data for Name: examens; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.examens (id, uuid, numero_examen, patient_id, type_examen_id, demande_par, consultation_id, realise_par, valide_par, statut, resultat, resultat_critique, fichier_resultat_path, date_demande, date_realisation, date_validation, created_at, updated_at) FROM stdin;
1	e3bbf63b-c654-494d-b05e-b7c0d005eea2	EXM-2026-000001	1	5	2	\N	12	4	valide	vous devez faire plus d examen et un bilan de sante	t	/uploads/resultats_labo/DOSSIER_MEDICAL_1782467476664.pdf	2026-06-26 10:04:41.482258+01	2026-06-26 10:51:16.678716+01	2026-07-04 20:21:30.76851+01	2026-06-26 10:04:41.482258+01	2026-07-04 20:21:30.76851+01
2	b44dc6ae-326c-4841-b4bc-a1b4919cba7a	EXM-2026-000002	8	8	2	\N	4	4	valide	nous avons trouver beaucoup d anomalie	t	/uploads/resultats_labo/yann_ordonnance_1782861806295.pdf	2026-07-01 00:18:01.926673+01	2026-07-01 00:23:26.303269+01	2026-07-04 20:21:35.472268+01	2026-07-01 00:18:01.926673+01	2026-07-04 20:21:35.472268+01
3	b30c1b92-914b-43ba-8ba6-1805c1bbe165	EXM-2026-000003	13	5	2	\N	4	4	valide	rien de grave  na été trouve dans son sang	t	/uploads/resultats_labo/ordonnance_ORD-2026-000003_DAVID_1784098631256.pdf	2026-07-15 07:52:59.99228+01	2026-07-15 07:57:11.259549+01	2026-07-15 07:57:25.314784+01	2026-07-15 07:52:59.99228+01	2026-07-15 07:57:25.314784+01
\.


--
-- Data for Name: factures; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.factures (id, uuid, numero_facture, patient_id, consultation_id, examen_id, hospitalisation_id, ordonnance_id, montant_total, montant_paye, statut, emise_par, created_at, updated_at) FROM stdin;
1	847b23d7-731e-4d49-a54b-8cfb556e6e01	FACT-2026-000001	1	1	\N	\N	\N	3000.00	3000.00	paye	6	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01
3	ce100e15-5541-4104-b131-ce0a04390b04	FACT-2026-000003	1	\N	\N	\N	\N	1000.00	0.00	en_attente	2	2026-06-26 10:04:41.522654+01	2026-06-26 10:04:41.522654+01
4	9ccd2116-ece4-4bda-a614-37ee4fbc6564	FACT-2026-000004	2	3	\N	\N	\N	3000.00	0.00	en_attente	2	2026-06-26 10:07:55.458925+01	2026-06-26 10:07:55.458925+01
6	adf3ecb0-85a3-4b46-8163-ab244b3c8662	FACT-2026-000006	1	\N	\N	\N	1	300.00	300.00	paye	11	2026-06-26 10:59:52.748443+01	2026-06-26 11:02:19.289218+01
5	53aa720a-adbe-42cc-b3b2-f116ec5c8414	FACT-2026-000005	1	\N	\N	\N	1	300.00	300.00	paye	11	2026-06-26 10:43:14.695249+01	2026-06-26 11:02:30.190963+01
2	f371c38b-6d10-43af-acfa-2e761167682e	FACT-2026-000002	1	2	\N	\N	\N	3000.00	3000.00	paye	2	2026-06-26 09:56:47.96469+01	2026-06-26 11:02:37.613032+01
8	3e594695-b61f-48a0-a30a-412ca6a89f7f	FACT-2026-000007	8	\N	\N	\N	\N	10000.00	10000.00	paye	2	2026-07-01 00:18:01.971088+01	2026-07-01 00:32:30.57057+01
9	236497a0-102d-492b-afa2-89165952d5f9	FACT-2026-000008	13	\N	\N	\N	\N	1000.00	1000.00	paye	2	2026-07-15 07:53:00.011041+01	2026-07-15 08:13:00.454234+01
\.


--
-- Data for Name: hospitalisations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.hospitalisations (id, uuid, patient_id, lit_id, service_id, medecin_id, motif_hospitalisation, date_admission, date_sortie, diagnostic_sortie, statut, admis_par, created_at, updated_at) FROM stdin;
1	0c3bf244-708b-4ede-b8e9-6160153f3e2b	1	1	\N	2	dois reste en observation	2026-06-26 10:05:12.31477+01	\N	\N	en_cours	2	2026-06-26 10:05:12.31477+01	2026-06-26 10:05:12.31477+01
2	35aa6d39-f39e-4f42-bab5-f42960fc56e3	8	9	\N	2	doit reste en observation 	2026-07-01 00:18:43.383597+01	\N	\N	en_cours	2	2026-07-01 00:18:43.383597+01	2026-07-01 00:18:43.383597+01
3	8a285c8c-0272-4aab-af42-661b011e180a	13	2	\N	2	doit reste en observation	2026-07-15 07:53:29.134943+01	\N	\N	en_cours	2	2026-07-15 07:53:29.134943+01	2026-07-15 07:53:29.134943+01
\.


--
-- Data for Name: journal_connexions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.journal_connexions (id, utilisateur_id, email_tentative, succes, adresse_ip, user_agent, date_connexion, date_deconnexion, duree_secondes) FROM stdin;
1	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-06-25 17:53:44.349337+01	2026-06-25 17:59:54.370328+01	370
2	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:01:13.758705+01	2026-06-25 18:01:34.470773+01	21
3	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:02:36.725957+01	2026-06-25 18:03:04.226037+01	28
4	7	patient@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:03:56.439316+01	2026-06-25 18:05:53.912937+01	117
5	6	accueil@csi.cm	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:07:21.786561+01	\N	\N
6	7	patient@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:07:24.479959+01	2026-06-25 18:16:28.038264+01	544
7	\N	eyenga@mail.com	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:19:24.167772+01	\N	\N
8	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:19:59.343886+01	2026-06-25 18:21:13.945722+01	75
9	7	patient@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:21:21.430174+01	2026-06-25 18:21:44.400198+01	23
10	6	accueil@csi.cm	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:22:50.522725+01	\N	\N
11	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:23:15.067913+01	2026-06-25 18:23:19.499162+01	4
12	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:25:22.542583+01	2026-06-25 18:32:24.12917+01	422
13	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:32:51.020523+01	2026-06-25 18:34:22.357521+01	91
14	6	accueil@csi.cm	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:35:09.943214+01	\N	\N
15	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:35:54.736675+01	2026-06-25 18:37:42.489232+01	108
16	\N	eyenga@mail.com	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:38:22.671258+01	\N	\N
17	\N	eyenga@mail.com	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:39:09.374751+01	\N	\N
18	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:40:24.565277+01	2026-06-25 18:43:54.378353+01	210
19	1	admin@csi.cm	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:44:37.649518+01	\N	\N
20	6	accueil@csi.cm	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:45:04.341448+01	\N	\N
21	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:45:19.358453+01	2026-06-25 18:45:29.710969+01	10
22	1	admin@csi.cm	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:46:04.423581+01	\N	\N
23	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:48:03.109776+01	2026-06-25 18:50:25.893409+01	143
24	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 18:58:08.867968+01	2026-06-25 19:04:20.397822+01	372
25	\N	eyanga@mail.com	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 19:05:13.561708+01	\N	\N
26	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 19:08:33.015499+01	2026-06-25 19:08:45.07051+01	12
27	7	patient@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 19:09:05.76256+01	2026-06-25 19:18:49.236143+01	583
28	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 19:19:01.075747+01	2026-06-25 19:19:14.783723+01	14
29	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-25 19:19:55.980827+01	2026-06-25 19:23:32.766154+01	217
30	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-06-25 19:25:36.373824+01	2026-06-25 19:25:48.848842+01	12
31	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 09:30:52.618477+01	2026-06-26 09:31:04.331224+01	12
32	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 09:35:36.104413+01	2026-06-26 09:41:43.34618+01	367
33	7	patient@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 09:42:03.309464+01	2026-06-26 09:42:49.263115+01	46
34	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 09:42:58.630944+01	2026-06-26 09:45:27.29062+01	149
35	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 09:45:52.435749+01	2026-06-26 10:08:12.802347+01	1340
36	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:08:22.663205+01	2026-06-26 10:10:46.016552+01	143
37	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:14:45.204855+01	2026-06-26 10:23:50.962795+01	546
38	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:24:00.325122+01	2026-06-26 10:24:28.716762+01	28
39	3	infirmier@csi.cm	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:25:14.96328+01	\N	\N
40	3	infirmier@csi.cm	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:26:08.274876+01	\N	\N
41	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:26:13.167086+01	2026-06-26 10:27:13.250021+01	60
42	3	infirmier@csi.cm	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:27:58.103711+01	\N	\N
43	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:28:09.461372+01	2026-06-26 10:33:54.082128+01	345
44	10	infirmier@mail.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:34:36.773952+01	2026-06-26 10:38:13.800425+01	217
45	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:38:25.231362+01	2026-06-26 10:41:43.25186+01	198
46	11	malik@mail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:42:34.259054+01	2026-06-26 10:44:13.280716+01	99
47	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:44:25.789944+01	2026-06-26 10:47:50.661578+01	205
48	12	eyanga@mail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:48:36.151342+01	2026-06-26 10:51:43.659646+01	188
49	11	malik@mail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:52:05.660238+01	2026-06-26 10:52:48.000078+01	42
50	7	patient@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:53:06.000667+01	2026-06-26 10:57:49.478424+01	283
51	10	infirmier@mail.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:58:03.541911+01	2026-06-26 10:59:19.846886+01	76
52	11	malik@mail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 10:59:31.32885+01	2026-06-26 11:00:10.623544+01	39
53	7	patient@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 11:00:18.913849+01	2026-06-26 11:01:43.53642+01	85
54	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 11:01:50.428673+01	2026-06-26 11:13:26.889742+01	696
55	11	malik@mail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 11:13:35.143532+01	2026-06-26 11:16:51.480045+01	196
56	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 11:16:58.098792+01	2026-06-26 11:21:13.218945+01	255
57	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 11:21:23.785347+01	\N	\N
58	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-06-26 12:57:37.703344+01	\N	\N
59	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-06-29 18:00:24.437041+01	2026-06-29 18:01:36.198929+01	72
60	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-06-29 18:01:43.892697+01	2026-06-29 18:01:56.231122+01	12
61	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-06-29 18:04:04.090638+01	2026-06-29 18:04:46.5764+01	42
62	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-06-29 18:15:13.69314+01	\N	\N
63	20	yann@mail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-06-30 18:09:23.62711+01	2026-06-30 18:11:26.976143+01	123
64	\N	Accueil@csi.com	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-06-30 18:12:30.36061+01	\N	\N
65	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-06-30 18:12:39.714082+01	2026-06-30 18:13:06.676805+01	27
66	11	malik@mail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-06-30 18:13:28.323931+01	2026-06-30 18:14:34.616903+01	66
67	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-06-30 23:55:12.459632+01	2026-07-01 00:08:25.082577+01	793
68	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:08:35.11458+01	2026-07-01 00:08:57.823748+01	23
69	4	laborantin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:09:18.347683+01	2026-07-01 00:09:44.772152+01	26
70	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:10:00.123584+01	2026-07-01 00:11:21.25364+01	81
71	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:11:31.002846+01	2026-07-01 00:19:10.385462+01	459
72	5	pharmacien@csi.cm	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:19:27.713413+01	\N	\N
73	5	pharmacien@csi.cm	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:19:45.482747+01	\N	\N
74	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:20:11.48299+01	2026-07-01 00:20:29.981604+01	18
75	11	malik@mail.com	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:20:57.708494+01	\N	\N
76	11	malik@mail.com	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:21:34.575318+01	\N	\N
77	4	laborantin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:22:05.398323+01	2026-07-01 00:23:50.557652+01	105
78	4	laborantin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:24:18.974288+01	2026-07-01 00:24:47.030429+01	28
79	5	pharmacien@csi.cm	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:25:01.494353+01	\N	\N
80	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:25:30.013758+01	2026-07-01 00:29:00.592761+01	211
81	11	malik@mail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:29:21.215087+01	2026-07-01 00:31:23.147128+01	122
82	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:31:36.382971+01	2026-07-01 00:33:05.539919+01	89
83	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-01 00:33:14.329235+01	\N	\N
84	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-03 21:14:24.411907+01	2026-07-03 22:11:34.965174+01	3431
85	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-03 22:13:52.325276+01	2026-07-03 22:30:59.625498+01	1027
86	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-03 22:32:39.041678+01	2026-07-03 22:40:38.0843+01	479
87	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 08:02:15.676087+01	2026-07-04 08:02:40.061013+01	24
88	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 08:02:50.079182+01	\N	\N
89	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36 Edg/149.0.0.0	2026-07-04 09:43:21.622367+01	\N	\N
90	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 09:44:35.430686+01	2026-07-04 09:46:06.516638+01	91
91	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 09:46:15.052086+01	2026-07-04 10:55:47.915713+01	4173
92	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 10:55:55.153543+01	2026-07-04 11:35:52.173208+01	2397
93	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 11:36:03.468796+01	\N	\N
94	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 16:01:22.210767+01	2026-07-04 16:54:00.784416+01	3159
95	7	patient@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 16:54:16.064171+01	\N	\N
96	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 20:12:41.378799+01	2026-07-04 20:20:03.811067+01	442
97	4	laborantin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 20:20:13.046903+01	2026-07-04 20:22:07.852826+01	115
98	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 20:22:19.883337+01	2026-07-04 20:24:40.589194+01	141
99	7	patient@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 20:25:04.186931+01	2026-07-04 20:25:42.9173+01	39
100	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 20:25:59.342056+01	2026-07-04 20:30:04.232603+01	245
101	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 20:30:18.895462+01	2026-07-04 20:30:38.899084+01	20
102	20	yann@mail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 20:31:08.156611+01	2026-07-04 20:32:16.123377+01	68
103	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-04 20:32:25.108525+01	\N	\N
104	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 13:46:08.696139+01	2026-07-05 13:50:27.410408+01	259
105	21	tedasam3@gmail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 13:54:14.71516+01	2026-07-05 13:58:25.327913+01	251
106	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 13:58:34.442775+01	2026-07-05 14:00:05.413064+01	91
107	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 14:00:27.988826+01	2026-07-05 14:01:54.548146+01	87
108	21	tedasam3@gmail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 14:02:21.874559+01	\N	\N
109	21	tedasam3@gmail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:05:27.470256+01	2026-07-05 17:08:48.464457+01	201
110	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:08:54.242054+01	2026-07-05 17:13:42.04556+01	288
111	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:13:53.084585+01	2026-07-05 17:14:04.92779+01	12
112	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:14:13.654276+01	2026-07-05 17:15:34.912078+01	81
113	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:15:57.659495+01	2026-07-05 17:16:38.96386+01	41
114	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:16:50.434856+01	2026-07-05 17:16:52.576693+01	2
115	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:18:04.674776+01	2026-07-05 17:18:26.078256+01	21
116	21	tedasam3@gmail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:18:31.683254+01	2026-07-05 17:19:16.049322+01	44
117	21	tedasam3@gmail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:19:21.283873+01	2026-07-05 17:19:51.902412+01	31
118	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:19:58.920705+01	2026-07-05 17:20:38.616294+01	40
119	21	tedasam3@gmail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:20:46.571066+01	2026-07-05 17:21:07.815105+01	21
120	21	tedasam3@gmail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:21:24.246689+01	2026-07-05 17:21:32.702658+01	8
121	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:21:37.371787+01	2026-07-05 17:23:02.301467+01	85
122	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:24:10.79024+01	2026-07-05 17:35:28.691913+01	678
123	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:35:43.036623+01	2026-07-05 17:36:53.651792+01	71
124	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:37:02.428835+01	2026-07-05 17:38:05.560293+01	63
125	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-05 17:38:20.868232+01	2026-07-05 17:42:03.872191+01	223
126	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-06 07:31:16.789034+01	2026-07-06 07:33:54.488022+01	158
127	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-06 07:42:00.751437+01	2026-07-06 07:43:11.621558+01	71
128	21	tedasam3@gmail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-06 07:43:27.973607+01	2026-07-06 07:44:00.771583+01	33
129	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-06 07:44:21.174607+01	2026-07-06 07:46:06.186125+01	105
130	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-06 07:46:14.04065+01	2026-07-06 07:47:33.685584+01	80
131	22	Manga@gmail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-06 08:02:36.813112+01	2026-07-06 08:02:52.97428+01	16
132	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-06 08:02:59.897095+01	2026-07-06 08:04:13.751426+01	74
133	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-06 08:04:30.002764+01	2026-07-06 08:05:07.799879+01	38
134	22	Manga@gmail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-06 08:05:11.860125+01	2026-07-06 08:07:22.461251+01	131
135	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36	2026-07-06 08:07:28.809621+01	\N	\N
136	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-14 19:00:39.386937+01	\N	\N
137	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-14 22:44:58.240946+01	2026-07-14 22:50:17.450718+01	319
138	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-14 22:50:57.027168+01	2026-07-14 22:51:12.240402+01	15
139	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-14 22:51:34.367018+01	2026-07-14 22:54:21.756986+01	167
140	5	pharmacien@csi.cm	f	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-14 22:54:39.644045+01	\N	\N
141	4	laborantin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-14 22:55:01.860193+01	2026-07-14 22:55:15.586435+01	14
142	7	patient@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-14 22:55:32.0946+01	2026-07-14 22:57:04.007334+01	92
143	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:14:44.254193+01	2026-07-15 07:15:39.726056+01	55
144	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:15:56.960634+01	2026-07-15 07:16:21.075639+01	24
145	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:16:28.313148+01	2026-07-15 07:17:15.983039+01	48
146	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:17:19.00754+01	2026-07-15 07:18:11.84539+01	53
147	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:24:14.532022+01	2026-07-15 07:26:56.871828+01	162
148	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:27:03.699618+01	2026-07-15 07:27:59.473461+01	56
149	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:28:07.566485+01	2026-07-15 07:28:24.926724+01	17
150	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:28:29.057002+01	2026-07-15 07:29:18.147216+01	49
151	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:34:48.48925+01	2026-07-15 07:37:10.234555+01	142
152	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:37:22.381738+01	2026-07-15 07:37:46.54036+01	24
153	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:37:53.218359+01	2026-07-15 07:40:06.447435+01	133
154	4	laborantin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:40:35.120264+01	2026-07-15 07:40:53.114178+01	18
155	7	patient@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:41:10.086862+01	2026-07-15 07:41:50.846711+01	41
156	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:42:34.447083+01	2026-07-15 07:45:39.033517+01	185
157	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:45:45.61465+01	2026-07-15 07:46:23.765539+01	38
158	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:46:27.982619+01	2026-07-15 07:46:50.120772+01	22
159	2	medecin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:46:55.916594+01	2026-07-15 07:55:22.764995+01	507
160	4	laborantin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:55:35.866628+01	2026-07-15 07:57:54.260865+01	138
161	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:58:03.465893+01	2026-07-15 07:59:08.200795+01	65
162	11	malik@mail.com	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 07:59:42.517251+01	2026-07-15 08:00:34.701677+01	52
163	10	infirmier@mail.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 08:00:55.651106+01	2026-07-15 08:07:21.456304+01	386
164	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 08:07:39.170643+01	2026-07-15 08:11:26.333184+01	227
165	6	accueil@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 08:11:38.466491+01	2026-07-15 08:14:08.68839+01	150
166	1	admin@csi.cm	t	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36	2026-07-15 08:14:21.875798+01	\N	\N
\.


--
-- Data for Name: journal_modifications; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.journal_modifications (id, utilisateur_id, table_concernee, enregistrement_id, action, donnees_avant, donnees_apres, adresse_ip, created_at) FROM stdin;
1	6	patients	4	CREATE	\N	{"nom": "Ndono Sabot", "prenom": "Daniel Elisée", "numeroDossier": "CSI-2026-000004"}	::1	2026-06-25 18:29:41.709606+01
2	2	consultations	2	CREATE	\N	{"diagnostic": "paludisme simple"}	::1	2026-06-26 09:56:47.985969+01
3	2	consultations	3	CREATE	\N	{"diagnostic": "forte fièvre"}	::1	2026-06-26 10:07:55.474278+01
4	1	utilisateurs	3	UPDATE	{"id": 3, "nom": "Tchinda", "role": "infirmier", "sexe": "M", "uuid": "7a8b0cae-75aa-44db-b638-31c2841ed7b4", "email": "infirmier@csi.cm", "prenom": "Paul", "statut": "actif", "adresse": null, "cree_par": null, "matricule": "INF-001", "telephone": "+237699000003", "created_at": "2026-06-25T16:37:27.204Z", "disponible": true, "photo_path": null, "service_id": 2, "specialite": null, "updated_at": "2026-06-26T09:22:04.876Z", "date_naissance": null, "doit_changer_mdp": true, "mot_de_passe_hash": "$2a$10$h.5c/TBveB.IYvCblGVe6eeBSApC89.1aP0MG1I1WDcK80FrNvOAy", "derniere_connexion": null, "mot_de_passe_clair_temp": "ChangeMoi7451!"}	{"nom": "MBEZELLE", "prenom": "CLAIRE", "statut": "actif"}	::1	2026-06-26 10:23:34.419726+01
5	1	utilisateurs	3	UPDATE	\N	{"action": "changement_mot_de_passe_manuel"}	::1	2026-06-26 10:26:46.613003+01
6	1	utilisateurs	10	CREATE	\N	{"nom": "ngono", "role": "infirmier", "email": "infirmier@mail.cm", "prenom": "lucresse", "matricule": "IF-003"}	::1	2026-06-26 10:33:35.642597+01
7	1	utilisateurs	11	CREATE	\N	{"nom": "Malik", "role": "pharmacien", "email": "malik@mail.com", "prenom": "kokan", "matricule": "PHA-002"}	::1	2026-06-26 10:41:34.884375+01
8	11	ordonnances	1	UPDATE	\N	{"statut": "delivree_partielle"}	::1	2026-06-26 10:43:14.758186+01
9	1	utilisateurs	12	CREATE	\N	{"nom": "eyenga", "role": "laborantin", "email": "eyanga@mail.com", "prenom": "mia", "matricule": "LB-002"}	::1	2026-06-26 10:46:43.717491+01
10	1	utilisateurs	1	UPDATE	{"id": 1, "nom": "Kouam", "role": "administrateur", "sexe": "M", "uuid": "6539e6a2-b2c1-41dc-a4f9-e4c35567acc2", "email": "admin@csi.cm", "prenom": "Albert", "statut": "actif", "adresse": null, "cree_par": null, "matricule": "ADM-001", "telephone": "+237699000001", "created_at": "2026-06-25T16:37:27.204Z", "disponible": true, "photo_path": null, "service_id": null, "specialite": null, "updated_at": "2026-06-26T09:44:25.791Z", "date_naissance": null, "doit_changer_mdp": false, "mot_de_passe_hash": "$2a$10$wU/ORiQqZDuEXEIsgJMyP.VCpZPUS9ktJfrEINdRXIF10a7uP3jcC", "derniere_connexion": "2026-06-26T09:44:25.791Z", "mot_de_passe_clair_temp": null}	{"nom": "ELE", "prenom": "LOUISE", "statut": "actif"}	::1	2026-06-26 10:47:30.941226+01
11	12	examens	1	UPDATE	\N	{"resultat": "vous devez faire plus d examen et un bilan de sante"}	::1	2026-06-26 10:51:16.702175+01
12	11	ordonnances	1	UPDATE	\N	{"statut": "delivree_partielle"}	::1	2026-06-26 10:59:52.787138+01
13	1	utilisateurs	2	UPDATE	{"id": 2, "nom": "Mbarga", "role": "medecin", "sexe": "M", "uuid": "c60d4161-3f0d-4fd6-a085-02d406401172", "email": "medecin@csi.cm", "prenom": "Sophie", "statut": "actif", "adresse": null, "cree_par": null, "matricule": "MED-001", "telephone": "+237699000002", "created_at": "2026-06-25T16:37:27.204Z", "disponible": false, "photo_path": null, "service_id": 2, "specialite": "Médecine générale", "updated_at": "2026-06-29T17:01:43.895Z", "date_naissance": null, "doit_changer_mdp": false, "mot_de_passe_hash": "$2a$10$4.T0dQeC65MJ.uS1i4N00uYSndXP.UL.CHlABPZtJfpzuXTjuMsye", "derniere_connexion": "2026-06-29T17:01:43.895Z", "mot_de_passe_clair_temp": null}	{"nom": "EVINA ", "prenom": "METOUTOU", "statut": "actif"}	::1	2026-07-01 00:00:37.865155+01
14	4	examens	2	UPDATE	\N	{"resultat": "nous avons trouver beaucoup d anomalie"}	::1	2026-07-01 00:23:26.320495+01
15	1	utilisateurs	11	UPDATE	\N	{"action": "changement_mot_de_passe_manuel"}	::1	2026-07-01 00:28:29.792651+01
16	11	ordonnances	2	UPDATE	\N	{"statut": "delivree_partielle"}	::1	2026-07-01 00:29:41.913613+01
17	1	utilisateurs	20	UPDATE	\N	{"action": "changement_mot_de_passe_manuel"}	::1	2026-07-04 20:29:37.963062+01
18	6	patients	10	CREATE	\N	{"nom": "Thomas", "prenom": "valdes", "numeroDossier": "CSI-2026-000007"}	::1	2026-07-05 17:34:47.704158+01
19	6	patients	12	CREATE	\N	{"nom": "ADA", "prenom": "nelly", "numeroDossier": "CSI-2026-000009"}	::1	2026-07-14 22:49:22.936575+01
20	4	examens	3	UPDATE	\N	{"resultat": "rien de grave  na été trouve dans son sang"}	::1	2026-07-15 07:57:11.262176+01
21	11	ordonnances	3	UPDATE	\N	{"statut": "delivree_partielle"}	::1	2026-07-15 07:59:58.160692+01
\.


--
-- Data for Name: lignes_facture; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.lignes_facture (id, facture_id, acte_id, designation, quantite, prix_unitaire, montant) FROM stdin;
1	1	\N	Consultation de médecine générale	1	3000.00	3000.00
2	2	1	Consultation de médecine générale	1	3000.00	3000.00
3	3	\N	Test Rapide Paludisme	1	1000.00	1000.00
4	4	1	Consultation de médecine générale	1	3000.00	3000.00
5	5	\N	Amoxicilline 500mg	2	150.00	300.00
6	6	\N	Amoxicilline 500mg	2	150.00	300.00
7	8	\N	Radiographie thoracique	1	10000.00	10000.00
8	9	\N	Test Rapide Paludisme	1	1000.00	1000.00
\.


--
-- Data for Name: lignes_ordonnance; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.lignes_ordonnance (id, ordonnance_id, medicament_id, designation_libre, posologie, quantite_prescrite, duree_traitement, quantite_delivree, created_at) FROM stdin;
2	1	1	\N	1 COMPRIME MATIN ET SOIR	2	7	0	2026-06-26 10:04:09.572837+01
1	1	2	\N	1 COMPRIME MATIN ET SOIR	2	7	4	2026-06-26 10:04:09.572837+01
3	2	4	\N	1 comprime matin et soir 	3	5 jrs	0	2026-07-01 00:16:05.766875+01
4	2	7	vitamine c 	\N	1	3	0	2026-07-01 00:16:05.766875+01
5	3	5	\N	1 COMPRIME MATIN ET SOIR	2	7	0	2026-07-15 07:52:08.504027+01
6	3	1	\N	1 COMPRIME MATIN ET SOIR	1	7	0	2026-07-15 07:52:08.504027+01
\.


--
-- Data for Name: lits; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.lits (id, chambre_id, numero, statut, created_at) FROM stdin;
3	1	3	disponible	2026-06-25 17:37:27.204548+01
4	1	4	disponible	2026-06-25 17:37:27.204548+01
5	2	1	disponible	2026-06-25 17:37:27.204548+01
6	2	2	disponible	2026-06-25 17:37:27.204548+01
7	2	3	disponible	2026-06-25 17:37:27.204548+01
8	2	4	disponible	2026-06-25 17:37:27.204548+01
10	3	2	disponible	2026-06-25 17:37:27.204548+01
11	3	3	disponible	2026-06-25 17:37:27.204548+01
12	3	4	disponible	2026-06-25 17:37:27.204548+01
1	1	1	occupe	2026-06-25 17:37:27.204548+01
9	3	1	occupe	2026-06-25 17:37:27.204548+01
2	1	2	occupe	2026-06-25 17:37:27.204548+01
\.


--
-- Data for Name: maladies_chroniques_patient; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.maladies_chroniques_patient (id, dossier_id, libelle, date_diagnostic, traitement_en_cours, saisi_par, created_at) FROM stdin;
\.


--
-- Data for Name: medicaments; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.medicaments (id, code, nom, dci, forme, dosage, unite, prix_unitaire, seuil_alerte, quantite_stock, fournisseur, actif, created_at, updated_at) FROM stdin;
1	PARA500	Paracétamol 500mg	Paracétamol	Comprimé	500mg	comprimé	50.00	100	200	\N	t	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01
3	IBU400	Ibuprofène 400mg	Ibuprofène	Comprimé	400mg	comprimé	100.00	60	120	\N	t	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01
4	METF850	Metformine 850mg	Metformine	Comprimé	850mg	comprimé	200.00	40	60	\N	t	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01
5	ARTEM80	Artéméther/Luméfantrine 80/480mg	Artéméther	Comprimé	80/480mg	boîte de 24	1200.00	20	35	\N	t	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01
6	ORS	Sels de Réhydratation Orale	SRO	Sachet	1L	sachet	100.00	150	200	\N	t	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01
8	DOLIPRANE_SIROP	Doliprane Sirop 2,4%	Paracétamol	Sirop	2,4%	flacon 100ml	1500.00	15	25	\N	t	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01
2	AMOX500	Amoxicilline 500mg	Amoxicilline	Gélule	500mg	gélule	150.00	50	79	\N	t	2026-06-25 17:37:27.204548+01	2026-07-01 00:30:22.938403+01
7	VIT_C	Vitamine C 500mg	Acide ascorbique	Comprimé effervescent	500mg	tube 20	500.00	30	64	\N	t	2026-06-25 17:37:27.204548+01	2026-07-01 00:30:47.220455+01
\.


--
-- Data for Name: mouvements_stock; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.mouvements_stock (id, medicament_id, type_mouvement, quantite, stock_avant, stock_apres, motif, effectue_par, created_at) FROM stdin;
1	2	sortie	2	80	78	Délivrance ordonnance ORD-2026-000001	11	2026-06-26 10:43:14.695249+01
2	7	entree	1	60	61	\N	11	2026-06-26 10:43:48.997184+01
3	2	sortie	2	78	76	Délivrance ordonnance ORD-2026-000001	11	2026-06-26 10:59:52.748443+01
4	2	entree	3	76	79	\N	11	2026-07-01 00:30:22.938403+01
5	7	entree	3	61	64	\N	11	2026-07-01 00:30:47.220455+01
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.notifications (id, destinataire_utilisateur_id, destinataire_patient_id, canal, titre, message, lien, lue, envoyee, date_envoi, created_at) FROM stdin;
3	\N	1	systeme	Ordonnance partiellement délivrée	Votre ordonnance ORD-2026-000001 a été partiellement délivrée à la pharmacie.	/patient/ordonnances	f	t	2026-06-26 10:43:14.762433+01	2026-06-26 10:43:14.762433+01
5	\N	1	systeme	Ordonnance partiellement délivrée	Votre ordonnance ORD-2026-000001 a été partiellement délivrée à la pharmacie.	/patient/ordonnances	f	t	2026-06-26 10:59:52.790796+01	2026-06-26 10:59:52.790796+01
6	10	\N	systeme	Dossier patient reçu	Marie Nkodo (Accueil) vous a transmis un dossier patient pour examen.	/registre/patient/1	f	t	2026-06-26 11:07:27.011338+01	2026-06-26 11:07:27.011338+01
1	6	\N	systeme	Nouvelle réservation en ligne	ALINE EYENGA a réservé en ligne pour le service Médecine générale (25/06/2026 à 14:30). À router vers un médecin disponible.	/accueil/rendez-vous/a-router	t	t	2026-06-25 18:18:51.817319+01	2026-06-25 18:18:51.817319+01
4	6	\N	systeme	Nouvelle réservation en ligne	Emmanuel ada a réservé en ligne pour le service Urgences (02/07/2026 à 16:30). À router vers un médecin disponible.	/accueil/rendez-vous/a-router	t	t	2026-06-26 10:56:14.086927+01	2026-06-26 10:56:14.086927+01
7	10	\N	systeme	Dossier patient reçu	Marie Nkodo (Accueil) vous a transmis un dossier patient pour examen.	/registre/patient/1	f	t	2026-06-26 11:23:38.692751+01	2026-06-26 11:23:38.692751+01
8	6	\N	systeme	Nouvelle réservation en ligne	LOUISE ELE a réservé en ligne pour le service Cardiologie (01/07/2026 à 17:00). À router vers un médecin disponible.	/accueil/rendez-vous/a-router	t	t	2026-06-29 18:14:51.985909+01	2026-06-29 18:14:51.985909+01
10	3	\N	systeme	Dossier patient reçu	LOUISE ELE (Accueil) vous a transmis un dossier patient pour examen.	/registre/patient/8	f	t	2026-07-01 00:04:14.073418+01	2026-07-01 00:04:14.073418+01
11	\N	8	systeme	Ordonnance partiellement délivrée	Votre ordonnance ORD-2026-000002 a été partiellement délivrée à la pharmacie.	/patient/ordonnances	f	t	2026-07-01 00:29:41.919317+01	2026-07-01 00:29:41.919317+01
12	4	\N	systeme	Dossier patient reçu	LOUISE ELE (Accueil) vous a transmis un dossier patient pour examen.	/registre/patient/1	f	t	2026-07-04 20:19:51.741164+01	2026-07-04 20:19:51.741164+01
14	\N	1	systeme	Résultat disponible	Vos résultats pour "Test Rapide Paludisme" sont disponibles dans votre espace.	/patient/dossier	f	t	2026-07-04 20:21:30.778516+01	2026-07-04 20:21:30.778516+01
16	\N	8	systeme	Résultat disponible	Vos résultats pour "Radiographie thoracique" sont disponibles dans votre espace.	/patient/dossier	f	t	2026-07-04 20:21:35.484785+01	2026-07-04 20:21:35.484785+01
17	6	\N	systeme	Nouvelle réservation en ligne	Yvanel Temo a réservé en ligne pour le service Médecine générale (06/07/2026 à 09:00). À router vers un médecin disponible.	/accueil/rendez-vous/a-router	f	t	2026-07-05 13:45:03.565867+01	2026-07-05 13:45:03.565867+01
18	6	\N	systeme	Nouvelle réservation en ligne	Yvanel Temo  a réservé en ligne pour le service Gynécologie / Maternité (06/07/2026 à 09:30). À router vers un médecin disponible.	/accueil/rendez-vous/a-router	f	t	2026-07-05 13:57:11.563163+01	2026-07-05 13:57:11.563163+01
2	2	\N	systeme	⚠️ Paramètres vitaux anormaux	Daniel Elisée Ndono Sabot présente des valeurs préoccupantes : Saturation O2 basse : -15% | Pouls anormal : 4 bpm	/medecin/patients/4	t	t	2026-06-26 10:36:47.408584+01	2026-06-26 10:36:47.408584+01
9	2	\N	systeme	Nouvelle affectation temporaire	Vous avez été affecté temporairement en tant que medecin du 01/07/2026 00:02 au 11/10/2026 00:03.	/medecin/dashboard	t	t	2026-07-01 00:03:20.939379+01	2026-07-01 00:03:20.939379+01
13	2	\N	systeme	⚠️ Résultat critique disponible	Le résultat de "Test Rapide Paludisme" pour votre patient est maintenant validé et consultable. RÉSULTAT CRITIQUE — vérification urgente recommandée.	/medecin/patients/1	t	t	2026-07-04 20:21:30.775423+01	2026-07-04 20:21:30.775423+01
15	2	\N	systeme	⚠️ Résultat critique disponible	Le résultat de "Radiographie thoracique" pour votre patient est maintenant validé et consultable. RÉSULTAT CRITIQUE — vérification urgente recommandée.	/medecin/patients/8	t	t	2026-07-04 20:21:35.480634+01	2026-07-04 20:21:35.480634+01
19	6	\N	systeme	Nouvelle réservation en ligne	Yvanel Temo  a réservé en ligne pour le service Médecine générale (05/07/2026 à 17:00). À router vers un médecin disponible.	/accueil/rendez-vous/a-router	f	t	2026-07-05 17:08:27.353754+01	2026-07-05 17:08:27.353754+01
20	6	\N	systeme	Nouvelle réservation en ligne	MEDJO Manga a réservé en ligne pour le service Médecine générale (06/07/2026 à 10:00). À router vers un médecin disponible.	/accueil/rendez-vous/a-router	f	t	2026-07-06 07:58:58.844632+01	2026-07-06 07:58:58.844632+01
21	6	\N	systeme	Nouvelle réservation en ligne	MEDJO Manga a réservé en ligne pour le service Médecine générale (06/07/2026 à 10:00). À router vers un médecin disponible.	/accueil/rendez-vous/a-router	f	t	2026-07-06 08:06:45.48838+01	2026-07-06 08:06:45.48838+01
22	6	\N	systeme	Nouvelle réservation en ligne	nelly ADA a réservé en ligne pour le service Médecine générale (15/07/2026 à 17:00). À router vers un médecin disponible.	/accueil/rendez-vous/a-router	f	t	2026-07-15 07:23:55.553302+01	2026-07-15 07:23:55.553302+01
23	6	\N	systeme	Nouvelle réservation en ligne	yann DAVID a réservé en ligne pour le service Cardiologie (16/07/2026 à 10:00). À router vers un médecin disponible.	/accueil/rendez-vous/a-router	f	t	2026-07-15 07:34:38.673742+01	2026-07-15 07:34:38.673742+01
24	2	\N	systeme	Nouvelle affectation temporaire	Vous avez été affecté temporairement en tant que medecin du 15/07/2026 07:39 au 15/07/2026 07:38.	/medecin/dashboard	f	t	2026-07-15 07:39:21.211261+01	2026-07-15 07:39:21.211261+01
25	2	\N	systeme	⚠️ Résultat critique disponible	Le résultat de "Test Rapide Paludisme" pour votre patient est maintenant validé et consultable. RÉSULTAT CRITIQUE — vérification urgente recommandée.	/medecin/patients/13	f	t	2026-07-15 07:57:25.317793+01	2026-07-15 07:57:25.317793+01
26	\N	13	systeme	Résultat disponible	Vos résultats pour "Test Rapide Paludisme" sont disponibles dans votre espace.	/patient/dossier	f	t	2026-07-15 07:57:25.319853+01	2026-07-15 07:57:25.319853+01
27	\N	13	systeme	Ordonnance partiellement délivrée	Votre ordonnance ORD-2026-000003 a été partiellement délivrée à la pharmacie.	/patient/ordonnances	f	t	2026-07-15 07:59:58.163385+01	2026-07-15 07:59:58.163385+01
28	2	\N	systeme	⚠️ Paramètres vitaux anormaux	Daniel Elisée Ndono Sabot présente des valeurs préoccupantes : Saturation O2 basse : -3% | Pouls anormal : 2 bpm	/medecin/patients/4	f	t	2026-07-15 08:03:53.153419+01	2026-07-15 08:03:53.153419+01
29	2	\N	systeme	Dossier patient reçu	LOUISE ELE (Accueil) vous a transmis un dossier patient pour examen.	/registre/patient/13	f	t	2026-07-15 08:11:06.955652+01	2026-07-15 08:11:06.955652+01
\.


--
-- Data for Name: ordonnances; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.ordonnances (id, uuid, numero_ordonnance, patient_id, medecin_id, consultation_id, date_emission, statut, validee_par, date_validation, observations, pdf_path, created_at, updated_at) FROM stdin;
1	cbb37384-76c2-4740-a6ac-a328decadcdf	ORD-2026-000001	1	2	\N	2026-06-26 10:04:09.572837+01	delivree_partielle	\N	\N	il ya eu une amélioration	/uploads/ordonnances/ordonnance_ORD-2026-000001.pdf	2026-06-26 10:04:09.572837+01	2026-06-26 10:59:52.748443+01
2	5fae6018-ba55-43f9-9904-1a53d52b19fd	ORD-2026-000002	8	2	\N	2026-07-01 00:16:05.766875+01	delivree_partielle	\N	\N	\N	/uploads/ordonnances/ordonnance_ORD-2026-000002.pdf	2026-07-01 00:16:05.766875+01	2026-07-01 00:29:41.895201+01
3	a2f0d352-bb7f-4088-940e-1c7259886974	ORD-2026-000003	13	2	\N	2026-07-15 07:52:08.504027+01	delivree_partielle	\N	\N	il chauffe trop	/uploads/ordonnances/ordonnance_ORD-2026-000003.pdf	2026-07-15 07:52:08.504027+01	2026-07-15 07:59:58.146304+01
\.


--
-- Data for Name: paiements; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.paiements (id, uuid, numero_recu, facture_id, patient_id, montant, mode, reference_transaction, encaisse_par, pdf_path, created_at) FROM stdin;
1	a8e55251-9d1a-499b-af18-18be28f318dc	REC-2026-000001	1	1	3000.00	especes	\N	6	\N	2026-06-25 17:37:27.204548+01
2	c4012632-3839-4375-aead-456d5d4dfd16	REC-2026-000002	6	1	300.00	especes	\N	6	/uploads/recus/recu_REC-2026-000002.pdf	2026-06-26 11:02:19.289218+01
3	f05a8041-65ee-4e74-8823-b7b91eec23d9	REC-2026-000003	5	1	300.00	especes	\N	6	/uploads/recus/recu_REC-2026-000003.pdf	2026-06-26 11:02:30.190963+01
4	f7e025f9-dc79-42d6-a4f0-5b779b50de90	REC-2026-000004	2	1	3000.00	especes	\N	6	/uploads/recus/recu_REC-2026-000004.pdf	2026-06-26 11:02:37.613032+01
5	36ace991-6b8a-4efd-ab2c-674c6a7093e7	REC-2026-000005	8	8	10000.00	mobile_money	\N	6	/uploads/recus/recu_REC-2026-000005.pdf	2026-07-01 00:32:30.57057+01
6	888b6690-2a65-4c56-a612-088bdcaed98f	REC-2026-000006	9	13	1000.00	mobile_money	\N	6	/uploads/recus/recu_REC-2026-000006.pdf	2026-07-15 08:13:00.454234+01
\.


--
-- Data for Name: parametres_systeme; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.parametres_systeme (cle, valeur, description, updated_at) FROM stdin;
NOM_ETABLISSEMENT	Centre de Santé Intégré de Nkolfoulou	Nom officiel de l'établissement	2026-06-25 17:37:27.204548+01
ADRESSE	Nkolfoulou, Yaoundé, Cameroun	Adresse postale	2026-06-25 17:37:27.204548+01
EMAIL	contact@csi-nkolfoulou.cm	Email de contact	2026-06-25 17:37:27.204548+01
HORAIRES	Lun-Ven : 07h30-18h00 | Sam : 07h30-13h00 | Dim : Urgences uniquement	Horaires d'ouverture	2026-06-25 17:37:27.204548+01
SESSION_TIMEOUT_MIN	15	Délai d'inactivité avant déconnexion automatique (minutes)	2026-06-25 17:37:27.204548+01
MONNAIE	FCFA	Devise utilisée pour la facturation	2026-06-25 17:37:27.204548+01
TELEPHONE	+237 670702743	Numéro de téléphone principal	2026-07-01 00:08:14.495769+01
\.


--
-- Data for Name: parametres_vitaux; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.parametres_vitaux (id, patient_id, releve_par, temperature, tension_systolique, tension_diastolique, pouls, frequence_respiratoire, saturation_oxygene, poids, taille, glycemie, observations, created_at) FROM stdin;
1	4	10	-4.9	-26	-37	4	-14	-15	-3.50	1.40	0.08	pas normal	2026-06-26 10:36:47.370986+01
2	4	10	1.7	4	-4	2	4	-3	5.30	1.30	0.05	pas normal	2026-07-15 08:03:53.148178+01
\.


--
-- Data for Name: patients; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.patients (id, uuid, numero_dossier, utilisateur_id, nom, prenom, sexe, date_naissance, lieu_naissance, telephone, telephone_secondaire, email, adresse, ville, profession, situation_matrimoniale, groupe_sanguin, personne_a_contacter, telephone_contact_urgence, type_piece_identite, numero_piece_identite, assurance, numero_assurance, qr_code_path, photo_path, enregistre_par, actif, created_at, updated_at) FROM stdin;
1	023bafc0-c0e4-439c-a2a7-749549c7e8af	CSI-2026-000001	7	Fouda	Emmanuel	M	1985-06-15	\N	+237699000007	\N	patient@csi.cm	\N	Yaoundé	\N	\N	O+	\N	\N	\N	\N	\N	\N	/uploads/qrcodes/qr_023bafc0-c0e4-439c-a2a7-749549c7e8af.png	\N	6	t	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01
2	f267bca4-facf-42bf-9cc7-57864a6cf2f4	CSI-2026-000002	\N	Atangana	Cécile	F	1992-03-22	\N	+237699000010	\N	cecile.atangana@gmail.com	\N	Yaoundé	\N	\N	A+	\N	\N	\N	\N	\N	\N	/uploads/qrcodes/qr_f267bca4-facf-42bf-9cc7-57864a6cf2f4.png	\N	6	t	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01
3	0bbd57bd-ef87-47ae-8e4c-df4bf4f8cab5	CSI-2026-000003	\N	Mebo	Thomas	M	2015-11-08	\N	+237699000011	\N	\N	\N	Yaoundé	\N	\N	B+	\N	\N	\N	\N	\N	\N	/uploads/qrcodes/qr_0bbd57bd-ef87-47ae-8e4c-df4bf4f8cab5.png	\N	6	t	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01
4	999c0e19-9dc4-4fad-811b-47aa4694c7d6	CSI-2026-000004	\N	Ndono Sabot	Daniel Elisée	M	2006-07-21	Yaoundé	+237  691174974	699983839	ndonosdaniel@gmail.com	Nkoabang	Bertoua	Etudiant	divorce	A-	Mon ex-femme	678900954	CNI	HU8890	\N	\N	/uploads/qrcodes/qr_999c0e19-9dc4-4fad-811b-47aa4694c7d6.png	\N	6	t	2026-06-25 18:29:41.547774+01	2026-06-25 18:29:41.688957+01
8	23fd0245-616b-47d8-a857-f852c3bc844f	CSI-2026-000005	20	yann	 ele 	F	2014-01-30	\N	656646797	\N	yann@mail.com	soa 	\N	\N	\N	A+	\N	\N	\N	\N	\N	\N	/uploads/qrcodes/qr_23fd0245-616b-47d8-a857-f852c3bc844f.png	\N	\N	t	2026-06-30 18:08:14.519674+01	2026-06-30 18:08:14.953846+01
9	4d9b4385-6bad-4448-a023-7a0b44db0cca	CSI-2026-000006	21	Temo 	Yvanel	F	2002-02-12	\N	698924752	\N	tedasam3@gmail.com	Nkoabang	\N	\N	\N	O+	\N	\N	\N	\N	\N	\N	/uploads/qrcodes/qr_4d9b4385-6bad-4448-a023-7a0b44db0cca.png	\N	\N	t	2026-07-05 13:54:06.320379+01	2026-07-05 13:54:06.65092+01
10	4366c31d-623a-4ccb-a423-b6ced19e1e68	CSI-2026-000007	\N	Thomas	valdes	M	2019-03-05	Yaoundé	+237690876545	677895698	Thomas@gmail.com	yaounde , eleveur	yaounde	Ingenieur	celibataire	AB-	MA Mere	689675847	CNI	KIT223	\N	\N	/uploads/qrcodes/qr_4366c31d-623a-4ccb-a423-b6ced19e1e68.png	\N	6	t	2026-07-05 17:34:47.588477+01	2026-07-05 17:34:47.684874+01
11	da0c14f9-f5cf-4e96-b530-0c2ff2e2a08d	CSI-2026-000008	22	Manga	MEDJO	M	1994-06-06	\N	657896757	\N	manga@gmail.com	yaounde , eleveur	\N	\N	\N	AB+	\N	\N	\N	\N	\N	\N	/uploads/qrcodes/qr_da0c14f9-f5cf-4e96-b530-0c2ff2e2a08d.png	\N	\N	t	2026-07-06 08:02:30.814052+01	2026-07-06 08:02:31.197767+01
12	7148997f-68df-4e16-a9ef-a690390e2957	CSI-2026-000009	\N	ADA	nelly	F	2005-08-22	\N	670702743	\N	\N	yaounde , eleveur	SOA	Etudiant	celibataire	B-	MA Mere	6345678909	acte_naissance	KIT442	\N	\N	/uploads/qrcodes/qr_7148997f-68df-4e16-a9ef-a690390e2957.png	\N	6	t	2026-07-14 22:49:22.845787+01	2026-07-14 22:49:22.933882+01
13	4b751e8f-ac19-4e90-b928-3dda720a8632	CSI-2026-000010	23	DAVID	yann	M	2011-01-15	\N	656646897	\N	david@gmail.com	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	/uploads/qrcodes/qr_4b751e8f-ac19-4e90-b928-3dda720a8632.png	\N	\N	t	2026-07-15 07:34:38.384413+01	2026-07-15 07:34:38.623048+01
\.


--
-- Data for Name: questionnaires_service; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.questionnaires_service (id, service_id, question, type_reponse, options_choix, ordre, actif) FROM stdin;
\.


--
-- Data for Name: recommandations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.recommandations (id, patient_id, medecin_id, consultation_id, contenu, created_at) FROM stdin;
\.


--
-- Data for Name: registre_documentaire; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.registre_documentaire (id, patient_id, type_action, service_destinataire_id, utilisateur_destinataire_id, effectue_par, details, created_at) FROM stdin;
1	1	consultation_dossier	\N	\N	6	Consultation de la trace complète via le registre documentaire	2026-06-26 11:03:01.117326+01
2	1	export_pdf	\N	\N	6	Export PDF de la trace complète	2026-06-26 11:05:12.746767+01
3	1	export_pdf	\N	\N	6	Export PDF de la trace complète	2026-06-26 11:06:51.792834+01
4	1	envoi_service	10	10	6	examen	2026-06-26 11:07:26.976366+01
5	1	consultation_dossier	\N	\N	6	Consultation de la trace complète via le registre documentaire	2026-06-26 11:07:27.30009+01
6	1	consultation_dossier	\N	\N	6	Consultation de la trace complète via le registre documentaire	2026-06-26 11:22:09.672171+01
7	1	envoi_service	10	10	6	Dossier transmis pour examen/vérification	2026-06-26 11:23:38.670085+01
8	1	consultation_dossier	\N	\N	6	Consultation de la trace complète via le registre documentaire	2026-06-26 11:23:38.880729+01
9	1	export_pdf	\N	\N	6	Export PDF de la trace complète	2026-06-26 11:23:42.693207+01
10	8	consultation_dossier	\N	\N	1	Consultation de la trace complète via le registre documentaire	2026-07-01 00:03:55.353355+01
11	8	envoi_service	10	3	1	Dossier transmis pour examen/vérification	2026-07-01 00:04:14.069979+01
12	8	consultation_dossier	\N	\N	1	Consultation de la trace complète via le registre documentaire	2026-07-01 00:04:14.135325+01
13	8	consultation_dossier	\N	\N	1	Consultation de la trace complète via le registre documentaire	2026-07-01 00:33:59.366686+01
14	8	export_pdf	\N	\N	1	Export PDF de la trace complète	2026-07-01 00:35:04.516888+01
15	8	consultation_dossier	\N	\N	6	Consultation de la trace complète via le registre documentaire	2026-07-04 16:31:44.506135+01
16	8	export_pdf	\N	\N	6	Export PDF de la trace complète	2026-07-04 16:34:04.894689+01
17	1	consultation_dossier	\N	\N	1	Consultation de la trace complète via le registre documentaire	2026-07-04 20:17:46.481853+01
18	1	consultation_dossier	\N	\N	1	Consultation de la trace complète via le registre documentaire	2026-07-04 20:19:27.537933+01
19	1	envoi_service	10	4	1	examen	2026-07-04 20:19:51.721679+01
20	1	consultation_dossier	\N	\N	1	Consultation de la trace complète via le registre documentaire	2026-07-04 20:19:51.796262+01
21	8	consultation_dossier	\N	\N	1	Consultation de la trace complète via le registre documentaire	2026-07-04 20:28:01.500429+01
22	4	consultation_dossier	\N	\N	6	Consultation de la trace complète via le registre documentaire	2026-07-14 19:04:16.910005+01
23	8	consultation_dossier	\N	\N	6	Consultation de la trace complète via le registre documentaire	2026-07-14 19:26:37.559557+01
24	1	export_pdf	\N	\N	7	Dossier médical téléchargé par le patient lui-même (N° CSI-2026-000001)	2026-07-14 22:55:50.940505+01
25	13	consultation_dossier	\N	\N	1	Consultation de la trace complète via le registre documentaire	2026-07-15 08:08:46.380599+01
26	13	envoi_service	\N	2	1	vérification de l état du patient	2026-07-15 08:11:06.935737+01
27	13	consultation_dossier	\N	\N	1	Consultation de la trace complète via le registre documentaire	2026-07-15 08:11:07.174661+01
\.


--
-- Data for Name: rendez_vous; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.rendez_vous (id, uuid, patient_id, nom_provisoire, prenom_provisoire, telephone_provisoire, email_provisoire, date_naissance_provisoire, medecin_id, service_id, type_rdv, date_heure, duree_minutes, motif, reponses_questionnaire, service_suggere_id, score_orientation, statut, numero_file, cree_par, notes_internes, created_at, updated_at, route_par, date_routage, origine) FROM stdin;
1	0dfa0554-7642-4d55-a812-c243b5929e41	1	\N	\N	\N	\N	\N	2	2	presentiel	2026-06-25 09:00:00.961+01	20	Fièvre et toux depuis 2 jours	\N	\N	\N	confirme	1	\N	\N	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01	\N	\N	en_ligne
3	81a11ffc-b46f-46c1-a5ac-63f50731d14e	1	\N	\N	\N	\N	\N	2	2	presentiel	2026-06-18 09:37:27.961+01	20	Douleurs abdominales	\N	\N	\N	termine	\N	\N	\N	2026-06-25 17:37:27.204548+01	2026-06-25 17:37:27.204548+01	\N	\N	en_ligne
4	75a3f7ef-8c8f-43d9-b423-a38a318e7eb0	\N	EYENGA	ALINE	656646897	eyenga@mail.com	2009-01-25	\N	2	teleconsultation	2026-06-25 14:30:00+01	20	Fièvre et toux depuis 3 jours	{"fievre_generale": "oui", "traitement_en_cours": "NON", "duree_symptomes_general": "2"}	2	{"MEDECINE_GENERALE": 3}	confirme	3	\N	Médecin souhaité par le patient (id 2) — à confirmer par l'accueil.	2026-06-25 18:18:49.748712+01	2026-06-25 18:31:16.941311+01	\N	\N	en_ligne
2	3b6cb06c-4a34-4f1b-ba13-3a292a38f833	2	\N	\N	\N	\N	\N	2	2	presentiel	2026-06-25 10:30:00.961+01	20	Consultation de routine	\N	\N	\N	termine	2	\N	\N	2026-06-25 17:37:27.204548+01	2026-06-26 10:07:55.436439+01	\N	\N	en_ligne
5	a2d8bc13-4c78-42cc-aefe-b15d2eb62f68	1	ada	Emmanuel	+237699000007	patient@csi.cm	2002-08-14	\N	1	presentiel	2026-07-02 16:30:00+01	20	Fièvre et toux depuis 3 jours	{"depuis_quand": "7", "gravite_percue": "grave"}	1	{"MEDECINE_GENERALE": 3}	a_router	1	\N	\N	2026-06-26 10:56:12.164954+01	2026-06-26 10:56:12.164954+01	\N	\N	en_ligne
9	94df07d1-5e4f-4c67-aabd-b7651d1abbbf	\N	ELE	LOUISE	656646897	louise@mail.com	2009-11-29	\N	3	teleconsultation	2026-07-01 17:00:00+01	20	Douleur poitrine et essoufflement	{"fumeur": "non", "duree_douleur": "2", "medicaments_actuels": "NON", "antecedents_cardiaques": "non"}	3	{"CARDIOLOGIE": 2}	absent	1	\N	\N	2026-06-29 18:14:48.903891+01	2026-07-01 00:11:04.72121+01	\N	\N	en_ligne
10	89978205-1995-4b34-92ef-9c59025e79a4	\N	Temo	Yvanel	698924752	tedasam3@gmail.com	2002-02-12	\N	2	presentiel	2026-07-06 09:00:00+01	20	Fièvre et toux depuis 3 jours	{"fievre_generale": "oui", "traitement_en_cours": "NON", "duree_symptomes_general": "3"}	2	{"MEDECINE_GENERALE": 3}	confirme	1	\N	Médecin souhaité par le patient (id 2) — à confirmer par l'accueil selon disponibilité.	2026-07-05 13:45:03.481704+01	2026-07-05 13:46:58.88677+01	\N	\N	en_ligne
11	6585fe18-4325-4f5c-b06d-871016b53003	9	Temo 	Yvanel	698924752	tedasam3@gmail.com	2002-02-11	\N	4	presentiel	2026-07-06 09:30:00+01	20	Grossesse, suivi prénatal	{"enceinte": "oui", "mois_grossesse": "3", "dernieres_regles": "2026-04-05", "accouchements_anterieurs": "oui"}	4	{"ORTHOPEDIE": 1, "GYNECOLOGIE": 3}	confirme	1	\N	\N	2026-07-05 13:57:11.505616+01	2026-07-05 13:59:01.226773+01	\N	\N	en_ligne
12	3d1f3780-dcc9-4654-895a-a35983497e80	9	Temo 	Yvanel	698924752	tedasam3@gmail.com	2002-02-11	\N	2	presentiel	2026-07-05 17:00:00+01	20	Fièvre et toux depuis 3 jours	{"fievre_generale": "oui", "traitement_en_cours": "NON", "duree_symptomes_general": "3"}	2	{"MEDECINE_GENERALE": 3}	en_cours	1	\N	Médecin souhaité par le patient (id 2) — à confirmer par l'accueil selon disponibilité.	2026-07-05 17:08:27.294776+01	2026-07-05 17:20:27.115842+01	\N	\N	en_ligne
13	2b167ba8-1d52-4633-8d03-ea908ec22f4e	\N	Manga	MEDJO	657897657	Manga@gmail.com	1994-06-06	\N	2	presentiel	2026-07-06 10:00:00+01	20	Fièvre et toux depuis 3 jours	{"fievre_generale": "oui", "traitement_en_cours": "NON", "duree_symptomes_general": "3"}	2	{"MEDECINE_GENERALE": 3}	confirme	2	\N	Médecin souhaité par le patient (id 2) — à confirmer par l'accueil selon disponibilité.	2026-07-06 07:58:58.80365+01	2026-07-06 08:04:54.481114+01	\N	\N	en_ligne
14	1053a82c-ec27-472d-b2d2-5169598cc68b	11	Manga	MEDJO	657896757	manga@gmail.com	1994-06-05	\N	2	presentiel	2026-07-06 10:00:00+01	20	Fièvre et toux depuis 3 jours	{"fievre_generale": "oui", "traitement_en_cours": "NON", "duree_symptomes_general": "3"}	2	{"MEDECINE_GENERALE": 3}	a_router	3	\N	Médecin souhaité par le patient (id 2) — à confirmer par l'accueil selon disponibilité.	2026-07-06 08:06:45.421187+01	2026-07-06 08:06:45.421187+01	\N	\N	en_ligne
15	fa5bbdc4-d653-45be-bd01-2a9bf0ac6f98	4	ADA	nelly	+237  691174974		2009-08-22	\N	2	teleconsultation	2026-07-15 17:00:00+01	20	Fièvre et toux depuis 3 jours	{"fievre_generale": "oui", "traitement_en_cours": "NON", "duree_symptomes_general": ""}	2	{"MEDECINE_GENERALE": 3}	a_router	1	\N	Médecin souhaité par le patient (id 2) — à confirmer par l'accueil selon disponibilité.	2026-07-15 07:23:55.539888+01	2026-07-15 07:23:55.539888+01	\N	\N	en_ligne
16	4ad78069-7e4f-420a-aaad-92dc089392f2	13	DAVID	yann	656646897	david@gmail.com	2011-01-15	\N	3	presentiel	2026-07-16 10:00:00+01	20	Douleur thoracique et essoufflement	{"fumeur": "non", "duree_douleur": "2", "medicaments_actuels": "NON", "antecedents_cardiaques": "non"}	3	{"CARDIOLOGIE": 2}	a_router	1	\N	\N	2026-07-15 07:34:38.635189+01	2026-07-15 07:34:38.635189+01	\N	\N	en_ligne
\.


--
-- Data for Name: sauvegardes; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.sauvegardes (id, nom_fichier, taille_octets, declenchee_par, type_sauvegarde, succes, message, created_at) FROM stdin;
1	backup_hopital_nkolfoulou_2026-07-01_00-07-47.sql	163919	1	manuelle	t	Sauvegarde effectuée avec succès.	2026-07-01 00:07:48.639726+01
\.


--
-- Data for Name: sequence_dossiers; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.sequence_dossiers (annee, dernier_numero) FROM stdin;
2026	10
\.


--
-- Data for Name: services; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.services (id, code, nom, description, mots_cles, actif, created_at) FROM stdin;
1	URGENCES	Urgences	Prise en charge des urgences médicales 24h/24	{urgence,urgent,accident,hemorragie,inconscient}	t	2026-06-25 17:37:27.204548+01
2	MEDECINE_GENERALE	Médecine générale	Consultations générales, bilans de santé, prescriptions	{fievre,toux,rhume,grippe,fatigue}	t	2026-06-25 17:37:27.204548+01
3	CARDIOLOGIE	Cardiologie	Maladies cardiaques, hypertension, ECG	{coeur,poitrine,cardiaque,palpitation,tension}	t	2026-06-25 17:37:27.204548+01
4	GYNECOLOGIE	Gynécologie / Maternité	Suivi grossesse, gynécologie, maternité	{grossesse,enceinte,gyneco,regles,maternite}	t	2026-06-25 17:37:27.204548+01
5	PEDIATRIE	Pédiatrie	Soins aux enfants de 0 à 15 ans, vaccinations	{enfant,bebe,nourrisson,pediatrique}	t	2026-06-25 17:37:27.204548+01
6	OPHTALMOLOGIE	Ophtalmologie	Troubles de la vision, pathologies oculaires	{vue,oeil,yeux,vision,lunettes}	t	2026-06-25 17:37:27.204548+01
7	ORTHOPEDIE	Orthopédie	Fractures, entorses, chirurgie ostéo-articulaire	{fracture,entorse,articulation,genou,dos}	t	2026-06-25 17:37:27.204548+01
8	NEUROLOGIE	Neurologie	Maladies du système nerveux, migraines, épilepsie	{migraine,vertige,epilepsie,paralysie,cephalee}	t	2026-06-25 17:37:27.204548+01
9	PSYCHIATRIE	Psychiatrie	Santé mentale, dépression, anxiété	{anxiete,depression,stress,insomnie,angoisse}	t	2026-06-25 17:37:27.204548+01
10	LABORATOIRE	Laboratoire	Analyses biologiques, bilans sanguins, sérologie	{analyse,"prise de sang",bilan,test}	t	2026-06-25 17:37:27.204548+01
\.


--
-- Data for Name: session; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.session (sid, sess, expire) FROM stdin;
-LOaNLfxnVe3cARLlVyp5LVZB_VkYObd	{"cookie":{"originalMaxAge":3600000,"expires":"2026-07-15T08:16:24.596Z","secure":false,"httpOnly":true,"path":"/"},"flash":{},"utilisateur":{"id":1,"uuid":"6539e6a2-b2c1-41dc-a4f9-e4c35567acc2","role":"administrateur","nom":"ELE","prenom":"LOUISE","email":"admin@csi.cm","photo_path":null,"service_id":null,"doit_changer_mdp":false},"journalConnexionId":166,"derniereActivite":1784099784595}	2026-07-15 09:16:25
\.


--
-- Data for Name: suivis_hospitalisation; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.suivis_hospitalisation (id, hospitalisation_id, saisi_par, note, created_at) FROM stdin;
1	1	10	chute	2026-06-26 10:59:03.502006+01
2	3	10	évolution la baise de la fièvre	2026-07-15 08:01:56.642013+01
\.


--
-- Data for Name: teleconsultation_messages; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.teleconsultation_messages (id, teleconsultation_id, expediteur_id, expediteur_type, contenu, created_at) FROM stdin;
\.


--
-- Data for Name: teleconsultations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.teleconsultations (id, uuid, rendez_vous_id, patient_id, medecin_id, salon_code, statut, date_debut, date_fin, consultation_id, created_at) FROM stdin;
\.


--
-- Data for Name: types_examens; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.types_examens (id, code, nom, categorie, valeurs_normales, prix, actif) FROM stdin;
1	NFS	Numération Formule Sanguine	Hématologie	Globules rouges : 4-5.5 M/µL, GB : 4-10 G/L, Plaquettes : 150-400 G/L	2500.00	t
2	GLYCEMIE	Glycémie à jeun	Biochimie	0.7 - 1.1 g/L	1500.00	t
3	UREE_CREAT	Urée + Créatinine	Biochimie	Urée : 0.15-0.45 g/L, Créatinine : 7-13 mg/L	2000.00	t
4	TRANSAMINASES	Bilan hépatique (ASAT/ALAT)	Biochimie	ASAT < 40 UI/L, ALAT < 45 UI/L	2500.00	t
5	TEST_PALU	Test Rapide Paludisme	Parasitologie	Négatif	1000.00	t
6	URINE	Examen cytobactériologique des urines (ECBU)	Microbiologie	Absence de germes	3000.00	t
7	ECHO_ABDO	Échographie abdominale	Imagerie	Normal	15000.00	t
8	RADIO_THORAX	Radiographie thoracique	Imagerie	Parenchyme pulmonaire normal	10000.00	t
\.


--
-- Data for Name: utilisateurs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.utilisateurs (id, uuid, role, nom, prenom, email, telephone, mot_de_passe_hash, sexe, date_naissance, adresse, photo_path, service_id, specialite, matricule, statut, cree_par, doit_changer_mdp, derniere_connexion, created_at, updated_at, disponible, mot_de_passe_clair_temp) FROM stdin;
23	68941d2f-2a5f-4bf2-8d4b-eb37026a63bb	patient	DAVID	yann	david@gmail.com	656646897	$2a$10$q6Q12QVvN1Erezg4P5xTU.razV/GINB.788bqOg7MwdPfBdOP1nJC	M	2011-01-15	\N	\N	\N	\N	\N	actif	\N	t	\N	2026-07-15 07:34:38.384413+01	2026-07-15 07:34:38.384413+01	t	\N
22	4c91a86f-0763-4dc5-9a95-92b208360ae5	patient	Manga	MEDJO	manga@gmail.com	657896757	$2a$10$Y8obRiw7vTLo2Mtvo8GVH.PvdiV.NJ2FMAJIs5kvNi5WU.77M.yZm	M	1994-06-06	yaounde , eleveur	\N	\N	\N	\N	actif	\N	f	2026-07-06 08:05:11.863311+01	2026-07-06 08:02:30.814052+01	2026-07-06 08:05:11.863311+01	t	\N
3	7a8b0cae-75aa-44db-b638-31c2841ed7b4	infirmier	MBEZELLE	CLAIRE	infirmier@csi.cm	+237699000003	$2a$10$HZ59cfL2BlhdtRQymw3HgOqN6r/N0dSJD5nIeXp9np9uUva2Xe10q	M	\N	\N	\N	4	obtetrique: suivi de grossesse	INF-001	actif	\N	f	\N	2026-06-25 17:37:27.204548+01	2026-07-15 07:39:21.208233+01	f	ChangeMoi7451!
7	251464fe-b8a9-4330-860b-a9d011ce83dd	patient	Fouda	Emmanuel	patient@csi.cm	+237699000007	$2a$10$8iTWDetBsPpSE93v9zoqgeV2nKCre5gOttrfNrUoc4rzb7sG8jXpG	M	\N	\N	\N	\N	\N	\N	actif	\N	f	2026-07-15 07:41:10.088894+01	2026-06-25 17:37:27.204548+01	2026-07-15 07:41:10.088894+01	t	\N
5	39250bc6-965e-4484-bd34-be5fda4d87f6	pharmacien	Essama	Jean-Claude	pharmacien@csi.cm	+237699000005	$2a$10$md3AbRWl81Del86b.zjR3O2AL5u/qDq4yLA5Epo0i8ZQ8ENlnuV/C	M	\N	\N	\N	\N	\N	PHA-001	actif	\N	t	\N	2026-06-25 17:37:27.204548+01	2026-06-26 10:39:29.171105+01	t	ChangeMoi6055!
12	845180d3-b1eb-4077-be22-942474af3bf9	laborantin	eyenga	mia	eyanga@mail.com	+237677000103	$2a$10$HqAMqA5xdfykzjwIKO2DCet.UmEr0TY.ZRrvzhbL.hDMdpCcokCsm	F	\N	\N	\N	10	radio,scanner,IRM	LB-002	actif	1	t	2026-06-26 10:48:36.157303+01	2026-06-26 10:46:43.704782+01	2026-06-26 10:48:36.157303+01	t	eyanga123
20	861ba154-f6b1-4edc-b6b5-9d93ee20b31c	patient	yann	 ele 	yann@mail.com	656646797	$2a$10$fkif2utrzDa5wKUGiP99Z.6W6rbMIRoeWg2Udl5l25tYedtua.82S	F	2014-01-30	soa 	\N	\N	\N	\N	actif	\N	f	2026-07-04 20:31:08.159181+01	2026-06-30 18:08:14.519674+01	2026-07-04 20:31:08.159181+01	t	eleyanne
2	c60d4161-3f0d-4fd6-a085-02d406401172	medecin	EVINA 	METOUTOU	medecin@csi.cm	+237699000002	$2a$10$4.T0dQeC65MJ.uS1i4N00uYSndXP.UL.CHlABPZtJfpzuXTjuMsye	M	\N	\N	\N	2	Médecine générale	MED-001	actif	\N	f	2026-07-15 07:46:55.917715+01	2026-06-25 17:37:27.204548+01	2026-07-15 07:46:55.917715+01	f	\N
4	f6dd3073-be44-47c8-b7d8-b8b50b1ed3d7	laborantin	Ngo Biyong	Hélène	laborantin@csi.cm	+237699000004	$2a$10$Lno7aoEaiUsdM5Wb4OC.1esCQGvGh.TGMGafWIdM8eU.b0M5EISbi	M	\N	\N	\N	10	\N	LAB-001	actif	\N	f	2026-07-15 07:55:35.86876+01	2026-06-25 17:37:27.204548+01	2026-07-15 07:55:35.86876+01	t	\N
11	a905794b-6831-42c7-b8f7-61c19868ed20	pharmacien	Malik	kokan	malik@mail.com	+237677000103	$2a$10$XF6lSP7rU1z5bK7QSxhf7u7F4GHrJ9co1SCXGC4R/8U.xVskm1nUG	M	\N	\N	\N	\N	\N	PHA-002	actif	1	f	2026-07-15 07:59:42.520846+01	2026-06-26 10:41:34.876237+01	2026-07-15 07:59:42.520846+01	t	malik123
10	03534ec2-57cc-40d0-b7ff-311790d835bc	infirmier	ngono	lucresse	infirmier@mail.cm	+237  691174974	$2a$10$llHtV48vn/ZiXNIF8yeNVeCrvPksZGnoBnqhpZ.n.gO7VjnCeRR2.	F	\N	\N	\N	1	obtetrique: suivi de grossesse	IF-003	actif	1	t	2026-07-15 08:00:55.65274+01	2026-06-26 10:33:35.629743+01	2026-07-15 08:00:55.65274+01	t	ngono123
21	3ad195e5-86f7-4b96-bc61-34bc0d2a8b71	patient	Temo 	Yvanel	tedasam3@gmail.com	698924752	$2a$10$ufZu3cSaNxMUt.kjK0pIougdRtkn6lSGsDBZPZibyb0QZSQBw5sAu	F	2002-02-12	Nkoabang	\N	\N	\N	\N	actif	\N	f	2026-07-06 07:43:27.975593+01	2026-07-05 13:54:06.320379+01	2026-07-06 07:43:27.975593+01	t	\N
6	ed56abc9-5ecf-4130-9678-9e7ab34b9d96	accueil	Nkodo	Marie	accueil@csi.cm	+237699000006	$2a$10$elX8AItUmEha28xzDE3x4.boex4B9qOnhA.ET9AeoDI3Vqk55T6kq	M	\N	\N	\N	\N	\N	ACC-001	actif	\N	f	2026-07-15 08:11:38.468342+01	2026-06-25 17:37:27.204548+01	2026-07-15 08:11:38.468342+01	t	\N
1	6539e6a2-b2c1-41dc-a4f9-e4c35567acc2	administrateur	ELE	LOUISE	admin@csi.cm	+237699000001	$2a$10$wU/ORiQqZDuEXEIsgJMyP.VCpZPUS9ktJfrEINdRXIF10a7uP3jcC	M	\N	\N	\N	\N	\N	ADM-001	actif	\N	f	2026-07-15 08:14:21.877419+01	2026-06-25 17:37:27.204548+01	2026-07-15 08:14:21.877419+01	t	\N
\.


--
-- Data for Name: vaccinations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.vaccinations (id, dossier_id, vaccin, date_administration, dose, prochaine_dose_prevue, saisi_par, created_at) FROM stdin;
1	8	fièvre jaune	2026-07-01	\N	\N	2	2026-07-01 00:13:54.843288+01
2	13	BCG(cintre la tubeculose.fait a la naissance)	2026-07-15	\N	\N	2	2026-07-15 07:49:05.476419+01
\.


--
-- Name: actes_medicaux_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.actes_medicaux_id_seq', 16, true);


--
-- Name: affectations_temporaires_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.affectations_temporaires_id_seq', 2, true);


--
-- Name: allergies_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.allergies_id_seq', 1, false);


--
-- Name: chambres_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.chambres_id_seq', 6, true);


--
-- Name: chatbot_conversations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.chatbot_conversations_id_seq', 6, true);


--
-- Name: chatbot_faq_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.chatbot_faq_id_seq', 10, true);


--
-- Name: consultations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.consultations_id_seq', 4, true);


--
-- Name: delivrances_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.delivrances_id_seq', 4, true);


--
-- Name: documents_medicaux_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.documents_medicaux_id_seq', 1, false);


--
-- Name: dossiers_medicaux_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.dossiers_medicaux_id_seq', 13, true);


--
-- Name: examens_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.examens_id_seq', 3, true);


--
-- Name: factures_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.factures_id_seq', 9, true);


--
-- Name: hospitalisations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.hospitalisations_id_seq', 3, true);


--
-- Name: journal_connexions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.journal_connexions_id_seq', 166, true);


--
-- Name: journal_modifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.journal_modifications_id_seq', 21, true);


--
-- Name: lignes_facture_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.lignes_facture_id_seq', 8, true);


--
-- Name: lignes_ordonnance_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.lignes_ordonnance_id_seq', 6, true);


--
-- Name: lits_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.lits_id_seq', 12, true);


--
-- Name: maladies_chroniques_patient_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.maladies_chroniques_patient_id_seq', 1, false);


--
-- Name: medicaments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.medicaments_id_seq', 16, true);


--
-- Name: mouvements_stock_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.mouvements_stock_id_seq', 5, true);


--
-- Name: notifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.notifications_id_seq', 29, true);


--
-- Name: ordonnances_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.ordonnances_id_seq', 3, true);


--
-- Name: paiements_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.paiements_id_seq', 6, true);


--
-- Name: parametres_vitaux_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.parametres_vitaux_id_seq', 2, true);


--
-- Name: patients_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.patients_id_seq', 13, true);


--
-- Name: questionnaires_service_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.questionnaires_service_id_seq', 1, false);


--
-- Name: recommandations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.recommandations_id_seq', 1, false);


--
-- Name: registre_documentaire_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.registre_documentaire_id_seq', 27, true);


--
-- Name: rendez_vous_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.rendez_vous_id_seq', 16, true);


--
-- Name: sauvegardes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.sauvegardes_id_seq', 1, true);


--
-- Name: services_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.services_id_seq', 20, true);


--
-- Name: suivis_hospitalisation_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.suivis_hospitalisation_id_seq', 2, true);


--
-- Name: teleconsultation_messages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.teleconsultation_messages_id_seq', 1, false);


--
-- Name: teleconsultations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.teleconsultations_id_seq', 1, false);


--
-- Name: types_examens_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.types_examens_id_seq', 16, true);


--
-- Name: utilisateurs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.utilisateurs_id_seq', 23, true);


--
-- Name: vaccinations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.vaccinations_id_seq', 2, true);


--
-- Name: actes_medicaux actes_medicaux_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.actes_medicaux
    ADD CONSTRAINT actes_medicaux_code_key UNIQUE (code);


--
-- Name: actes_medicaux actes_medicaux_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.actes_medicaux
    ADD CONSTRAINT actes_medicaux_pkey PRIMARY KEY (id);


--
-- Name: affectations_temporaires affectations_temporaires_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.affectations_temporaires
    ADD CONSTRAINT affectations_temporaires_pkey PRIMARY KEY (id);


--
-- Name: allergies allergies_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.allergies
    ADD CONSTRAINT allergies_pkey PRIMARY KEY (id);


--
-- Name: chambres chambres_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chambres
    ADD CONSTRAINT chambres_pkey PRIMARY KEY (id);


--
-- Name: chambres chambres_service_id_numero_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chambres
    ADD CONSTRAINT chambres_service_id_numero_key UNIQUE (service_id, numero);


--
-- Name: chatbot_conversations chatbot_conversations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_conversations
    ADD CONSTRAINT chatbot_conversations_pkey PRIMARY KEY (id);


--
-- Name: chatbot_faq chatbot_faq_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_faq
    ADD CONSTRAINT chatbot_faq_pkey PRIMARY KEY (id);


--
-- Name: consultations consultations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.consultations
    ADD CONSTRAINT consultations_pkey PRIMARY KEY (id);


--
-- Name: consultations consultations_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.consultations
    ADD CONSTRAINT consultations_uuid_key UNIQUE (uuid);


--
-- Name: delivrances delivrances_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.delivrances
    ADD CONSTRAINT delivrances_pkey PRIMARY KEY (id);


--
-- Name: documents_medicaux documents_medicaux_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents_medicaux
    ADD CONSTRAINT documents_medicaux_pkey PRIMARY KEY (id);


--
-- Name: dossiers_medicaux dossiers_medicaux_patient_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dossiers_medicaux
    ADD CONSTRAINT dossiers_medicaux_patient_id_key UNIQUE (patient_id);


--
-- Name: dossiers_medicaux dossiers_medicaux_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dossiers_medicaux
    ADD CONSTRAINT dossiers_medicaux_pkey PRIMARY KEY (id);


--
-- Name: examens examens_numero_examen_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.examens
    ADD CONSTRAINT examens_numero_examen_key UNIQUE (numero_examen);


--
-- Name: examens examens_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.examens
    ADD CONSTRAINT examens_pkey PRIMARY KEY (id);


--
-- Name: examens examens_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.examens
    ADD CONSTRAINT examens_uuid_key UNIQUE (uuid);


--
-- Name: factures factures_numero_facture_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.factures
    ADD CONSTRAINT factures_numero_facture_key UNIQUE (numero_facture);


--
-- Name: factures factures_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.factures
    ADD CONSTRAINT factures_pkey PRIMARY KEY (id);


--
-- Name: factures factures_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.factures
    ADD CONSTRAINT factures_uuid_key UNIQUE (uuid);


--
-- Name: hospitalisations hospitalisations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hospitalisations
    ADD CONSTRAINT hospitalisations_pkey PRIMARY KEY (id);


--
-- Name: hospitalisations hospitalisations_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hospitalisations
    ADD CONSTRAINT hospitalisations_uuid_key UNIQUE (uuid);


--
-- Name: journal_connexions journal_connexions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.journal_connexions
    ADD CONSTRAINT journal_connexions_pkey PRIMARY KEY (id);


--
-- Name: journal_modifications journal_modifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.journal_modifications
    ADD CONSTRAINT journal_modifications_pkey PRIMARY KEY (id);


--
-- Name: lignes_facture lignes_facture_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lignes_facture
    ADD CONSTRAINT lignes_facture_pkey PRIMARY KEY (id);


--
-- Name: lignes_ordonnance lignes_ordonnance_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lignes_ordonnance
    ADD CONSTRAINT lignes_ordonnance_pkey PRIMARY KEY (id);


--
-- Name: lits lits_chambre_id_numero_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lits
    ADD CONSTRAINT lits_chambre_id_numero_key UNIQUE (chambre_id, numero);


--
-- Name: lits lits_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lits
    ADD CONSTRAINT lits_pkey PRIMARY KEY (id);


--
-- Name: maladies_chroniques_patient maladies_chroniques_patient_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.maladies_chroniques_patient
    ADD CONSTRAINT maladies_chroniques_patient_pkey PRIMARY KEY (id);


--
-- Name: medicaments medicaments_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medicaments
    ADD CONSTRAINT medicaments_code_key UNIQUE (code);


--
-- Name: medicaments medicaments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medicaments
    ADD CONSTRAINT medicaments_pkey PRIMARY KEY (id);


--
-- Name: mouvements_stock mouvements_stock_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mouvements_stock
    ADD CONSTRAINT mouvements_stock_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: ordonnances ordonnances_numero_ordonnance_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ordonnances
    ADD CONSTRAINT ordonnances_numero_ordonnance_key UNIQUE (numero_ordonnance);


--
-- Name: ordonnances ordonnances_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ordonnances
    ADD CONSTRAINT ordonnances_pkey PRIMARY KEY (id);


--
-- Name: ordonnances ordonnances_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ordonnances
    ADD CONSTRAINT ordonnances_uuid_key UNIQUE (uuid);


--
-- Name: paiements paiements_numero_recu_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.paiements
    ADD CONSTRAINT paiements_numero_recu_key UNIQUE (numero_recu);


--
-- Name: paiements paiements_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.paiements
    ADD CONSTRAINT paiements_pkey PRIMARY KEY (id);


--
-- Name: paiements paiements_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.paiements
    ADD CONSTRAINT paiements_uuid_key UNIQUE (uuid);


--
-- Name: parametres_systeme parametres_systeme_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parametres_systeme
    ADD CONSTRAINT parametres_systeme_pkey PRIMARY KEY (cle);


--
-- Name: parametres_vitaux parametres_vitaux_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parametres_vitaux
    ADD CONSTRAINT parametres_vitaux_pkey PRIMARY KEY (id);


--
-- Name: patients patients_numero_dossier_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_numero_dossier_key UNIQUE (numero_dossier);


--
-- Name: patients patients_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_pkey PRIMARY KEY (id);


--
-- Name: patients patients_utilisateur_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_utilisateur_id_key UNIQUE (utilisateur_id);


--
-- Name: patients patients_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_uuid_key UNIQUE (uuid);


--
-- Name: questionnaires_service questionnaires_service_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.questionnaires_service
    ADD CONSTRAINT questionnaires_service_pkey PRIMARY KEY (id);


--
-- Name: recommandations recommandations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.recommandations
    ADD CONSTRAINT recommandations_pkey PRIMARY KEY (id);


--
-- Name: registre_documentaire registre_documentaire_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registre_documentaire
    ADD CONSTRAINT registre_documentaire_pkey PRIMARY KEY (id);


--
-- Name: rendez_vous rendez_vous_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rendez_vous
    ADD CONSTRAINT rendez_vous_pkey PRIMARY KEY (id);


--
-- Name: rendez_vous rendez_vous_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rendez_vous
    ADD CONSTRAINT rendez_vous_uuid_key UNIQUE (uuid);


--
-- Name: sauvegardes sauvegardes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sauvegardes
    ADD CONSTRAINT sauvegardes_pkey PRIMARY KEY (id);


--
-- Name: sequence_dossiers sequence_dossiers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sequence_dossiers
    ADD CONSTRAINT sequence_dossiers_pkey PRIMARY KEY (annee);


--
-- Name: services services_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT services_code_key UNIQUE (code);


--
-- Name: services services_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.services
    ADD CONSTRAINT services_pkey PRIMARY KEY (id);


--
-- Name: session session_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_pkey PRIMARY KEY (sid);


--
-- Name: suivis_hospitalisation suivis_hospitalisation_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.suivis_hospitalisation
    ADD CONSTRAINT suivis_hospitalisation_pkey PRIMARY KEY (id);


--
-- Name: teleconsultation_messages teleconsultation_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teleconsultation_messages
    ADD CONSTRAINT teleconsultation_messages_pkey PRIMARY KEY (id);


--
-- Name: teleconsultations teleconsultations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teleconsultations
    ADD CONSTRAINT teleconsultations_pkey PRIMARY KEY (id);


--
-- Name: teleconsultations teleconsultations_salon_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teleconsultations
    ADD CONSTRAINT teleconsultations_salon_code_key UNIQUE (salon_code);


--
-- Name: teleconsultations teleconsultations_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teleconsultations
    ADD CONSTRAINT teleconsultations_uuid_key UNIQUE (uuid);


--
-- Name: types_examens types_examens_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.types_examens
    ADD CONSTRAINT types_examens_code_key UNIQUE (code);


--
-- Name: types_examens types_examens_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.types_examens
    ADD CONSTRAINT types_examens_pkey PRIMARY KEY (id);


--
-- Name: utilisateurs utilisateurs_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.utilisateurs
    ADD CONSTRAINT utilisateurs_email_key UNIQUE (email);


--
-- Name: utilisateurs utilisateurs_matricule_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.utilisateurs
    ADD CONSTRAINT utilisateurs_matricule_key UNIQUE (matricule);


--
-- Name: utilisateurs utilisateurs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.utilisateurs
    ADD CONSTRAINT utilisateurs_pkey PRIMARY KEY (id);


--
-- Name: utilisateurs utilisateurs_uuid_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.utilisateurs
    ADD CONSTRAINT utilisateurs_uuid_key UNIQUE (uuid);


--
-- Name: vaccinations vaccinations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vaccinations
    ADD CONSTRAINT vaccinations_pkey PRIMARY KEY (id);


--
-- Name: IDX_session_expire; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "IDX_session_expire" ON public.session USING btree (expire);


--
-- Name: idx_affectations_dates; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_affectations_dates ON public.affectations_temporaires USING btree (date_debut, date_fin);


--
-- Name: idx_affectations_utilisateur; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_affectations_utilisateur ON public.affectations_temporaires USING btree (utilisateur_id);


--
-- Name: idx_allergies_dossier; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_allergies_dossier ON public.allergies USING btree (dossier_id);


--
-- Name: idx_chatbot_conv_session; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_chatbot_conv_session ON public.chatbot_conversations USING btree (session_id);


--
-- Name: idx_consultations_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_consultations_date ON public.consultations USING btree (date_consultation);


--
-- Name: idx_consultations_medecin; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_consultations_medecin ON public.consultations USING btree (medecin_id);


--
-- Name: idx_consultations_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_consultations_patient ON public.consultations USING btree (patient_id);


--
-- Name: idx_delivrances_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_delivrances_patient ON public.delivrances USING btree (patient_id);


--
-- Name: idx_documents_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_documents_patient ON public.documents_medicaux USING btree (patient_id);


--
-- Name: idx_examens_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_examens_patient ON public.examens USING btree (patient_id);


--
-- Name: idx_examens_statut; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_examens_statut ON public.examens USING btree (statut);


--
-- Name: idx_factures_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_factures_patient ON public.factures USING btree (patient_id);


--
-- Name: idx_factures_statut; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_factures_statut ON public.factures USING btree (statut);


--
-- Name: idx_hospitalisations_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hospitalisations_patient ON public.hospitalisations USING btree (patient_id);


--
-- Name: idx_hospitalisations_statut; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_hospitalisations_statut ON public.hospitalisations USING btree (statut);


--
-- Name: idx_journal_connexions_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_journal_connexions_date ON public.journal_connexions USING btree (date_connexion);


--
-- Name: idx_journal_connexions_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_journal_connexions_user ON public.journal_connexions USING btree (utilisateur_id);


--
-- Name: idx_journal_modif_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_journal_modif_date ON public.journal_modifications USING btree (created_at);


--
-- Name: idx_journal_modif_table; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_journal_modif_table ON public.journal_modifications USING btree (table_concernee);


--
-- Name: idx_journal_modif_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_journal_modif_user ON public.journal_modifications USING btree (utilisateur_id);


--
-- Name: idx_lignes_facture; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_lignes_facture ON public.lignes_facture USING btree (facture_id);


--
-- Name: idx_lignes_ordonnance; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_lignes_ordonnance ON public.lignes_ordonnance USING btree (ordonnance_id);


--
-- Name: idx_lits_statut; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_lits_statut ON public.lits USING btree (statut);


--
-- Name: idx_maladies_chroniques_dossier; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_maladies_chroniques_dossier ON public.maladies_chroniques_patient USING btree (dossier_id);


--
-- Name: idx_medicaments_nom; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_medicaments_nom ON public.medicaments USING btree (nom);


--
-- Name: idx_mouvements_medicament; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mouvements_medicament ON public.mouvements_stock USING btree (medicament_id);


--
-- Name: idx_notif_lue; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notif_lue ON public.notifications USING btree (lue);


--
-- Name: idx_notif_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notif_patient ON public.notifications USING btree (destinataire_patient_id);


--
-- Name: idx_notif_utilisateur; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notif_utilisateur ON public.notifications USING btree (destinataire_utilisateur_id);


--
-- Name: idx_ordonnances_medecin; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ordonnances_medecin ON public.ordonnances USING btree (medecin_id);


--
-- Name: idx_ordonnances_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ordonnances_patient ON public.ordonnances USING btree (patient_id);


--
-- Name: idx_paiements_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_paiements_date ON public.paiements USING btree (created_at);


--
-- Name: idx_paiements_facture; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_paiements_facture ON public.paiements USING btree (facture_id);


--
-- Name: idx_paiements_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_paiements_patient ON public.paiements USING btree (patient_id);


--
-- Name: idx_param_vitaux_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_param_vitaux_patient ON public.parametres_vitaux USING btree (patient_id);


--
-- Name: idx_patients_nom_prenom; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_patients_nom_prenom ON public.patients USING btree (nom, prenom);


--
-- Name: idx_patients_nom_trgm; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_patients_nom_trgm ON public.patients USING gin (nom public.gin_trgm_ops);


--
-- Name: idx_patients_numero_dossier; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_patients_numero_dossier ON public.patients USING btree (numero_dossier);


--
-- Name: idx_patients_prenom_trgm; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_patients_prenom_trgm ON public.patients USING gin (prenom public.gin_trgm_ops);


--
-- Name: idx_patients_telephone; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_patients_telephone ON public.patients USING btree (telephone);


--
-- Name: idx_questionnaires_service; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_questionnaires_service ON public.questionnaires_service USING btree (service_id);


--
-- Name: idx_rdv_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_rdv_date ON public.rendez_vous USING btree (date_heure);


--
-- Name: idx_rdv_medecin; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_rdv_medecin ON public.rendez_vous USING btree (medecin_id);


--
-- Name: idx_rdv_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_rdv_patient ON public.rendez_vous USING btree (patient_id);


--
-- Name: idx_rdv_statut; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_rdv_statut ON public.rendez_vous USING btree (statut);


--
-- Name: idx_recommandations_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_recommandations_patient ON public.recommandations USING btree (patient_id);


--
-- Name: idx_registre_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_registre_date ON public.registre_documentaire USING btree (created_at);


--
-- Name: idx_registre_patient; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_registre_patient ON public.registre_documentaire USING btree (patient_id);


--
-- Name: idx_suivis_hospitalisation; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_suivis_hospitalisation ON public.suivis_hospitalisation USING btree (hospitalisation_id);


--
-- Name: idx_telecons_messages; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_telecons_messages ON public.teleconsultation_messages USING btree (teleconsultation_id);


--
-- Name: idx_telecons_salon; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_telecons_salon ON public.teleconsultations USING btree (salon_code);


--
-- Name: idx_utilisateurs_email; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_utilisateurs_email ON public.utilisateurs USING btree (email);


--
-- Name: idx_utilisateurs_role; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_utilisateurs_role ON public.utilisateurs USING btree (role);


--
-- Name: idx_vaccinations_dossier; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_vaccinations_dossier ON public.vaccinations USING btree (dossier_id);


--
-- Name: consultations set_updated_at_consultations; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER set_updated_at_consultations BEFORE UPDATE ON public.consultations FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();


--
-- Name: dossiers_medicaux set_updated_at_dossiers; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER set_updated_at_dossiers BEFORE UPDATE ON public.dossiers_medicaux FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();


--
-- Name: examens set_updated_at_examens; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER set_updated_at_examens BEFORE UPDATE ON public.examens FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();


--
-- Name: factures set_updated_at_factures; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER set_updated_at_factures BEFORE UPDATE ON public.factures FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();


--
-- Name: hospitalisations set_updated_at_hospitalisations; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER set_updated_at_hospitalisations BEFORE UPDATE ON public.hospitalisations FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();


--
-- Name: medicaments set_updated_at_medicaments; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER set_updated_at_medicaments BEFORE UPDATE ON public.medicaments FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();


--
-- Name: ordonnances set_updated_at_ordonnances; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER set_updated_at_ordonnances BEFORE UPDATE ON public.ordonnances FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();


--
-- Name: patients set_updated_at_patients; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER set_updated_at_patients BEFORE UPDATE ON public.patients FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();


--
-- Name: rendez_vous set_updated_at_rdv; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER set_updated_at_rdv BEFORE UPDATE ON public.rendez_vous FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();


--
-- Name: utilisateurs set_updated_at_utilisateurs; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER set_updated_at_utilisateurs BEFORE UPDATE ON public.utilisateurs FOR EACH ROW EXECUTE FUNCTION public.trigger_set_updated_at();


--
-- Name: affectations_temporaires affectations_temporaires_cree_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.affectations_temporaires
    ADD CONSTRAINT affectations_temporaires_cree_par_fkey FOREIGN KEY (cree_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: affectations_temporaires affectations_temporaires_remplace_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.affectations_temporaires
    ADD CONSTRAINT affectations_temporaires_remplace_utilisateur_id_fkey FOREIGN KEY (remplace_utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: affectations_temporaires affectations_temporaires_service_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.affectations_temporaires
    ADD CONSTRAINT affectations_temporaires_service_id_fkey FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE SET NULL;


--
-- Name: affectations_temporaires affectations_temporaires_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.affectations_temporaires
    ADD CONSTRAINT affectations_temporaires_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: allergies allergies_dossier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.allergies
    ADD CONSTRAINT allergies_dossier_id_fkey FOREIGN KEY (dossier_id) REFERENCES public.dossiers_medicaux(id) ON DELETE CASCADE;


--
-- Name: allergies allergies_saisi_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.allergies
    ADD CONSTRAINT allergies_saisi_par_fkey FOREIGN KEY (saisi_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: chambres chambres_service_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chambres
    ADD CONSTRAINT chambres_service_id_fkey FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE SET NULL;


--
-- Name: chatbot_conversations chatbot_conversations_faq_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_conversations
    ADD CONSTRAINT chatbot_conversations_faq_id_fkey FOREIGN KEY (faq_id) REFERENCES public.chatbot_faq(id) ON DELETE SET NULL;


--
-- Name: chatbot_conversations chatbot_conversations_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chatbot_conversations
    ADD CONSTRAINT chatbot_conversations_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: consultations consultations_medecin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.consultations
    ADD CONSTRAINT consultations_medecin_id_fkey FOREIGN KEY (medecin_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: consultations consultations_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.consultations
    ADD CONSTRAINT consultations_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: consultations consultations_rendez_vous_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.consultations
    ADD CONSTRAINT consultations_rendez_vous_id_fkey FOREIGN KEY (rendez_vous_id) REFERENCES public.rendez_vous(id) ON DELETE SET NULL;


--
-- Name: consultations consultations_service_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.consultations
    ADD CONSTRAINT consultations_service_id_fkey FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE SET NULL;


--
-- Name: delivrances delivrances_delivre_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.delivrances
    ADD CONSTRAINT delivrances_delivre_par_fkey FOREIGN KEY (delivre_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: delivrances delivrances_ordonnance_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.delivrances
    ADD CONSTRAINT delivrances_ordonnance_id_fkey FOREIGN KEY (ordonnance_id) REFERENCES public.ordonnances(id) ON DELETE CASCADE;


--
-- Name: delivrances delivrances_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.delivrances
    ADD CONSTRAINT delivrances_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: documents_medicaux documents_medicaux_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents_medicaux
    ADD CONSTRAINT documents_medicaux_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: documents_medicaux documents_medicaux_service_origine_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents_medicaux
    ADD CONSTRAINT documents_medicaux_service_origine_id_fkey FOREIGN KEY (service_origine_id) REFERENCES public.services(id) ON DELETE SET NULL;


--
-- Name: documents_medicaux documents_medicaux_televerse_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents_medicaux
    ADD CONSTRAINT documents_medicaux_televerse_par_fkey FOREIGN KEY (televerse_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: dossiers_medicaux dossiers_medicaux_cree_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dossiers_medicaux
    ADD CONSTRAINT dossiers_medicaux_cree_par_fkey FOREIGN KEY (cree_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: dossiers_medicaux dossiers_medicaux_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dossiers_medicaux
    ADD CONSTRAINT dossiers_medicaux_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: examens examens_consultation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.examens
    ADD CONSTRAINT examens_consultation_id_fkey FOREIGN KEY (consultation_id) REFERENCES public.consultations(id) ON DELETE SET NULL;


--
-- Name: examens examens_demande_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.examens
    ADD CONSTRAINT examens_demande_par_fkey FOREIGN KEY (demande_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: examens examens_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.examens
    ADD CONSTRAINT examens_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: examens examens_realise_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.examens
    ADD CONSTRAINT examens_realise_par_fkey FOREIGN KEY (realise_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: examens examens_type_examen_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.examens
    ADD CONSTRAINT examens_type_examen_id_fkey FOREIGN KEY (type_examen_id) REFERENCES public.types_examens(id) ON DELETE SET NULL;


--
-- Name: examens examens_valide_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.examens
    ADD CONSTRAINT examens_valide_par_fkey FOREIGN KEY (valide_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: factures factures_consultation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.factures
    ADD CONSTRAINT factures_consultation_id_fkey FOREIGN KEY (consultation_id) REFERENCES public.consultations(id) ON DELETE SET NULL;


--
-- Name: factures factures_emise_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.factures
    ADD CONSTRAINT factures_emise_par_fkey FOREIGN KEY (emise_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: factures factures_examen_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.factures
    ADD CONSTRAINT factures_examen_id_fkey FOREIGN KEY (examen_id) REFERENCES public.examens(id) ON DELETE SET NULL;


--
-- Name: factures factures_hospitalisation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.factures
    ADD CONSTRAINT factures_hospitalisation_id_fkey FOREIGN KEY (hospitalisation_id) REFERENCES public.hospitalisations(id) ON DELETE SET NULL;


--
-- Name: factures factures_ordonnance_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.factures
    ADD CONSTRAINT factures_ordonnance_id_fkey FOREIGN KEY (ordonnance_id) REFERENCES public.ordonnances(id) ON DELETE SET NULL;


--
-- Name: factures factures_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.factures
    ADD CONSTRAINT factures_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: documents_medicaux fk_documents_consultation; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents_medicaux
    ADD CONSTRAINT fk_documents_consultation FOREIGN KEY (consultation_id) REFERENCES public.consultations(id) ON DELETE SET NULL;


--
-- Name: hospitalisations hospitalisations_admis_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hospitalisations
    ADD CONSTRAINT hospitalisations_admis_par_fkey FOREIGN KEY (admis_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: hospitalisations hospitalisations_lit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hospitalisations
    ADD CONSTRAINT hospitalisations_lit_id_fkey FOREIGN KEY (lit_id) REFERENCES public.lits(id) ON DELETE SET NULL;


--
-- Name: hospitalisations hospitalisations_medecin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hospitalisations
    ADD CONSTRAINT hospitalisations_medecin_id_fkey FOREIGN KEY (medecin_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: hospitalisations hospitalisations_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hospitalisations
    ADD CONSTRAINT hospitalisations_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: hospitalisations hospitalisations_service_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hospitalisations
    ADD CONSTRAINT hospitalisations_service_id_fkey FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE SET NULL;


--
-- Name: journal_connexions journal_connexions_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.journal_connexions
    ADD CONSTRAINT journal_connexions_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: journal_modifications journal_modifications_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.journal_modifications
    ADD CONSTRAINT journal_modifications_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: lignes_facture lignes_facture_acte_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lignes_facture
    ADD CONSTRAINT lignes_facture_acte_id_fkey FOREIGN KEY (acte_id) REFERENCES public.actes_medicaux(id) ON DELETE SET NULL;


--
-- Name: lignes_facture lignes_facture_facture_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lignes_facture
    ADD CONSTRAINT lignes_facture_facture_id_fkey FOREIGN KEY (facture_id) REFERENCES public.factures(id) ON DELETE CASCADE;


--
-- Name: lignes_ordonnance lignes_ordonnance_medicament_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lignes_ordonnance
    ADD CONSTRAINT lignes_ordonnance_medicament_id_fkey FOREIGN KEY (medicament_id) REFERENCES public.medicaments(id) ON DELETE SET NULL;


--
-- Name: lignes_ordonnance lignes_ordonnance_ordonnance_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lignes_ordonnance
    ADD CONSTRAINT lignes_ordonnance_ordonnance_id_fkey FOREIGN KEY (ordonnance_id) REFERENCES public.ordonnances(id) ON DELETE CASCADE;


--
-- Name: lits lits_chambre_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.lits
    ADD CONSTRAINT lits_chambre_id_fkey FOREIGN KEY (chambre_id) REFERENCES public.chambres(id) ON DELETE CASCADE;


--
-- Name: maladies_chroniques_patient maladies_chroniques_patient_dossier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.maladies_chroniques_patient
    ADD CONSTRAINT maladies_chroniques_patient_dossier_id_fkey FOREIGN KEY (dossier_id) REFERENCES public.dossiers_medicaux(id) ON DELETE CASCADE;


--
-- Name: maladies_chroniques_patient maladies_chroniques_patient_saisi_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.maladies_chroniques_patient
    ADD CONSTRAINT maladies_chroniques_patient_saisi_par_fkey FOREIGN KEY (saisi_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: mouvements_stock mouvements_stock_effectue_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mouvements_stock
    ADD CONSTRAINT mouvements_stock_effectue_par_fkey FOREIGN KEY (effectue_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: mouvements_stock mouvements_stock_medicament_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.mouvements_stock
    ADD CONSTRAINT mouvements_stock_medicament_id_fkey FOREIGN KEY (medicament_id) REFERENCES public.medicaments(id) ON DELETE CASCADE;


--
-- Name: notifications notifications_destinataire_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_destinataire_patient_id_fkey FOREIGN KEY (destinataire_patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: notifications notifications_destinataire_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_destinataire_utilisateur_id_fkey FOREIGN KEY (destinataire_utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE CASCADE;


--
-- Name: ordonnances ordonnances_consultation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ordonnances
    ADD CONSTRAINT ordonnances_consultation_id_fkey FOREIGN KEY (consultation_id) REFERENCES public.consultations(id) ON DELETE SET NULL;


--
-- Name: ordonnances ordonnances_medecin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ordonnances
    ADD CONSTRAINT ordonnances_medecin_id_fkey FOREIGN KEY (medecin_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: ordonnances ordonnances_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ordonnances
    ADD CONSTRAINT ordonnances_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: ordonnances ordonnances_validee_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ordonnances
    ADD CONSTRAINT ordonnances_validee_par_fkey FOREIGN KEY (validee_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: paiements paiements_encaisse_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.paiements
    ADD CONSTRAINT paiements_encaisse_par_fkey FOREIGN KEY (encaisse_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: paiements paiements_facture_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.paiements
    ADD CONSTRAINT paiements_facture_id_fkey FOREIGN KEY (facture_id) REFERENCES public.factures(id) ON DELETE CASCADE;


--
-- Name: paiements paiements_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.paiements
    ADD CONSTRAINT paiements_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: parametres_vitaux parametres_vitaux_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parametres_vitaux
    ADD CONSTRAINT parametres_vitaux_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: parametres_vitaux parametres_vitaux_releve_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parametres_vitaux
    ADD CONSTRAINT parametres_vitaux_releve_par_fkey FOREIGN KEY (releve_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: patients patients_enregistre_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_enregistre_par_fkey FOREIGN KEY (enregistre_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: patients patients_utilisateur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.patients
    ADD CONSTRAINT patients_utilisateur_id_fkey FOREIGN KEY (utilisateur_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: questionnaires_service questionnaires_service_service_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.questionnaires_service
    ADD CONSTRAINT questionnaires_service_service_id_fkey FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE CASCADE;


--
-- Name: recommandations recommandations_consultation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.recommandations
    ADD CONSTRAINT recommandations_consultation_id_fkey FOREIGN KEY (consultation_id) REFERENCES public.consultations(id) ON DELETE SET NULL;


--
-- Name: recommandations recommandations_medecin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.recommandations
    ADD CONSTRAINT recommandations_medecin_id_fkey FOREIGN KEY (medecin_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: recommandations recommandations_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.recommandations
    ADD CONSTRAINT recommandations_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: registre_documentaire registre_documentaire_effectue_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registre_documentaire
    ADD CONSTRAINT registre_documentaire_effectue_par_fkey FOREIGN KEY (effectue_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: registre_documentaire registre_documentaire_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registre_documentaire
    ADD CONSTRAINT registre_documentaire_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: registre_documentaire registre_documentaire_service_destinataire_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registre_documentaire
    ADD CONSTRAINT registre_documentaire_service_destinataire_id_fkey FOREIGN KEY (service_destinataire_id) REFERENCES public.services(id) ON DELETE SET NULL;


--
-- Name: registre_documentaire registre_documentaire_utilisateur_destinataire_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registre_documentaire
    ADD CONSTRAINT registre_documentaire_utilisateur_destinataire_id_fkey FOREIGN KEY (utilisateur_destinataire_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: rendez_vous rendez_vous_cree_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rendez_vous
    ADD CONSTRAINT rendez_vous_cree_par_fkey FOREIGN KEY (cree_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: rendez_vous rendez_vous_medecin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rendez_vous
    ADD CONSTRAINT rendez_vous_medecin_id_fkey FOREIGN KEY (medecin_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: rendez_vous rendez_vous_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rendez_vous
    ADD CONSTRAINT rendez_vous_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: rendez_vous rendez_vous_route_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rendez_vous
    ADD CONSTRAINT rendez_vous_route_par_fkey FOREIGN KEY (route_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: rendez_vous rendez_vous_service_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rendez_vous
    ADD CONSTRAINT rendez_vous_service_id_fkey FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE SET NULL;


--
-- Name: rendez_vous rendez_vous_service_suggere_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rendez_vous
    ADD CONSTRAINT rendez_vous_service_suggere_id_fkey FOREIGN KEY (service_suggere_id) REFERENCES public.services(id) ON DELETE SET NULL;


--
-- Name: sauvegardes sauvegardes_declenchee_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sauvegardes
    ADD CONSTRAINT sauvegardes_declenchee_par_fkey FOREIGN KEY (declenchee_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: suivis_hospitalisation suivis_hospitalisation_hospitalisation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.suivis_hospitalisation
    ADD CONSTRAINT suivis_hospitalisation_hospitalisation_id_fkey FOREIGN KEY (hospitalisation_id) REFERENCES public.hospitalisations(id) ON DELETE CASCADE;


--
-- Name: suivis_hospitalisation suivis_hospitalisation_saisi_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.suivis_hospitalisation
    ADD CONSTRAINT suivis_hospitalisation_saisi_par_fkey FOREIGN KEY (saisi_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: teleconsultation_messages teleconsultation_messages_expediteur_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teleconsultation_messages
    ADD CONSTRAINT teleconsultation_messages_expediteur_id_fkey FOREIGN KEY (expediteur_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: teleconsultation_messages teleconsultation_messages_teleconsultation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teleconsultation_messages
    ADD CONSTRAINT teleconsultation_messages_teleconsultation_id_fkey FOREIGN KEY (teleconsultation_id) REFERENCES public.teleconsultations(id) ON DELETE CASCADE;


--
-- Name: teleconsultations teleconsultations_consultation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teleconsultations
    ADD CONSTRAINT teleconsultations_consultation_id_fkey FOREIGN KEY (consultation_id) REFERENCES public.consultations(id) ON DELETE SET NULL;


--
-- Name: teleconsultations teleconsultations_medecin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teleconsultations
    ADD CONSTRAINT teleconsultations_medecin_id_fkey FOREIGN KEY (medecin_id) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: teleconsultations teleconsultations_patient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teleconsultations
    ADD CONSTRAINT teleconsultations_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;


--
-- Name: teleconsultations teleconsultations_rendez_vous_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teleconsultations
    ADD CONSTRAINT teleconsultations_rendez_vous_id_fkey FOREIGN KEY (rendez_vous_id) REFERENCES public.rendez_vous(id) ON DELETE SET NULL;


--
-- Name: utilisateurs utilisateurs_cree_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.utilisateurs
    ADD CONSTRAINT utilisateurs_cree_par_fkey FOREIGN KEY (cree_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- Name: utilisateurs utilisateurs_service_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.utilisateurs
    ADD CONSTRAINT utilisateurs_service_id_fkey FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE SET NULL;


--
-- Name: vaccinations vaccinations_dossier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vaccinations
    ADD CONSTRAINT vaccinations_dossier_id_fkey FOREIGN KEY (dossier_id) REFERENCES public.dossiers_medicaux(id) ON DELETE CASCADE;


--
-- Name: vaccinations vaccinations_saisi_par_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.vaccinations
    ADD CONSTRAINT vaccinations_saisi_par_fkey FOREIGN KEY (saisi_par) REFERENCES public.utilisateurs(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict YhtWlCx8CHS6HEJMVhvcmOlXaF6QfsfdTADynRrrvfnrVzQa2yiZtmJaT6aBHXo

