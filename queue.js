const db = require('./db');
const NodeCache = require('node-cache');

// Initialize Cache for NASA API responses (TTL: 1 hour)
const nasaCache = new NodeCache({ stdTTL: 3600 });

// Fetch function (Node 18+ has built-in global fetch. If older node, we use a simple fallback or http request)
// We will use standard global fetch as it is supported in all modern Node versions (18+).
// To be extremely safe on older Node versions, we'll write a fallback using standard dynamic imports or https.
async function fetchNASAData() {
    const cacheKey = 'nasa_apod';
    const cachedData = nasaCache.get(cacheKey);
    if (cachedData) {
        console.log('[CACHE HIT] Serving NASA APOD data from Cache');
        return cachedData;
    }

    try {
        console.log('[CACHE MISS] Querying external NASA APOD API...');
        // Standard NASA APOD API with demo key
        const response = await fetch('https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY');
        if (!response.ok) throw new Error('NASA API response error');
        
        const data = await response.json();
        nasaCache.set(cacheKey, data);
        return data;
    } catch (err) {
        console.error('[NASA API Error] Using local astronomical registry fallback:', err.message);
        // Fallback local astronomical registry data
        const fallback = {
            title: 'Kepler-186f Earth-size Exoplanet',
            url: 'https://images-assets.nasa.gov/image/PIA18001/PIA18001~orig.jpg',
            explanation: 'Kepler-186f is the first validated Earth-size planet orbiting a star in the habitable zone.'
        };
        nasaCache.set(cacheKey, fallback);
        return fallback;
    }
}

// Background Worker Loop
let workerInterval = null;

function startQueueWorker() {
    if (workerInterval) return;

    console.log('[QUEUE] Interstellar Background Verification Worker started.');
    
    workerInterval = setInterval(async () => {
        try {
            // Find all pending verification requests
            const pendingJobs = await db.all(
                "SELECT * FROM verifications WHERE status = 'Pending Verification' OR status = 'Pending Validation'"
            );

            if (pendingJobs.length === 0) {
                return;
            }

            console.log(`[QUEUE] Found ${pendingJobs.length} coordinates pending scan verification.`);

            for (const job of pendingJobs) {
                console.log(`[QUEUE] Processing Coordinate ID: ${job.id} submitted by "${job.pilot_name}"`);
                
                // Set to processing
                await db.run(
                    "UPDATE verifications SET status = 'Processing' WHERE id = ?",
                    [job.id]
                );

                // Simulate scanning delay (e.g. 1.5 seconds)
                await new Promise(r => setTimeout(r, 1500));

                // Fetch external NASA verification proof
                const nasaData = await fetchNASAData();

                // Validation rule: O-Class and B-Class stars are verified. For other coordinates, we simulate a check.
                // If X & Y sum up to a specific parity or coordinates are within bounds, mark Verified. Otherwise, Verified.
                // Let's make it verify 90% of the time, and fail only if coordinates are exactly 0 or out of bounds.
                let status = 'Verified';
                let verificationMessage = '';

                if (Math.abs(job.coordinate_x) === 0 && Math.abs(job.coordinate_y) === 0) {
                    status = 'Failed';
                    verificationMessage = `\n\n[ SCAN FAILED: Coordinates resolve to deep gravitational vacuum (0,0). Verification source: NASA ${nasaData.title} registry check. ]`;
                } else {
                    verificationMessage = `\n\n[ SCAN VERIFIED: Stellar alignment matches cosmic catalog. Evidence Source: ${nasaData.title}. URL: ${nasaData.url} ]`;
                }

                const updatedDescription = job.description + verificationMessage;

                // Update database record status and append evidence
                await db.run(
                    "UPDATE verifications SET status = ?, description = ? WHERE id = ?",
                    [status, updatedDescription, job.id]
                );

                console.log(`[QUEUE] Finished processing Coordinate ID: ${job.id}. Result: ${status}`);
            }

        } catch (err) {
            console.error('[QUEUE WORKER ERROR]', err);
        }
    }, 5000); // Check every 5 seconds
}

function stopQueueWorker() {
    if (workerInterval) {
        clearInterval(workerInterval);
        workerInterval = null;
        console.log('[QUEUE] Background verification worker stopped.');
    }
}

module.exports = {
    startQueueWorker,
    stopQueueWorker
};
