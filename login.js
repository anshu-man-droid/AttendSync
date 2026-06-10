document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const userId = document.getElementById('userId').value;
    const password = document.getElementById('password').value;
    const messageElement = document.getElementById('message');

    try {
        const response = await fetch('http://localhost:3000/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, password })
        });

        const data = await response.json();

        if (data.success) {
            // Store user info in local storage for session handling
            localStorage.setItem('userName', data.name);
            localStorage.setItem('userRole', data.role);
            localStorage.setItem('userId', userId);

            // Redirect based on role returned from MySQL
            if (data.role === 'faculty') {
                window.location.href = 'faculty.html';
            } else {
                window.location.href = 'student.html';
            }
        } else {
            messageElement.textContent = data.message; // "Invalid Credentials"
        }
    } catch (error) {
        messageElement.textContent = "Error connecting to server.";
        console.error('Login error:', error);
    }
});