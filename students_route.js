// Route to populate the faculty's table with student details
app.get('/get-students', async (req, res) => {
    const { yearSem, branch } = req.query;

    try {
        const [students] = await pool.query(
            'SELECT roll_no, name FROM Students JOIN Users ON Students.user_id = Users.user_id WHERE year_sem = ? AND branch_section = ? ORDER BY roll_no ASC',
            [yearSem, branch]
        );
        res.json(students);
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Database fetch failed' });
    }
});