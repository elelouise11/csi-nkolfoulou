/**
 * Gestion temps réel de la téléconsultation via Socket.io.
 * - Chat texte instantané entre médecin et patient
 * - Relai des messages de signalisation WebRTC (offer/answer/ice candidates)
 *   pour établir la connexion audio/vidéo peer-to-peer entre les deux navigateurs.
 *
 * Chaque téléconsultation possède un "salon" identifié par son salon_code
 * (stocké en base, table teleconsultations). Les utilisateurs rejoignent ce
 * salon avec l'événement "rejoindre_salon".
 */
const { pool } = require('../config/database');

function enregistrerSocketTeleconsultation(io) {
  io.on('connection', (socket) => {
    socket.on('rejoindre_salon', ({ salonCode, nom, role }) => {
      socket.join(salonCode);
      socket.data.salonCode = salonCode;
      socket.data.nom = nom;
      socket.data.role = role;
      socket.to(salonCode).emit('participant_rejoint', { nom, role });
    });

    // Relai des messages de chat (et sauvegarde en base)
    socket.on('message_chat', async ({ salonCode, teleconsultationId, expediteurId, expediteurType, contenu }) => {
      io.to(salonCode).emit('message_chat', {
        expediteurType,
        contenu,
        date: new Date().toISOString()
      });
      try {
        await pool.query(
          `INSERT INTO teleconsultation_messages (teleconsultation_id, expediteur_id, expediteur_type, contenu)
           VALUES ($1, $2, $3, $4)`,
          [teleconsultationId, expediteurId, expediteurType, contenu]
        );
      } catch (err) {
        console.error('[Téléconsultation] Erreur sauvegarde message :', err.message);
      }
    });

    // Signalisation WebRTC (offer / answer / ice candidate) relayée telle quelle aux autres membres du salon
    socket.on('webrtc_signal', ({ salonCode, signal }) => {
      socket.to(salonCode).emit('webrtc_signal', signal);
    });

    socket.on('quitter_salon', ({ salonCode }) => {
      socket.leave(salonCode);
      socket.to(salonCode).emit('participant_parti', { nom: socket.data.nom });
    });

    socket.on('disconnect', () => {
      if (socket.data.salonCode) {
        socket.to(socket.data.salonCode).emit('participant_parti', { nom: socket.data.nom });
      }
    });
  });
}

module.exports = enregistrerSocketTeleconsultation;
