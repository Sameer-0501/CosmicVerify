const { spawn } = require('child_process');
const path = require('path');

// Helper to make HTTP requests using native fetch
async function testEndpoint() {
    console.log('--- STARTING INTEGRATION TESTS ---');
    const baseUrl = 'http://localhost:3000';
    const uniqueEmail = `testpilot_${Date.now()}@vessel.cosmic`;
    const password = 'Password@123';
    
    let cookie = '';

    try {
        // 1. Test registration
        console.log('Testing User Registration (POST /register)...');
        const regRes = await fetch(`${baseUrl}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                email: uniqueEmail,
                password: password,
                confirmPassword: password
            }),
            redirect: 'manual' // don't follow redirect to read Cookie
        });

        const rawCookie = regRes.headers.get('set-cookie');
        if (!rawCookie) throw new Error('Registration failed: No token cookie returned');
        cookie = rawCookie.split(';')[0];
        console.log('✓ User Registration Successful. Token cookie acquired.');

        // 2. Test Get Verifications (Empty init)
        console.log('Testing API GET /api/verifications (Empty List)...');
        const listRes = await fetch(`${baseUrl}/api/verifications`, {
            headers: { 'Cookie': cookie }
        });
        const list = await listRes.json();
        if (!Array.isArray(list)) throw new Error('GET /api/verifications did not return an array');
        console.log(`✓ GET /api/verifications returned ${list.length} items.`);

        // 3. Test Create Verification (POST /api/verifications)
        console.log('Testing API POST /api/verifications...');
        const createRes = await fetch(`${baseUrl}/api/verifications`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Cookie': cookie
            },
            body: JSON.stringify({
                pilotName: 'Voyager Beacon',
                coordinateX: 45.67,
                coordinateY: -12.34,
                stellarClass: 'G',
                description: 'Detecting anomalous hydrogen line emission signals.'
            })
        });

        if (!createRes.ok) {
            const errorText = await createRes.text();
            throw new Error(`Failed to create verification item: ${errorText}`);
        }

        const created = await createRes.json();
        if (created.pilot_name !== 'Voyager Beacon') throw new Error('Returned object pilot_name does not match');
        if (created.status !== 'Pending Verification') throw new Error(`Unexpected status: ${created.status}`);
        console.log(`✓ API POST /api/verifications created Item ID ${created.id} with status "${created.status}".`);

        // 4. Wait for Background Queue Worker with polling (Tasks 8)
        console.log('Polling Coordinate Status (Waiting for Background Interstellar Queue Worker)...');
        let verifiedItem = null;
        let attempts = 0;
        const maxAttempts = 15;
        
        while (attempts < maxAttempts) {
            attempts++;
            await new Promise(resolve => setTimeout(resolve, 1500));
            
            const checkRes = await fetch(`${baseUrl}/api/verifications`, {
                headers: { 'Cookie': cookie }
            });
            const updatedList = await checkRes.json();
            verifiedItem = updatedList.find(item => item.id === created.id);
            
            if (verifiedItem) {
                console.log(`Polling attempt ${attempts}/${maxAttempts}: Status is "${verifiedItem.status}"`);
                if (verifiedItem.status === 'Verified' || verifiedItem.status === 'Failed') {
                    break;
                }
            } else {
                throw new Error('Submitted verification item not found in DB during polling');
            }
        }

        if (verifiedItem.status !== 'Verified') {
            throw new Error(`Queue processing failed. Expected "Verified", got "${verifiedItem.status}"`);
        }
        console.log(`✓ Queue Verification Successful! Item ID ${verifiedItem.id} status is now "${verifiedItem.status}".`);
        console.log(`✓ Evidence Added: ${verifiedItem.description.split('\n\n')[1]}`);

        // 6. Test Edit Verification (PUT /api/verifications/:id)
        console.log('Testing API PUT /api/verifications/:id...');
        const editRes = await fetch(`${baseUrl}/api/verifications/${created.id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Cookie': cookie
            },
            body: JSON.stringify({
                pilotName: 'Voyager Beacon (Updated)',
                coordinateX: 99.99,
                coordinateY: -88.88,
                stellarClass: 'O',
                description: 'Updated anomaly logs after secondary sweep validation.'
            })
        });
        const edited = await editRes.json();
        if (edited.pilot_name !== 'Voyager Beacon (Updated)' || edited.status !== 'Pending Verification') {
            throw new Error('PUT update failed to save changes correctly');
        }
        console.log(`✓ API PUT /api/verifications/${created.id} successfully updated coordinates.`);

        // 7. Test Delete Verification (DELETE /api/verifications/:id)
        console.log('Testing API DELETE /api/verifications/:id...');
        const deleteRes = await fetch(`${baseUrl}/api/verifications/${created.id}`, {
            method: 'DELETE',
            headers: { 'Cookie': cookie }
        });
        const deleteResult = await deleteRes.json();
        if (!deleteResult.success) throw new Error('DELETE returned failure response');
        console.log('✓ API DELETE /api/verifications successfully completed.');

        console.log('--- ALL INTEGRATION TESTS PASSED SUCCESSFULLY! ---');
        process.exit(0);

    } catch (err) {
        console.error('❌ INTEGRATION TEST FAILED:', err.message);
        process.exit(1);
    }
}

// Start server process in background for testing
const serverPath = path.join(__dirname, '..', 'server.js');
console.log(`Starting mock dev server for tests at: ${serverPath}`);
const serverProc = spawn('node', [serverPath], { stdio: 'inherit' });

// Wait for server to bind to port and start tests
setTimeout(() => {
    testEndpoint().finally(() => {
        console.log('Killing test server process...');
        serverProc.kill();
    });
}, 3000);
