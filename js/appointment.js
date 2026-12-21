/* Appointment Booking & Role-Based Queue Management */
const APPOINTMENTS_KEY = 'pku_clinic_appointments';

const SEED_APPOINTMENTS = [
    {
        ref: 'PKU-2026-101',
        patientId: 'S80645',
        patientName: 'Muhammad Haziq Ridhwan',
        service: 'General Consultation',
        doctor: 'Dr. Aisyah Binti Rahman',
        date: '2026-12-23',
        slot: '10:00 AM',
        notes: 'Mild sore throat',
        status: 'Confirmed'
    },
    {
        ref: 'PKU-2026-102',
        patientId: 'S78555',
        patientName: 'Afif',
        service: 'Vaccination',
        doctor: 'Dr. Aisyah Binti Rahman',
        date: '2026-12-24',
        slot: '09:00 AM',
        notes: 'Influenza shot',
        status: 'Pending'
    }
];

function getAppointments() {
    try {
        const raw = localStorage.getItem(APPOINTMENTS_KEY);
        if (!raw) {
            localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(SEED_APPOINTMENTS));
            return [...SEED_APPOINTMENTS];
        }
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed) || parsed.length === 0) {
            return [...SEED_APPOINTMENTS];
        }
        return parsed;
    } catch (err) {
        return [...SEED_APPOINTMENTS];
    }
}

function saveAppointments(list) {
    try {
        localStorage.setItem(APPOINTMENTS_KEY, JSON.stringify(list));
    } catch (err) {
        // Abaikan jika storage penuh
    }
}

function showApptAlert(msg, type = 'success', withLoginLink = false) {
    const box = document.getElementById('appt-alert');
    if (!box) return;
    box.innerHTML = withLoginLink
        ? `${msg} <a href="login.html" class="alert-link ms-1">Login here</a> or <a href="patient_registration.html" class="alert-link ms-1">Register</a>.`
        : msg;
    box.className = `alert alert-${type === 'error' ? 'danger' : 'success'} py-2 px-3 small mb-3`;
    box.classList.remove('d-none');
}

function getStatusBadgeClass(status) {
    if (status === 'Completed') return 'text-bg-primary';
    if (status === 'Confirmed') return 'text-bg-success';
    if (status === 'Cancelled') return 'text-bg-secondary';
    return 'text-bg-warning text-dark';
}

function renderRoleWorkbench() {
    const panel = document.getElementById('role-workbench');
    if (!panel) return;

    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    const list = getAppointments();
    const users = typeof getAllUsers === 'function' ? getAllUsers() : [];

    if (!user) {
        panel.className = 'alert alert-warning small mb-4';
        panel.innerHTML = `
            <strong>Guest View:</strong> Sign in as <strong>Patient</strong> to book, <strong>Doctor</strong> to complete consultations, or <strong>Admin</strong> to manage all slots.
            <div class="mt-2 d-flex gap-2">
                <a href="login.html" class="btn btn-pku-primary btn-sm">Login</a>
                <a href="patient_registration.html" class="btn btn-outline-secondary btn-sm">Register</a>
            </div>
        `;
        return;
    }

    const role = (user.role || 'patient').toLowerCase();
    const pendingCount = list.filter(a => a.status === 'Pending').length;
    const confirmedCount = list.filter(a => a.status === 'Confirmed').length;
    const completedCount = list.filter(a => a.status === 'Completed').length;

    if (role === 'admin') {
        panel.className = 'modern-card mb-4 border-warning';
        panel.innerHTML = `
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <span class="badge text-bg-warning text-dark mb-1">Admin Workbench</span>
                    <h2 class="h6 mb-0">Clinic Queue &amp; Account Overview</h2>
                </div>
                <a href="doctor_schedule.html" class="btn btn-outline-secondary btn-sm">Manage Doctor Roster</a>
            </div>
            <div class="row g-3 text-center">
                <div class="col-4"><div class="summary-box"><strong>${users.length}</strong><div class="small text-secondary">Accounts</div></div></div>
                <div class="col-4"><div class="summary-box"><strong>${pendingCount}</strong><div class="small text-secondary">Pending</div></div></div>
                <div class="col-4"><div class="summary-box"><strong>${confirmedCount + completedCount}</strong><div class="small text-secondary">Active / Done</div></div></div>
            </div>
        `;
        return;
    }

    if (role === 'doctor') {
        panel.className = 'modern-card mb-4 border-info';
        panel.innerHTML = `
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <span class="badge text-bg-info text-dark mb-1">Doctor Workbench</span>
                    <h2 class="h6 mb-1">Consultation Queue for ${user.name}</h2>
                    <p class="small text-secondary mb-0">Patient booking form is locked for doctors. Use <strong>Mark Completed</strong> on queue cards below.</p>
                </div>
                <a href="medical_records.html" class="btn btn-pku-primary btn-sm">Issue / View MC</a>
            </div>
        `;
        return;
    }

    panel.className = 'modern-card mb-4';
    panel.innerHTML = `
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
                <span class="pill-tag mb-1">Patient View</span>
                <h2 class="h6 mb-0">Welcome, ${user.name} (${user.id})</h2>
            </div>
            <span class="small text-secondary">You can book &amp; cancel your own slots.</span>
        </div>
    `;
}

function renderAppointmentsList() {
    const container = document.getElementById('appointments-list');
    const titleEl = document.getElementById('queue-heading');
    if (!container) return;

    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    const role = (user?.role || 'guest').toLowerCase();
    const allList = getAppointments();

    const list = role === 'patient'
        ? allList.filter(item => item.patientId.toUpperCase() === user.id.toUpperCase())
        : allList;

    if (titleEl) {
        if (role === 'patient') titleEl.textContent = `My Appointments (${user.id})`;
        else if (role === 'doctor') titleEl.textContent = 'Assigned Consultation Queue';
        else if (role === 'admin') titleEl.textContent = 'All Clinic Appointments';
        else titleEl.textContent = 'Booked Appointments (Preview)';
    }

    if (list.length === 0) {
        container.innerHTML = `<p class="text-secondary small mb-0">No appointments found for your account yet.</p>`;
        return;
    }

    container.innerHTML = list.map(item => {
        const actions = [];
        if (role === 'admin' && item.status === 'Pending') {
            actions.push(`<button type="button" onclick="updateAppointmentStatus('${item.ref}', 'Confirmed')" class="btn btn-success btn-sm py-0 px-2">Approve</button>`);
        }
        if ((role === 'doctor' || role === 'admin') && item.status !== 'Completed' && item.status !== 'Cancelled') {
            actions.push(`<button type="button" onclick="updateAppointmentStatus('${item.ref}', 'Completed')" class="btn btn-pku-primary btn-sm py-0 px-2">Mark Completed</button>`);
        }
        if ((role === 'patient' || role === 'admin') && item.status !== 'Cancelled' && item.status !== 'Completed') {
            actions.push(`<button type="button" onclick="updateAppointmentStatus('${item.ref}', 'Cancelled')" class="btn btn-outline-danger btn-sm py-0 px-2">Cancel Slot</button>`);
        }

        return `
            <div class="border rounded-3 p-3 bg-light bg-opacity-75">
                <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-1">
                    <div>
                        <span class="badge text-bg-light border me-1">${item.ref}</span>
                        <strong>${item.service}</strong>
                    </div>
                    <span class="badge ${getStatusBadgeClass(item.status)}">${item.status}</span>
                </div>
                <div class="small text-secondary mb-2">
                    Patient: <strong>${item.patientName}</strong> (${item.patientId}) &bull; ${item.doctor}<br>
                    Schedule: <strong>${item.date}</strong> at <strong>${item.slot}</strong>
                    ${item.notes ? `<br>Notes: ${item.notes}` : ''}
                </div>
                ${actions.length ? `<div class="d-flex flex-wrap gap-2">${actions.join('')}</div>` : ''}
            </div>
        `;
    }).join('');
}

function enforceAuthForBooking() {
    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    const role = (user?.role || '').toLowerCase();
    const form = document.getElementById('appointment-form');
    const gate = document.getElementById('auth-required-banner');
    const nameInput = document.getElementById('appt-name');
    const idInput = document.getElementById('appt-id');

    const canBook = role === 'patient';

    if (!canBook) {
        if (gate) {
            gate.classList.remove('d-none');
            gate.innerHTML = !user
                ? `<strong>Login required:</strong> Sign in as a <strong>Patient</strong> to book an appointment.
                   <div class="mt-2 d-flex gap-2">
                       <a href="login.html" class="btn btn-pku-primary btn-sm">Login</a>
                       <a href="patient_registration.html" class="btn btn-outline-secondary btn-sm">Register</a>
                   </div>`
                : `<strong>${role.toUpperCase()} view active:</strong> Booking form is for patients only. Manage appointments from the queue panel.`;
        }
        if (form) {
            form.querySelectorAll('input, select, textarea, button[type="submit"]').forEach(el => {
                el.disabled = true;
            });
        }
        return false;
    }

    if (gate) gate.classList.add('d-none');
    if (form) {
        form.querySelectorAll('input, select, textarea, button[type="submit"]').forEach(el => {
            el.disabled = false;
        });
    }

    if (nameInput) {
        nameInput.value = user.name;
        nameInput.readOnly = true;
    }
    if (idInput) {
        idInput.value = user.id;
        idInput.readOnly = true;
    }
    return true;
}

function handleAppointmentSubmit(event) {
    event.preventDefault();
    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;

    if (!user || (user.role || '').toLowerCase() !== 'patient') {
        enforceAuthForBooking();
        showApptAlert('Only logged-in patients can book an appointment.', 'error', !user);
        return;
    }

    const service = document.getElementById('appt-service').value;
    const doctor = document.getElementById('appt-doctor').value;
    const date = document.getElementById('appt-date').value;
    const slot = document.getElementById('appt-slot').value;
    const notes = document.getElementById('appt-notes').value.trim();

    const list = getAppointments();
    const ref = `PKU-2026-${Math.floor(102 + Math.random() * 897)}`;

    list.unshift({
        ref,
        patientId: user.id,
        patientName: user.name,
        service,
        doctor,
        date,
        slot,
        notes,
        status: 'Pending'
    });

    saveAppointments(list);
    showApptAlert(`Appointment submitted (${statusText = 'Pending'})! Reference ID: ${ref} (${date} at ${slot}).`, 'success');
    document.getElementById('appt-date').value = '';
    document.getElementById('appt-notes').value = '';
    renderAppointmentsList();
    renderRoleWorkbench();
}

function updateAppointmentStatus(ref, nextStatus) {
    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    if (!user) {
        showApptAlert('Please login first.', 'error', true);
        return;
    }

    const list = getAppointments().map(item =>
        item.ref === ref ? { ...item, status: nextStatus } : item
    );
    saveAppointments(list);
    showApptAlert(`Appointment ${ref} updated to ${nextStatus}.`, 'success');
    renderAppointmentsList();
    renderRoleWorkbench();
}

function initAppointmentsPage() {
    renderRoleWorkbench();
    enforceAuthForBooking();
    renderAppointmentsList();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAppointmentsPage);
} else {
    initAppointmentsPage();
}