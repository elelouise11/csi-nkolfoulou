/**
 * MOTEUR D'ORIENTATION INTELLIGENTE
 * ----------------------------------------------------------------------
 * Analyse le motif de consultation en langage libre saisi par le patient
 * et détecte automatiquement le service le plus probable, par un système
 * de score basé sur des mots-clés (aucune dépendance externe / aucune
 * clé API nécessaire).
 *
 * Pour brancher une vraie IA générative à la place (OpenAI/Anthropic),
 * il suffit de remplacer la fonction `detecterService` ci-dessous par un
 * appel API, en conservant la même signature de retour.
 * ----------------------------------------------------------------------
 */

// Dictionnaire de mots-clés par service (code du service en base de données)
const DICTIONNAIRE_SERVICES = {
  URGENCES: [
    'urgence', 'urgent', 'accident', 'hémorragie', 'hemorragie', 'inconscient',
    'évanoui', 'evanoui', 'choc', 'brûlure grave', 'brulure grave', 'intoxication',
    'sang abondant', 'asphyxie', 'étouffement', 'etouffement', 'convulsion'
  ],
  CARDIOLOGIE: [
    'cœur', 'coeur', 'poitrine', 'thorax', 'cardiaque', 'palpitation',
    'tension artérielle', 'tension arterielle', 'essoufflement', 'douleur thoracique',
    'infarctus', 'arythmie', 'tachycardie'
  ],
  PEDIATRIE: [
    'enfant', 'bébé', 'bebe', 'nourrisson', 'fièvre enfant', 'fievre enfant',
    'vaccination enfant', 'croissance', 'pédiatrique', 'pediatrique'
  ],
  GYNECOLOGIE: [
    'grossesse', 'enceinte', 'règles', 'regles', 'menstruation', 'accouchement',
    'gynéco', 'gyneco', 'maternité', 'maternite', 'contraception', 'ménopause',
    'menopause', 'suivi prénatal', 'suivi prenatal'
  ],
  OPHTALMOLOGIE: [
    'vue', 'œil', 'oeil', 'yeux', 'vision', 'lunettes', 'lentilles',
    'douleur oculaire', 'baisse de vision', 'rougeur oculaire', 'cataracte'
  ],
  ORTHOPEDIE: [
    'fracture', 'entorse', 'articulation', 'genou', 'épaule', 'epaule',
    'dos', 'colonne', 'os', 'luxation', 'douleur articulaire', 'foulure'
  ],
  NEUROLOGIE: [
    'migraine', 'céphalée', 'cephalee', 'vertige', 'paralysie', 'épilepsie',
    'epilepsie', 'tremblement', 'perte de mémoire', 'perte de memoire',
    'engourdissement', 'avc'
  ],
  PSYCHIATRIE: [
    'anxiété', 'anxiete', 'dépression', 'depression', 'stress', 'insomnie',
    'angoisse', 'sommeil', 'humeur', 'panique', 'santé mentale', 'sante mentale'
  ],
  LABORATOIRE: [
    'analyse', 'prise de sang', 'résultat examen', 'resultat examen',
    'bilan sanguin', 'test laboratoire'
  ],
  MEDECINE_GENERALE: [
    'fièvre', 'fievre', 'toux', 'grippe', 'rhume', 'fatigue', 'mal de gorge',
    'douleur générale', 'douleur generale', 'consultation générale', 'consultation generale',
    'mal de tête', 'mal de tete', 'diarrhée', 'diarrhee', 'vomissement'
  ]
};

/**
 * Normalise une chaîne : minuscules + suppression des accents.
 */
function normaliser(texte) {
  return (texte || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Détecte le(s) service(s) probable(s) à partir d'un texte libre.
 * @param {string} motif - Texte libre saisi par le patient
 * @returns {{ meilleurService: string|null, scores: Object, urgent: boolean }}
 */
function detecterService(motif) {
  const texte = normaliser(motif);
  const scores = {};

  for (const [service, motsCles] of Object.entries(DICTIONNAIRE_SERVICES)) {
    let score = 0;
    for (const mot of motsCles) {
      if (texte.includes(normaliser(mot))) {
        score += 1;
      }
    }
    if (score > 0) scores[service] = score;
  }

  const urgent = Object.prototype.hasOwnProperty.call(scores, 'URGENCES');

  let meilleurService = null;
  let meilleurScore = 0;
  for (const [service, score] of Object.entries(scores)) {
    if (score > meilleurScore) {
      meilleurScore = score;
      meilleurService = service;
    }
  }

  // Par défaut, si rien n'est détecté, on oriente vers la médecine générale
  if (!meilleurService) {
    meilleurService = 'MEDECINE_GENERALE';
  }

  return { meilleurService, scores, urgent };
}

/**
 * Questionnaires ciblés par service (utilisés pour l'étape 4 du parcours patient).
 * Chaque question a un identifiant stable utilisé comme clé dans les réponses JSON.
 */
const QUESTIONNAIRES = {
  CARDIOLOGIE: [
    { id: 'duree_douleur', question: 'Depuis combien de temps avez-vous cette douleur ?', type: 'texte' },
    { id: 'antecedents_cardiaques', question: 'Avez-vous des antécédents cardiaques ?', type: 'oui_non' },
    { id: 'medicaments_actuels', question: 'Prenez-vous des médicaments actuellement ?', type: 'texte' },
    { id: 'fumeur', question: 'Fumez-vous ?', type: 'oui_non' }
  ],
  GYNECOLOGIE: [
    { id: 'enceinte', question: 'Êtes-vous enceinte ?', type: 'oui_non' },
    { id: 'mois_grossesse', question: 'Si oui, à quel mois de grossesse êtes-vous ?', type: 'nombre' },
    { id: 'dernieres_regles', question: 'Quelle est la date de vos dernières règles ?', type: 'date' },
    { id: 'accouchements_anterieurs', question: 'Avez-vous déjà accouché ?', type: 'oui_non' }
  ],
  OPHTALMOLOGIE: [
    { id: 'porte_correction', question: 'Portez-vous des lunettes ou des lentilles ?', type: 'oui_non' },
    { id: 'douleur_oculaire', question: 'Avez-vous des douleurs oculaires ?', type: 'oui_non' },
    { id: 'baisse_vision_soudaine', question: 'Avez-vous constaté une baisse de vision soudaine ?', type: 'oui_non' }
  ],
  PEDIATRIE: [
    { id: 'age_enfant', question: 'Quel est l\'âge de l\'enfant ?', type: 'texte' },
    { id: 'fievre', question: 'L\'enfant a-t-il de la fièvre ?', type: 'oui_non' },
    { id: 'vaccins_a_jour', question: 'Les vaccins de l\'enfant sont-ils à jour ?', type: 'oui_non' }
  ],
  ORTHOPEDIE: [
    { id: 'circonstance', question: 'Dans quelles circonstances la douleur est-elle apparue (chute, choc, effort) ?', type: 'texte' },
    { id: 'mobilite', question: 'Pouvez-vous bouger normalement la zone concernée ?', type: 'oui_non' },
    { id: 'gonflement', question: 'Observez-vous un gonflement ou une déformation ?', type: 'oui_non' }
  ],
  NEUROLOGIE: [
    { id: 'frequence_symptome', question: 'À quelle fréquence ce symptôme survient-il ?', type: 'texte' },
    { id: 'facteurs_declenchants', question: 'Y a-t-il des facteurs déclenchants identifiés ?', type: 'texte' },
    { id: 'antecedents_neuro', question: 'Avez-vous des antécédents neurologiques connus ?', type: 'oui_non' }
  ],
  PSYCHIATRIE: [
    { id: 'duree_symptomes', question: 'Depuis combien de temps ressentez-vous ces symptômes ?', type: 'texte' },
    { id: 'impact_quotidien', question: 'Ces symptômes impactent-ils votre vie quotidienne ?', type: 'oui_non' },
    { id: 'suivi_anterieur', question: 'Avez-vous déjà bénéficié d\'un suivi psychologique/psychiatrique ?', type: 'oui_non' }
  ],
  URGENCES: [
    { id: 'gravite_percue', question: 'Comment évaluez-vous la gravité de la situation (légère, modérée, grave) ?', type: 'texte' },
    { id: 'depuis_quand', question: 'Depuis combien de temps cela a-t-il commencé ?', type: 'texte' }
  ],
  MEDECINE_GENERALE: [
    { id: 'duree_symptomes_general', question: 'Depuis combien de temps avez-vous ces symptômes ?', type: 'texte' },
    { id: 'fievre_generale', question: 'Avez-vous de la fièvre ?', type: 'oui_non' },
    { id: 'traitement_en_cours', question: 'Suivez-vous un traitement en cours ?', type: 'texte' }
  ],
  LABORATOIRE: [
    { id: 'type_analyse', question: 'Quel type d\'analyse souhaitez-vous effectuer ou avez-vous été orienté pour réaliser ?', type: 'texte' },
    { id: 'prescription_medicale', question: 'Avez-vous une prescription médicale pour cet examen ?', type: 'oui_non' }
  ]
};

/**
 * Suggestions de pistes diagnostiques (médecin), à partir du motif + diagnostic en cours de saisie.
 * Reste volontairement prudent : il s'agit de pistes à confirmer par le médecin, jamais d'un diagnostic final.
 */
const PISTES_DIAGNOSTIQUES = {
  'fievre+toux': 'Piste possible : infection respiratoire (grippe, bronchite). À confirmer par examen clinique.',
  'douleur thoracique': 'Piste possible : à explorer en cardiologie (angor, péricardite) ou pneumologie. ECG recommandé.',
  'fievre+enfant': 'Piste possible : infection virale ou bactérienne pédiatrique. Surveiller la température et l\'hydratation.',
  'douleur articulaire+gonflement': 'Piste possible : arthrite, entorse ou traumatisme. Imagerie recommandée si persistant.',
  'cephalee+vertige': 'Piste possible : migraine, hypertension ou trouble vestibulaire. Mesurer la tension artérielle.'
};

/**
 * Génère une ou plusieurs suggestions de pistes diagnostiques à partir
 * du motif de consultation et/ou du diagnostic partiel saisi par le médecin.
 * Moteur par règles (mots-clés), aucune IA générative externe requise.
 */
function suggererDiagnostic(motif, diagnosticPartiel) {
  const texte = normaliser(`${motif || ''} ${diagnosticPartiel || ''}`);
  const suggestions = [];

  const presenceFievre = texte.includes('fievre');
  const presenceToux = texte.includes('toux');
  const presenceEnfant = texte.includes('enfant') || texte.includes('bebe');
  const presenceDouleurThorax = texte.includes('poitrine') || texte.includes('thorax');
  const presenceDouleurArticulaire = texte.includes('articulation') || texte.includes('genou') || texte.includes('epaule');
  const presenceGonflement = texte.includes('gonflement') || texte.includes('enflure');
  const presenceCephalee = texte.includes('cephalee') || texte.includes('migraine') || texte.includes('mal de tete');
  const presenceVertige = texte.includes('vertige');

  if (presenceFievre && presenceToux) suggestions.push(PISTES_DIAGNOSTIQUES['fievre+toux']);
  if (presenceDouleurThorax) suggestions.push(PISTES_DIAGNOSTIQUES['douleur thoracique']);
  if (presenceFievre && presenceEnfant) suggestions.push(PISTES_DIAGNOSTIQUES['fievre+enfant']);
  if (presenceDouleurArticulaire && presenceGonflement) suggestions.push(PISTES_DIAGNOSTIQUES['douleur articulaire+gonflement']);
  if (presenceCephalee && presenceVertige) suggestions.push(PISTES_DIAGNOSTIQUES['cephalee+vertige']);

  return suggestions;
}

module.exports = { detecterService, QUESTIONNAIRES, normaliser, suggererDiagnostic };
