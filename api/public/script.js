document.addEventListener('DOMContentLoaded', () => {
    // Shared utility functions
    const showNotification = (message, type = 'success', elementId = 'notification') => {
        const notification = document.getElementById(elementId);
        if (!notification) return;
        notification.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i> ${message}`;
        notification.className = `notification ${type}`;
        notification.style.display = 'block';
        setTimeout(() => notification.style.display = 'none', 5000);
    };

    const getTodayString = () => new Date().toISOString().split('T')[0];

    // --- Tab Switching Logic ---
    const setupTabs = (viewSelector) => {
        const view = document.querySelector(viewSelector);
        if (!view) return;
        const tabButtons = view.querySelectorAll('.tab-button');
        const tabContents = view.querySelectorAll('.tab-content');

        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                const tab = button.dataset.tab;
                tabButtons.forEach(btn => btn.classList.remove('active'));
                tabContents.forEach(content => content.classList.remove('active'));
                button.classList.add('active');
                document.getElementById(tab)?.classList.add('active');
                if (tab === 'calendar') renderCalendar();
                if (tab === 'admin') renderAdminView();
                if (tab === 'notifications') renderNotifications();
            });
        });
    };

    // --- API Communication ---
    const api = {
        get: (endpoint) => fetch(`/api${endpoint}`).then(res => res.json()),
        post: (endpoint, body) => fetch(`/api${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        }).then(res => res.json()),
        delete: (endpoint) => fetch(`/api${endpoint}`, { method: 'DELETE' }).then(res => res.json()),
    };

    // --- Student Interface Logic ---
    if (document.getElementById('booking-form')) {
        const appointmentDateEl = document.getElementById('appointment-date');
        const viewDateEl = document.getElementById('view-date');
        
        appointmentDateEl.value = getTodayString();
        viewDateEl.value = getTodayString();

        document.getElementById('booking-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const appointment = {
                name: document.getElementById('student-name').value,
                email: document.getElementById('student-email').value,
                date: appointmentDateEl.value,
                time: document.getElementById('appointment-time').value,
            };

            const result = await api.post('/appointments', appointment);

            if (result.success) {
                showNotification('Appointment booked successfully!');
                e.target.reset();
                appointmentDateEl.value = getTodayString();
                if (document.getElementById('calendar')) renderCalendar();
            } else {
                showNotification(result.message, 'error');
            }
        });

        if (viewDateEl) viewDateEl.addEventListener('change', renderCalendar);
        setupTabs('.student-view');
        if (document.getElementById('calendar')) renderCalendar();
    }
    
    async function renderCalendar() { /* ... function from previous answer ... */ }

    // --- Therapist Interface Logic ---
    if (document.getElementById('therapist-container')) {
        const adminDateEl = document.getElementById('admin-date');
        adminDateEl.value = getTodayString();
        
        document.getElementById('modal-login-btn').addEventListener('click', async () => {
            const password = document.getElementById('password').value;
            const result = await api.post('/login', { password });

            if (result.success) {
                localStorage.setItem('therapist-token', result.token);
                document.getElementById('login-modal').style.display = 'none';
                document.getElementById('therapist-container').style.display = 'block';
                initializeTherapistDashboard();
            } else {
                showNotification(result.message, 'error', 'login-notification');
            }
        });
        
        if (localStorage.getItem('therapist-token')) {
             document.getElementById('login-modal').style.display = 'none';
             document.getElementById('therapist-container').style.display = 'block';
             initializeTherapistDashboard();
        }

        function initializeTherapistDashboard() {
            adminDateEl.addEventListener('change', renderAdminView);
            document.getElementById('export-data').addEventListener('click', exportData);
            setupTabs('.therapist-view');
            renderAdminView();
            renderNotifications();
            updateStats();
        }

        document.getElementById('change-password-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const currentPassword = document.getElementById('current-password').value;
            const newPassword = document.getElementById('new-password').value;
            const result = await api.post('/change-password', { currentPassword, newPassword });
            if (result.success) {
                showNotification(result.message, 'success', 'password-notification');
                e.target.reset();
            } else {
                showNotification(result.message, 'error', 'password-notification');
            }
        });
    }

    async function updateStats() { /* ... function from previous answer ... */ }
    async function renderAdminView() { /* ... function from previous answer ... */ }
    async function renderNotifications() { /* ... function from previous answer ... */ }
    async function exportData() { /* ... function from previous answer ... */ }
});

// NOTE: The JavaScript functions for renderCalendar, updateStats, renderAdminView, etc.,
// are omitted for brevity but should be pasted in from the previous full script.js answer.
// Their logic remains exactly the same.
