const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const path = require('path');

const dbPath = path.resolve(__dirname, 'hackhub.db');
const db = new sqlite3.Database(dbPath);

const sampleUsers = [
    { name: 'Alice Student', email: 'alice@student.com', password: 'password123', role: 'student', college: 'MIT', skills: 'React, Node.js, Python' },
    { name: 'Bob Hacker', email: 'bob@student.com', password: 'password123', role: 'student', college: 'Stanford', skills: 'Machine Learning, AI' },
    { name: 'Major League Hacking', email: 'organizer@mlh.io', password: 'password123', role: 'organizer', college: '', skills: '' },
    { name: 'Admin User', email: 'admin@hackhub.com', password: 'adminpassword', role: 'admin', college: '', skills: '' }
];

const sampleHackathons = [
    {
        title: 'Global AI Hackathon 2026',
        description: 'Build the next generation of AI tools and agents over an intensive 48 hours.',
        organizer_id: 3,
        organizer_name: 'Major League Hacking',
        category: 'Artificial Intelligence',
        banner_url: 'https://images.unsplash.com/photo-1677442136019-21780ecad995',
        prize_pool: '$50,000',
        location: 'San Francisco, CA',
        mode: 'Hybrid',
        registration_deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        event_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        max_participants: 4,
        website_link: 'https://mlh.io'
    },
    {
        title: 'Web3 Innovators Challenge',
        description: 'Create decentralized applications and smart contracts to revolutionize finance.',
        organizer_id: 3,
        organizer_name: 'Major League Hacking',
        category: 'Blockchain',
        banner_url: 'https://images.unsplash.com/photo-1639762681485-074b7f4ec651',
        prize_pool: '$25,000',
        location: 'Online',
        mode: 'Online',
        registration_deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        event_date: new Date(Date.now() + 35 * 24 * 60 * 60 * 1000).toISOString(),
        max_participants: 5,
        website_link: 'https://mlh.io'
    },
    {
        title: 'FinTech Hack 2026',
        description: 'Develop the future of payment gateways, banking APIs, and personal finance apps.',
        organizer_id: 3,
        organizer_name: 'Major League Hacking',
        category: 'FinTech',
        banner_url: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d',
        prize_pool: '$10,000',
        location: 'New York, NY',
        mode: 'Offline',
        registration_deadline: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        event_date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        max_participants: 3,
        website_link: 'https://mlh.io'
    },
    {
        title: 'Sustainable Future Hack',
        description: 'Use technology to solve climate change! Create apps for carbon tracking and green energy.',
        organizer_id: 3,
        organizer_name: 'Major League Hacking',
        category: 'Open Innovation',
        banner_url: 'https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9',
        prize_pool: '$15,000',
        location: 'Online',
        mode: 'Online',
        registration_deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
        event_date: new Date(Date.now() + 65 * 24 * 60 * 60 * 1000).toISOString(),
        max_participants: 4,
        website_link: 'https://mlh.io'
    }
];


async function seedDb() {
    console.log('Starting database seed...');

    db.serialize(async () => {
        // Clear existing mock data if needed (optional)
        
        for (const user of sampleUsers) {
            const passwordHash = await bcrypt.hash(user.password, 10);
            db.run(
                `INSERT OR IGNORE INTO users (name, email, password_hash, role, college, skills) VALUES (?, ?, ?, ?, ?, ?)`,
                [user.name, user.email, passwordHash, user.role, user.college, user.skills],
                function(err) {
                    if (err) console.error('Error inserting user:', err.message);
                }
            );
        }

        const stmt = db.prepare(`INSERT INTO hackathons 
            (title, description, organizer_id, organizer_name, category, banner_url, prize_pool, location, mode, registration_deadline, event_date, max_participants, website_link) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

        for (const hackathon of sampleHackathons) {
            stmt.run([
                hackathon.title, hackathon.description, hackathon.organizer_id, hackathon.organizer_name,
                hackathon.category, hackathon.banner_url, hackathon.prize_pool, hackathon.location,
                hackathon.mode, hackathon.registration_deadline, hackathon.event_date, hackathon.max_participants,
                hackathon.website_link
            ], (err) => {
                if (err) console.error('Error inserting hackathon:', err.message);
            });
        }
        stmt.finalize();
        
        console.log('Seeding completed successfully (asynchronously)!');
    });
}

seedDb();
