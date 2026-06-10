async function loadMyAttendance() {
    const rollNo = localStorage.getItem('userId');
    document.getElementById('studentRoll').textContent = rollNo;
    document.getElementById('studentName').textContent = localStorage.getItem('userName');

    const response = await fetch(`http://localhost:3000/my-attendance?rollNo=${rollNo}`);
    const data = await response.json();

    const headerRow = document.getElementById('tableHeader');
    const tbody = document.getElementById('tableBody');

    // Dynamically add date columns based on database keys
    if (data.length > 0) {
        Object.keys(data[0]).forEach(key => {
            if (key !== 'subject') {
                headerRow.innerHTML += `<th>${key}</th>`;
            }
        });
    }

    // Populate rows with Subject and P/A status
    data.forEach(row => {
        let htmlRow = `<tr><td>${row.subject}</td>`;
        Object.keys(row).forEach(key => {
            if (key !== 'subject') {
                const statusClass = row[key] === 'P' ? 'present' : 'absent';
                htmlRow += `<td class="${statusClass}">${row[key]}</td>`;
            }
        });
        htmlRow += `</tr>`;
        tbody.innerHTML += htmlRow;
    });
}

window.onload = loadMyAttendance;