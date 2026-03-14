const express = require('express');
const db = require('../db');
const { authenticateToken } = require('./auth');

const router = express.Router();

// GET a user's saved hackathons
router.get('/', authenticateToken, (req, res) => {
    db.all(`
        SELECT h.* 
        FROM saved_hackathons s
        JOIN hackathons h ON s.hackathon_id = h.hackathon_id
        WHERE s.user_id = ?
    `, [req.user.userId], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json(rows);
    });
});

// GET saved status for specific hackathon
router.get('/:id/status', authenticateToken, (req, res) => {
    db.get(
        `SELECT * FROM saved_hackathons WHERE user_id = ? AND hackathon_id = ?`,
        [req.user.userId, req.params.id],
        (err, row) => {
            if (err) return res.status(500).json({ error: 'Database error' });
            res.json({ saved: !!row });
        }
    );
});

// TOGGLE save status
router.post('/toggle', authenticateToken, (req, res) => {
    const { hackathon_id } = req.body;
    
    db.get(
        `SELECT * FROM saved_hackathons WHERE user_id = ? AND hackathon_id = ?`,
        [req.user.userId, hackathon_id],
        (err, row) => {
            if (err) return res.status(500).json({ error: 'Database error' });

            if (row) {
                // If it exists, unsave it
                db.run(
                    `DELETE FROM saved_hackathons WHERE user_id = ? AND hackathon_id = ?`,
                    [req.user.userId, hackathon_id],
                    function(err) {
                        if (err) return res.status(500).json({ error: 'Error unsaving hackathon' });
                        res.json({ message: 'Hackathon unsaved', saved: false });
                    }
                );
            } else {
                // If it doesn't exist, save it
                db.run(
                    `INSERT INTO saved_hackathons (user_id, hackathon_id) VALUES (?, ?)`,
                    [req.user.userId, hackathon_id],
                    function(err) {
                        if (err) return res.status(500).json({ error: 'Error saving hackathon' });
                        res.json({ message: 'Hackathon saved', saved: true });
                    }
                );
            }
        }
    );
});

module.exports = router;
