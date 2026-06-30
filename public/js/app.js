document.addEventListener('DOMContentLoaded', () => {
    // Client-side routing
    initRouter();
    
    // Setup validation and dynamic UI elements
    setupVerifyForm();
    setupRegisterForm();
    setupLoginForm();
    setupDashboardActions();
});

// Cache for user verification records fetched from API
let userRecordsCache = [];

/**
 * Hash-based Client-Side Router
 */
function initRouter() {
    const routeViews = document.querySelectorAll('.route-view');
    const navLinks = document.querySelectorAll('nav a, .logo');

    function handleRoute() {
        const hash = window.location.hash || '#home';
        
        // Hide all views and remove active state from links
        routeViews.forEach(view => view.classList.remove('active'));
        navLinks.forEach(link => link.classList.remove('active'));

        // Match current route view
        const activeView = document.querySelector(hash + '-view');
        if (activeView) {
            activeView.classList.add('active');
        } else {
            // Fallback to home
            const homeView = document.querySelector('#home-view');
            if (homeView) homeView.classList.add('active');
        }

        // Highlight matching navigation links
        navLinks.forEach(link => {
            if (link.getAttribute('href') === hash) {
                link.classList.add('active');
            }
        });

        // Trigger route-specific logic
        if (hash === '#dashboard') {
            loadDashboardData();
        }

        // Scroll to top on transition
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Bind hash change listener
    window.addEventListener('hashchange', handleRoute);
    
    // Execute on initial page load
    handleRoute();
}

/**
 * Fetch and load dashboard data using REST API
 */
async function loadDashboardData() {
    const dashboardList = document.getElementById('dashboardRecordList');
    const beaconCountEl = document.getElementById('activeBeaconCount');
    if (!dashboardList) return;

    try {
        dashboardList.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem 0;">Fetching beacons from coordinate database...</p>';
        
        const response = await fetch('/api/verifications');
        if (response.status === 401) {
            dashboardList.innerHTML = '<p style="text-align: center; color: var(--cosmic-danger); padding: 2rem 0;">Access Denied. Please log in first.</p>';
            return;
        }
        
        if (!response.ok) throw new Error('Database server returned an error');

        const records = await response.json();
        userRecordsCache = records;
        
        // Update dashboard count
        if (beaconCountEl) {
            beaconCountEl.textContent = records.length;
        }

        if (records.length === 0) {
            dashboardList.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem 0;">No active coordinate scanners registered. Go to "Verify Coordinates" to begin.</p>';
            return;
        }

        // Render records dynamically (Task 4 & 5)
        dashboardList.innerHTML = '';
        records.forEach(sub => {
            let badgeClass = 'status-pending';
            if (sub.status === 'Verified') badgeClass = 'status-verified';
            if (sub.status === 'Failed') badgeClass = 'status-failed';

            const recordEl = document.createElement('div');
            recordEl.className = 'record-item';
            recordEl.id = `record-${sub.id}`;
            recordEl.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: start;">
                    <h3 style="margin-bottom: 0.5rem;">${escapeHTML(sub.pilot_name)}</h3>
                    <span class="status-badge ${badgeClass}">${sub.status}</span>
                </div>
                <div style="font-size: 0.95rem; margin-bottom: 0.5rem; color: var(--text-secondary);">
                    Position: <code>X: ${sub.coordinate_x.toFixed(2)}, Y: ${sub.coordinate_y.toFixed(2)}</code> | Class: <strong>${sub.stellar_class}</strong>
                </div>
                <p style="font-size: 0.9rem; font-style: italic; color: var(--text-secondary); margin-bottom: 1rem;">${escapeHTML(sub.description)}</p>
                
                <div style="display: flex; gap: 1rem; margin-top: 1rem;">
                    <button class="btn-sm" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; background: transparent; border: 1px solid var(--cosmic-cyan); box-shadow: none; color: var(--cosmic-cyan);" onclick="openEditModal(${sub.id})">Edit Parameters</button>
                    <button class="btn-sm" style="padding: 0.4rem 0.8rem; font-size: 0.8rem; background: transparent; border: 1px solid var(--cosmic-danger); box-shadow: none; color: var(--cosmic-danger);" onclick="withdrawRecord(${sub.id})">Withdraw</button>
                </div>
            `;
            dashboardList.appendChild(recordEl);
        });

    } catch (err) {
        console.error(err);
        dashboardList.innerHTML = '<p style="text-align: center; color: var(--cosmic-danger); padding: 2rem 0;">Failed to sync with local coordinate databases.</p>';
    }
}

/**
 * Verify Coordinates Form logic
 */
function setupVerifyForm() {
    const form = document.getElementById('verifyForm');
    if (!form) return;

    const pilotNameInput = document.getElementById('pilotName');
    const coordXInput = document.getElementById('coordinateX');
    const coordYInput = document.getElementById('coordinateY');
    const descriptionInput = document.getElementById('description');

    const pilotError = document.getElementById('pilotError');
    const xError = document.getElementById('xError');
    const yError = document.getElementById('yError');
    const descError = document.getElementById('descError');

    form.addEventListener('submit', async (e) => {
        let hasErrors = false;

        pilotError.textContent = '';
        xError.textContent = '';
        yError.textContent = '';
        descError.textContent = '';

        if (!pilotNameInput.value.trim()) {
            pilotError.textContent = 'Pilot Name/Entity is required.';
            hasErrors = true;
        }

        const xVal = parseFloat(coordXInput.value);
        if (isNaN(xVal) || xVal < -180 || xVal > 180) {
            xError.textContent = 'Coordinate X must be a valid number between -180 and 180.';
            hasErrors = true;
        }

        const yVal = parseFloat(coordYInput.value);
        if (isNaN(yVal) || yVal < -90 || yVal > 90) {
            yError.textContent = 'Coordinate Y must be a valid number between -90 and 90.';
            hasErrors = true;
        }

        if (descriptionInput.value.trim().length < 10) {
            descError.textContent = 'Description must be at least 10 characters long.';
            hasErrors = true;
        }

        if (hasErrors) {
            e.preventDefault();
        }
    });

    [coordXInput, coordYInput].forEach(input => {
        input.addEventListener('input', () => {
            const val = parseFloat(input.value);
            const isX = input.id === 'coordinateX';
            const errorEl = isX ? xError : yError;
            const min = isX ? -180 : -90;
            const max = isX ? 180 : 90;

            if (isNaN(val) || val < min || val > max) {
                errorEl.textContent = `Range must be between ${min} and ${max}.`;
            } else {
                errorEl.textContent = '';
            }
        });
    });
}

/**
 * Register Form validation and Password Strength check
 */
function setupRegisterForm() {
    const form = document.getElementById('registerForm');
    if (!form) return;

    const emailInput = document.getElementById('regEmail');
    const passwordInput = document.getElementById('regPassword');
    const confirmInput = document.getElementById('regConfirmPassword');

    const emailError = document.getElementById('regEmailError');
    const passError = document.getElementById('regPassError');
    const confirmError = document.getElementById('regConfirmError');

    const strengthFill = document.getElementById('strengthFill');
    const strengthText = document.getElementById('strengthText');

    passwordInput.addEventListener('input', () => {
        const password = passwordInput.value;
        const result = checkPasswordStrength(password);
        
        strengthFill.style.width = `${result.percentage}%`;
        strengthFill.style.backgroundColor = result.color;
        strengthText.textContent = `Strength: ${result.label}`;
        strengthText.style.color = result.color;
    });

    form.addEventListener('submit', (e) => {
        let hasErrors = false;

        emailError.textContent = '';
        passError.textContent = '';
        confirmError.textContent = '';

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(emailInput.value.trim())) {
            emailError.textContent = 'Please enter a valid email address.';
            hasErrors = true;
        }

        const strength = checkPasswordStrength(passwordInput.value);
        if (strength.score < 2) {
            passError.textContent = 'Password is too weak. Must include multiple character classes.';
            hasErrors = true;
        }

        if (passwordInput.value !== confirmInput.value) {
            confirmError.textContent = 'Passwords do not match.';
            hasErrors = true;
        }

        if (hasErrors) {
            e.preventDefault();
        }
    });
}

/**
 * Login Form Validation
 */
function setupLoginForm() {
    const form = document.getElementById('loginForm');
    if (!form) return;

    const emailInput = document.getElementById('loginEmail');
    const passwordInput = document.getElementById('loginPassword');
    const emailError = document.getElementById('loginEmailError');
    const passError = document.getElementById('loginPassError');

    form.addEventListener('submit', (e) => {
        let hasErrors = false;
        emailError.textContent = '';
        passError.textContent = '';

        if (!emailInput.value.trim()) {
            emailError.textContent = 'Email is required.';
            hasErrors = true;
        }

        if (!passwordInput.value) {
            passError.textContent = 'Password is required.';
            hasErrors = true;
        }

        if (hasErrors) {
            e.preventDefault();
        }
    });
}

/**
 * Setup Dashboard REST edit operations (PUT)
 */
function setupDashboardActions() {
    const editForm = document.getElementById('editForm');
    if (!editForm) return;

    editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const id = document.getElementById('editRecordId').value;
        const pilotName = document.getElementById('editPilotName').value.trim();
        const coordinateX = parseFloat(document.getElementById('editCoordinateX').value);
        const coordinateY = parseFloat(document.getElementById('editCoordinateY').value);
        const stellarClass = document.getElementById('editStellarClass').value;
        const description = document.getElementById('editDescription').value.trim();

        // Client-side validation
        let hasErrors = false;
        const pilotErr = document.getElementById('editPilotError');
        const xErr = document.getElementById('editXError');
        const yErr = document.getElementById('editYError');
        const descErr = document.getElementById('editDescError');

        pilotErr.textContent = '';
        xErr.textContent = '';
        yErr.textContent = '';
        descErr.textContent = '';

        if (!pilotName) {
            pilotErr.textContent = 'Pilot Name is required.';
            hasErrors = true;
        }
        if (isNaN(coordinateX) || coordinateX < -180 || coordinateX > 180) {
            xErr.textContent = 'Coordinate X must be between -180 and 180.';
            hasErrors = true;
        }
        if (isNaN(coordinateY) || coordinateY < -90 || coordinateY > 90) {
            yErr.textContent = 'Coordinate Y must be between -90 and 90.';
            hasErrors = true;
        }
        if (description.length < 10) {
            descErr.textContent = 'Description must be at least 10 characters.';
            hasErrors = true;
        }

        if (hasErrors) return;

        try {
            const response = await fetch(`/api/verifications/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify({
                    pilotName,
                    coordinateX,
                    coordinateY,
                    stellarClass,
                    description
                })
            });

            if (!response.ok) {
                const resData = await response.json();
                alert(`Error: ${resData.error || 'Failed to update coordinates.'}`);
                return;
            }

            closeEditModal();
            loadDashboardData(); // Reload items

        } catch (err) {
            console.error(err);
            alert('Failed to connect to database server.');
        }
    });
}

/**
 * Open edit modal and fill in values
 */
window.openEditModal = function(id) {
    const record = userRecordsCache.find(r => r.id === id);
    if (!record) return;

    document.getElementById('editRecordId').value = record.id;
    document.getElementById('editPilotName').value = record.pilot_name;
    document.getElementById('editCoordinateX').value = record.coordinate_x;
    document.getElementById('editCoordinateY').value = record.coordinate_y;
    document.getElementById('editStellarClass').value = record.stellar_class;
    document.getElementById('editDescription').value = record.description;

    // Clear previous edit error labels
    document.getElementById('editPilotError').textContent = '';
    document.getElementById('editXError').textContent = '';
    document.getElementById('editYError').textContent = '';
    document.getElementById('editDescError').textContent = '';

    document.getElementById('editModal').style.display = 'flex';
};

/**
 * Close Edit Modal
 */
window.closeEditModal = function() {
    document.getElementById('editModal').style.display = 'none';
};

/**
 * Withdraw / Delete coordinate verification item (DELETE)
 */
window.withdrawRecord = async function(id) {
    if (!confirm('Are you sure you want to withdraw this stellar coordination record from the scanning queue?')) {
        return;
    }

    try {
        const response = await fetch(`/api/verifications/${id}`, {
            method: 'DELETE',
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        });

        if (!response.ok) {
            const resData = await response.json();
            alert(`Error: ${resData.error || 'Failed to delete record.'}`);
            return;
        }

        // Apply a nice fade-out effect in the DOM before removing the element
        const element = document.getElementById(`record-${id}`);
        if (element) {
            element.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
            element.style.opacity = '0';
            element.style.transform = 'scale(0.9)';
            setTimeout(() => {
                element.remove();
                
                // Recalculate count
                userRecordsCache = userRecordsCache.filter(r => r.id !== id);
                const beaconCountEl = document.getElementById('activeBeaconCount');
                if (beaconCountEl) {
                    beaconCountEl.textContent = userRecordsCache.length;
                }
                
                if (userRecordsCache.length === 0) {
                    const dashboardList = document.getElementById('dashboardRecordList');
                    if (dashboardList) {
                        dashboardList.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem 0;">No active coordinate scanners registered. Go to "Verify Coordinates" to begin.</p>';
                    }
                }
            }, 300);
        }

    } catch (err) {
        console.error(err);
        alert('Failed to connect to database server.');
    }
};

/**
 * Calculates strength score of a password (0 to 4)
 */
function checkPasswordStrength(password) {
    let score = 0;
    if (!password) return { score: 0, label: 'None', color: 'var(--cosmic-danger)', percentage: 0 };

    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (password.length < 6 && score > 1) {
        score = 1;
    }

    let label = 'Very Weak';
    let color = 'var(--cosmic-danger)';
    let percentage = 25;

    switch (score) {
        case 0:
        case 1:
            label = 'Weak';
            color = '#f43f5e';
            percentage = 25;
            break;
        case 2:
            label = 'Fair';
            color = '#f59e0b';
            percentage = 50;
            break;
        case 3:
            label = 'Good';
            color = '#3b82f6';
            percentage = 75;
            break;
        case 4:
            label = 'Strong (Cosmic Secure)';
            color = '#10b981';
            percentage = 100;
            break;
    }

    return { score, label, color, percentage };
}

/**
 * Safely escape string values to prevent XSS in dynamic insertion
 */
function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#039;');
}
