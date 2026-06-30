const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'cosmic-verification-secret-key-123';

// Setup template engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());

// Authentication Middleware
function authenticateToken(req, res, next) {
    const token = req.cookies.token;
    if (!token) {
        req.user = null;
        return next();
    }
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) {
            res.clearCookie('token');
            req.user = null;
        } else {
            req.user = decoded;
        }
        next();
    });
}

function requireAuth(req, res, next) {
    if (!req.user) {
        if (req.xhr || req.path.startsWith('/api/')) {
            return res.status(401).json({ error: 'Unauthorized. Please log in.' });
        }
        return res.redirect('/#login');
    }
    next();
}

app.use(authenticateToken);

// --- VIEW ROUTES ---

// Main landing page / dashboard entrypoint
app.get('/', async (req, res) => {
    try {
        let submissions = [];
        if (req.user) {
            // Get user's own submissions
            submissions = await db.all(
                'SELECT * FROM verifications WHERE user_id = ? ORDER BY timestamp DESC',
                [req.user.id]
            );
        } else {
            // Get last 5 public submissions
            submissions = await db.all(
                'SELECT * FROM verifications ORDER BY timestamp DESC LIMIT 5'
            );
        }

        res.render('index', {
            submissions,
            user: req.user,
            error: null,
            success: null,
            values: null
        });
    } catch (err) {
        console.error(err);
        res.render('index', {
            submissions: [],
            user: req.user,
            error: 'Failed to retrieve coordinates from database.',
            success: null,
            values: null
        });
    }
});

// --- AUTHENTICATION ROUTES ---

// POST Register
app.post('/register', async (req, res) => {
    const { email, password, confirmPassword } = req.body;
    
    // Server-side validation
    if (!email || !password) {
        return res.status(400).render('index', {
            submissions: [],
            user: null,
            error: 'Email and password are required.',
            success: null,
            values: null
        });
    }

    if (password !== confirmPassword) {
        return res.status(400).render('index', {
            submissions: [],
            user: null,
            error: 'Passwords do not match.',
            success: null,
            values: null
        });
    }

    try {
        // Check if user already exists
        const existingUser = await db.get('SELECT * FROM users WHERE email = ?', [email.trim()]);
        if (existingUser) {
            return res.status(400).render('index', {
                submissions: [],
                user: null,
                error: 'Email is already registered.',
                success: null,
                values: null
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Save user
        const result = await db.run(
            'INSERT INTO users (email, password) VALUES (?, ?)',
            [email.trim(), hashedPassword]
        );

        // Sign JWT and set cookie
        const token = jwt.sign({ id: result.id, email: email.trim() }, JWT_SECRET, { expiresIn: '24h' });
        res.cookie('token', token, { httpOnly: true, secure: false }); // secure: true in prod

        res.redirect('/#dashboard');
    } catch (err) {
        console.error(err);
        res.status(500).render('index', {
            submissions: [],
            user: null,
            error: 'Registration failed due to server error.',
            success: null,
            values: null
        });
    }
});

// POST Login
app.post('/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).render('index', {
            submissions: [],
            user: null,
            error: 'Email and password are required.',
            success: null,
            values: null
        });
    }

    try {
        // Find user
        const user = await db.get('SELECT * FROM users WHERE email = ?', [email.trim()]);
        if (!user) {
            return res.status(400).render('index', {
                submissions: [],
                user: null,
                error: 'Invalid email or password.',
                success: null,
                values: null
            });
        }

        // Compare password
        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            return res.status(400).render('index', {
                submissions: [],
                user: null,
                error: 'Invalid email or password.',
                success: null,
                values: null
            });
        }

        // Sign JWT and set cookie
        const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
        res.cookie('token', token, { httpOnly: true, secure: false });

        res.redirect('/#dashboard');
    } catch (err) {
        console.error(err);
        res.status(500).render('index', {
            submissions: [],
            user: null,
            error: 'Login failed due to server error.',
            success: null,
            values: null
        });
    }
});

// GET Logout
app.get('/logout', (req, res) => {
    res.clearCookie('token');
    res.redirect('/#home');
});

// --- REST API ENDPOINTS FOR CRUD (Task 5 & 6) ---

// GET All user's verifications
app.get('/api/verifications', requireAuth, async (req, res) => {
    try {
        const rows = await db.all(
            'SELECT * FROM verifications WHERE user_id = ? ORDER BY timestamp DESC',
            [req.user.id]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: 'Database query error' });
    }
});

// POST Create new verification
app.post('/api/verifications', requireAuth, async (req, res) => {
    const { pilotName, coordinateX, coordinateY, stellarClass, description } = req.body;
    
    // Server-side validation
    const coordX = parseFloat(coordinateX);
    const coordY = parseFloat(coordinateY);

    if (!pilotName || pilotName.trim() === '') {
        return res.status(400).json({ error: 'Pilot name is required.' });
    }
    if (isNaN(coordX) || coordX < -180 || coordX > 180) {
        return res.status(400).json({ error: 'Coordinate X must be a number between -180 and 180.' });
    }
    if (isNaN(coordY) || coordY < -90 || coordY > 90) {
        return res.status(400).json({ error: 'Coordinate Y must be a number between -90 and 90.' });
    }
    if (!description || description.trim().length < 10) {
        return res.status(400).json({ error: 'Description must be at least 10 characters long.' });
    }

    try {
        const result = await db.run(
            `INSERT INTO verifications (user_id, pilot_name, coordinate_x, coordinate_y, stellar_class, description, status) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [req.user.id, pilotName.trim(), coordX, coordY, stellarClass, description.trim(), 'Pending Verification']
        );
        
        const newRecord = await db.get('SELECT * FROM verifications WHERE id = ?', [result.id]);
        res.status(201).json(newRecord);
    } catch (err) {
        res.status(500).json({ error: 'Database insert error' });
    }
});

// PUT Update verification
app.put('/api/verifications/:id', requireAuth, async (req, res) => {
    const { pilotName, coordinateX, coordinateY, stellarClass, description } = req.body;
    const { id } = req.params;

    const coordX = parseFloat(coordinateX);
    const coordY = parseFloat(coordinateY);

    if (!pilotName || pilotName.trim() === '') {
        return res.status(400).json({ error: 'Pilot name is required.' });
    }
    if (isNaN(coordX) || coordX < -180 || coordX > 180) {
        return res.status(400).json({ error: 'Coordinate X must be a number between -180 and 180.' });
    }
    if (isNaN(coordY) || coordY < -90 || coordY > 90) {
        return res.status(400).json({ error: 'Coordinate Y must be a number between -90 and 90.' });
    }
    if (!description || description.trim().length < 10) {
        return res.status(400).json({ error: 'Description must be at least 10 characters long.' });
    }

    try {
        // Confirm ownership
        const record = await db.get('SELECT * FROM verifications WHERE id = ? AND user_id = ?', [id, req.user.id]);
        if (!record) {
            return res.status(404).json({ error: 'Verification record not found or unauthorized.' });
        }

        await db.run(
            `UPDATE verifications 
             SET pilot_name = ?, coordinate_x = ?, coordinate_y = ?, stellar_class = ?, description = ?, status = 'Pending Verification'
             WHERE id = ? AND user_id = ?`,
            [pilotName.trim(), coordX, coordY, stellarClass, description.trim(), id, req.user.id]
        );

        const updated = await db.get('SELECT * FROM verifications WHERE id = ?', [id]);
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: 'Database update error' });
    }
});

// DELETE verification
app.delete('/api/verifications/:id', requireAuth, async (req, res) => {
    const { id } = req.params;

    try {
        // Confirm ownership
        const record = await db.get('SELECT * FROM verifications WHERE id = ? AND user_id = ?', [id, req.user.id]);
        if (!record) {
            return res.status(404).json({ error: 'Verification record not found or unauthorized.' });
        }

        await db.run('DELETE FROM verifications WHERE id = ? AND user_id = ?', [id, req.user.id]);
        res.json({ success: true, message: 'Verification record successfully withdrawn.' });
    } catch (err) {
        res.status(500).json({ error: 'Database delete error' });
    }
});

// Form submission handler (Fallback/SSR support for Verify coordinates form)
app.post('/verify', requireAuth, async (req, res) => {
    const { pilotName, coordinateX, coordinateY, stellarClass, description } = req.body;
    
    const coordX = parseFloat(coordinateX);
    const coordY = parseFloat(coordinateY);

    let error = null;
    if (!pilotName || pilotName.trim() === '') {
        error = 'Pilot name is required.';
    } else if (isNaN(coordX) || coordX < -180 || coordX > 180) {
        error = 'Coordinate X must be a valid number between -180 and 180.';
    } else if (isNaN(coordY) || coordY < -90 || coordY > 90) {
        error = 'Coordinate Y must be a valid number between -90 and 90.';
    } else if (!description || description.trim().length < 10) {
        error = 'Description must be at least 10 characters long.';
    }

    try {
        const submissions = await db.all(
            'SELECT * FROM verifications WHERE user_id = ? ORDER BY timestamp DESC',
            [req.user.id]
        );

        if (error) {
            return res.render('index', {
                submissions,
                user: req.user,
                error,
                success: null,
                values: { pilotName, coordinateX, coordinateY, stellarClass, description }
            });
        }

        await db.run(
            `INSERT INTO verifications (user_id, pilot_name, coordinate_x, coordinate_y, stellar_class, description, status) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [req.user.id, pilotName.trim(), coordX, coordY, stellarClass, description.trim(), 'Pending Verification']
        );

        const updatedSubmissions = await db.all(
            'SELECT * FROM verifications WHERE user_id = ? ORDER BY timestamp DESC',
            [req.user.id]
        );

        res.render('index', {
            submissions: updatedSubmissions,
            user: req.user,
            error: null,
            success: `Coordinates submitted and queued for verification.`,
            values: null
        });
    } catch (err) {
        console.error(err);
        res.status(500).render('index', {
            submissions: [],
            user: req.user,
            error: 'Failed to save submission due to database error.',
            success: null,
            values: null
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`CosmicVerify server is running on http://localhost:${PORT}`);
});
