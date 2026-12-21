/* Contact Inquiry Form & Admin Inbox (XSS-Safe) */
const INQUIRIES_KEY = 'pku_clinic_inquiries';

function safeEscape(val) {
    return typeof escapeHtml === 'function'
        ? escapeHtml(val)
        : String(val ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function getInquiries() {
    try {
        const raw = localStorage.getItem(INQUIRIES_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
        return [];
    }
}

function saveInquiries(list) {
    try {
        localStorage.setItem(INQUIRIES_KEY, JSON.stringify(list));
    } catch (err) {
        // Abaikan
    }
}

function handleContactSubmit(event) {
    event.preventDefault();
    const name = document.getElementById('contact-name').value.trim();
    const email = document.getElementById('contact-email').value.trim();
    const topic = document.getElementById('contact-topic').value;
    const message = document.getElementById('contact-message').value.trim();
    const alertBox = document.getElementById('contact-alert');

    const list = getInquiries();
    const ref = `INQ-${Math.floor(1000 + Math.random() * 9000)}`;

    list.unshift({
        ref,
        name,
        email,
        topic,
        message,
        status: 'Unread',
        createdAt: new Date().toLocaleString()
    });
    saveInquiries(list);

    if (alertBox) {
        alertBox.textContent = `Thank you, ${name}. Your inquiry (${ref}) regarding "${topic}" has been saved for PKU UMT reception.`;
        alertBox.className = 'alert alert-success py-2 px-3 small mb-3';
        alertBox.classList.remove('d-none');
    }

    event.target.reset();
    renderAdminInbox();
}

function markInquiryResolved(ref) {
    const updated = getInquiries().map(item =>
        item.ref === ref ? { ...item, status: 'Resolved' } : item
    );
    saveInquiries(updated);
    renderAdminInbox();
}

function deleteInquiry(ref) {
    const updated = getInquiries().filter(item => item.ref !== ref);
    saveInquiries(updated);
    renderAdminInbox();
}

function renderAdminInbox() {
    const panel = document.getElementById('admin-inbox-panel');
    const listEl = document.getElementById('admin-inbox-list');
    if (!panel || !listEl) return;

    const user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
    if ((user?.role || '').toLowerCase() !== 'admin') {
        panel.classList.add('d-none');
        return;
    }

    const inquiries = getInquiries();
    panel.classList.remove('d-none');

    if (inquiries.length === 0) {
        listEl.innerHTML = `<p class="text-secondary small mb-0">No inquiries submitted yet.</p>`;
        return;
    }

    listEl.innerHTML = inquiries.map(item => `
        <div class="border rounded-3 p-3 bg-light bg-opacity-75">
            <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-1">
                <div>
                    <span class="badge text-bg-light border me-1">${safeEscape(item.ref)}</span>
                    <strong>${safeEscape(item.topic)}</strong>
                    <span class="small text-secondary ms-1">&bull; ${safeEscape(item.name)} (${safeEscape(item.email)})</span>
                </div>
                <span class="badge ${item.status === 'Resolved' ? 'text-bg-success' : 'text-bg-warning text-dark'}">${safeEscape(item.status)}</span>
            </div>
            <p class="small mb-2">${safeEscape(item.message)}</p>
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <small class="text-secondary">${safeEscape(item.createdAt)}</small>
                <div class="d-flex gap-2">
                    ${item.status !== 'Resolved'
                        ? `<button type="button" onclick="markInquiryResolved('${safeEscape(item.ref)}')" class="btn btn-success btn-sm py-0 px-2">Mark Resolved</button>`
                        : ''}
                    <button type="button" onclick="deleteInquiry('${safeEscape(item.ref)}')" class="btn btn-outline-danger btn-sm py-0 px-2">Delete</button>
                </div>
            </div>
        </div>
    `).join('');
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderAdminInbox);
} else {
    renderAdminInbox();
}