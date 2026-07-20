/**
 * Génération de documents PDF avec PDFKit :
 *  - Ordonnances médicales
 *  - Reçus de paiement
 *  - Rapports statistiques
 * Tous les PDF sont écrits sur disque puis le chemin relatif est renvoyé.
 */
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const dayjs = require('dayjs');

const ENTETE_NOM = 'CSI NKOLFOULOU';
const ENTETE_ADRESSE = 'Centre de Santé Intégré de Nkolfoulou — Yaoundé, Cameroun';
const ENTETE_CONTACT = 'Tél : +237 6XX XXX XXX | Email : contact@csi-nkolfoulou.cm';
const COULEUR_PRIMAIRE = '#0B3D5C';
const COULEUR_ACCENT = '#1E9E8C';

function dossierSortie(sousDossier) {
  const dossier = path.join(__dirname, '..', 'public', 'uploads', sousDossier);
  fs.mkdirSync(dossier, { recursive: true });
  return dossier;
}

function dessinerEntete(doc, titre) {
  doc.fillColor(COULEUR_PRIMAIRE)
    .fontSize(18).font('Helvetica-Bold').text(ENTETE_NOM, { align: 'center' });
  doc.fillColor('#444444')
    .fontSize(9).font('Helvetica').text(ENTETE_ADRESSE, { align: 'center' });
  doc.text(ENTETE_CONTACT, { align: 'center' });
  doc.moveDown(0.5);
  doc.strokeColor(COULEUR_ACCENT).lineWidth(2)
    .moveTo(50, doc.y).lineTo(545, doc.y).stroke();
  doc.moveDown(1);
  doc.fillColor(COULEUR_PRIMAIRE).fontSize(14).font('Helvetica-Bold')
    .text(titre, { align: 'center' });
  doc.moveDown(1);
  doc.fillColor('#000000').font('Helvetica').fontSize(11);
}

/**
 * Génère le PDF d'une ordonnance médicale.
 */
async function genererPdfOrdonnance({ ordonnance, patient, medecin, lignes }) {
  const dossier = dossierSortie('ordonnances');
  const nomFichier = `ordonnance_${ordonnance.numero_ordonnance}.pdf`;
  const cheminComplet = path.join(dossier, nomFichier);

  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  doc.pipe(fs.createWriteStream(cheminComplet));

  dessinerEntete(doc, 'ORDONNANCE MÉDICALE');

  doc.font('Helvetica-Bold').text(`N° Ordonnance : `, { continued: true })
    .font('Helvetica').text(ordonnance.numero_ordonnance);
  doc.font('Helvetica-Bold').text(`Date d'émission : `, { continued: true })
    .font('Helvetica').text(dayjs(ordonnance.date_emission).format('DD/MM/YYYY à HH:mm'));
  doc.moveDown(0.5);

  doc.font('Helvetica-Bold').text('Patient : ', { continued: true })
    .font('Helvetica').text(`${patient.nom} ${patient.prenom}`);
  doc.font('Helvetica-Bold').text('N° Dossier : ', { continued: true })
    .font('Helvetica').text(patient.numero_dossier);
  doc.font('Helvetica-Bold').text('Date de naissance : ', { continued: true })
    .font('Helvetica').text(patient.date_naissance ? dayjs(patient.date_naissance).format('DD/MM/YYYY') : 'N/C');
  doc.moveDown(0.5);

  doc.font('Helvetica-Bold').text('Médecin prescripteur : ', { continued: true })
    .font('Helvetica').text(`Dr. ${medecin.nom} ${medecin.prenom}${medecin.specialite ? ' — ' + medecin.specialite : ''}`);
  doc.moveDown(1);

  doc.fillColor(COULEUR_PRIMAIRE).font('Helvetica-Bold').fontSize(12).text('Prescription :');
  doc.fillColor('#000000').moveDown(0.3);

  lignes.forEach((ligne, index) => {
    const designation = ligne.designation_libre || ligne.nom_medicament || 'Médicament non spécifié';
    doc.font('Helvetica-Bold').fontSize(11).text(`${index + 1}. ${designation}`);
    if (ligne.posologie) {
      doc.font('Helvetica').fontSize(10).text(`   Posologie : ${ligne.posologie}`);
    }
    if (ligne.quantite_prescrite) {
      doc.font('Helvetica').fontSize(10).text(`   Quantité : ${ligne.quantite_prescrite}`);
    }
    if (ligne.duree_traitement) {
      doc.font('Helvetica').fontSize(10).text(`   Durée du traitement : ${ligne.duree_traitement}`);
    }
    doc.moveDown(0.4);
  });

  if (ordonnance.observations) {
    doc.moveDown(0.5);
    doc.font('Helvetica-Bold').fontSize(11).text('Observations :');
    doc.font('Helvetica').fontSize(10).text(ordonnance.observations);
  }

  doc.moveDown(2);
  doc.font('Helvetica').fontSize(10).text('Signature du médecin :', { align: 'right' });
  doc.moveDown(2);
  doc.fontSize(8).fillColor('#888888')
    .text('Document généré électroniquement par le système CSI Nkolfoulou — Respect du secret médical.', { align: 'center' });

  doc.end();

  await new Promise((resolve) => doc.on('end', resolve));
  return `/uploads/ordonnances/${nomFichier}`;
}

/**
 * Génère le PDF d'un reçu de paiement.
 */
async function genererPdfRecu({ paiement, facture, patient, lignesFacture, encaisseurNom }) {
  const dossier = dossierSortie('recus');
  const nomFichier = `recu_${paiement.numero_recu}.pdf`;
  const cheminComplet = path.join(dossier, nomFichier);

  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  doc.pipe(fs.createWriteStream(cheminComplet));

  dessinerEntete(doc, 'REÇU DE PAIEMENT');

  doc.font('Helvetica-Bold').text('N° Reçu : ', { continued: true })
    .font('Helvetica').text(paiement.numero_recu);
  doc.font('Helvetica-Bold').text('Date : ', { continued: true })
    .font('Helvetica').text(dayjs(paiement.created_at).format('DD/MM/YYYY à HH:mm'));
  doc.moveDown(0.5);

  doc.font('Helvetica-Bold').text('Patient : ', { continued: true })
    .font('Helvetica').text(`${patient.nom} ${patient.prenom}`);
  doc.font('Helvetica-Bold').text('N° Dossier : ', { continued: true })
    .font('Helvetica').text(patient.numero_dossier);
  doc.font('Helvetica-Bold').text('N° Facture : ', { continued: true })
    .font('Helvetica').text(facture.numero_facture);
  doc.moveDown(1);

  doc.fillColor(COULEUR_PRIMAIRE).font('Helvetica-Bold').fontSize(12).text('Détail de la facture :');
  doc.fillColor('#000000').moveDown(0.3);

  const startX = 50;
  let y = doc.y;
  doc.font('Helvetica-Bold').fontSize(10);
  doc.text('Désignation', startX, y);
  doc.text('Qté', 330, y);
  doc.text('Prix unit.', 380, y);
  doc.text('Montant', 470, y);
  y += 18;
  doc.moveTo(startX, y).lineTo(545, y).strokeColor('#cccccc').stroke();
  y += 6;

  doc.font('Helvetica').fontSize(10);
  lignesFacture.forEach((ligne) => {
    doc.text(ligne.designation, startX, y, { width: 270 });
    doc.text(String(ligne.quantite), 330, y);
    doc.text(Number(ligne.prix_unitaire).toLocaleString('fr-FR'), 380, y);
    doc.text(Number(ligne.montant).toLocaleString('fr-FR') + ' FCFA', 470, y);
    y += 18;
  });

  y += 6;
  doc.moveTo(startX, y).lineTo(545, y).strokeColor('#cccccc').stroke();
  y += 10;

  doc.font('Helvetica-Bold').fontSize(11);
  doc.text(`Montant total : ${Number(facture.montant_total).toLocaleString('fr-FR')} FCFA`, startX, y, { align: 'right', width: 495 });
  y += 16;
  doc.fillColor(COULEUR_ACCENT);
  doc.text(`Montant payé (ce reçu) : ${Number(paiement.montant).toLocaleString('fr-FR')} FCFA`, startX, y, { align: 'right', width: 495 });
  doc.fillColor('#000000');
  y += 16;
  doc.font('Helvetica').fontSize(10);
  doc.text(`Mode de paiement : ${paiement.mode}`, startX, y, { align: 'right', width: 495 });

  doc.moveDown(3);
  doc.fontSize(10).text(`Encaissé par : ${encaisseurNom || 'N/C'}`, { align: 'right' });

  doc.moveDown(2);
  doc.fontSize(8).fillColor('#888888')
    .text('Merci de votre confiance — CSI Nkolfoulou.', { align: 'center' });

  doc.end();

  await new Promise((resolve) => doc.on('end', resolve));
  return `/uploads/recus/${nomFichier}`;
}

/**
 * Génère un rapport statistique PDF générique (titre + liste de sections texte/tableau).
 * `sections` est un tableau de { titre, lignes: [string] } ou { titre, tableau: { entetes, lignes } }
 */
async function genererPdfRapport({ titre, periode, sections }) {
  const dossier = dossierSortie('rapports');
  const nomFichier = `rapport_${Date.now()}.pdf`;
  const cheminComplet = path.join(dossier, nomFichier);

  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  doc.pipe(fs.createWriteStream(cheminComplet));

  dessinerEntete(doc, titre);

  if (periode) {
    doc.font('Helvetica').fontSize(10).fillColor('#555555')
      .text(`Période : ${periode}`, { align: 'center' });
    doc.moveDown(1);
  }
  doc.fillColor('#000000');

  sections.forEach((section) => {
    doc.font('Helvetica-Bold').fontSize(12).fillColor(COULEUR_PRIMAIRE).text(section.titre);
    doc.fillColor('#000000').moveDown(0.3);

    if (section.lignes) {
      section.lignes.forEach((ligne) => {
        doc.font('Helvetica').fontSize(10).text(`• ${ligne}`);
      });
    }

    if (section.tableau) {
      const { entetes, lignes } = section.tableau;
      let y = doc.y + 4;
      const colWidth = 495 / entetes.length;
      doc.font('Helvetica-Bold').fontSize(9);
      entetes.forEach((entete, i) => {
        doc.text(entete, 50 + i * colWidth, y, { width: colWidth });
      });
      y += 14;
      doc.moveTo(50, y).lineTo(545, y).strokeColor('#cccccc').stroke();
      y += 6;
      doc.font('Helvetica').fontSize(9);
      lignes.forEach((ligneTab) => {
        ligneTab.forEach((valeur, i) => {
          doc.text(String(valeur), 50 + i * colWidth, y, { width: colWidth });
        });
        y += 14;
      });
      doc.y = y;
    }

    doc.moveDown(1);
  });

  doc.moveDown(1);
  doc.fontSize(8).fillColor('#888888')
    .text(`Rapport généré le ${dayjs().format('DD/MM/YYYY à HH:mm')} — CSI Nkolfoulou.`, { align: 'center' });

  doc.end();

  await new Promise((resolve) => doc.on('end', resolve));
  return `/uploads/rapports/${nomFichier}`;
}

/**
 * Génère le PDF du dossier médical complet d'un patient : identité, antécédents,
 * allergies, vaccinations, maladies chroniques, toutes les consultations, tous
 * les examens, toutes les ordonnances (avec leurs lignes), les hospitalisations
 * et les recommandations médicales.
 */
async function genererPdfDossierMedical({ patient, dossier, allergies, vaccinations, maladiesChroniques, consultations, examens, ordonnances, hospitalisations = [], recommandations = [] }) {
  const dossierSortieDisque = dossierSortie('dossiers_medicaux');
  const nomFichier = `dossier_${patient.numero_dossier}_${Date.now()}.pdf`;
  const cheminComplet = path.join(dossierSortieDisque, nomFichier);

  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  doc.pipe(fs.createWriteStream(cheminComplet));

  dessinerEntete(doc, 'DOSSIER MÉDICAL COMPLET');

  function sectionTitre(titre) {
    doc.moveDown(0.8);
    doc.fillColor(COULEUR_PRIMAIRE).font('Helvetica-Bold').fontSize(12).text(titre);
    doc.fillColor('#000000').font('Helvetica').fontSize(10);
    doc.moveDown(0.3);
  }

  doc.font('Helvetica-Bold').text('Patient : ', { continued: true })
    .font('Helvetica').text(`${patient.nom} ${patient.prenom}`);
  doc.font('Helvetica-Bold').text('N° Dossier : ', { continued: true })
    .font('Helvetica').text(patient.numero_dossier);
  doc.font('Helvetica-Bold').text('Date de naissance : ', { continued: true })
    .font('Helvetica').text(patient.date_naissance ? dayjs(patient.date_naissance).format('DD/MM/YYYY') : 'N/C');
  doc.font('Helvetica-Bold').text('Sexe : ', { continued: true })
    .font('Helvetica').text(patient.sexe === 'M' ? 'Masculin' : 'Féminin');
  doc.font('Helvetica-Bold').text('Téléphone : ', { continued: true })
    .font('Helvetica').text(patient.telephone || 'N/C');
  if (patient.groupe_sanguin) {
    doc.font('Helvetica-Bold').text('Groupe sanguin : ', { continued: true })
      .font('Helvetica').text(patient.groupe_sanguin);
  }

  sectionTitre('Antécédents');
  if (dossier && (dossier.antecedents_medicaux || dossier.antecedents_chirurgicaux || dossier.antecedents_familiaux)) {
    if (dossier.antecedents_medicaux) doc.text(`Médicaux : ${dossier.antecedents_medicaux}`);
    if (dossier.antecedents_chirurgicaux) doc.text(`Chirurgicaux : ${dossier.antecedents_chirurgicaux}`);
    if (dossier.antecedents_familiaux) doc.text(`Familiaux : ${dossier.antecedents_familiaux}`);
  } else {
    doc.text('Aucun antécédent enregistré.');
  }

  sectionTitre('Allergies');
  if (allergies.length === 0) { doc.text('Aucune allergie connue.'); }
  else { allergies.forEach(a => doc.text(`• ${a.libelle} (gravité : ${a.gravite}${a.observations ? ' — ' + a.observations : ''})`)); }

  sectionTitre('Vaccinations');
  if (vaccinations.length === 0) { doc.text('Aucune vaccination enregistrée.'); }
  else { vaccinations.forEach(v => doc.text(`• ${v.vaccin} — ${dayjs(v.date_administration).format('DD/MM/YYYY')}${v.dose ? ' (' + v.dose + ')' : ''}`)); }

  sectionTitre('Maladies chroniques');
  if (maladiesChroniques.length === 0) { doc.text('Aucune maladie chronique enregistrée.'); }
  else { maladiesChroniques.forEach(m => doc.text(`• ${m.libelle}${m.traitement_en_cours ? ' — Traitement : ' + m.traitement_en_cours : ''}`)); }

  sectionTitre('Historique des consultations');
  if (consultations.length === 0) { doc.text('Aucune consultation enregistrée.'); }
  else {
    consultations.forEach(c => {
      doc.font('Helvetica-Bold').text(`${dayjs(c.date_consultation).format('DD/MM/YYYY à HH:mm')} — ${c.service_nom || 'N/C'}${c.medecin_nom ? ' — Dr. ' + c.medecin_prenom + ' ' + c.medecin_nom : ''}`);
      doc.font('Helvetica');
      if (c.motif) doc.text(`   Motif : ${c.motif}`);
      if (c.diagnostic) doc.text(`   Diagnostic : ${c.diagnostic}`);
      if (c.traitement_prescrit) doc.text(`   Traitement : ${c.traitement_prescrit}`);
      if (c.observations) doc.text(`   Observations : ${c.observations}`);
      doc.moveDown(0.3);
    });
  }

  sectionTitre('Examens');
  if (examens.length === 0) { doc.text('Aucun examen enregistré.'); }
  else {
    examens.forEach(e => {
      doc.font('Helvetica-Bold').text(`${dayjs(e.date_demande).format('DD/MM/YYYY')} — ${e.type_examen_nom || 'Examen'} (${e.statut})`);
      doc.font('Helvetica');
      if (e.resultat) doc.text(`   Résultat : ${e.resultat}`);
      if (e.resultat_critique) doc.fillColor('#c0392b').text('   ⚠ Résultat critique').fillColor('#000000');
      doc.moveDown(0.3);
    });
  }

  sectionTitre('Ordonnances');
  if (ordonnances.length === 0) { doc.text('Aucune ordonnance enregistrée.'); }
  else {
    ordonnances.forEach(o => {
      doc.font('Helvetica-Bold').text(`N° ${o.numero_ordonnance} — ${dayjs(o.date_emission).format('DD/MM/YYYY')}${o.medecin_nom ? ' — Dr. ' + o.medecin_prenom + ' ' + o.medecin_nom : ''}`);
      doc.font('Helvetica');
      (o.lignes || []).forEach(l => {
        const designation = l.designation_libre || l.medicament_nom || 'Médicament non spécifié';
        doc.text(`   • ${designation}${l.posologie ? ' — ' + l.posologie : ''}${l.duree_traitement ? ' (' + l.duree_traitement + ')' : ''}`);
      });
      doc.moveDown(0.3);
    });
  }

  sectionTitre('Hospitalisations');
  if (hospitalisations.length === 0) { doc.text('Aucune hospitalisation enregistrée.'); }
  else {
    hospitalisations.forEach(h => {
      const duree = h.date_sortie
        ? Math.max(1, dayjs(h.date_sortie).diff(dayjs(h.date_admission), 'day'))
        : null;
      doc.font('Helvetica-Bold').text(
        `${dayjs(h.date_admission).format('DD/MM/YYYY')}` +
        (h.date_sortie ? ` → ${dayjs(h.date_sortie).format('DD/MM/YYYY')} (${duree} jour${duree > 1 ? 's' : ''})` : ' — en cours') +
        ` — ${h.service_nom || 'N/C'}`
      );
      doc.font('Helvetica').text(`   Motif : ${h.motif_hospitalisation}`);
      if (h.medecin_nom) doc.text(`   Médecin responsable : Dr. ${h.medecin_prenom} ${h.medecin_nom}`);
      if (h.diagnostic_sortie) doc.text(`   Diagnostic de sortie : ${h.diagnostic_sortie}`);
      doc.moveDown(0.3);
    });
  }

  sectionTitre('Recommandations médicales');
  if (recommandations.length === 0) { doc.text('Aucune recommandation enregistrée.'); }
  else {
    recommandations.forEach(r => {
      doc.font('Helvetica-Bold').text(`${dayjs(r.created_at).format('DD/MM/YYYY')}${r.medecin_nom ? ' — Dr. ' + r.medecin_prenom + ' ' + r.medecin_nom : ''}`);
      doc.font('Helvetica').text(`   ${r.contenu}`);
      doc.moveDown(0.3);
    });
  }

  doc.moveDown(1);
  doc.fontSize(8).fillColor('#888888')
    .text(`Document généré électroniquement le ${dayjs().format('DD/MM/YYYY à HH:mm')} par le système CSI Nkolfoulou — Confidentiel, secret médical.`, { align: 'center' });

  doc.end();

  await new Promise((resolve) => doc.on('end', resolve));
  return `/uploads/dossiers_medicaux/${nomFichier}`;
}

module.exports = { genererPdfOrdonnance, genererPdfRecu, genererPdfRapport, genererPdfDossierMedical };
