const express = require('express');
const { reports, bans, activeSessions } = require('../store');

const router = express.Router();

// Get all reports (for simple admin dashboard later)
router.get('/reports', (req, res) => {
  res.json(reports);
});

// Ban a user manually
router.post('/bans', (req, res) => {
  const { ipOrId, reason } = req.body;
  if (!ipOrId) return res.status(400).json({ error: 'IP or ID required' });
  
  bans.add(ipOrId);
  res.json({ success: true, message: `Banned ${ipOrId}`, reason });
});

module.exports = router;
