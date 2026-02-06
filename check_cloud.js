import fs from 'fs';

async function checkCloudData() {
    const url = 'http://localhost:5173/api/storage';
    try {
        console.log('Fetching data from:', url);
        const res = await fetch(url);
        if (res.ok) {
            const data = await res.json();
            console.log('Cloud Data Found:');
            console.log('Employees:', data.employees?.length || 0);
            console.log('Leave Records:', data.leaveRecords?.length || 0);

            // Save to file for the agent to read
            fs.writeFileSync('storage_debug.json', JSON.stringify(data, null, 2));
            console.log('Data saved to storage_debug.json');
        } else {
            console.log('Failed to fetch cloud data. Status:', res.status);
        }
    } catch (e) {
        console.log('Error fetching cloud data:', e.message);
    }
}

checkCloudData();
