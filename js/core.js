/* PKU Clinic Management System - Core Shared JS */
const DEFAULT_USERS = [
    {
        id: 'S80645',
        password: '123',
        name: 'Muhammad Haziq Ridhwan',
        role: 'patient',
        category: 'Undergraduate Student',
        faculty: 'FSKM',
        email: 's80645@ocean.umt.edu.my',
        phone: '012-9845120'
    },
    {
        id: 'DOC-01',
        password: '123',
        name: 'Dr. Aisyah Binti Rahman',
        role: 'doctor',
        category: 'Medical Officer',
        faculty: 'PKU UMT',
        email: 'aisyah@umt.edu.my',
        phone: '09-6688901'
    },
    {
        id: 'ADM-01',
        password: '123',
        name: 'Puan Zuraida (Staff)',
        role: 'admin',
        category: 'Clinic Staff',
        faculty: 'PKU Administration',
        email: 'admin.pku@umt.edu.my',
        phone: '09-6688999'
    }
];

try {
    if (!localStorage.getItem('pku_clinic_users')) {
        localStorage.setItem('pku_clinic_users', JSON.stringify(DEFAULT_USERS));
    }
} catch (err) {
    // Abaikan jika storage disekat
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getAllUsers() {
    try {
        const raw = localStorage.getItem('pku_clinic_users');
        const parsed = raw ? JSON.parse(raw) : DEFAULT_USERS;
        return Array.isArray(parsed) ? parsed : DEFAULT_USERS;
    } catch (err) {
        return DEFAULT_USERS;
    }
}

function getCurrentUser() {
    try {
        const raw = localStorage.getItem('pku_clinic_current_user');
        return raw ? JSON.parse(raw) : null;
    } catch (err) {
        return null;
    }
}

function getRoleBadgeClass(role) {
    if (role === 'admin') return 'text-bg-warning text-dark';
    if (role === 'doctor') return 'text-bg-info text-dark';
    return 'text-bg-light border';
}

function updateNavbarAuth() {
    const authArea = document.getElementById('nav-auth-area');
    if (!authArea) return;

    const user = getCurrentUser();
    if (user) {
        const role = (user.role || 'patient').toLowerCase();
        authArea.innerHTML = `
            <span class="badge ${getRoleBadgeClass(role)} px-3 py-2 fw-semibold">
                <i class="fa-solid fa-user-check me-1"></i>${escapeHtml(user.name)} (${escapeHtml(role.toUpperCase())})
            </span>
            <button type="button" onclick="logoutUser()" class="btn btn-danger btn-sm fw-semibold">Logout</button>
        `;
    } else {
        authArea.innerHTML = `
            <a href="login.html" class="btn btn-outline-secondary btn-sm fw-semibold px-3">Login</a>
            <a href="patient_registration.html" class="btn btn-pku-primary btn-sm px-3">Register</a>
        `;
    }
}

function logoutUser() {
    try {
        localStorage.removeItem('pku_clinic_current_user');
    } catch (err) {
        // Abaikan
    }
    window.location.href = 'login.html';
}

function copyEmergencyNumber() {
    navigator.clipboard?.writeText('09-668 8999');
    const btn = document.getElementById('hotline-btn');
    if (btn) {
        const oldText = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied: 09-668 8999';
        setTimeout(() => { btn.innerHTML = oldText; }, 2200);
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateNavbarAuth);
} else {
    updateNavbarAuth();
}