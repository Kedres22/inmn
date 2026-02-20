document.addEventListener('DOMContentLoaded', () => {
    // ---- Authentication Check ----
    const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }

    // Initialize UI based on User Role
    document.getElementById('userName').textContent = currentUser.name || currentUser.username;
    document.getElementById('userRole').textContent = currentUser.role === 'admin' ? 'Admin' : 'Staff';
    document.getElementById('userAvatar').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name || currentUser.username)}&background=random`;

    if (currentUser.role !== 'admin') {
        document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'none');
        document.querySelectorAll('.admin-action-col').forEach(el => el.style.display = 'none');
    } else {
        const addWorkerBtn = document.getElementById('addWorkerBtn');
        if (addWorkerBtn) addWorkerBtn.style.display = 'inline-flex';
    }

    // ---- Data Management (localStorage) ----
    const defaultWorkers = [
        { id: 1, idNumber: 'EMP001', name: 'John Doe', email: 'john@institute.edu', phone: '123-456-7890', role: 'staff', department: 'IT', position: 'Developer', salary: 5000, address: '123 Tech St', dateEmployment: '2023-01-15' },
        { id: 2, idNumber: 'EMP002', name: 'Jane Smith', email: 'jane@institute.edu', phone: '098-765-4321', role: 'staff', department: 'HR', position: 'Manager', salary: 4500, address: '456 People Ave', dateEmployment: '2022-11-01' },
        { id: 3, idNumber: 'EMP003', name: 'Admin Master', email: 'admin@institute.edu', phone: '555-555-5555', role: 'admin', department: 'Management', position: 'Director', salary: 8000, address: '789 Boss Blvd', dateEmployment: '2020-05-10' }
    ];

    let workers = JSON.parse(localStorage.getItem('workersData')) || defaultWorkers;
    if (!localStorage.getItem('workersData')) localStorage.setItem('workersData', JSON.stringify(workers));

    let attendanceRecords = JSON.parse(localStorage.getItem('attendanceData')) || [];
    let salaryRecords = JSON.parse(localStorage.getItem('salaryData')) || [];
    let notifications = JSON.parse(localStorage.getItem('notificationData')) || [
        { id: 1, message: 'System updated successfully', date: new Date().toISOString(), read: false }
    ];

    // ---- Sidebar Navigation ----
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.section-content');
    const pageTitle = document.getElementById('pageTitle');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            const targetId = item.getAttribute('data-target');
            sections.forEach(sec => sec.classList.remove('active'));
            document.getElementById(targetId).classList.add('active');

            pageTitle.textContent = item.querySelector('span').textContent;

            if (window.innerWidth <= 992) {
                document.getElementById('sidebar').classList.remove('show');
            }

            // Re-render specific sections
            if (targetId === 'dashboard-section') updateDashboard();
            if (targetId === 'workers-section') renderWorkersTable();
            if (targetId === 'attendance-section') renderAttendanceTable();
            if (targetId === 'salary-section') renderSalaryTable();
        });
    });

    // Mobile Sidebar
    document.getElementById('toggleSidebar').addEventListener('click', () => document.getElementById('sidebar').classList.add('show'));
    document.getElementById('closeSidebar').addEventListener('click', () => document.getElementById('sidebar').classList.remove('show'));

    // ---- Utility: Notifications ----
    function updateNotifications() {
        const unreadCount = notifications.filter(n => !n.read).length;
        document.getElementById('notificationCount').textContent = unreadCount;

        const list = document.getElementById('notificationList');
        list.innerHTML = notifications.length === 0 ? '<div class="notification-item">No new notifications</div>' : '';

        [...notifications].reverse().slice(0, 10).forEach(n => {
            const dateStr = new Date(n.date).toLocaleDateString();
            list.innerHTML += `
                <div class="notification-item ${n.read ? '' : 'unread'}" onclick="markNotificationRead(${n.id})">
                    ${n.message} <br><small class="text-muted">${dateStr}</small>
                </div>
            `;
        });
    }

    function addNotification(msg) {
        notifications.push({ id: Date.now(), message: msg, date: new Date().toISOString(), read: false });
        localStorage.setItem('notificationData', JSON.stringify(notifications));
        updateNotifications();
    }

    window.markNotificationRead = function (id) {
        const noti = notifications.find(n => n.id === id);
        if (noti) noti.read = true;
        localStorage.setItem('notificationData', JSON.stringify(notifications));
        updateNotifications();
    };

    document.getElementById('notificationBtn').addEventListener('click', (e) => {
        document.getElementById('notificationDropdown').classList.toggle('active');
    });

    // ---- Utility: Activity Log ----
    function logActivity(action) {
        const logs = JSON.parse(sessionStorage.getItem('activityLogs')) || [];
        logs.unshift({ action, time: new Date().toLocaleTimeString() });
        sessionStorage.setItem('activityLogs', JSON.stringify(logs.slice(0, 15)));
        renderActivityLog();
    }

    function renderActivityLog() {
        const list = document.getElementById('activityLog');
        if (!list) return;
        const logs = JSON.parse(sessionStorage.getItem('activityLogs')) || [];
        list.innerHTML = logs.map(l => `<li><i class="fas fa-check-circle"></i> <div><strong>${l.action}</strong><br><small class="text-muted">${l.time}</small></div></li>`).join('');
    }

    // ---- Dashboard Content ----
    let deptChartInstance = null;
    let attChartInstance = null;

    function updateDashboard() {
        // Stats
        document.getElementById('totalWorkersStat').textContent = workers.length;

        const today = new Date().toISOString().split('T')[0];
        const todaysAttendance = attendanceRecords.filter(a => a.date === today);
        let presentCount = todaysAttendance.filter(a => a.status === 'Present' || a.status === 'Late').length;
        let absentCount = todaysAttendance.filter(a => a.status === 'Absent').length;

        // If attendance not taken yet, mock or default 0
        if (todaysAttendance.length === 0) { presentCount = workers.length; absentCount = 0; }

        document.getElementById('presentTodayStat').textContent = presentCount;
        document.getElementById('absentTodayStat').textContent = absentCount;

        const totalSalary = workers.reduce((sum, w) => sum + Number(w.salary), 0);
        document.getElementById('totalSalaryStat').textContent = '$' + totalSalary.toLocaleString();

        // Recent Workers Table
        const recentWorkersTableBody = document.getElementById('recentWorkersTableBody');
        if (recentWorkersTableBody) {
            recentWorkersTableBody.innerHTML = '';
            [...workers].slice(-5).reverse().forEach(w => {
                recentWorkersTableBody.innerHTML += `
                    <tr>
                        <td>
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(w.name)}&background=random" style="width: 25px; height: 25px; border-radius: 50%;">
                                ${w.name}
                            </div>
                        </td>
                        <td><span class="role-badge">${w.role}</span></td>
                        <td>${w.department}</td>
                    </tr>
                `;
            });
        }

        renderActivityLog();

        // Render Charts
        setTimeout(initCharts, 100);
    }

    function initCharts() {
        // Department Pie Chart
        const deptCtx = document.getElementById('departmentChart');
        if (deptCtx) {
            const departments = {};
            workers.forEach(w => { departments[w.department] = (departments[w.department] || 0) + 1; });

            if (deptChartInstance) deptChartInstance.destroy();
            deptChartInstance = new Chart(deptCtx, {
                type: 'doughnut',
                data: {
                    labels: Object.keys(departments),
                    datasets: [{
                        data: Object.values(departments),
                        backgroundColor: ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'],
                        borderWidth: 0
                    }]
                },
                options: { responsive: true, maintainAspectRatio: false }
            });
        }

        // Attendance Bar Chart (Mock data for week)
        const attCtx = document.getElementById('attendanceChart');
        if (attCtx) {
            if (attChartInstance) attChartInstance.destroy();
            attChartInstance = new Chart(attCtx, {
                type: 'bar',
                data: {
                    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
                    datasets: [
                        { label: 'Present', data: [95, 90, 92, 85, 98], backgroundColor: '#10B981' },
                        { label: 'Absent', data: [5, 10, 8, 15, 2], backgroundColor: '#EF4444' }
                    ]
                },
                options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
            });
        }
    }

    // ---- Worker Management ----
    let currentWorkerPage = 1;
    const workersPerPage = 10;

    function renderWorkersTable(filterText = '') {
        const tbody = document.getElementById('workersTableBody');
        if (!tbody) return;

        let filtered = workers.filter(w =>
            w.name.toLowerCase().includes(filterText.toLowerCase()) ||
            w.department.toLowerCase().includes(filterText.toLowerCase()) ||
            (w.idNumber && w.idNumber.toLowerCase().includes(filterText.toLowerCase()))
        );

        // Pagination Logic
        const totalPages = Math.ceil(filtered.length / workersPerPage);
        if (currentWorkerPage > totalPages && totalPages > 0) currentWorkerPage = totalPages;
        const start = (currentWorkerPage - 1) * workersPerPage;
        const paginatedWorkers = filtered.slice(start, start + workersPerPage);

        tbody.innerHTML = '';
        paginatedWorkers.forEach(w => {
            let actions = `
                <button class="action-btn" onclick="viewWorkerProfile(${w.id})" title="View Profile"><i class="fas fa-eye"></i></button>
            `;
            if (currentUser.role === 'admin') {
                actions += `
                    <button class="action-btn btn-edit" onclick="editWorker(${w.id})" title="Edit"><i class="fas fa-edit"></i></button>
                    <button class="action-btn btn-delete" onclick="deleteWorker(${w.id})" title="Delete"><i class="fas fa-trash"></i></button>
                `;
            }

            tbody.innerHTML += `
                <tr>
                    <td><strong>${w.idNumber || 'N/A'}</strong></td>
                    <td>
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(w.name)}&background=random" style="width: 30px; height: 30px; border-radius: 50%;">
                            <div>
                                ${w.name}<br>
                                <small class="text-muted">${w.email}</small>
                            </div>
                        </div>
                    </td>
                    <td>${w.department}</td>
                    <td>${w.position || 'N/A'}</td>
                    <td>$${Number(w.salary).toLocaleString()}</td>
                    <td class="${currentUser.role !== 'admin' ? 'admin-action-col' : ''}">${actions}</td>
                </tr>
            `;
        });

        renderPagination('workersPagination', totalPages, currentWorkerPage, (page) => {
            currentWorkerPage = page;
            renderWorkersTable(filterText);
        });
    }

    function renderPagination(elementId, totalPages, currentPage, callback) {
        const container = document.getElementById(elementId);
        if (!container) return;
        container.innerHTML = '';
        if (totalPages <= 1) return;

        for (let i = 1; i <= totalPages; i++) {
            const btn = document.createElement('button');
            btn.className = `page-btn ${i === currentPage ? 'active' : ''}`;
            btn.textContent = i;
            btn.onclick = () => callback(i);
            container.appendChild(btn);
        }
    }

    const searchWorker = document.getElementById('searchWorker');
    if (searchWorker) {
        searchWorker.addEventListener('input', (e) => {
            currentWorkerPage = 1;
            renderWorkersTable(e.target.value);
        });
    }

    // Modal Handling for Workers
    const workerForm = document.getElementById('workerForm');
    const workerModal = document.getElementById('workerModal');

    const globalAddWorkerBtn = document.getElementById('addWorkerBtn');
    if (globalAddWorkerBtn) {
        globalAddWorkerBtn.addEventListener('click', () => {
            if (workerForm) workerForm.reset();
            document.getElementById('workerId').value = '';
            document.getElementById('workerModalTitle').textContent = 'Add New Worker';
            document.getElementById('workerMessage').style.display = 'none';
            if (workerModal) workerModal.style.display = 'block';
        });
    }

    const closeWorkerModal = document.getElementById('closeWorkerModal');
    if (closeWorkerModal && workerModal) {
        closeWorkerModal.addEventListener('click', () => {
            workerModal.style.display = 'none';
        });
    }

    window.editWorker = function (id) {
        const worker = workers.find(w => w.id === id);
        if (worker && workerModal) {
            document.getElementById('workerId').value = worker.id;
            document.getElementById('wIdNumber').value = worker.idNumber || '';
            document.getElementById('wName').value = worker.name;
            document.getElementById('wEmail').value = worker.email;
            document.getElementById('wPhone').value = worker.phone || '';
            document.getElementById('wRole').value = worker.role;
            document.getElementById('wDepartment').value = worker.department;
            document.getElementById('wPosition').value = worker.position || '';
            document.getElementById('wSalary').value = worker.salary;
            document.getElementById('wAddress').value = worker.address || '';
            document.getElementById('wDateEmployment').value = worker.dateEmployment || '';

            document.getElementById('workerModalTitle').textContent = 'Edit Worker';
            document.getElementById('workerMessage').style.display = 'none';
            workerModal.style.display = 'block';
        }
    };

    window.deleteWorker = function (id) {
        if (confirm('Are you sure you want to delete this worker?')) {
            const worker = workers.find(w => w.id === id);
            workers = workers.filter(w => w.id !== id);
            localStorage.setItem('workersData', JSON.stringify(workers));
            logActivity(`Deleted worker: ${worker.name}`);
            addNotification(`Worker ${worker.name} removed from system.`);
            renderWorkersTable();
            updateDashboard();
        }
    };

    window.viewWorkerProfile = function (id) {
        const worker = workers.find(w => w.id === id);
        if (worker) {
            document.getElementById('vpAvatar').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(worker.name)}&size=150&background=random`;
            document.getElementById('vpName').textContent = worker.name;
            document.getElementById('vpPosition').textContent = `${worker.position || 'Staff'} - ${worker.department}`;
            document.getElementById('vpIdNumber').textContent = `ID: ${worker.idNumber || 'N/A'}`;
            document.getElementById('vpEmail').textContent = worker.email;
            document.getElementById('vpPhone').textContent = worker.phone || 'N/A';
            document.getElementById('vpAddress').textContent = worker.address || 'N/A';
            document.getElementById('vpDate').textContent = worker.dateEmployment || 'N/A';
            document.getElementById('vpSalary').textContent = currentUser.role === 'admin' ? `$${Number(worker.salary).toLocaleString()}` : 'Hidden';

            document.getElementById('profileModal').style.display = 'block';
        }
    };

    if (workerForm) {
        workerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const id = document.getElementById('workerId').value;
            const wData = {
                idNumber: document.getElementById('wIdNumber').value,
                name: document.getElementById('wName').value,
                email: document.getElementById('wEmail').value,
                phone: document.getElementById('wPhone').value,
                role: document.getElementById('wRole').value,
                department: document.getElementById('wDepartment').value,
                position: document.getElementById('wPosition').value,
                salary: document.getElementById('wSalary').value,
                address: document.getElementById('wAddress').value,
                dateEmployment: document.getElementById('wDateEmployment').value
            };

            if (id) {
                const index = workers.findIndex(w => w.id == id);
                if (index !== -1) workers[index] = { ...workers[index], ...wData };
                logActivity(`Updated worker profile: ${wData.name}`);
            } else {
                const newId = workers.length > 0 ? Math.max(...workers.map(w => w.id)) + 1 : 1;
                workers.push({ id: newId, ...wData });
                logActivity(`Added new worker: ${wData.name}`);
                addNotification(`New worker boarded: ${wData.name}`);
            }

            localStorage.setItem('workersData', JSON.stringify(workers));
            renderWorkersTable();
            updateDashboard();

            const msg = document.getElementById('workerMessage');
            msg.textContent = 'Worker saved successfully!';
            msg.className = 'message success';
            setTimeout(() => workerModal.style.display = 'none', 1000);
        });
    }

    // ---- Attendance Management ----
    const attDateInput = document.getElementById('attendanceDate');
    if (attDateInput) {
        attDateInput.valueAsDate = new Date();
        attDateInput.addEventListener('change', renderAttendanceTable);
    }

    function renderAttendanceTable() {
        const tbody = document.getElementById('attendanceTableBody');
        const date = document.getElementById('attendanceDate')?.value;
        if (!tbody || !date) return;

        const filterText = document.getElementById('searchAttendance')?.value.toLowerCase() || '';

        tbody.innerHTML = '';
        workers.filter(w => w.name.toLowerCase().includes(filterText)).forEach(w => {
            // Find record for this date
            const record = attendanceRecords.find(a => a.workerId === w.id && a.date === date) || { status: '', timeIn: '', timeOut: '' };

            tbody.innerHTML += `
                <tr data-worker-id="${w.id}">
                    <td>${w.idNumber || w.id}</td>
                    <td>${w.name}</td>
                    <td>
                        <select class="form-control att-status" style="width: auto;" onchange="updateRowColor(this)">
                            <option value="">Select...</option>
                            <option value="Present" ${record.status === 'Present' ? 'selected' : ''}>Present</option>
                            <option value="Late" ${record.status === 'Late' ? 'selected' : ''}>Late</option>
                            <option value="Absent" ${record.status === 'Absent' ? 'selected' : ''}>Absent</option>
                        </select>
                    </td>
                    <td><input type="time" class="form-control att-in" value="${record.timeIn}"></td>
                    <td><input type="time" class="form-control att-out" value="${record.timeOut}"></td>
                </tr>
            `;
        });

        // Colorize selects
        document.querySelectorAll('.att-status').forEach(sel => window.updateRowColor(sel));
    }

    window.updateRowColor = function (selectEl) {
        const val = selectEl.value;
        selectEl.style.backgroundColor = val === 'Present' ? 'rgba(16,185,129,0.1)' : val === 'Absent' ? 'rgba(239,68,68,0.1)' : val === 'Late' ? 'rgba(245,158,11,0.1)' : 'var(--input-bg)';
    }

    document.getElementById('searchAttendance')?.addEventListener('input', renderAttendanceTable);

    document.getElementById('markAllPresentBtn')?.addEventListener('click', () => {
        document.querySelectorAll('.att-status').forEach(sel => {
            sel.value = 'Present';
            window.updateRowColor(sel);
        });
        document.querySelectorAll('.att-in').forEach(inp => { if (!inp.value) inp.value = '09:00'; });
        document.querySelectorAll('.att-out').forEach(inp => { if (!inp.value) inp.value = '17:00'; });
    });

    document.getElementById('saveAttendanceBtn')?.addEventListener('click', () => {
        if (currentUser.role !== 'admin') return;
        const date = document.getElementById('attendanceDate').value;
        const rows = document.getElementById('attendanceTableBody').querySelectorAll('tr');

        // Remove old records for this date
        attendanceRecords = attendanceRecords.filter(a => a.date !== date);
        let absentees = [];

        rows.forEach(row => {
            const wId = parseInt(row.getAttribute('data-worker-id'));
            const status = row.querySelector('.att-status').value;
            const timeIn = row.querySelector('.att-in').value;
            const timeOut = row.querySelector('.att-out').value;

            if (status) {
                attendanceRecords.push({ workerId: wId, date, status, timeIn, timeOut });
                if (status === 'Absent') {
                    const worker = workers.find(w => w.id === wId);
                    if (worker) absentees.push(worker.name);
                }
            }
        });

        localStorage.setItem('attendanceData', JSON.stringify(attendanceRecords));
        logActivity(`Saved attendance for ${date}`);
        alert('Attendance saved successfully!');

        if (absentees.length > 0) {
            addNotification(`Alert: ${absentees.length} worker(s) absent on ${date}`);
        }
    });


    // ---- Salary Management ----
    const salMonthInput = document.getElementById('salaryMonth');
    if (salMonthInput) {
        const now = new Date();
        salMonthInput.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }

    function renderSalaryTable() {
        // Just empty the table, waiting for generate button click
        const tbody = document.getElementById('salaryTableBody');
        if (tbody) tbody.innerHTML = `<tr><td colspan="6" style="text-align: center;">Click "Generate Salaries" to view data for selected month</td></tr>`;
    }

    document.getElementById('generateSalaryBtn')?.addEventListener('click', () => {
        const month = document.getElementById('salaryMonth').value;
        const tbody = document.getElementById('salaryTableBody');
        if (!month || !tbody) return;

        tbody.innerHTML = '';
        workers.forEach(w => {
            // Check if salary record exists
            let record = salaryRecords.find(s => s.workerId === w.id && s.month === month);
            if (!record) {
                record = { workerId: w.id, month, baseBonus: 0, deductions: 0, netSalary: w.salary };
            }

            tbody.innerHTML += `
                <tr>
                    <td>
                        <strong>${w.name}</strong><br>
                        <small class="text-muted">${w.position || 'Staff'}</small>
                    </td>
                    <td>$${Number(w.salary).toLocaleString()}</td>
                    <td style="color: var(--success-color);">+$${record.baseBonus}</td>
                    <td style="color: var(--error-color);">-$${record.deductions}</td>
                    <td style="font-weight: bold;">$${Number(record.netSalary).toLocaleString()}</td>
                    <td>
                        <button class="action-btn btn-edit" onclick="openSalaryManager(${w.id}, '${month}')" title="Manage"><i class="fas fa-file-invoice-dollar"></i> Manage</button>
                    </td>
                </tr>
            `;
        });
        logActivity(`Generated salary view for ${month}`);
    });

    window.openSalaryManager = function (workerId, month) {
        const worker = workers.find(w => w.id === workerId);
        if (!worker) return;

        let record = salaryRecords.find(s => s.workerId === workerId && s.month === month);
        if (!record) {
            record = { workerId, month, baseBonus: 0, deductions: 0, netSalary: worker.salary };
        }

        document.getElementById('msWorkerId').value = workerId;
        document.getElementById('msMonth').value = month;
        document.getElementById('msWorkerName').textContent = `${worker.name} (${month})`;
        document.getElementById('msBaseSalary').value = worker.salary;
        document.getElementById('msBonus').value = record.baseBonus;
        document.getElementById('msDeductions').value = record.deductions;

        calcNetSalary();

        document.getElementById('manageSalaryModal').style.display = 'block';
    };

    function calcNetSalary() {
        const base = Number(document.getElementById('msBaseSalary').value) || 0;
        const bonus = Number(document.getElementById('msBonus').value) || 0;
        const deduct = Number(document.getElementById('msDeductions').value) || 0;
        document.getElementById('msNetSalary').value = base + bonus - deduct;
    }

    document.getElementById('msBonus')?.addEventListener('input', calcNetSalary);
    document.getElementById('msDeductions')?.addEventListener('input', calcNetSalary);

    document.getElementById('manageSalaryForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const wId = parseInt(document.getElementById('msWorkerId').value);
        const month = document.getElementById('msMonth').value;
        const bonus = Number(document.getElementById('msBonus').value);
        const deduct = Number(document.getElementById('msDeductions').value);
        const net = Number(document.getElementById('msNetSalary').value);

        salaryRecords = salaryRecords.filter(s => !(s.workerId === wId && s.month === month));
        salaryRecords.push({ workerId: wId, month, baseBonus: bonus, deductions: deduct, netSalary: net });
        localStorage.setItem('salaryData', JSON.stringify(salaryRecords));

        document.getElementById('manageSalaryModal').style.display = 'none';
        document.getElementById('generateSalaryBtn').click(); // Refresh table
        logActivity(`Updated salary for Worker ID: ${wId}`);
    });

    document.getElementById('generatePayslipBtn')?.addEventListener('click', () => {
        const wId = parseInt(document.getElementById('msWorkerId').value);
        const month = document.getElementById('msMonth').value;
        const worker = workers.find(w => w.id === wId);

        if (!worker) return;
        if (typeof window.jspdf === 'undefined') {
            alert('PDF library not loaded');
            return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        doc.setFontSize(22);
        doc.text('PAYSLIP', 105, 20, { align: 'center' });
        doc.setFontSize(14);
        doc.text(`Institute Workers Management System`, 105, 30, { align: 'center' });

        doc.setFontSize(12);
        doc.text(`Worker Name: ${worker.name}`, 20, 50);
        doc.text(`ID Number: ${worker.idNumber || 'N/A'}`, 20, 60);
        doc.text(`Department: ${worker.department}`, 20, 70);
        doc.text(`Month: ${month}`, 140, 50);

        const base = document.getElementById('msBaseSalary').value;
        const bonus = document.getElementById('msBonus').value;
        const deduct = document.getElementById('msDeductions').value;
        const net = document.getElementById('msNetSalary').value;

        doc.autoTable({
            startY: 90,
            head: [['Description', 'Amount (USD)']],
            body: [
                ['Base Salary', `$${base}`],
                ['Bonus', `+$${bonus}`],
                ['Deductions', `-$${deduct}`],
                ['NET SALARY', `$${net}`],
            ],
            theme: 'grid',
            headStyles: { fillColor: [79, 70, 229] }
        });

        doc.text('Authorized Signature: _________________', 20, 150);
        doc.save(`Payslip_${worker.name.replace(/\s+/g, '_')}_${month}.pdf`);
        logActivity(`Generated Payslip PDF for ${worker.name}`);
    });

    // ---- Reports Exports ----
    window.exportAttendanceReport = function (type) {
        const month = document.getElementById('reportAttendanceMonth').value;
        if (!month) return alert('Please select a month first!');

        const data = attendanceRecords.filter(a => a.date.startsWith(month)).map(a => {
            const w = workers.find(wk => wk.id === a.workerId);
            return { Date: a.date, Worker: w ? w.name : 'Unknown', Status: a.status, TimeIn: a.timeIn, TimeOut: a.timeOut };
        });

        if (data.length === 0) return alert('No attendance records found for this month.');

        if (type === 'excel') {
            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Attendance");
            XLSX.writeFile(wb, `Attendance_Report_${month}.xlsx`);
        } else {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            doc.text(`Attendance Report - ${month}`, 14, 20);
            doc.autoTable({ startY: 30, head: [['Date', 'Worker', 'Status', 'In', 'Out']], body: data.map(d => Object.values(d)) });
            doc.save(`Attendance_Report_${month}.pdf`);
        }
        logActivity(`Exported Attendance Report (${type})`);
    };

    window.exportSalaryReport = function (type) {
        const month = document.getElementById('reportSalaryMonth').value;
        if (!month) return alert('Please select a month first!');

        const data = salaryRecords.filter(s => s.month === month).map(s => {
            const w = workers.find(wk => wk.id === s.workerId);
            return { Worker: w ? w.name : 'Unknown', Base: s.netSalary + s.deductions - s.baseBonus, Bonus: s.baseBonus, Deductions: s.deductions, NetSalary: s.netSalary };
        });

        if (data.length === 0) return alert('No finalized salary records found for this month.');

        if (type === 'excel') {
            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Salaries");
            XLSX.writeFile(wb, `Salary_Report_${month}.xlsx`);
        } else {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            doc.text(`Salary Report - ${month}`, 14, 20);
            doc.autoTable({ startY: 30, head: [['Worker', 'Base', 'Bonus', 'Deductions', 'Net']], body: data.map(d => Object.values(d)) });
            doc.save(`Salary_Report_${month}.pdf`);
        }
        logActivity(`Exported Salary Report (${type})`);
    };

    window.exportWorkerReport = function (type) {
        const data = workers.map(w => ({ ID: w.idNumber, Name: w.name, Dept: w.department, Role: w.role, Email: w.email }));

        if (type === 'excel') {
            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Workers");
            XLSX.writeFile(wb, `Worker_Directory.xlsx`);
        } else {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            doc.text(`Worker Directory`, 14, 20);
            doc.autoTable({ startY: 30, head: [['ID Num', 'Name', 'Department', 'Role', 'Email']], body: data.map(d => Object.values(d)) });
            doc.save(`Worker_Directory.pdf`);
        }
        logActivity(`Exported Worker Directory (${type})`);
    };

    // Initialize first views
    updateNotifications();
    updateDashboard();
    renderWorkersTable();

    // Developer Signature
    console.log("IWMS Advanced Features Intialized - Developer: Kedre Seman");
});
