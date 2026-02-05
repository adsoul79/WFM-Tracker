import fetch from 'node-fetch';

async function checkCloudData() {
    const url = 'http://localhost:5173/api/storage';
    try {
        const res = await fetch(url);
        if (res.ok) {
            const data = await res.json();
            console.log('Cloud Data Found:');
            console.log('Employees:', data.employees?.length || 0);
            console.log('Leave Records:', data.leaveRecords?.length || 0);
            if (data.employees) {
                console.log('First 3 employees:', data.employees.slice(0, 3).map(e => e.name));
            }
        } else {
            console.log('Failed to fetch cloud data. Status:', res.status);
        }
    } catch (e) {
        console.log('Error fetching cloud data:', e.message);
    }
}

checkCloudData();
