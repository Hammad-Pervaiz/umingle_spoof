require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const socketHandlers = require('./signaling/socketHandlers');
const apiRoutes = require('./routes/api');

const app = express();
const server = http.createServer(app);

// CORS config
const allowedOrigins = ['https://tinglemingle.vercel.app', 'https://tinglemingle.netlify.app', 'http://localhost:5173', 'http://localhost:3000'];
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Routes
app.use('/api', apiRoutes);

// Socket.io initialization
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST']
  }
});

// Setup socket event handlers
socketHandlers(io);

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
