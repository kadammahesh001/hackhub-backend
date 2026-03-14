const express = require('express');
const db = require('../db');
const { authenticateToken } = require('./auth');

const router = express.Router();

// REGISTER for a hackathon
router.post('/register', authenticateToken, (req, res) => {
    const { hackathon_id } = req.body;

    if (req.user.role !== 'student') {
        return res.status(403).json({ error: 'Only students can register for hackathons' });
    }

    db.get(`SELECT * FROM registrations WHERE user_id = ? AND hackathon_id = ?`, [req.user.userId, hackathon_id], (err, row) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        if (row) return res.status(400).json({ error: 'Already registered for this hackathon' });

        db.run(`INSERT INTO registrations (user_id, hackathon_id) VALUES (?, ?)`, [req.user.userId, hackathon_id], function (err) {
            if (err) return res.status(500).json({ error: 'Error registering for hackathon' });
            // Add a notification for the user
            db.run(`INSERT INTO notifications (user_id, message) VALUES (?, ?)`, [req.user.userId, 'You have successfully registered for the hackathon!']);
            // Award Gamification Points (20 points for registering)
            db.run(`INSERT INTO gamification (user_id, points, reason) VALUES (?, ?, ?)`, [req.user.userId, 20, 'Registered for a hackathon']);
            res.status(201).json({ message: 'Registered successfully', registration_id: this.lastID });
        });
    });
});

// GET My Registrations
router.get('/my-registrations', authenticateToken, (req, res) => {
    db.all(`
        SELECT h.*, r.registration_date, r.status as registration_status 
        FROM registrations r 
        JOIN hackathons h ON r.hackathon_id = h.hackathon_id 
        WHERE r.user_id = ?
    `, [req.user.userId], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json(rows);
    });
});

// GET Participant List (Organizers only)
router.get('/hackathon/:id/participants', authenticateToken, (req, res) => {
    // verify organizer
    db.get(`SELECT organizer_id FROM hackathons WHERE hackathon_id = ?`, [req.params.id], (err, row) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        if (!row || (row.organizer_id !== req.user.userId && req.user.role !== 'admin')) {
            return res.status(403).json({ error: 'Unauthorized to view participants' });
        }

        db.all(`
            SELECT u.user_id, u.name, u.email, u.college, u.skills, r.registration_date, r.status
            FROM registrations r
            JOIN users u ON r.user_id = u.user_id
            WHERE r.hackathon_id = ?
        `, [req.params.id], (err, rows) => {
            if (err) return res.status(500).json({ error: 'Database error' });
            res.json(rows);
        });
    });
});

module.exports = router;
