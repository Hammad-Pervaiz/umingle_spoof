const { activeUsers, activeSessions, reports, bans } = require('../store');
const { addToQueue, removeFromQueue, matchUsers } = require('../matchmaking/queue');

module.exports = function(io) {
  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);
    
    // Check if banned
    if (bans.has(socket.handshake.address)) {
      socket.emit('banned', { message: 'You are banned.' });
      socket.disconnect();
      return;
    }

    activeUsers.set(socket.id, { id: socket.id, socket });

    // Join Matchmaking Queue
    socket.on('join_queue', () => {
      console.log(`User ${socket.id} joining queue`);
      addToQueue(socket);
      
      const match = matchUsers();
      if (match) {
        const { userA, userB, sessionId } = match;
        
        activeSessions.set(sessionId, { userA: userA.id, userB: userB.id, startedAt: new Date() });
        
        // Notify both users
        userA.emit('match_found', { sessionId, peerId: userB.id, initiator: true });
        userB.emit('match_found', { sessionId, peerId: userA.id, initiator: false });
        
        // Join them to a socket room for easy chat broadcasting
        userA.join(sessionId);
        userB.join(sessionId);
      }
    });

    // WebRTC Signaling
    socket.on('webrtc_offer', ({ peerId, offer, sessionId }) => {
      const peer = activeUsers.get(peerId);
      if (peer) {
        peer.socket.emit('webrtc_offer', { peerId: socket.id, offer, sessionId });
      }
    });

    socket.on('webrtc_answer', ({ peerId, answer, sessionId }) => {
      const peer = activeUsers.get(peerId);
      if (peer) {
        peer.socket.emit('webrtc_answer', { peerId: socket.id, answer, sessionId });
      }
    });

    socket.on('webrtc_ice_candidate', ({ peerId, candidate, sessionId }) => {
      const peer = activeUsers.get(peerId);
      if (peer) {
        peer.socket.emit('webrtc_ice_candidate', { peerId: socket.id, candidate, sessionId });
      }
    });

    // Chat Message
    socket.on('chat_message', ({ sessionId, message }) => {
      // Send to the other person in the room
      socket.to(sessionId).emit('chat_message', { senderId: socket.id, message });
    });

    // Skip Match
    socket.on('skip_match', ({ sessionId }) => {
      const session = activeSessions.get(sessionId);
      if (session) {
        const peerId = session.userA === socket.id ? session.userB : session.userA;
        const peer = activeUsers.get(peerId);
        
        if (peer) {
          peer.socket.emit('peer_skipped');
          peer.socket.leave(sessionId);
        }
        
        socket.leave(sessionId);
        activeSessions.delete(sessionId);
        
        // The client will typically send 'join_queue' immediately after
      }
    });

    // Report User
    socket.on('report_user', ({ sessionId, reason }) => {
      const session = activeSessions.get(sessionId);
      if (session) {
        const reportedUserId = session.userA === socket.id ? session.userB : session.userA;
        reports.push({
          reportedUserId,
          reportedBy: socket.id,
          reason,
          sessionId,
          timestamp: new Date()
        });
        
        console.log(`User ${socket.id} reported ${reportedUserId} for ${reason}`);
        
        const peer = activeUsers.get(reportedUserId);
        if (peer) {
          peer.socket.emit('peer_skipped'); // Disconnect them
          peer.socket.leave(sessionId);
        }
        socket.leave(sessionId);
        activeSessions.delete(sessionId);
      }
    });

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
      removeFromQueue(socket.id);
      
      // Cleanup active sessions
      for (const [sessionId, session] of activeSessions.entries()) {
        if (session.userA === socket.id || session.userB === socket.id) {
          const peerId = session.userA === socket.id ? session.userB : session.userA;
          const peer = activeUsers.get(peerId);
          if (peer) {
            peer.socket.emit('peer_skipped');
          }
          activeSessions.delete(sessionId);
        }
      }
      activeUsers.delete(socket.id);
    });
  });
};
