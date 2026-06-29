/**
 * Données de démonstration :
 *  - Services médicaux
 *  - Un compte par rôle (Admin, Médecin, Infirmier, Laborantin, Pharmacien, Accueil, Patient)
 *  - 3 patients fictifs avec leur dossier médical
 *  - Médicaments de base + stock initial
 *  - Types d'examens de laboratoire
 *  - Actes médicaux tarifés
 *  - Paramètres système initiaux
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const dayjs = require('dayjs');
const { pool } = require('../../config/database');

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    console.log('[Seed] Début de l\'insertion des données de démonstration...');

    // -----------------------------------------------------------------------
    // SERVICES
    // -----------------------------------------------------------------------
    const servicesData = [
      ['URGENCES', 'Urgences', 'Prise en charge des urgences médicales 24h/24', '{urgence,urgent,accident,hemorragie,inconscient}'],
      ['MEDECINE_GENERALE', 'Médecine générale', 'Consultations générales, bilans de santé, prescriptions', '{fievre,toux,rhume,grippe,fatigue}'],
      ['CARDIOLOGIE', 'Cardiologie', 'Maladies cardiaques, hypertension, ECG', '{coeur,poitrine,cardiaque,palpitation,tension}'],
      ['GYNECOLOGIE', 'Gynécologie / Maternité', 'Suivi grossesse, gynécologie, maternité', '{grossesse,enceinte,gyneco,regles,maternite}'],
      ['PEDIATRIE', 'Pédiatrie', 'Soins aux enfants de 0 à 15 ans, vaccinations', '{enfant,bebe,nourrisson,pediatrique}'],
      ['OPHTALMOLOGIE', 'Ophtalmologie', 'Troubles de la vision, pathologies oculaires', '{vue,oeil,yeux,vision,lunettes}'],
      ['ORTHOPEDIE', 'Orthopédie', 'Fractures, entorses, chirurgie ostéo-articulaire', '{fracture,entorse,articulation,genou,dos}'],
      ['NEUROLOGIE', 'Neurologie', 'Maladies du système nerveux, migraines, épilepsie', '{migraine,vertige,epilepsie,paralysie,cephalee}'],
      ['PSYCHIATRIE', 'Psychiatrie', 'Santé mentale, dépression, anxiété', '{anxiete,depression,stress,insomnie,angoisse}'],
      ['LABORATOIRE', 'Laboratoire', 'Analyses biologiques, bilans sanguins, sérologie', '{analyse,prise de sang,bilan,test}'],
    ];

    for (const [code, nom, description, mots_cles] of servicesData) {
      await client.query(
        `INSERT INTO services (code, nom, description, mots_cles)
         VALUES ($1, $2, $3, $4) ON CONFLICT (code) DO NOTHING`,
        [code, nom, description, mots_cles]
      );
    }
    console.log('[Seed] Services insérés.');

    // Récupération des IDs de service
    const srvRes = await client.query('SELECT id, code FROM services');
    const srvMap = {};
    srvRes.rows.forEach(r => { srvMap[r.code] = r.id; });

    // -----------------------------------------------------------------------
    // UTILISATEURS (un par rôle)
    // -----------------------------------------------------------------------
    const mdp = async (plain) => bcrypt.hash(plain, 10);

    const utilisateurs = [
      { role: 'administrateur', nom: 'Kouam', prenom: 'Albert', email: 'admin@csi.cm', telephone: '+237699000001', mdp: 'Admin1234!', matricule: 'ADM-001' },
      { role: 'medecin', nom: 'Mbarga', prenom: 'Sophie', email: 'medecin@csi.cm', telephone: '+237699000002', mdp: 'Medecin1234!', matricule: 'MED-001', service_code: 'MEDECINE_GENERALE', specialite: 'Médecine générale' },
      { role: 'infirmier', nom: 'Tchinda', prenom: 'Paul', email: 'infirmier@csi.cm', telephone: '+237699000003', mdp: 'Infirmier1234!', matricule: 'INF-001', service_code: 'MEDECINE_GENERALE' },
      { role: 'laborantin', nom: 'Ngo Biyong', prenom: 'Hélène', email: 'laborantin@csi.cm', telephone: '+237699000004', mdp: 'Laborantin1234!', matricule: 'LAB-001', service_code: 'LABORATOIRE' },
      { role: 'pharmacien', nom: 'Essama', prenom: 'Jean-Claude', email: 'pharmacien@csi.cm', telephone: '+237699000005', mdp: 'Pharmacien1234!', matricule: 'PHA-001' },
      { role: 'accueil', nom: 'Nkodo', prenom: 'Marie', email: 'accueil@csi.cm', telephone: '+237699000006', mdp: 'Accueil1234!', matricule: 'ACC-001' },
      { role: 'patient', nom: 'Fouda', prenom: 'Emmanuel', email: 'patient@csi.cm', telephone: '+237699000007', mdp: 'Patient1234!', matricule: null },
    ];

    const userIds = {};
    for (const u of utilisateurs) {
      const hash = await mdp(u.mdp);
      const serviceId = u.service_code ? srvMap[u.service_code] : null;
      const res = await client.query(
        `INSERT INTO utilisateurs (role, nom, prenom, email, telephone, mot_de_passe_hash, service_id, specialite, matricule, sexe)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'M')
         ON CONFLICT (email) DO UPDATE SET nom = EXCLUDED.nom
         RETURNING id`,
        [u.role, u.nom, u.prenom, u.email, u.telephone, hash, serviceId, u.specialite || null, u.matricule]
      );
      userIds[u.role] = res.rows[0].id;
    }
    console.log('[Seed] Utilisateurs insérés.');

    // -----------------------------------------------------------------------
    // PATIENTS FICTIFS
    // -----------------------------------------------------------------------
    const patientsData = [
      { utilisateur_id: userIds['patient'], nom: 'Fouda', prenom: 'Emmanuel', sexe: 'M', ddn: '1985-06-15', tel: '+237699000007', email: 'patient@csi.cm', numero: 'CSI-2026-000001', gs: 'O+' },
      { utilisateur_id: null, nom: 'Atangana', prenom: 'Cécile', sexe: 'F', ddn: '1992-03-22', tel: '+237699000010', email: 'cecile.atangana@gmail.com', numero: 'CSI-2026-000002', gs: 'A+' },
      { utilisateur_id: null, nom: 'Mebo', prenom: 'Thomas', sexe: 'M', ddn: '2015-11-08', tel: '+237699000011', email: null, numero: 'CSI-2026-000003', gs: 'B+' },
    ];

    const patientIds = [];
    for (const p of patientsData) {
      const res = await client.query(
        `INSERT INTO patients (numero_dossier, utilisateur_id, nom, prenom, sexe, date_naissance, telephone, email, groupe_sanguin, ville, enregistre_par)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'Yaoundé', $10)
         ON CONFLICT (numero_dossier) DO UPDATE SET nom = EXCLUDED.nom
         RETURNING id, uuid`,
        [p.numero, p.utilisateur_id, p.nom, p.prenom, p.sexe, p.ddn, p.tel, p.email, p.gs, userIds['accueil']]
      );
      patientIds.push(res.rows[0].id);

      // Lier la séquence de dossier
      await client.query(`INSERT INTO sequence_dossiers (annee, dernier_numero) VALUES (2026, 3) ON CONFLICT (annee) DO UPDATE SET dernier_numero = 3`);

      // Dossier médical
      await client.query(
        `INSERT INTO dossiers_medicaux (patient_id) VALUES ($1) ON CONFLICT (patient_id) DO NOTHING`,
        [res.rows[0].id]
      );

      // QR code (optionnel — peut échouer si qrcode n'est pas installé)
      try {
        const { genererQRCodePatient } = require('../../utils/qrcode');
        const qrPath = await genererQRCodePatient(res.rows[0].uuid, p.numero);
        await client.query('UPDATE patients SET qr_code_path = $1 WHERE id = $2', [qrPath, res.rows[0].id]);
      } catch (e) { /* non bloquant */ }
    }
    console.log('[Seed] Patients insérés.');

    // Rattacher le compte patient à sa fiche
    if (patientIds[0]) {
      await client.query(
        'UPDATE utilisateurs SET statut = $1 WHERE id = $2',
        ['actif', userIds['patient']]
      );
    }

    // -----------------------------------------------------------------------
    // MÉDICAMENTS + STOCK INITIAL
    // -----------------------------------------------------------------------
    const medicaments = [
      ['PARA500', 'Paracétamol 500mg', 'Paracétamol', 'Comprimé', '500mg', 'comprimé', 50, 100, 200],
      ['AMOX500', 'Amoxicilline 500mg', 'Amoxicilline', 'Gélule', '500mg', 'gélule', 150, 50, 80],
      ['IBU400', 'Ibuprofène 400mg', 'Ibuprofène', 'Comprimé', '400mg', 'comprimé', 100, 60, 120],
      ['METF850', 'Metformine 850mg', 'Metformine', 'Comprimé', '850mg', 'comprimé', 200, 40, 60],
      ['ARTEM80', 'Artéméther/Luméfantrine 80/480mg', 'Artéméther', 'Comprimé', '80/480mg', 'boîte de 24', 1200, 20, 35],
      ['ORS', 'Sels de Réhydratation Orale', 'SRO', 'Sachet', '1L', 'sachet', 100, 150, 200],
      ['VIT_C', 'Vitamine C 500mg', 'Acide ascorbique', 'Comprimé effervescent', '500mg', 'tube 20', 500, 30, 60],
      ['DOLIPRANE_SIROP', 'Doliprane Sirop 2,4%', 'Paracétamol', 'Sirop', '2,4%', 'flacon 100ml', 1500, 15, 25],
    ];
    for (const [code, nom, dci, forme, dosage, unite, prix, seuil, stock] of medicaments) {
      await client.query(
        `INSERT INTO medicaments (code, nom, dci, forme, dosage, unite, prix_unitaire, seuil_alerte, quantite_stock)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (code) DO NOTHING`,
        [code, nom, dci, forme, dosage, unite, prix, seuil, stock]
      );
    }
    console.log('[Seed] Médicaments insérés.');

    // -----------------------------------------------------------------------
    // TYPES D'EXAMENS
    // -----------------------------------------------------------------------
    const examens = [
      ['NFS', 'Numération Formule Sanguine', 'Hématologie', 'Globules rouges : 4-5.5 M/µL, GB : 4-10 G/L, Plaquettes : 150-400 G/L', 2500],
      ['GLYCEMIE', 'Glycémie à jeun', 'Biochimie', '0.7 - 1.1 g/L', 1500],
      ['UREE_CREAT', 'Urée + Créatinine', 'Biochimie', 'Urée : 0.15-0.45 g/L, Créatinine : 7-13 mg/L', 2000],
      ['TRANSAMINASES', 'Bilan hépatique (ASAT/ALAT)', 'Biochimie', 'ASAT < 40 UI/L, ALAT < 45 UI/L', 2500],
      ['TEST_PALU', 'Test Rapide Paludisme', 'Parasitologie', 'Négatif', 1000],
      ['URINE', 'Examen cytobactériologique des urines (ECBU)', 'Microbiologie', 'Absence de germes', 3000],
      ['ECHO_ABDO', 'Échographie abdominale', 'Imagerie', 'Normal', 15000],
      ['RADIO_THORAX', 'Radiographie thoracique', 'Imagerie', 'Parenchyme pulmonaire normal', 10000],
    ];
    for (const [code, nom, cat, vn, prix] of examens) {
      await client.query(
        `INSERT INTO types_examens (code, nom, categorie, valeurs_normales, prix)
         VALUES ($1,$2,$3,$4,$5) ON CONFLICT (code) DO NOTHING`,
        [code, nom, cat, vn, prix]
      );
    }
    console.log('[Seed] Types d\'examens insérés.');

    // -----------------------------------------------------------------------
    // ACTES MÉDICAUX TARIFÉS
    // -----------------------------------------------------------------------
    const actes = [
      ['CONS_GEN', 'Consultation de médecine générale', 'consultation', 3000],
      ['CONS_SPEC', 'Consultation de spécialiste', 'consultation', 5000],
      ['CONS_URGENCE', 'Consultation en urgence', 'consultation', 7500],
      ['HOSPIT_JOUR', 'Hospitalisation (par jour)', 'hospitalisation', 15000],
      ['PANSE', 'Pansement simple', 'acte_infirmier', 1500],
      ['INJECT_IM', 'Injection intramusculaire', 'acte_infirmier', 1000],
      ['INJECT_IV', 'Perfusion intraveineuse', 'acte_infirmier', 2500],
      ['ECG', 'Électrocardiogramme', 'examen', 5000],
    ];
    for (const [code, libelle, cat, prix] of actes) {
      await client.query(
        `INSERT INTO actes_medicaux (code, libelle, categorie, prix)
         VALUES ($1,$2,$3,$4) ON CONFLICT (code) DO NOTHING`,
        [code, libelle, cat, prix]
      );
    }
    console.log('[Seed] Actes médicaux insérés.');

    // -----------------------------------------------------------------------
    // CHAMBRES ET LITS
    // -----------------------------------------------------------------------
    const chambreRes = await client.query(
      `INSERT INTO chambres (service_id, numero, type_chambre, capacite)
       VALUES ($1, '101', 'commune', 4), ($1, '102', 'commune', 4), ($1, '201', 'privee', 1)
       ON CONFLICT (service_id, numero) DO NOTHING
       RETURNING id`,
      [srvMap['MEDECINE_GENERALE']]
    );
    if (chambreRes.rows.length > 0) {
      for (const ch of chambreRes.rows) {
        for (let i = 1; i <= 4; i++) {
          await client.query(
            `INSERT INTO lits (chambre_id, numero) VALUES ($1, $2) ON CONFLICT (chambre_id, numero) DO NOTHING`,
            [ch.id, `${i}`]
          );
        }
      }
    }
    console.log('[Seed] Chambres et lits insérés.');

    // -----------------------------------------------------------------------
    // PARAMETRES SYSTEME
    // -----------------------------------------------------------------------
    const parametres = [
      ['NOM_ETABLISSEMENT', 'Centre de Santé Intégré de Nkolfoulou', 'Nom officiel de l\'établissement'],
      ['ADRESSE', 'Nkolfoulou, Yaoundé, Cameroun', 'Adresse postale'],
      ['TELEPHONE', '+237 6XX XXX XXX', 'Numéro de téléphone principal'],
      ['EMAIL', 'contact@csi-nkolfoulou.cm', 'Email de contact'],
      ['HORAIRES', 'Lun-Ven : 07h30-18h00 | Sam : 07h30-13h00 | Dim : Urgences uniquement', 'Horaires d\'ouverture'],
      ['SESSION_TIMEOUT_MIN', '15', 'Délai d\'inactivité avant déconnexion automatique (minutes)'],
      ['MONNAIE', 'FCFA', 'Devise utilisée pour la facturation'],
    ];
    for (const [cle, valeur, desc] of parametres) {
      await client.query(
        `INSERT INTO parametres_systeme (cle, valeur, description)
         VALUES ($1,$2,$3) ON CONFLICT (cle) DO NOTHING`,
        [cle, valeur, desc]
      );
    }

    // -----------------------------------------------------------------------
    // RENDEZ-VOUS, CONSULTATIONS ET FACTURES DE DEMONSTRATION
    // (pour que les tableaux de bord et statistiques affichent des données dès l'installation)
    // -----------------------------------------------------------------------
    const aujourdHui = dayjs();

    // RDV du jour (à venir, en attente) pour le médecin de démo
    const rdv1 = await client.query(
      `INSERT INTO rendez_vous (patient_id, medecin_id, service_id, type_rdv, date_heure, motif, statut, numero_file)
       VALUES ($1,$2,$3,'presentiel',$4,$5,'confirme',1) RETURNING id`,
      [patientIds[0], userIds['medecin'], srvMap['MEDECINE_GENERALE'],
        aujourdHui.hour(9).minute(0).second(0).toISOString(), 'Fièvre et toux depuis 2 jours']
    );
    await client.query(
      `INSERT INTO rendez_vous (patient_id, medecin_id, service_id, type_rdv, date_heure, motif, statut, numero_file)
       VALUES ($1,$2,$3,'presentiel',$4,$5,'en_attente',2)`,
      [patientIds[1], userIds['medecin'], srvMap['MEDECINE_GENERALE'],
        aujourdHui.hour(10).minute(30).second(0).toISOString(), 'Consultation de routine']
    );

    // Un RDV passé déjà terminé (pour historique patient)
    const rdvPasse = await client.query(
      `INSERT INTO rendez_vous (patient_id, medecin_id, service_id, type_rdv, date_heure, motif, statut)
       VALUES ($1,$2,$3,'presentiel',$4,$5,'termine') RETURNING id`,
      [patientIds[0], userIds['medecin'], srvMap['MEDECINE_GENERALE'],
        aujourdHui.subtract(7, 'day').hour(9).toISOString(), 'Douleurs abdominales']
    );

    // Une consultation passée avec diagnostic (historique dossier patient)
    const consultPasse = await client.query(
      `INSERT INTO consultations (patient_id, medecin_id, rendez_vous_id, service_id, date_consultation, motif, diagnostic, traitement_prescrit)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [patientIds[0], userIds['medecin'], rdvPasse.rows[0].id, srvMap['MEDECINE_GENERALE'],
        aujourdHui.subtract(7, 'day').hour(9).toISOString(), 'Douleurs abdominales',
        'Gastrite probable', 'Paracétamol 500mg, Oméprazole 20mg pendant 7 jours']
    );

    // Facture + paiement liés à cette consultation passée (pour les statistiques de recettes)
    const factureRes = await client.query(
      `INSERT INTO factures (numero_facture, patient_id, consultation_id, montant_total, montant_paye, statut, emise_par)
       VALUES ('FACT-2026-000001', $1, $2, 3000, 3000, 'paye', $3) RETURNING id`,
      [patientIds[0], consultPasse.rows[0].id, userIds['accueil']]
    );
    await client.query(
      `INSERT INTO lignes_facture (facture_id, designation, quantite, prix_unitaire, montant)
       VALUES ($1, 'Consultation de médecine générale', 1, 3000, 3000)`,
      [factureRes.rows[0].id]
    );
    await client.query(
      `INSERT INTO paiements (numero_recu, facture_id, patient_id, montant, mode, encaisse_par)
       VALUES ('REC-2026-000001', $1, $2, 3000, 'especes', $3)`,
      [factureRes.rows[0].id, patientIds[0], userIds['accueil']]
    );

    console.log('[Seed] Rendez-vous, consultation et facture de démonstration insérés.');

    // -----------------------------------------------------------------------
    // FAQ CHATBOT (questions/réponses par mots-clés)
    // -----------------------------------------------------------------------
    const faqs = [
      ['Comment prendre un rendez-vous ?', ['rendez-vous','rdv','prendre','reserver','reservation'],
        'Vous pouvez prendre rendez-vous directement depuis la page d\'accueil en cliquant sur "Prendre rendez-vous", ou en vous connectant à votre espace patient. Décrivez votre motif et le système vous orientera automatiquement vers le bon service.', 'rdv'],
      ['Comment annuler un rendez-vous ?', ['annuler','annulation','supprimer rendez-vous'],
        'Connectez-vous à votre espace patient, allez dans "Mes rendez-vous" et cliquez sur "Annuler" en face du rendez-vous concerné.', 'rdv'],
      ['Quels sont les horaires d\'ouverture ?', ['horaire','ouverture','ferme','heure'],
        'Le CSI Nkolfoulou est ouvert du lundi au vendredi de 07h30 à 18h00, le samedi de 07h30 à 13h00. Les urgences sont prises en charge 24h/24.', 'general'],
      ['Comment récupérer mes résultats d\'analyses ?', ['resultat','analyse','labo','laboratoire'],
        'Vos résultats d\'analyses sont disponibles dans votre espace patient une fois validés par le laboratoire. Vous recevrez également une notification.', 'dossier'],
      ['Comment payer ma facture ?', ['payer','paiement','facture','regler'],
        'Les paiements se font directement à l\'accueil du CSI (espèces, mobile money, carte). Un reçu PDF vous sera remis et disponible dans votre espace patient.', 'paiement'],
      ['J\'ai une urgence médicale, que faire ?', ['urgence','grave','accident','urgent'],
        'En cas d\'urgence vitale, rendez-vous directement au service des Urgences du CSI ou appelez immédiatement les secours. Ne passez pas par la réservation en ligne classique.', 'urgence'],
      ['Comment consulter mon dossier médical ?', ['dossier medical','mon dossier','historique medical'],
        'Votre dossier médical complet (antécédents, consultations, ordonnances, examens) est consultable dans votre espace patient, rubrique "Mon dossier".', 'dossier'],
      ['Qu\'est-ce qu\'une téléconsultation ?', ['teleconsultation','consultation a distance','video','visio'],
        'La téléconsultation vous permet de consulter un médecin à distance par chat et vidéo, directement depuis votre espace patient, sans vous déplacer.', 'rdv'],
      ['Comment obtenir mon QR code patient ?', ['qr code','qrcode','carte patient'],
        'Votre QR code patient est généré automatiquement lors de votre inscription et visible dans votre espace patient. Présentez-le à l\'accueil pour retrouver votre dossier instantanément.', 'dossier'],
      ['Où récupérer mes médicaments ?', ['medicament','pharmacie','ordonnance retirer'],
        'Présentez votre ordonnance (papier ou via votre espace patient) directement au comptoir de la pharmacie du CSI Nkolfoulou.', 'pharmacie'],
    ];

    for (const [question, motsCles, reponse, categorie] of faqs) {
      await client.query(
        `INSERT INTO chatbot_faq (question, mots_cles, reponse, categorie) VALUES ($1,$2,$3,$4)`,
        [question, motsCles, reponse, categorie]
      );
    }
    console.log('[Seed] FAQ chatbot insérée (' + faqs.length + ' entrées).');

    await client.query('COMMIT');
    console.log('\n[Seed] ✅ Données de démonstration insérées avec succès !');
    console.log('\n=== COMPTES DE CONNEXION (démo) ===');
    console.log('  Administrateur : admin@csi.cm          / Admin1234!');
    console.log('  Médecin        : medecin@csi.cm        / Medecin1234!');
    console.log('  Infirmier      : infirmier@csi.cm      / Infirmier1234!');
    console.log('  Laborantin     : laborantin@csi.cm     / Laborantin1234!');
    console.log('  Pharmacien     : pharmacien@csi.cm     / Pharmacien1234!');
    console.log('  Accueil        : accueil@csi.cm        / Accueil1234!');
    console.log('  Patient        : patient@csi.cm        / Patient1234!');
    console.log('=====================================\n');

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Seed] ERREUR :', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
