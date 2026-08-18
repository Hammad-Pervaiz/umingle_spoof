const { v4: uuidv4 } = require('uuid');

// Array to hold waiting socket objects
let waitingQueue = [];

function addToQueue(socket) {
  // Prevent duplicate entries
  if (!waitingQueue.find(s => s.id === socket.id)) {
    waitingQueue.push(socket);
  }
}

function removeFromQueue(socketId) {
  waitingQueue = waitingQueue.filter(s => s.id !== socketId);
}

function matchUsers() {
  if (waitingQueue.length >= 2) {
    const userA = waitingQueue.shift();
    const userB = waitingQueue.shift();
    const sessionId = uuidv4();
    return { userA, userB, sessionId };
  }
  return null;
}

module.exports = {
  addToQueue,
  removeFromQueue,
  matchUsers
};
