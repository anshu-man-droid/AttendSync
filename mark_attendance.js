// Route triggered by the Student's QR scan submission
app.post('/mark-attendance', async (req, res) => {
    const { studentId, period, subject } = req.body;
    const today = new Date().toISOString().split('T')[0];

    try {
        // 1. Update the centralized database
        await pool.query(
            'INSERT INTO Attendance (roll_no, subject, date, period, status) VALUES (?, ?, ?, ?, "P") ON DUPLICATE KEY UPDATE status = "P"',
            [studentId, subject, today, period]
        );

        // 2. Real-time trigger: Emit to Faculty Dashboard
        // 'io' is your Socket.io instance initialized in app.js
        io.emit('attendanceMarked', { studentId: studentId });

        res.json({ success: true, message: 'Attendance recorded and faculty notified' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to record attendance' });
    }
});