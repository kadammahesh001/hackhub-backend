const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json()); // Parses incoming JSON requests

// Serve static files from the uploads directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Basic route
app.get('/', (req, res) => {
    res.send('HackHub Backend API is Running');
});

// Import Routes
const authRoutes = require('./routes/auth');
const hackathonsRoutes = require('./routes/hackathons');
const registrationsRoutes = require('./routes/registrations');
const teamsRoutes = require('./routes/teams');
const notificationsRoutes = require('./routes/notifications');
const usersRoutes = require('./routes/users');
const savedEventsRoutes = require('./routes/savedEvents');
const reactionsRoutes = require('./routes/reactions');
const commentsRoutes = require('./routes/comments');
const gamificationRoutes = require('./routes/gamification');

app.use('/api', authRoutes);
app.use('/api/hackathons', hackathonsRoutes);
app.use('/api', registrationsRoutes);
app.use('/api', teamsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/saved-events', savedEventsRoutes);
app.use('/api/reactions', reactionsRoutes);
app.use('/api/comments', commentsRoutes);
app.use('/api/gamification', gamificationRoutes);

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
