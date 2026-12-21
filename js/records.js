/* Medical Records & Digital MC Viewer (Role-Aware & XSS-Safe) */
const RECORDS_KEY = 'pku_clinic_records';

const SEED_RECORDS = [
    {
        mcNo: 'MC-UMT-2026-041',
        patientId: 'S80645',
        patientName: 'Muhammad Haziq Ridhwan',
        faculty: 'FSKM',
        date: '2026-11-18',
        diagnosis: 'Acute Upper Respiratory Tract Infection',
        doctor: 'Dr. Aisyah Binti Rahman',
        restDays: '1 Day (18 Nov 2026)',
        status: 'Verified'
    },
    {
        mcNo: 'MC-UMT-2026-029',
        patientId: 'S78555',
        patientName: 'Afif',
        faculty: 'FSKM',
        date: '2026-12-10',
        diagnosis: 'Seasonal Fever & Fatigue',
        doctor: 'Dr. Aisyah Binti Rahman',
        restDays: '1 Day (10 Dec 2026)',
        status: 'Verified'
    },
    {
        mcNo: 'MC-UMT-2026-012',
        patientId: 'DOC-01',
        patientName: 'Staff Screening Sample',
        faculty: 'PKU UMT',
        date: '2026-07-10',
        diagnosis: 'Annual Health & Blood Pressure Check',
        doctor: 'Dr. Azman Bin Yusof',
        restDays: 'Fit for Duty',
        status: 'Verified'
    }
];

function safeEscape(val) {
    return typeof escapeHtml === 'function'
        ? escapeHtml(val)
        : String(val ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function getMedicalRecords() {
    try {
        const raw = localStorage.getItem(RECORDS_KEY);
        if (!raw) {
            localStorage.setItem(RECORDS_KEY, JSON.stringify(SEED_RECORDS));
            return [...SEED_RECORDS];
        }
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) && parsed.length ? parsed : [...SEED_RECORDS];
    } catch (err) {
        return [...SEED_RECORDS];
    }
}

function saveMedicalRecords(list) {
    try {
        localStorage.setItem(RECORDS_KEY, JSON.stringify(list));
    } catch (err) {
        // Abaikan
    }
}

function renderDoctorMcForm() {
    const wrap = document.getElementById('doctor-mc-panel');
    if (!wrap) return;

    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    const role = (user?.role || '').toLowerCase();

    if (role !== 'doctor' && role !== 'admin') {
        wrap.classList.add('d-none');
        return;
    }

    wrap.classList.remove('d-none');
    wrap.innerHTML = `
        <div class="modern-card mb-4 border-info">
            <span class="badge text-bg-info text-dark mb-2">${safeEscape(role.toUpperCase())} MC Issuance</span>
            <h2 class="h6 mb-3">Issue New Digital MC</h2>
            <form onsubmit="handleIssueMcSubmit(event)" class="row g-3">
                <div class="col-md-3">
                    <input type="text" id="mc-patient-id" class="form-control text-uppercase" required placeholder="Patient ID (e.g., S78555)">
                </div>
                <div class="col-md-3">
                    <input type="text" id="mc-patient-name" class="form-control" required placeholder="Patient Name">
                </div>
                <div class="col-md-4">
                    <input type="text" id="mc-diagnosis" class="form-control" required placeholder="Diagnosis">
                </div>
                <div class="col-md-2">
                    <input type="text" id="mc-rest" class="form-control" required placeholder="e.g., 1 Day">
                </div>
                <div class="col-12">
                    <button type="submit" class="btn btn-pku-primary btn-sm px-4">Save Digital MC</button>
                </div>
            </form>
        </div>
    `;
}

function handleIssueMcSubmit(event) {
    event.preventDefault();
    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    const role = (user?.role || '').toLowerCase();
    if (role !== 'doctor' && role !== 'admin') return;

    const list = getMedicalRecords();
    const mcNo = `MC-UMT-2026-${Math.floor(100 + Math.random() * 899)}`;

    list.unshift({
        mcNo,
        patientId: document.getElementById('mc-patient-id').value.trim().toUpperCase(),
        patientName: document.getElementById('mc-patient-name').value.trim(),
        faculty: 'FSKM',
        date: new Date().toISOString().slice(0, 10),
        diagnosis: document.getElementById('mc-diagnosis').value.trim(),
        doctor: user?.name || 'Dr. Aisyah Binti Rahman',
        restDays: document.getElementById('mc-rest').value.trim(),
        status: 'Verified'
    });

    saveMedicalRecords(list);
    event.target.reset();
    renderMedicalRecords(document.getElementById('records-search')?.value || '');
}

function renderMedicalRecords(filterText = '') {
    const tbody = document.getElementById('records-tbody');
    const notice = document.getElementById('records-user-notice');
    const search = document.getElementById('records-search');
    if (!tbody) return;

    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    const role = (user?.role || 'guest').toLowerCase();

    if (!user) {
        if (search) search.disabled = true;
        if (notice) {
            notice.innerHTML = `<strong>Access restricted:</strong> Please <a href="login.html">login</a> to view medical records and digital MCs.`;
        }
        tbody.innerHTML = `<tr><td colspan="5" class="text-center text-secondary py-4">Authentication required.</td></tr>`;
        return;
    }

    if (search) search.disabled = false;
    const query = filterText.trim().toLowerCase();

    let rows = getMedicalRecords();
    if (role === 'patient') {
        rows = rows.filter(rec => rec.patientId.toUpperCase() === user.id.toUpperCase());
    }

    rows = rows.filter(rec =>
        !query ||
        rec.mcNo.toLowerCase().includes(query) ||
        rec.diagnosis.toLowerCase().includes(query) ||
        rec.doctor.toLowerCase().includes(query) ||
        rec.patientId.toLowerCase().includes(query)
    );

    if (notice) {
        if (role === 'patient') {
            notice.textContent = `Patient View (${safeEscape(user.id)}): Showing your personal consultation & MC records.`;
        } else if (role === 'doctor') {
            notice.textContent = `Doctor View (${safeEscape(user.name)}): Showing records & MC issuance tool.`;
        } else {
            notice.textContent = `Admin View (${safeEscape(user.name)}): Showing clinic-wide MC audit log.`;
        }
    }

    if (rows.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center text-secondary py-4">No records found.</td></tr>`;
        return;
    }

    tbody.innerHTML = rows.map(rec => `
        <tr>
            <td><strong>${safeEscape(rec.mcNo)}</strong><br><small class="text-secondary">${safeEscape(rec.date)}</small></td>
            <td>${safeEscape(rec.diagnosis)}<br><small class="text-secondary">Patient: ${safeEscape(rec.patientName)} (${safeEscape(rec.patientId)}) &bull; Rest: ${safeEscape(rec.restDays)}</small></td>
            <td>${safeEscape(rec.doctor)}</td>
            <td><span class="badge text-bg-success">${safeEscape(rec.status)}</span></td>
            <td class="text-end">
                <button type="button" onclick="openMcPreview('${safeEscape(rec.mcNo)}')" class="btn btn-outline-secondary btn-sm">
                    <i class="fa-regular fa-file-lines"></i> View MC
                </button>
            </td>
        </tr>
    `).join('');
}

function openMcPreview(mcNo) {
    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    if (!user) return;

    const rec = getMedicalRecords().find(r => r.mcNo === mcNo);
    const panel = document.getElementById('mc-preview-panel');
    if (!rec || !panel) return;

    if ((user.role || '').toLowerCase() === 'patient' && rec.patientId.toUpperCase() !== user.id.toUpperCase()) {
        return;
    }

    panel.innerHTML = `
        <div class="d-flex justify-content-between align-items-start border-bottom pb-3 mb-3">
            <div>
                <span class="pill-tag mb-1">Digital Medical Certificate</span>
                <h3 class="h5 mb-0">Pusat Kesihatan Universiti (UMT)</h3>
                <small class="text-secondary">Ref: ${safeEscape(rec.mcNo)}</small>
            </div>
            <button type="button" onclick="window.print()" class="btn btn-pku-primary btn-sm">
                <i class="fa-solid fa-print me-1"></i> Print
            </button>
        </div>
        <div class="row g-2 small mb-3">
            <div class="col-sm-6"><strong>Patient:</strong> ${safeEscape(rec.patientName)} (${safeEscape(rec.patientId)})</div>
            <div class="col-sm-6"><strong>Faculty/Unit:</strong> ${safeEscape(rec.faculty)}</div>
            <div class="col-sm-6"><strong>Consultation Date:</strong> ${safeEscape(rec.date)}</div>
            <div class="col-sm-6"><strong>Leave / Status:</strong> ${safeEscape(rec.restDays)}</div>
        </div>
        <p class="small mb-2"><strong>Clinical Note:</strong> ${safeEscape(rec.diagnosis)}</p>
        <p class="small text-secondary mb-0">Issued by <strong>${safeEscape(rec.doctor)}</strong> &bull; Verified PKU Portal Record</p>
    `;
    panel.classList.remove('d-none');
}

document.addEventListener('DOMContentLoaded', () => {
    const search = document.getElementById('records-search');
    renderDoctorMcForm();
    renderMedicalRecords();
    search?.addEventListener('input', () => renderMedicalRecords(search.value));
});