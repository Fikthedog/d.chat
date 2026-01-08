const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const db = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

// SECRET KEY (In production, use ENV variable)
const JWT_SECRET = 'super-secret-key-change-this-in-prod';
const ADMIN_PASSWORD = 'Lanskroun';

// Initialize or Update Admin User
try {
  const admin = db.getUser('admin');
  if (admin) {
    db.updatePassword('admin', ADMIN_PASSWORD);
    console.log('Admin password updated.');
  } else {
    db.createUser('admin', ADMIN_PASSWORD, true);
    console.log('Admin account created.');
  }
} catch (e) {
  console.error('Error initializing admin:', e.message);
}

// REST API for Auth (More efficient than Socket handshake for initial login)
app.post('/auth/register', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Missing fields' });
  
  try {
    const user = db.createUser(username, password);
    const token = jwt.sign({ id: user.id, username: user.username, isAdmin: !!user.is_admin }, JWT_SECRET);
    res.json({ token, username: user.username, isAdmin: !!user.is_admin });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/auth/login', (req, res) => {
  const { username, password } = req.body;
  try {
    const user = db.verifyUser(username, password);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    
    const token = jwt.sign({ id: user.id, username: user.username, isAdmin: !!user.is_admin }, JWT_SECRET);
    res.json({ token, username: user.username, isAdmin: !!user.is_admin });
  } catch (err) {
    res.status(403).json({ error: err.message });
  }
});

// Socket.io Middleware for Auth
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication error'));
  
  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return next(new Error('Authentication error'));
    socket.user = decoded; // { id, username, isAdmin }
    next();
  });
});

// Efficient User Tracking (Map is O(1))
const onlineUsers = new Map(); // socketId -> { id, username, publicKey, isAdmin }

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.user.username} (${socket.id})`);

  // Join Chat
  socket.on('join', ({ publicKey }) => {
    // Verify user isn't banned again (double check)
    const userFromDb = db.getUser(socket.user.username);
    if (userFromDb && userFromDb.is_banned) {
        socket.emit('error', 'You are banned.');
        socket.disconnect();
        return;
    }

    onlineUsers.set(socket.id, {
      id: socket.user.id,
      username: socket.user.username,
      publicKey: publicKey,
      isAdmin: socket.user.isAdmin
    });
    
    socket.broadcast.emit('user-joined', { 
      id: socket.id, 
      username: socket.user.username, 
      publicKey,
      isAdmin: socket.user.isAdmin
    });

    const existingUsers = Array.from(onlineUsers.entries())
      .filter(([id]) => id !== socket.id)
      .map(([id, data]) => ({ id, ...data }));
      
    socket.emit('existing-users', existingUsers);
  });

  // Chat Message
  socket.on('chat-message', (payload) => {
    // Rate limit check could go here
    io.emit('chat-message', {
      senderId: socket.id,
      username: socket.user.username,
      timestamp: new Date().toISOString(),
      isAdmin: socket.user.isAdmin, // Let frontend know if sender is admin
      ...payload
    });
  });

  // Admin Actions
  socket.on('admin-action', (action) => {
    if (!socket.user.isAdmin) return;

    switch (action.type) {
      case 'get-stats':
        const allUsers = db.getAllUsers();
        socket.emit('admin-stats', {
          onlineCount: onlineUsers.size,
          totalRegistered: allUsers.length,
          users: allUsers,
          onlineList: Array.from(onlineUsers.values())
        });
        break;

      case 'kick':
        // action.targetSocketId
        const targetSocket = io.sockets.sockets.get(action.targetSocketId);
        if (targetSocket) {
          targetSocket.disconnect();
          socket.emit('admin-response', `Kicked user.`);
        }
        break;

      case 'ban':
        // action.userId
        db.banUser(action.userId);
        // Kick if online
        for (const [sid, user] of onlineUsers) {
          if (user.id === action.userId) {
            const s = io.sockets.sockets.get(sid);
            if (s) s.disconnect();
          }
        }
        socket.emit('admin-response', `Banned user ID ${action.userId}`);
        break;
        
      case 'unban':
         db.unbanUser(action.userId);
         socket.emit('admin-response', `Unbanned user ID ${action.userId}`);
         break;
    }
  });

  socket.on('disconnect', () => {
    onlineUsers.delete(socket.id);
    io.emit('user-left', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
