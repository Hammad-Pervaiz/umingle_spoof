// In-memory data structures for the MVP

// Maps socketId to user data
const activeUsers = new Map();

// active sessions: Map of sessionId -> { userA, userB, startedAt }
const activeSessions = new Map();

// Store reports
const reports = [];

// Store temporary bans (IP or socketId)
const bans = new Set();

module.exports = {
  activeUsers,
  activeSessions,
  reports,
  bans
};
