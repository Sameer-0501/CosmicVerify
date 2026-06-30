document.addEventListener('DOMContentLoaded', () => {
    // Client-side routing
    initRouter();
    
    // Setup validation and dynamic UI elements
    setupVerifyForm();
    setupRegisterForm();
    setupLoginForm();
});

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

        // Scroll to top on transition
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Bind hash change listener
    window.addEventListener('hashchange', handleRoute);
    
    // Execute on initial page load
    handleRoute();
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

    form.addEventListener('submit', (e) => {
        let hasErrors = false;

        // Clear previous error messages
        pilotError.textContent = '';
        xError.textContent = '';
        yError.textContent = '';
        descError.textContent = '';

        // Validate Pilot Name
        if (!pilotNameInput.value.trim()) {
            pilotError.textContent = 'Pilot Name/Entity is required.';
            hasErrors = true;
        }

        // Validate Coordinate X
        const xVal = parseFloat(coordXInput.value);
        if (isNaN(xVal) || xVal < -180 || xVal > 180) {
            xError.textContent = 'Coordinate X must be a valid number between -180 and 180.';
            hasErrors = true;
        }

        // Validate Coordinate Y
        const yVal = parseFloat(coordYInput.value);
        if (isNaN(yVal) || yVal < -90 || yVal > 90) {
            yError.textContent = 'Coordinate Y must be a valid number between -90 and 90.';
            hasErrors = true;
        }

        // Validate Description
        if (descriptionInput.value.trim().length < 10) {
            descError.textContent = 'Description must be at least 10 characters long.';
            hasErrors = true;
        }

        if (hasErrors) {
            e.preventDefault(); // Stop form submission
        }
    });

    // Real-time coordinates check helper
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

    // Real-time password strength checker
    passwordInput.addEventListener('input', () => {
        const password = passwordInput.value;
        const result = checkPasswordStrength(password);
        
        // Update bar width & color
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

        // Validate Email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(emailInput.value.trim())) {
            emailError.textContent = 'Please enter a valid email address.';
            hasErrors = true;
        }

        // Validate Password
        const strength = checkPasswordStrength(passwordInput.value);
        if (strength.score < 2) {
            passError.textContent = 'Password is too weak. Must include multiple character classes.';
            hasErrors = true;
        }

        // Validate Confirm Password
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
 * Calculates strength score of a password (0 to 4)
 */
function checkPasswordStrength(password) {
    let score = 0;
    if (!password) return { score: 0, label: 'None', color: 'var(--cosmic-danger)', percentage: 0 };

    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    // Adjust score on length multiplier
    if (password.length < 6 && score > 1) {
        score = 1; // Cap short passwords
    }

    let label = 'Very Weak';
    let color = 'var(--cosmic-danger)';
    let percentage = 25;

    switch (score) {
        case 0:
        case 1:
            label = 'Weak';
            color = '#f43f5e'; // red
            percentage = 25;
            break;
        case 2:
            label = 'Fair';
            color = '#f59e0b'; // orange
            percentage = 50;
            break;
        case 3:
            label = 'Good';
            color = '#3b82f6'; // blue
            percentage = 75;
            break;
        case 4:
            label = 'Strong (Cosmic Secure)';
            color = '#10b981'; // green
            percentage = 100;
            break;
    }

    return { score, label, color, percentage };
}
