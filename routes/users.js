const express = require('express');
const db = require('../db');

const router = express.Router();

// GET public user profile
router.get('/:id', (req, res) => {
    db.get(`SELECT user_id, name, role, college, skills, created_at FROM users WHERE user_id = ?`, [req.params.id], (err, user) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        if (!user) return res.status(404).json({ error: 'User not found' });

        // If user is a student, fetch their registered hackathons
        if (user.role === 'student') {
            db.all(`
                SELECT h.hackathon_id, h.title, h.category, r.status 
                FROM registrations r 
                JOIN hackathons h ON r.hackathon_id = h.hackathon_id 
                WHERE r.user_id = ?
            `, [user.user_id], (err, hackathons) => {
                if (err) return res.status(500).json({ error: 'Database error' });
                res.json({ ...user, hackathons });
            });
        } 
        // If user is an organizer, fetch the hackathons they created
        else if (user.role === 'organizer') {
            db.all(`
                SELECT hackathon_id, title, category, event_date 
                FROM hackathons 
                WHERE organizer_id = ?
            `, [user.user_id], (err, hackathons) => {
                if (err) return res.status(500).json({ error: 'Database error' });
                res.json({ ...user, hackathons });
            });
        } else {
            res.json({ ...user, hackathons: [] });
        }
    });
});

module.exports = router;
