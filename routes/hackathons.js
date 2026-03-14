const express = require('express');
const multer = require('multer');
const path = require('path');
const db = require('../db');
const auth = require('./auth'); // Extract authenticateToken

const router = express.Router();
const authenticateToken = require('./auth').authenticateToken;

// Configure Multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// GET all hackathons
router.get('/', (req, res) => {
    const { category, mode, search, location, upcoming, sort, page = 1, limit = 10 } = req.query;
    let query = `SELECT * FROM hackathons WHERE 1=1`;
    const params = [];

    if (category) {
        query += ` AND category = ?`;
        params.push(category);
    }
    if (mode) {
        query += ` AND mode = ?`;
        params.push(mode);
    }
    if (location) {
        query += ` AND location LIKE ?`;
        params.push(`%${location}%`);
    }
    if (search) {
        query += ` AND (title LIKE ? OR description LIKE ?)`;
        params.push(`%${search}%`, `%${search}%`);
    }
    if (upcoming === 'true') {
        query += ` AND datetime(registration_deadline) >= datetime('now')`;
    }

    // Sorting
    if (sort === 'deadline') {
        query += ` ORDER BY datetime(registration_deadline) ASC`;
    } else if (sort === 'prize') {
        query += ` ORDER BY CAST(REPLACE(REPLACE(prize_pool, '$', ''), ',', '') AS INTEGER) DESC`; // Rough ordering for $ amounts
    } else {
        query += ` ORDER BY created_at DESC`; // Default newest
    }

    // Pagination
    const offset = (page - 1) * limit;
    query += ` LIMIT CAST(? AS INTEGER) OFFSET CAST(? AS INTEGER)`;
    params.push(limit, offset);

    db.all(query, params, (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        
        // Optionally count total for frontend pagination UI
        let countQuery = `SELECT COUNT(*) as count FROM hackathons WHERE 1=1`;
        const countParams = params.slice(0, params.length - 2); // remove limit and offset
        
        // Re-apply filters for count query
        let countConditions = '';
        if (category) countConditions += ` AND category = ?`;
        if (mode) countConditions += ` AND mode = ?`;
        if (location) countConditions += ` AND location LIKE ?`;
        if (search) countConditions += ` AND (title LIKE ? OR description LIKE ?)`;
        if (upcoming === 'true') countConditions += ` AND datetime(registration_deadline) >= datetime('now')`;

        db.get(countQuery + countConditions, countParams, (err, countRow) => {
            if (err) return res.status(500).json({ error: 'Database error' });
            res.json({
                data: rows,
                total: countRow.count,
                page: parseInt(page),
                totalPages: Math.ceil(countRow.count / limit)
            });
        });
    });
});

// GET recommended hackathons based on student skills
router.get('/recommended', authenticateToken, (req, res) => {
    db.get(`SELECT skills FROM users WHERE user_id = ?`, [req.user.userId], (err, user) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        
        const userSkills = user?.skills ? user.skills.toLowerCase().split(',').map(s => s.trim()) : [];
        
        db.all(`SELECT * FROM hackathons`, [], (err, hackathons) => {
            if (err) return res.status(500).json({ error: 'Database error' });
            
            const scored = hackathons.map(h => {
                let score = 0;
                const text = `${h.category} ${h.title} ${h.description}`.toLowerCase();
                userSkills.forEach(skill => {
                    if (skill && text.includes(skill)) score += 1;
                });
                return { ...h, matchScore: score };
            });
            
            scored.sort((a, b) => b.matchScore - a.matchScore || b.hackathon_id - a.hackathon_id);
            res.json(scored.slice(0, 4));
        });
    });
});

// GET single hackathon by ID
router.get('/:id', (req, res) => {
    db.get(`SELECT * FROM hackathons WHERE hackathon_id = ?`, [req.params.id], (err, row) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        if (!row) return res.status(404).json({ error: 'Hackathon not found' });
        res.json(row);
    });
});

// CREATE hackathon (Organizers and Admins only)
router.post('/create', authenticateToken, upload.single('banner_image'), (req, res) => {
    if (req.user.role !== 'organizer' && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Only organizers can create hackathons' });
    }

    const {
        title, description, category, prize_pool,
        location, mode, registration_deadline, event_date, max_participants, website_link
    } = req.body;
    
    // Use the uploaded file's path if available, otherwise just use what they passed (or null)
    let banner_url = req.body.banner_url || null;
    if (req.file) {
        // Construct the public URL for the image
        banner_url = `http://localhost:5000/uploads/${req.file.filename}`;
    }

    const query = `INSERT INTO hackathons 
        (title, description, organizer_id, organizer_name, category, banner_url, prize_pool, location, mode, registration_deadline, event_date, max_participants, website_link) 
        VALUES (?, ?, ?, (SELECT name FROM users WHERE user_id = ?), ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    const params = [
        title, description, req.user.userId, req.user.userId, category, banner_url, prize_pool,
        location, mode, registration_deadline, event_date, max_participants, website_link
    ];

    db.run(query, params, function (err) {
        if (err) return res.status(500).json({ error: 'Error creating hackathon' });
        res.status(201).json({ message: 'Hackathon created successfully', hackathon_id: this.lastID });
    });
});

// UPDATE hackathon
router.put('/update/:id', authenticateToken, (req, res) => {
    // Only allow updating if you are the organizer or admin
    db.get(`SELECT organizer_id FROM hackathons WHERE hackathon_id = ?`, [req.params.id], (err, row) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        if (!row) return res.status(404).json({ error: 'Hackathon not found' });
        if (row.organizer_id !== req.user.userId && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Unauthorized to update this hackathon' });
        }

        const { title, description, category, prize_pool, mode, registration_deadline, event_date } = req.body;
        // In reality, you'd dynamically build this based on what's passed, but we'll do a simple update for now
        db.run(
            `UPDATE hackathons SET title = COALESCE(?, title), description = COALESCE(?, description),
             category = COALESCE(?, category), prize_pool = COALESCE(?, prize_pool), mode = COALESCE(?, mode),
             registration_deadline = COALESCE(?, registration_deadline), event_date = COALESCE(?, event_date)
             WHERE hackathon_id = ?`,
            [title, description, category, prize_pool, mode, registration_deadline, event_date, req.params.id],
            function (err) {
                if (err) return res.status(500).json({ error: 'Error updating hackathon' });
                res.json({ message: 'Hackathon updated successfully' });
            }
        );
    });
});

// DELETE hackathon
router.delete('/delete/:id', authenticateToken, (req, res) => {
    db.get(`SELECT organizer_id FROM hackathons WHERE hackathon_id = ?`, [req.params.id], (err, row) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        if (!row) return res.status(404).json({ error: 'Hackathon not found' });
        if (row.organizer_id !== req.user.userId && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Unauthorized to delete this hackathon' });
        }

        db.run(`DELETE FROM hackathons WHERE hackathon_id = ?`, [req.params.id], function (err) {
            if (err) return res.status(500).json({ error: 'Error deleting hackathon' });
            res.json({ message: 'Hackathon deleted successfully' });
        });
    });
});

module.exports = router;
