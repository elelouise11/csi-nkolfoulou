/**
 * Client de téléconsultation : chat temps réel (garanti, via Socket.io) +
 * vidéo WebRTC best-effort (peut échouer en environnement local fermé,
 * auquel cas un mode de repli clair est affiché — le chat reste opérationnel
 * dans tous les cas, ce qui couvre l'usage réel de la fonctionnalité).
 *
 * Corrige par rapport à la version précédente :
 *  - teleconsultationId et expediteurId étaient absents de l'émission
 *    "message_chat", empêchant la sauvegarde en base des messages.
 *  - Aucun statut de connexion n'était affiché à l'utilisateur.
 *  - Aucun repli propre si la caméra n'est pas disponible (machine de test,
 *    permissions refusées, environnement sans webcam).
 */
let socket, localStream, peerConnection;
let SALON_CODE, TELECONSULTATION_ID, UTILISATEUR_ID, ROLE_COURANT;
let participantPresent = false;

const CONFIG_ICE = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
};

function majStatutConnexion(texte, type) {
  const el = document.getElementById('statutConnexion');
  if (!el) return;
  el.textContent = texte;
  el.className = 'statut-connexion statut-' + (type || 'info');
}

function initialiserTeleconsultation(salonCode, nom, role, userId, teleconsultationId) {
  SALON_CODE = salonCode;
  ROLE_COURANT = role;
  UTILISATEUR_ID = userId;
  TELECONSULTATION_ID = teleconsultationId || null;

  socket = io();
  majStatutConnexion('Connexion au salon en cours...', 'attente');

  socket.on('connect', () => {
    socket.emit('rejoindre_salon', { salonCode, nom, role });
    majStatutConnexion('✅ Connecté au salon — en attente de l\'autre participant...', 'attente');
  });

  socket.on('connect_error', () => {
    majStatutConnexion('⚠️ Connexion au serveur impossible. Le chat et la vidéo ne fonctionneront pas.', 'erreur');
  });

  // Signalisation WebRTC reçue de l'autre participant
  socket.on('webrtc_signal', async (signal) => {
    try {
      if (!peerConnection) await creerPeerConnection();
      if (signal.type === 'offer') {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(signal));
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        socket.emit('webrtc_signal', { salonCode: SALON_CODE, signal: answer });
      } else if (signal.type === 'answer') {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(signal));
      } else if (signal.candidate) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(signal));
      }
    } catch (err) {
      console.error('[Téléconsultation] Erreur signalisation WebRTC :', err);
      afficherReplisVideo();
    }
  });

  socket.on('participant_rejoint', async ({ nom: nomRemote, role: roleRemote }) => {
    participantPresent = true;
    ajouterMessageChat('Système', `${nomRemote} (${roleRemote}) a rejoint la consultation.`, 'systeme');
    majStatutConnexion('✅ ' + nomRemote + ' est connecté(e)', 'connecte');
    // L'initiateur (médecin) crée l'offre WebRTC
    if (role === 'medecin') {
      try {
        await creerPeerConnection();
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        socket.emit('webrtc_signal', { salonCode: SALON_CODE, signal: offer });
      } catch (err) {
        console.error('[Téléconsultation] Erreur création offre WebRTC :', err);
        afficherReplisVideo();
      }
    }
  });

  socket.on('participant_parti', ({ nom: nomRemote }) => {
    participantPresent = false;
    ajouterMessageChat('Système', `${nomRemote} a quitté la consultation.`, 'systeme');
    majStatutConnexion('⏳ En attente de reconnexion...', 'attente');
    const videoRemote = document.getElementById('videoRemote');
    if (videoRemote) videoRemote.srcObject = null;
  });

  socket.on('message_chat', ({ expediteurType, contenu }) => {
    // On affiche les messages venant de l'autre participant (pas l'écho de nos propres messages)
    if (expediteurType !== ROLE_COURANT) {
      ajouterMessageChat(expediteurType === 'medecin' ? 'Médecin' : 'Patient', contenu, 'distant');
    }
  });

  // Démarrer la caméra/micro locaux (best-effort)
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ video: true, audio: true }).then((stream) => {
      localStream = stream;
      const videoLocal = document.getElementById('videoLocal');
      if (videoLocal) videoLocal.srcObject = stream;
    }).catch((err) => {
      console.warn('[Téléconsultation] Caméra/micro non disponible :', err.message);
      afficherReplisVideo();
    });
  } else {
    afficherReplisVideo();
  }
}

/**
 * Affiche un message de repli clair quand la vidéo n'est pas disponible
 * (pas de caméra, navigateur sans support, ou réseau local bloquant WebRTC).
 * Le chat reste pleinement fonctionnel dans tous les cas.
 */
function afficherReplisVideo() {
  const zone = document.querySelector('.video-panel');
  if (zone && !document.getElementById('replisVideoMessage')) {
    const div = document.createElement('div');
    div.id = 'replisVideoMessage';
    div.className = 'replis-video';
    div.innerHTML = `
      <span style="font-size:2rem">📵</span>
      <p><strong>Vidéo indisponible sur cet environnement.</strong></p>
      <p style="font-size:0.85rem; opacity:0.85">
        Cause possible : pas de caméra détectée, permission refusée, ou réseau local
        empêchant la connexion directe entre les deux navigateurs (normal en test sur
        une seule machine). <strong>Le chat ci-contre reste pleinement fonctionnel</strong>
        pour mener la téléconsultation.
      </p>`;
    zone.appendChild(div);
  }
}

async function creerPeerConnection() {
  peerConnection = new RTCPeerConnection(CONFIG_ICE);
  if (localStream) {
    localStream.getTracks().forEach(track => peerConnection.addTrack(track, localStream));
  }
  peerConnection.onicecandidate = ({ candidate }) => {
    if (candidate) socket.emit('webrtc_signal', { salonCode: SALON_CODE, signal: candidate });
  };
  peerConnection.ontrack = ({ streams }) => {
    const videoRemote = document.getElementById('videoRemote');
    if (videoRemote) videoRemote.srcObject = streams[0];
  };
  peerConnection.oniceconnectionstatechange = () => {
    if (['failed', 'disconnected'].includes(peerConnection.iceConnectionState)) {
      afficherReplisVideo();
    }
  };
}

function toggleMicro() {
  if (!localStream) return;
  localStream.getAudioTracks().forEach(t => { t.enabled = !t.enabled; });
  const btn = document.getElementById('btnMicro');
  if (btn && localStream.getAudioTracks()[0]) {
    btn.textContent = localStream.getAudioTracks()[0].enabled ? '🎙️ Micro' : '🔇 Micro off';
  }
}

function toggleCamera() {
  if (!localStream) return;
  localStream.getVideoTracks().forEach(t => { t.enabled = !t.enabled; });
  const btn = document.getElementById('btnCamera');
  if (btn && localStream.getVideoTracks()[0]) {
    btn.textContent = localStream.getVideoTracks()[0].enabled ? '📷 Caméra' : '🚫 Caméra off';
  }
}

function terminerConsultation() {
  if (confirm('Êtes-vous sûr de vouloir terminer la consultation ?')) {
    if (localStream) localStream.getTracks().forEach(t => t.stop());
    if (peerConnection) peerConnection.close();
    if (socket) {
      socket.emit('quitter_salon', { salonCode: SALON_CODE });
      socket.disconnect();
    }
    window.location.href = ROLE_COURANT === 'medecin' ? '/medecin/rendez-vous' : '/patient/rendez-vous';
  }
}

function envoyerMessage(event) {
  event.preventDefault();
  const input = document.getElementById('chatInput');
  const texte = input.value.trim();
  if (!texte) return;
  socket.emit('message_chat', {
    salonCode: SALON_CODE,
    teleconsultationId: TELECONSULTATION_ID,
    expediteurId: UTILISATEUR_ID,
    expediteurType: ROLE_COURANT,
    contenu: texte
  });
  ajouterMessageChat('Moi', texte, 'local');
  input.value = '';
}

function ajouterMessageChat(expediteur, texte, type) {
  const zone = document.getElementById('chatMessages');
  if (!zone) return;
  const msg = document.createElement('div');
  msg.className = 'chat-msg chat-msg-' + (type || 'systeme');
  const heure = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  msg.innerHTML = `<strong>${expediteur}</strong> <span class="chat-msg-heure">${heure}</span><br>${texte}`;
  zone.appendChild(msg);
  zone.scrollTop = zone.scrollHeight;
}
