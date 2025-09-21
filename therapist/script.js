document.addEventListener('DOMContentLoaded', () => {
    // --- Configuration ---
    const API_URL = '/api'; // This will be rewritten by Vercel to point to your deployed API

    // --- Utility Functions ---
    const showNotification = (message, type = 'success', elementId = 'notification') => {
        const notification = document.getElementById(elementId);
        if (!notification) return;
        notification.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i> ${message}`;
        notification.className = `notification ${type}`;
        notification.style.display = 'block';
        setTimeout(() => notification.style.display = 'none', 5000);
    };
    
    const getTodayString = () => new Date().toISOString().split('T')[0];

    // --- Tab Switching ---
    const setupTabs = () => {
        document.querySelectorAll('.tab-button').forEach(button => {
            button.addEventListener('click', () => {
                const tab = button.dataset.tab;
                document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
                document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
                button.classList.add('active');
                document.getElementById(tab)?.classList.add('active');
                if (tab === 'admin') renderAdminView();
                if (tab === 'notifications') renderNotifications();
            });
        });
    };

    // --- API Communication ---
    const api = {
        get: (endpoint) => fetch(`${API_URL}${endpoint}`).then(res => res.json()),
        post: (endpoint, body) => fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        }).then(res => res.json()),
        delete: (endpoint) => fetch(`${API_URL}${endpoint}`, { method: 'DELETE' }).then(res => res.json()),
    };

    // --- Therapist Authentication & Dashboard Logic ---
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
        setupTabs();
        renderAdminView();
        renderNotifications();
        updateStats();
    }
    
    // --- Stats, Admin View, Notifications, etc. ---
    async function updateStats() { /* ... unchanged ... */ }
    async function renderAdminView() { /* ... unchanged ... */ }
    async function renderNotifications() { /* ... unchanged ... */ }
    async function exportData() { /* ... unchanged ... */ }
    
    // Logic for these functions is nearly identical to the previous combined script.js
    // Re-paste the full functions here from the previous version to ensure they work.

    // --- Change Password Logic ---
    const changePasswordForm = document.getElementById('change-password-form');
    if (changePasswordForm) {
        changePasswordForm.addEventListener('submit', async (e) => {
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
});
