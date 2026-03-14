const express = require('express');
const db = require('../db');
const { authenticateToken } = require('./auth');

const router = express.Router();

// Get top 10 leaderboard
router.get('/leaderboard', (req, res) => {
    const query = `
        SELECT g.user_id, u.name, SUM(g.points) as total_points, u.role
        FROM gamification g
        JOIN users u ON g.user_id = u.user_id
        GROUP BY g.user_id, u.name
        ORDER BY total_points DESC
        LIMIT 10
    `;
    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json(rows);
    });
});

// Get my score and recent points history
router.get('/score', authenticateToken, (req, res) => {
    const user_id = req.user.userId;
    
    db.get(`SELECT SUM(points) as total_points FROM gamification WHERE user_id = ?`, [user_id], (err, total) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        
        db.all(`SELECT points, reason, created_at FROM gamification WHERE user_id = ? ORDER BY created_at DESC LIMIT 5`, [user_id], (err, recent) => {
            if (err) return res.status(500).json({ error: 'Database error' });
            res.json({
                total_points: total?.total_points || 0,
                history: recent
            });
        });
    });
});

module.exports = router;
