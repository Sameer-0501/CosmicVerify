const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Setup template engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Parse urlencoded request bodies (form submissions)
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Temporary server-side storage (Sprint 1 & 2)
const tempStorage = [];

// Main landing page
app.get('/', (req, res) => {
    res.render('index', {
        submissions: tempStorage,
        error: null,
        success: null,
        values: null
    });
});

// Form submission handler
app.post('/verify', (req, res) => {
    const { pilotName, coordinateX, coordinateY, stellarClass, description } = req.body;
    
    // Server-side validation
    let error = null;
    const coordX = parseFloat(coordinateX);
    const coordY = parseFloat(coordinateY);

    if (!pilotName || pilotName.trim() === '') {
        error = 'Pilot name is required.';
    } else if (isNaN(coordX) || coordX < -180 || coordX > 180) {
        error = 'Coordinate X must be a valid number between -180 and 180.';
    } else if (isNaN(coordY) || coordY < -90 || coordY > 90) {
        error = 'Coordinate Y must be a valid number between -90 and 90.';
    } else if (!description || description.trim().length < 10) {
        error = 'Description must be at least 10 characters long.';
    }

    if (error) {
        return res.render('index', {
            submissions: tempStorage,
            error: error,
            success: null,
            values: { pilotName, coordinateX, coordinateY, stellarClass, description }
        });
    }

    // Success - add to temporary storage
    const newSubmission = {
        pilotName: pilotName.trim(),
        coordinateX: coordX,
        coordinateY: coordY,
        stellarClass,
        description: description.trim(),
        status: 'Pending Validation',
        timestamp: Date.now()
    };

    tempStorage.unshift(newSubmission); // add to top

    res.render('index', {
        submissions: tempStorage,
        error: null,
        success: `Verification request for entity "${pilotName.trim()}" has been successfully queued.`,
        values: null
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`CosmicVerify server is running on http://localhost:${PORT}`);
});
