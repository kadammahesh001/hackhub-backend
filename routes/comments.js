const express = require('express');
const db = require('../db');
const { authenticateToken } = require('./auth');

const router = express.Router();

// GET comments for a hackathon
router.get('/:hackathonId', (req, res) => {
    const query = `
        SELECT c.*, u.name as user_name, u.role as user_role 
        FROM comments c 
        JOIN users u ON c.user_id = u.user_id 
        WHERE c.hackathon_id = ? 
        ORDER BY c.created_at DESC
    `;
    db.all(query, [req.params.hackathonId], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json(rows);
    });
});

// POST a comment
router.post('/', authenticateToken, (req, res) => {
    const { hackathon_id, comment_text } = req.body;
    const user_id = req.user.userId;

    if (!hackathon_id || !comment_text) {
        return res.status(400).json({ error: 'Hackathon ID and comment text are required' });
    }

    db.run(`INSERT INTO comments (user_id, hackathon_id, comment_text) VALUES (?, ?, ?)`, [user_id, hackathon_id, comment_text], function(err) {
        if (err) return res.status(500).json({ error: 'Error posting comment' });
        
        // Award points for community contribution
        db.run(`INSERT INTO gamification (user_id, points, reason) VALUES (?, ?, ?)`, [user_id, 2, 'Posted a comment']);
        
        res.status(201).json({ message: 'Comment posted', comment_id: this.lastID });
    });
});

module.exports = router;
