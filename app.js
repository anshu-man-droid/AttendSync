require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const pool = require('./db'); 

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: { origin: "*" }
});

app.use(express.json());
app.use(cors());
app.use(express.static(__dirname));

// ─── 1. LOGIN ROUTE ──────────────────────────────────────────────────
app.post('/login', async (req, res) => {
    const { userId, password } = req.body;
    try {
        const [rows] = await pool.query(
            'SELECT user_id, name, role FROM Users WHERE user_id = ? AND password = ?', 
            [userId, password]
        );
        if (rows.length > 0) {
            res.json({ success: true, ...rows[0] });
        } else {
            res.status(401).json({ success: false, message: 'Invalid Credentials' });
        }
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error' });
    }
});

// ─── 2. FETCH STUDENTS (Faculty Dashboard) ───────────────────────────
app.get('/get-students', async (req, res) => {
    const { yearSem, branch } = req.query;
    try {
        const [rows] = await pool.query(
            `SELECT s.roll_no, u.name 
             FROM Students s 
             JOIN Users u ON s.user_id = u.user_id 
             WHERE s.year_sem = ? AND s.branch_section = ?`,
            [yearSem, branch]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: "Failed to fetch student list" });
    }
});

// ─── 3. STUDENT ATTENDANCE HISTORY (Required for Summary Table) ──────
app.get('/student-attendance', async (req, res) => {
    const { studentId } = req.query;
    try {
        // Fetches EVERY present record for this student to calculate percentages
        const [rows] = await pool.query(
            "SELECT subject, date, period FROM Attendance WHERE roll_no = ?", 
            [studentId]
        );
        res.json(rows);
    } catch (err) {
        console.error("History Fetch Error:", err);
        res.status(500).json({ error: "Database error" });
    }
});

// ─── 4. STUDENT DAILY CHECK (For Calendar View) ──────────────────────
app.get('/student-daily', async (req, res) => {
    const { studentId, date } = req.query;
    try {
        const query = `
            SELECT subject, period 
            FROM Attendance 
            WHERE roll_no = ? AND DATE(date) = ? 
            ORDER BY period ASC
        `;
        const [rows] = await pool.query(query, [studentId, date]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: "Database error" });
    }
});

// ─── 5. BULK SUBMIT (Faculty Dashboard) ──────────────────────────────
app.post('/bulk-submit', async (req, res) => {
    const { period, subjectName, date, students } = req.body;
    let totalSlots = 1;
    if (/lab|node|rtrp/i.test(subjectName)) totalSlots = 3; 
    else if (/vap/i.test(subjectName)) totalSlots = 2; 

    try {
        let values = [];
        const startPeriod = parseInt(period);
        students.forEach(rollNo => {
            for (let i = 0; i < totalSlots; i++) {
                const currentPeriod = startPeriod + i;
                values.push([rollNo, subjectName, date, currentPeriod.toString(), 'P']);
            }
        });
        const sql = `REPLACE INTO Attendance (roll_no, subject, date, period, status) VALUES ?`;
        await pool.query(sql, [values]);
        res.json({ success: true, periodsMarked: totalSlots });
    } catch (err) {
        res.status(500).json({ success: false });
    }
});

// ─── 6. SECTION ATTENDANCE (Check who is already marked) ─────────────
app.get('/section-attendance', async (req, res) => {
    const { date, period } = req.query;
    try {
        const [rows] = await pool.query(
            "SELECT roll_no FROM Attendance WHERE date = ? AND period = ?", 
            [date, period]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: "SQL Error" });
    }
});

// ─── 7. SCAN PAGE & SOCKETS ──────────────────────────────────────────
app.get('/scan', (req, res) => res.sendFile(path.join(__dirname, 'scan.html')));

io.on('connection', (socket) => {
    socket.on('markAttendance', (data) => {
        io.emit('attendanceMarked', data);
    });
});

app.post('/mark-attendance', (req, res) => {
    const { studentId } = req.body;
    
    // 1. Fetch user name from DB to send to faculty (Optional but better for UI)
    pool.query('SELECT name FROM Users WHERE user_id = ?', [studentId])
        .then(([rows]) => {
            const name = rows.length > 0 ? rows[0].name : "Unknown Student";

            // 2. TRIGGER SOCKET: This sends the name to faculty dashboard instantly
            io.emit('attendanceMarked', { 
                rollNo: studentId, 
                name: name 
            });

            console.log(`[LIVE] Scan received from: ${name} (${studentId})`);
            res.json({ success: true });
        })
        .catch(err => {
            console.error("Scan Error:", err);
            res.status(500).json({ success: false });
        });
});

// ─── 8. START SERVER ─────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
    console.log('──────────────────────────────────────────────');
    console.log(` AttendSync API: http://192.168.1.6:${PORT}`);
    console.log(' LocalHost: http://localhost:3000');
    console.log(` Status: ACTIVE & LISTENING`);
    console.log('──────────────────────────────────────────────');
});