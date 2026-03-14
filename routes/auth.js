const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');

const router = express.Router();
const JWT_SECRET = 'supersecret_hackhub_key_123';

// SIGNUP ROUTE
router.post('/signup', async (req, res) => {
    const { name, email, password, role, college, skills } = req.body;

    if (!name || !email || !password || !role) {
        return res.status(400).json({ error: 'Name, email, password, and role are required' });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 10);

        db.run(
            `INSERT INTO users (name, email, password_hash, role, college, skills) VALUES (?, ?, ?, ?, ?, ?)`,
            [name, email, passwordHash, role, college, skills],
            function (err) {
                if (err) {
                    if (err.message.includes('UNIQUE constraint failed')) {
                        return res.status(400).json({ error: 'Email already exists' });
                    }
                    return res.status(500).json({ error: 'Error creating user' });
                }
                const token = jwt.sign({ userId: this.lastID, role }, JWT_SECRET, { expiresIn: '24h' });
                res.status(201).json({ message: 'User created successfully', token, user: { id: this.lastID, name, email, role } });
            }
        );
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// LOGIN ROUTE
router.post('/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    db.get(`SELECT * FROM users WHERE email = ?`, [email], async (err, user) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        if (!user) return res.status(400).json({ error: 'Invalid email or password' });

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) return res.status(400).json({ error: 'Invalid email or password' });

        const token = jwt.sign({ userId: user.user_id, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ message: 'Login successful', token, user: { id: user.user_id, name: user.name, email: user.email, role: user.role } });
    });
});

// LOGOUT ROUTE (Requires client to delete token)
router.post('/logout', (req, res) => {
    res.json({ message: 'Logged out successfully' });
});

// AUTH MIDDLEWARE (Export to use in other routes)
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: 'Access Denied' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid Token' });
        req.user = user;
        next();
    });
};

module.exports = router;
module.exports.authenticateToken = authenticateToken;
