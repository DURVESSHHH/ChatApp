const cookie = require('cookie');
const { verifyToken } = require('../middleware/auth');
const Message = require('../models/Message');

/**
 * All real-time chat logic lives here, kept separate from server.js so the
 * transport setup (Express) and the event logic (Socket.io) don't get tangled.
 */
function initChatSocket(io) {
  // Handshake middleware: reject the socket connection before it ever
  // opens if the user isn't authenticated. This mirrors requireAuth
  // but works on io.handshake instead of an Express req.
  io.use((socket, next) => {
    try {
      const rawCookie = socket.handshake.headers.cookie;
      if (!rawCookie) return next(new Error('Authentication required'));

      const { token } = cookie.parse(rawCookie);
      if (!token) return next(new Error('Authentication required'));

      const decoded = verifyToken(token);
      socket.user = decoded; // { id, username }
      next();
    } catch (err) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.user.username} (${socket.id})`);

    socket.broadcast.emit('user joined', { username: socket.user.username });

    socket.on('chat message', async (content) => {
      const text = String(content || '').trim();
      if (!text) return;

      try {
        const message = await Message.create({
          sender: socket.user.username,
          content: text,
        });

        // Broadcast to everyone, including the sender, so the UI stays
        // in sync with what's actually persisted in the database.
        io.emit('chat message', {
          sender: message.sender,
          content: message.content,
          createdAt: message.createdAt,
        });
      } catch (err) {
        socket.emit('error message', 'Failed to send message');
      }
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.user.username}`);
      socket.broadcast.emit('user left', { username: socket.user.username });
    });
  });
}

module.exports = initChatSocket;
