const express = require('express');
const db = require('../db');
const { authenticateToken } = require('./auth');

const router = express.Router();

// CREATE a team
router.post('/create-team', authenticateToken, (req, res) => {
    const { hackathon_id, team_name, skills_needed } = req.body;

    if (req.user.role !== 'student') {
        return res.status(403).json({ error: 'Only students can create teams' });
    }

    db.run(
        `INSERT INTO teams (team_name, hackathon_id, creator_id, skills_needed) VALUES (?, ?, ?, ?)`,
        [team_name, hackathon_id, req.user.userId, skills_needed],
        function (err) {
            if (err) return res.status(500).json({ error: 'Error creating team' });
            const teamId = this.lastID;
            
            // Add creator to team_members
            db.run(`INSERT INTO team_members (team_id, user_id) VALUES (?, ?)`, [teamId, req.user.userId], (err) => {
                if (err) return res.status(500).json({ error: 'Team created, but error adding as member' });
                // Gamification: 10 points for creating a team
                db.run(`INSERT INTO gamification (user_id, points, reason) VALUES (?, ?, ?)`, [req.user.userId, 10, 'Created a team']);
                res.status(201).json({ message: 'Team created successfully', team_id: teamId });
            });
        }
    );
});

// JOIN a team
router.post('/join-team', authenticateToken, (req, res) => {
    const { team_id } = req.body;

    if (req.user.role !== 'student') {
        return res.status(403).json({ error: 'Only students can join teams' });
    }

    // Check if already in a team for this hackathon
    // Simplified: Just add them to the team
    db.get(`SELECT * FROM team_members WHERE team_id = ? AND user_id = ?`, [team_id, req.user.userId], (err, row) => {
        if (row) return res.status(400).json({ error: 'Already a member of this team' });

        db.run(`INSERT INTO team_members (team_id, user_id) VALUES (?, ?)`, [team_id, req.user.userId], function (err) {
            if (err) return res.status(500).json({ error: 'Error joining team' });
            // Gamification: 5 points for joining a team
            db.run(`INSERT INTO gamification (user_id, points, reason) VALUES (?, ?, ?)`, [req.user.userId, 5, 'Joined a team']);
            res.status(201).json({ message: 'Joined team successfully' });
        });
    });
});

module.exports = router;
