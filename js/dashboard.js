const STAFF_LIST = {
    "THP001": "Isaac Mensah",
    "THP002": "Abena Selorm",
    "THP003": "Kofi Arhin",
    "THP004": "Naa Lamiley"
};

const ADMIN_ID = "ADMIN01";

class AttendanceApp {
    constructor() {
        this.REQUIRED_HOURS = 8;
        this.data = JSON.parse(localStorage.getItem('thp_pro_data')) || [];
        this.currentUser = null;
        this.init();
    }

    init() {
        document.getElementById('login-btn').onclick = () => this.login();
        document.getElementById('logout-btn-staff').onclick = () => this.logout();
        document.getElementById('logout-btn-admin').onclick = () => this.logout();
        document.getElementById('clock-in').onclick = () => this.clockIn();
        document.getElementById('clock-out').onclick = () => this.clockOut();
        document.getElementById('confirm-exit').onclick = () => this.confirmExit();
        document.getElementById('export-excel').onclick = () => this.exportCSV();
        document.getElementById('print-report').onclick = () => window.print();

        document.getElementById('exit-reason').onchange = (e) => {
            document.getElementById('other-reason').style.display = e.target.value === 'Other' ? 'block' : 'none';
        };

        setInterval(() => {
            const el = document.getElementById('live-clock');
            if(el) el.innerText = new Date().toLocaleString();
        }, 1000);
    }

    login() {
        const id = document.getElementById('staff-id').value.trim().toUpperCase();
        const role = document.getElementById('role').value;

        if (role === 'admin' && id === ADMIN_ID) {
            this.currentUser = { id, name: "Administrator", role: 'admin' };
            this.showView('admin-view');
            this.renderAdmin();
        } else if (STAFF_LIST[id]) {
            this.currentUser = { id, name: STAFF_LIST[id], role: 'staff' };
            document.getElementById('display-name').innerText = this.currentUser.name;
            this.showView('staff-view');
            this.renderStaff();
        } else {
            alert("Identification Error. Please check Staff ID.");
        }
    }

    clockIn() {
        const unit = document.getElementById('department').value;
        if(!unit) return alert("Please select your unit first.");
        const now = new Date();

        const record = {
            date: now.toLocaleDateString('en-GB'),
            id: this.currentUser.id,
            name: this.currentUser.name,
            unit: unit,
            in: now.toISOString(),
            out: null,
            status: "Present"
        };

        this.data.push(record);
        this.save();
        document.getElementById('clock-in').disabled = true;
        document.getElementById('clock-out').disabled = false;
        document.getElementById('status-text').innerText = "On Shift";
        this.renderStaff();
    }

    clockOut() {
        const record = this.data.find(r => r.id === this.currentUser.id && !r.out);
        const hours = (new Date() - new Date(record.in)) / 3600000;
        
        if(hours < this.REQUIRED_HOURS) {
            document.getElementById('early-exit-panel').style.display = 'block';
        } else {
            this.finalize(record, hours, "Completed");
        }
    }

    confirmExit() {
        const reason = document.getElementById('exit-reason').value;
        if(!reason) return alert("Please select a reason.");
        
        const record = this.data.find(r => r.id === this.currentUser.id && !r.out);
        const hours = (new Date() - new Date(record.in)) / 3600000;
        
        const otherDetail = document.getElementById('other-reason').value;
        const finalReason = reason === "Other" ? otherDetail : reason;

        this.finalize(record, hours, `Early Exit (${finalReason})`);
        document.getElementById('early-exit-panel').style.display = 'none';
    }

    finalize(record, hours, status) {
        record.out = new Date().toISOString();
        record.hours = hours.toFixed(2);
        record.status = status;
        this.save();
        document.getElementById('hours-worked').innerText = record.hours;
        document.getElementById('status-text').innerText = "Shift Ended";
        document.getElementById('clock-out').disabled = true;
        this.renderStaff();
    }

    logout() {
        if(confirm("Sign out of the session?")) {
            this.currentUser = null;
            this.showView('login-view');
        }
    }

    showView(id) {
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        document.getElementById(id).classList.add('active');
    }

    save() { localStorage.setItem('thp_pro_data', JSON.stringify(this.data)); }

    renderStaff() {
        const body = document.getElementById('history-body');
        body.innerHTML = this.data.filter(r => r.id === this.currentUser.id)
            .reverse().map(r => this.rowTemplate(r)).join('');
    }

    renderAdmin() {
        const body = document.getElementById('admin-history-body');
        body.innerHTML = this.data.slice().reverse().map(r => this.rowTemplate(r, true)).join('');
    }

    rowTemplate(r, showID = false) {
        const isEarly = r.status.includes('Early');
        const statusClass = isEarly ? 'status-late' : 'status-present';
        
        return `
            <tr>
                <td>${r.date}</td>
                ${showID ? `<td>${r.id}</td>` : ''}
                <td><strong>${r.name}</strong></td>
                <td>${r.unit}</td>
                <td>${new Date(r.in).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</td>
                <td>${r.out ? new Date(r.out).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) : '--'}</td>
                <td><span class="badge ${statusClass}">${r.status}</span></td>
            </tr>
        `;
    }

    exportCSV() {
        let csv = "Date,Staff ID,Name,Unit,In,Out,Status\n";
        this.data.forEach(r => { csv += `${r.date},${r.id},${r.name},${r.unit},${r.in},${r.out || '--'},${r.status}\n`; });
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'THP_Attendance.csv'; a.click();
    }
}
const app = new AttendanceApp();