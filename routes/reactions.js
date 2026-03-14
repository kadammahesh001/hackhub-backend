const express = require('express');
const db = require('../db');
const { authenticateToken } = require('./auth');

const router = express.Router();

// Toggle like or dislike
router.post('/toggle', authenticateToken, (req, res) => {
    const { hackathon_id, type } = req.body;
    const user_id = req.user.userId;

    if (!type || (type !== 'like' && type !== 'dislike')) {
        return res.status(400).json({ error: 'Valid type (like or dislike) required' });
    }

    // Check if reaction exists
    db.get(`SELECT * FROM reactions WHERE user_id = ? AND hackathon_id = ?`, [user_id, hackathon_id], (err, row) => {
        if (err) return res.status(500).json({ error: 'Database error' });

        if (row) {
            // Already reacted
            if (row.type === type) {
                // Same type -> remove reaction
                db.run(`DELETE FROM reactions WHERE reaction_id = ?`, [row.reaction_id], (err) => {
                    if (err) return res.status(500).json({ error: 'Error removing reaction' });
                    res.json({ message: 'Reaction removed', current_reaction: null });
                });
            } else {
                // Different type -> update reaction
                db.run(`UPDATE reactions SET type = ? WHERE reaction_id = ?`, [type, row.reaction_id], (err) => {
                    if (err) return res.status(500).json({ error: 'Error updating reaction' });
                    res.json({ message: `Reaction updated to ${type}`, current_reaction: type });
                });
            }
        } else {
            // New reaction
            db.run(`INSERT INTO reactions (user_id, hackathon_id, type) VALUES (?, ?, ?)`, [user_id, hackathon_id, type], (err) => {
                if (err) return res.status(500).json({ error: 'Error adding reaction' });
                
                // Award points
                if (type === 'like') {
                    db.run(`INSERT INTO gamification (user_id, points, reason) VALUES (?, ?, ?)`, [user_id, 5, 'Liked a hackathon']);
                }
                
                res.status(201).json({ message: `Reaction added: ${type}`, current_reaction: type });
            });
        }
    });
});

// Get reactions for a hackathon
router.get('/:hackathonId', (req, res) => {
    const { hackathonId } = req.params;
    
    // Check user's current reaction if they pass a token
    const token = req.headers['authorization'];
    let user_id = null;
    if (token) {
        const jwt = require('jsonwebtoken');
        const tokenParts = token.split(' ');
        if (tokenParts.length === 2) {
             try {
                const user = jwt.verify(tokenParts[1], process.env.JWT_SECRET || 'secretkey123');
                user_id = user.userId;
             } catch(e) {}
        }
    }

    db.all(`SELECT type, COUNT(*) as count FROM reactions WHERE hackathon_id = ? GROUP BY type`, [hackathonId], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        
        let likes = 0, dislikes = 0;
        rows.forEach(r => {
            if (r.type === 'like') likes = r.count;
            if (r.type === 'dislike') dislikes = r.count;
        });

        if (user_id) {
            db.get(`SELECT type FROM reactions WHERE hackathon_id = ? AND user_id = ?`, [hackathonId, user_id], (err, row) => {
                 res.json({ likes, dislikes, user_reaction: row ? row.type : null });
            });
        } else {
            res.json({ likes, dislikes, user_reaction: null });
        }
    });
});

module.exports = router;
