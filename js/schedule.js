/* Doctor Schedule Data, Filter & Admin Roster Editor */
const SCHEDULE_KEY = 'pku_clinic_doctor_schedule';

const DOCTORS_SCHEDULE = [
    {
        id: 'DOC-01',
        name: 'Dr. Aisyah Binti Rahman',
        specialty: 'General Outpatient',
        room: 'Room 1',
        monThu: '08:00 AM – 05:00 PM',
        fri: '08:00 AM – 12:15 PM',
        status: 'available'
    },
    {
        id: 'DOC-02',
        name: 'Dr. Farhan Hakim Bin Zainal',
        specialty: 'General Outpatient',
        room: 'Room 2',
        monThu: '08:00 AM – 05:00 PM',
        fri: '02:45 PM – 05:00 PM',
        status: 'available'
    },
    {
        id: 'DOC-03',
        name: 'Dr. Nurul Huda Binti Ismail',
        specialty: 'Dental Unit',
        room: 'Dental Room A',
        monThu: '09:00 AM – 04:30 PM',
        fri: 'By Appointment',
        status: 'limited'
    },
    {
        id: 'DOC-04',
        name: 'Dr. Azman Bin Yusof',
        specialty: 'Screening & Vaccination',
        room: 'Treatment Room B',
        monThu: '08:30 AM – 04:00 PM',
        fri: '08:00 AM – 12:15 PM',
        status: 'available'
    },
    {
        id: 'DOC-05',
        name: 'Dr. Kavitha Nair',
        specialty: 'Emergency & Triage',
        room: 'Emergency Bay',
        monThu: 'On-Call Shift',
        fri: 'On-Call Shift',
        status: 'off'
    }
];

function getDoctorsSchedule() {
    try {
        const raw = localStorage.getItem(SCHEDULE_KEY);
        if (!raw) {
            localStorage.setItem(SCHEDULE_KEY, JSON.stringify(DOCTORS_SCHEDULE));
            return [...DOCTORS_SCHEDULE];
        }
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) && parsed.length ? parsed : [...DOCTORS_SCHEDULE];
    } catch (err) {
        return [...DOCTORS_SCHEDULE];
    }
}

function saveDoctorsSchedule(list) {
    try {
        localStorage.setItem(SCHEDULE_KEY, JSON.stringify(list));
    } catch (err) {
        // Abaikan jika storage penuh
    }
}

function renderScheduleTable(filterText = '', unitFilter = 'all') {
    const tbody = document.getElementById('schedule-tbody');
    if (!tbody) return;

    const query = filterText.trim().toLowerCase();
    const doctors = getDoctorsSchedule();

    const filtered = doctors.filter(doc => {
        const matchUnit = unitFilter === 'all' || doc.specialty.toLowerCase().includes(unitFilter);
        const matchText = !query ||
            doc.name.toLowerCase().includes(query) ||
            doc.specialty.toLowerCase().includes(query) ||
            doc.room.toLowerCase().includes(query);
        return matchUnit && matchText;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center text-secondary py-4">No matching doctors found.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(doc => {
        let badge = '<span class="status-pill status-pill--available"><i class="fa-solid fa-circle-check"></i> On Duty</span>';
        if (doc.status === 'limited') {
            badge = '<span class="status-pill status-pill--limited"><i class="fa-solid fa-clock"></i> Limited Slots</span>';
        } else if (doc.status === 'off') {
            badge = '<span class="status-pill status-pill--off"><i class="fa-solid fa-moon"></i> Shift / On-Call</span>';
        }

        return `
            <tr>
                <td>
                    <strong>${doc.name}</strong><br>
                    <small class="text-secondary">${doc.id}</small>
                </td>
                <td>${doc.specialty}</td>
                <td>${doc.room}</td>
                <td>${doc.monThu}</td>
                <td>${doc.fri}</td>
                <td class="text-end">${badge}</td>
            </tr>
        `;
    }).join('');
}

function renderAdminScheduleEditor() {
    const panel = document.getElementById('admin-schedule-panel');
    if (!panel) return;

    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    if ((user?.role || '').toLowerCase() !== 'admin') {
        panel.classList.add('d-none');
        return;
    }

    const docs = getDoctorsSchedule();
    panel.className = 'modern-card mb-4 border-warning';
    panel.innerHTML = `
        <span class="badge text-bg-warning text-dark mb-2">Admin Roster Editor</span>
        <h2 class="h6 mb-3">Update Doctor Schedule</h2>
        <form onsubmit="handleAdminScheduleSave(event)" class="row g-3">
            <div class="col-md-3">
                <select id="edit-doc-id" class="form-select" onchange="syncDoctorEditorFields()">
                    ${docs.map(d => `<option value="${d.id}">${d.name} (${d.id})</option>`).join('')}
                </select>
            </div>
            <div class="col-md-2">
                <input type="text" id="edit-doc-room" class="form-control" required placeholder="Room">
            </div>
            <div class="col-md-3">
                <input type="text" id="edit-doc-monthu" class="form-control" required placeholder="Mon - Thu">
            </div>
            <div class="col-md-2">
                <input type="text" id="edit-doc-fri" class="form-control" required placeholder="Friday">
            </div>
            <div class="col-md-2">
                <select id="edit-doc-status" class="form-select">
                    <option value="available">On Duty</option>
                    <option value="limited">Limited Slots</option>
                    <option value="off">Shift / On-Call</option>
                </select>
            </div>
            <div class="col-12 d-flex align-items-center gap-2">
                <button type="submit" class="btn btn-pku-primary btn-sm px-4">Save Schedule</button>
                <span id="schedule-save-msg" class="small text-success"></span>
            </div>
        </form>
    `;
    syncDoctorEditorFields();
}

function syncDoctorEditorFields() {
    const id = document.getElementById('edit-doc-id')?.value;
    const doc = getDoctorsSchedule().find(d => d.id === id);
    if (!doc) return;
    document.getElementById('edit-doc-room').value = doc.room;
    document.getElementById('edit-doc-monthu').value = doc.monThu;
    document.getElementById('edit-doc-fri').value = doc.fri;
    document.getElementById('edit-doc-status').value = doc.status;
}

function handleAdminScheduleSave(event) {
    event.preventDefault();
    const id = document.getElementById('edit-doc-id').value;
    const room = document.getElementById('edit-doc-room').value.trim();
    const monThu = document.getElementById('edit-doc-monthu').value.trim();
    const fri = document.getElementById('edit-doc-fri').value.trim();
    const status = document.getElementById('edit-doc-status').value;

    const updated = getDoctorsSchedule().map(doc =>
        doc.id === id ? { ...doc, room, monThu, fri, status } : doc
    );
    saveDoctorsSchedule(updated);

    const msg = document.getElementById('schedule-save-msg');
    if (msg) msg.textContent = `Updated ${id}.`;

    renderScheduleTable(
        document.getElementById('schedule-search')?.value || '',
        document.getElementById('schedule-unit')?.value || 'all'
    );
}

function initSchedulePage() {
    const searchInput = document.getElementById('schedule-search');
    const unitSelect = document.getElementById('schedule-unit');

    renderAdminScheduleEditor();
    renderScheduleTable();

    searchInput?.addEventListener('input', () => {
        renderScheduleTable(searchInput.value, unitSelect?.value || 'all');
    });

    unitSelect?.addEventListener('change', () => {
        renderScheduleTable(searchInput?.value || '', unitSelect.value);
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSchedulePage);
} else {
    initSchedulePage();
}