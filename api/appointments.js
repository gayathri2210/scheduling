const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

// Connect to Vercel Postgres using the environment variable
const pool = new Pool({
  connectionString: process.env.POSTGRES_URL + "?sslmode=require",
});

// Helper to create tables on first run
const createTables = async () => {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS therapists (
            id SERIAL PRIMARY KEY,
            password TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS appointments (
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) NOT NULL,
            date DATE NOT NULL,
            time VARCHAR(5) NOT NULL,
            booked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS notifications (
            id SERIAL PRIMARY KEY,
            message TEXT NOT NULL,
            read BOOLEAN DEFAULT FALSE,
            timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
    `);
};

// --- Authentication Endpoints ---

// Run this ONCE manually (e.g., with Postman) to set the initial password
app.post('/api/setup', async (req, res) => {
    await createTables();
    const { password } = req.body;
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    // Clear existing users and add one
    await pool.query('TRUNCATE TABLE therapists');
    await pool.query('INSERT INTO therapists (password) VALUES ($1)', [hashedPassword]);
    
    res.status(201).json({ success: true, message: 'Therapist account setup complete.' });
});

// Login
app.post('/api/login', async (req, res) => {
    const { password } = req.body;
    const result = await pool.query('SELECT password FROM therapists LIMIT 1');

    if (result.rows.length === 0) {
        return res.status(401).json({ success: false, message: 'No therapist account found. Run setup.' });
    }
    const match = await bcrypt.compare(password, result.rows[0].password);

    if (match) {
        res.json({ success: true, token: "fake-jwt-token" }); // Use a real JWT in production
    } else {
        res.status(401).json({ success: false, message: 'Invalid password' });
    }
});

// Change Password
app.post('/api/change-password', async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const result = await pool.query('SELECT id, password FROM therapists LIMIT 1');
    if (result.rows.length === 0) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { id, password: hashedPassword } = result.rows[0];
    if (!await bcrypt.compare(currentPassword, hashedPassword)) {
        return res.status(403).json({ success: false, message: 'Current password is incorrect.' });
    }

    const newHashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE therapists SET password = $1 WHERE id = $2', [newHashedPassword, id]);
    
    res.json({ success: true, message: 'Password updated successfully!' });
});

// --- Appointment & Notification Endpoints (Database-driven) ---
// (GET, POST, DELETE appointments, GET stats, GET/POST notifications)
// These endpoints now need to query the database instead of the in-memory object.
// Example for POST appointment:
app.post('/api/appointments', async (req, res) => {
    const { name, email, date, time } = req.body;
    const conflict = await pool.query('SELECT id FROM appointments WHERE date = $1 AND time = $2', [date, time]);

    if (conflict.rows.length > 0) {
        return res.status(409).json({ success: false, message: 'This time slot is already booked.' });
    }
    const newApt = await pool.query(
        'INSERT INTO appointments (name, email, date, time) VALUES ($1, $2, $3, $4) RETURNING *',
        [name, email, date, time]
    );
    await pool.query(
        'INSERT INTO notifications (message) VALUES ($1)',
        [`New appointment from ${name} for ${date} at ${time}.`]
    );

    res.status(201).json({ success: true, appointment: newApt.rows[0] });
});

// Make sure to convert all other endpoints to use `pool.query(...)`

module.exports = app;
