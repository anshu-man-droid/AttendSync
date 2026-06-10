// Connect to Socket.io for real-time updates
const socket = io(); 

// 1. Load Class Function
async function fetchStudents() {
    const yearSem = document.getElementById('year').value;
    const branch = document.getElementById('section').value;
    const studentList = document.getElementById('studentList');

    try {
        const response = await fetch(`http://localhost:3000/get-students?yearSem=${yearSem}&branch=${branch}`);
        const students = await response.json();

        studentList.innerHTML = ''; // Clear old data
        
        students.forEach(s => {
            studentList.innerHTML += `
                <tr>
                    <td>${s.roll_no}</td>
                    <td>${s.name}</td>
                    <td>
                        <span id="status-${s.roll_no}" class="status-a">Absent</span>
                        <input type="checkbox" id="check-${s.roll_no}" style="display:none">
                    </td>
                </tr>`;
        });
    } catch (err) {
        console.error("Failed to load students:", err);
        alert("Check if your Node.js server is running!");
    }
}

// 2. Generate QR Function
function generateQR() {
    const p = document.getElementById('period').value;
    const container = document.getElementById('qrContainer');
    
    // Your Current Hotspot IP
    const IP = '192.168.1.6'; 
    const scanUrl = `http://${IP}:3000/scan?period=${p}`;

    // Switch to Google Charts API - it's more stable
    // Change https to http
const qrApiUrl = `http://chart.googleapis.com/chart?cht=qr&chs=200x200&chl=${encodeURIComponent(scanUrl)}`;

    container.innerHTML = `
        <div style="background:#fff; padding:20px; border-radius:12px; border:1px solid #e5e4dc; display:inline-block; margin-top:15px;">
            <p style="font-family:'Syne'; font-weight:800; color:#d97706; margin-bottom:10px;">SCAN FOR PERIOD ${p}</p>
            <img src="${qrApiUrl}" alt="QR" style="display:block; margin:0 auto;" />
        </div>
    `;
}

// 3. Socket.io Real-time Update
socket.on('attendanceMarked', (data) => {
    const statusSpan = document.getElementById(`status-${data.studentId}`);
    if (statusSpan) {
        statusSpan.textContent = 'Present';
        statusSpan.className = 'status-p'; // Changes from Red to Green
        console.log(`Real-time update: ${data.studentId} marked Present`);
    }
});