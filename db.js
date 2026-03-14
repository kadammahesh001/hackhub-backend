const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'hackhub.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error connecting to SQLite database:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        createTables();
    }
});

function createTables() {
    db.serialize(() => {
        // Users Table
        db.run(`CREATE TABLE IF NOT EXISTS users (
            user_id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('student', 'organizer', 'admin')),
            college TEXT,
            skills TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // Hackathons Table
        db.run(`CREATE TABLE IF NOT EXISTS hackathons (
            hackathon_id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            organizer_id INTEGER NOT NULL,
            organizer_name TEXT,
            category TEXT,
            banner_url TEXT,
            prize_pool TEXT,
            location TEXT,
            mode TEXT CHECK(mode IN ('Online', 'Offline', 'Hybrid')),
            registration_deadline DATETIME,
            event_date DATETIME,
            max_participants INTEGER,
            website_link TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (organizer_id) REFERENCES users(user_id)
        )`);

        // Registrations Table
        db.run(`CREATE TABLE IF NOT EXISTS registrations (
            registration_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            hackathon_id INTEGER NOT NULL,
            registration_date DATETIME DEFAULT CURRENT_TIMESTAMP,
            status TEXT DEFAULT 'Registered',
            FOREIGN KEY (user_id) REFERENCES users(user_id),
            FOREIGN KEY (hackathon_id) REFERENCES hackathons(hackathon_id)
        )`);

        // Teams Table
        db.run(`CREATE TABLE IF NOT EXISTS teams (
            team_id INTEGER PRIMARY KEY AUTOINCREMENT,
            team_name TEXT NOT NULL,
            hackathon_id INTEGER NOT NULL,
            creator_id INTEGER NOT NULL,
            skills_needed TEXT,
            FOREIGN KEY (hackathon_id) REFERENCES hackathons(hackathon_id),
            FOREIGN KEY (creator_id) REFERENCES users(user_id)
        )`);

        // TeamMembers Table
        db.run(`CREATE TABLE IF NOT EXISTS team_members (
            member_id INTEGER PRIMARY KEY AUTOINCREMENT,
            team_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            FOREIGN KEY (team_id) REFERENCES teams(team_id),
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        )`);

        // Notifications Table
        db.run(`CREATE TABLE IF NOT EXISTS notifications (
            notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            message TEXT NOT NULL,
            read_status BOOLEAN DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        )`);
        
        // Saved Hackathons
        db.run(`CREATE TABLE IF NOT EXISTS saved_hackathons (
            saved_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            hackathon_id INTEGER NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(user_id),
            FOREIGN KEY (hackathon_id) REFERENCES hackathons(hackathon_id)
        )`);

        // Reactions Table
        db.run(`CREATE TABLE IF NOT EXISTS reactions (
            reaction_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            hackathon_id INTEGER NOT NULL,
            type TEXT CHECK(type IN ('like', 'dislike')),
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(user_id, hackathon_id),
            FOREIGN KEY (user_id) REFERENCES users(user_id),
            FOREIGN KEY (hackathon_id) REFERENCES hackathons(hackathon_id)
        )`);

        // Comments Table
        db.run(`CREATE TABLE IF NOT EXISTS comments (
            comment_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            hackathon_id INTEGER NOT NULL,
            comment_text TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(user_id),
            FOREIGN KEY (hackathon_id) REFERENCES hackathons(hackathon_id)
        )`);

        // Gamification Table
        db.run(`CREATE TABLE IF NOT EXISTS gamification (
            point_id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            points INTEGER NOT NULL,
            reason TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        )`);
    });
}

module.exports = db;
