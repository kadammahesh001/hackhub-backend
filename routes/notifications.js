const express = require('express');
const db = require('../db');
const { authenticateToken } = require('./auth');

const router = express.Router();

// GET all notifications for a user
router.get('/', authenticateToken, (req, res) => {
    db.all(`SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`, [req.user.userId], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json(rows);
    });
});

// MARK ALL AS READ
router.put('/mark-read', authenticateToken, (req, res) => {
    db.run(`UPDATE notifications SET read_status = 1 WHERE user_id = ?`, [req.user.userId], function (err) {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json({ message: 'Notifications marked as read' });
    });
});

module.exports = router;
