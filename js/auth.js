/* Auth Handlers for Login & Patient Registration (with Client-Side Rate Limiter) */
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCK_MS = 2 * 60 * 1000; // 2 minit
const LOGIN_ATTEMPTS_KEY = 'pku_clinic_login_attempts';

function safeAuthEscape(value) {
    if (typeof escapeHtml === 'function') return escapeHtml(value);
    return String(value ?? '').replace(/[&<>"']/g, m => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[m]));
}

function showAuthAlert(message, type) {
    const alertBox = document.getElementById('auth-alert');
    if (!alertBox) return;
    alertBox.textContent = message;
    alertBox.className = `alert ${type === 'error' ? 'alert-danger' : 'alert-success'} py-2 px-3 small mb-3`;
    alertBox.classList.remove('d-none');
}

function getAttemptStore() {
    try {
        const raw = localStorage.getItem(LOGIN_ATTEMPTS_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (err) {
        return {};
    }
}

function saveAttemptStore(store) {
    try {
        localStorage.setItem(LOGIN_ATTEMPTS_KEY, JSON.stringify(store));
    } catch (err) {
        // Abaikan jika storage penuh atau disekat
    }
}

function getAttemptKey(role, userId) {
    return `${String(role || '').toLowerCase()}:${String(userId || '').trim().toUpperCase()}`;
}

function checkLoginLock(role, userId) {
    const key = getAttemptKey(role, userId);
    const store = getAttemptStore();
    const record = store[key];
    if (!record || !record.lockedUntil) return null;

    const remainingMs = record.lockedUntil - Date.now();
    if (remainingMs > 0) {
        return Math.ceil(remainingMs / 1000);
    }

    delete store[key];
    saveAttemptStore(store);
    return null;
}

function recordFailedLogin(role, userId) {
    const key = getAttemptKey(role, userId);
    const store = getAttemptStore();
    const current = store[key] || { count: 0, lockedUntil: 0 };

    current.count += 1;
    if (current.count >= MAX_LOGIN_ATTEMPTS) {
        current.lockedUntil = Date.now() + LOGIN_LOCK_MS;
        current.count = 0;
    }

    store[key] = current;
    saveAttemptStore(store);
    return current;
}

function clearLoginAttempts(role, userId) {
    const key = getAttemptKey(role, userId);
    const store = getAttemptStore();
    if (store[key]) {
        delete store[key];
        saveAttemptStore(store);
    }
}

function getUsersForAuth() {
    try {
        const raw = localStorage.getItem('pku_clinic_users');
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length) return parsed;
        }
    } catch (err) {
        // Guna fallback di bawah
    }
    return typeof DEFAULT_USERS !== 'undefined' ? DEFAULT_USERS : [];
}

function handleLoginSubmit(event) {
    event.preventDefault();
    const role = document.getElementById('login-role').value;
    const userId = document.getElementById('login-id').value.trim().toUpperCase();
    const password = document.getElementById('login-password').value;

    const remainingSec = checkLoginLock(role, userId);
    if (remainingSec) {
        showAuthAlert(
            `Too many failed attempts for ${safeAuthEscape(userId)}. Please try again in ${remainingSec}s.`,
            'error'
        );
        return;
    }

    const users = getUsersForAuth();
    const matched = users.find(u =>
        String(u.id || '').toUpperCase() === userId &&
        String(u.role || '').toLowerCase() === role.toLowerCase()
    );

    if (!matched || matched.password !== password) {
        const state = recordFailedLogin(role, userId);
        if (state.lockedUntil) {
            const sec = Math.ceil((state.lockedUntil - Date.now()) / 1000);
            showAuthAlert(
                `Account temporarily locked (${sec}s) due to repeated failed login attempts.`,
                'error'
            );
        } else {
            const left = MAX_LOGIN_ATTEMPTS - state.count;
            showAuthAlert(
                `Invalid credentials for ${safeAuthEscape(userId)} (${safeAuthEscape(role)}). ${left} attempt(s) remaining before temporary lock.`,
                'error'
            );
        }
        return;
    }

    clearLoginAttempts(role, userId);

    try {
        localStorage.setItem('pku_clinic_current_user', JSON.stringify(matched));
    } catch (err) {
        showAuthAlert('Storage error: unable to save session in browser.', 'error');
        return;
    }

    showAuthAlert(`Welcome back, ${matched.name}! Redirecting to Home...`, 'success');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 900);
}

function handleSignupSubmit(event) {
    event.preventDefault();

    const name = document.getElementById('signup-name').value.trim();
    const category = document.getElementById('signup-category').value;
    const id = document.getElementById('signup-id').value.trim().toUpperCase();
    const faculty = document.getElementById('signup-faculty').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const phone = document.getElementById('signup-phone').value.trim();
    const password = document.getElementById('signup-password').value;
    const emergency = document.getElementById('signup-emergency').value.trim();

    let users = getUsersForAuth();
    if (!Array.isArray(users)) users = [];

    if (users.some(u => String(u.id || '').toUpperCase() === id)) {
        showAuthAlert(`ID "${safeAuthEscape(id)}" is already registered! Please log in at the Login page.`, 'error');
        return;
    }

    const newUser = {
        id,
        password,
        name,
        role: 'patient',
        category,
        faculty,
        email,
        phone,
        emergency
    };

    users.push(newUser);

    try {
        localStorage.setItem('pku_clinic_users', JSON.stringify(users));
        localStorage.setItem('pku_clinic_current_user', JSON.stringify(newUser));
    } catch (err) {
        showAuthAlert('Storage error: unable to save account in browser.', 'error');
        return;
    }

    showAuthAlert(`Registration successful for ${name} (${id})! Redirecting to Home...`, 'success');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 1000);
}