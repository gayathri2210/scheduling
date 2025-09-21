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
    document.querySelectorAll('.tab-button').forEach(button => {
        button.addEventListener('click', () => {
            const tab = button.dataset.tab;
            document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
            button.classList.add('active');
            document.getElementById(tab)?.classList.add('active');
            if (tab === 'calendar') renderCalendar();
        });
    });

    // --- API Communication ---
    const api = {
        get: (endpoint) => fetch(`${API_URL}${endpoint}`).then(res => res.json()),
        post: (endpoint, body) => fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        }).then(res => res.json()),
    };

    // --- Student Booking Form Logic ---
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
            renderCalendar();
        } else {
            showNotification(result.message, 'error');
        }
    });

    viewDateEl.addEventListener('change', renderCalendar);

    // --- Calendar Rendering Logic ---
    async function renderCalendar() {
        const calendarGrid = document.getElementById('calendar-grid');
        if (!calendarGrid) return;
        
        const viewDate = document.getElementById('view-date').value;
        const { success, appointments } = await api.get(`/appointments?date=${viewDate}&context=week`);

        while (calendarGrid.children.length > 1) {
            calendarGrid.removeChild(calendarGrid.lastChild);
        }

        if (!success) return;

        const schedule = {};
        appointments.forEach(apt => {
            if (!schedule[apt.time]) schedule[apt.time] = {};
            schedule[apt.time][apt.date] = schedule[apt.time][apt.date] || [];
            schedule[apt.time][apt.date].push(apt);
        });

        const firstDateOfWeek = new Date(appointments[0]?.date || viewDate);
        const dayOffset = (firstDateOfWeek.getDay() + 6) % 7;
        const monday = new Date(firstDateOfWeek);
        monday.setDate(monday.getDate() - dayOffset);

        for (let hour = 9; hour <= 17; hour++) {
            const time = `${String(hour).padStart(2, '0')}:00`;
            const row = document.createElement('div');
            row.className = 'calendar-row';
            row.innerHTML = `<div>${time.slice(0, 5)}</div>`;
            
            for (let i = 0; i < 6; i++) {
                const cellDate = new Date(monday);
                cellDate.setDate(monday.getDate() + i);
                const dateString = cellDate.toISOString().split('T')[0];
                const cell = document.createElement('div');
                const dayAppointments = schedule[time]?.[dateString] || [];
                
                if (dayAppointments.length > 0) {
                    cell.innerHTML = dayAppointments.map(a => `<div class="booking">${a.name}</div>`).join('');
                    if (dayAppointments.length > 1) cell.classList.add('conflict');
                }
                row.appendChild(cell);
            }
            calendarGrid.appendChild(row);
        }
    }
    
    // Initial load
    renderCalendar();
});
