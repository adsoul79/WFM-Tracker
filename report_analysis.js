
import dayjs from 'dayjs';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter.js';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore.js';

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

// Data from AppContext.jsx and notify.js
const employees = [
    { id: '1', name: 'Zayed Al Jeaidi', role: 'Admin', entitlement: 33, used: 12, type: 'Full-Time', status: 'Active' },
    { id: '2', name: 'Sara Ahmed', role: 'Software Engineer', entitlement: 33, used: 8, type: 'Full-Time', status: 'Active' },
    { id: '3', name: 'John Doe', role: 'Project Manager', entitlement: 33, used: 15, type: 'Full-Time', status: 'Active' },
    { id: '4', name: 'Fatima Al Mansoori', role: 'HR Manager', entitlement: 33, used: 5, type: 'Full-Time', status: 'Active' },
    { id: '5', name: 'Michael Smith', role: 'IT Specialist', entitlement: 33, used: 20, type: 'Full-Time', status: 'Active' },
    { id: '6', name: 'Elena Rodriguez', role: 'Designer', entitlement: 33, used: 10, type: 'Full-Time', status: 'Active' },
    { id: '7', name: 'David Chen', role: 'QA Engineer', entitlement: 33, used: 30, type: 'Full-Time', status: 'Active' },
    { id: '8', name: 'Aisha Salem', role: 'Product Owner', entitlement: 33, used: 4, type: 'Full-Time', status: 'Active' },
    { id: '9', name: 'Robert Wilson', role: 'Software Engineer', entitlement: 33, used: 2, type: 'Full-Time', status: 'Active' },
    { id: '10', name: 'Mariam Khalifa', role: 'Designer', entitlement: 33, used: 18, type: 'Full-Time', status: 'Active' },
    { id: '11', name: 'Klaus Mueller', role: 'Software Engineer', entitlement: 33, used: 7, type: 'Full-Time', status: 'Active' },
    { id: '12', name: 'Lina Hassan', role: 'Project Manager', entitlement: 33, used: 9, type: 'Full-Time', status: 'Active' },
    { id: '13', name: 'Hamad Al Mansoori', role: 'Employee', entitlement: 33, used: 25, type: 'Full-Time', status: 'Active' },
    { id: '14', name: 'Amna Al Zubaidi', role: 'Employee', entitlement: 33, used: 31, type: 'Full-Time', status: 'Active' }
];

const leaveTypes = [
    { code: 'ANNUAL', name: 'Annual', entitlement: 30 },
    { code: 'SICK', name: 'Sick', entitlement: 15 },
    { code: 'HALF', name: 'Half Day', entitlement: 0 },
    { code: 'HOLIDAY', name: 'Public Holiday', entitlement: 0 },
    { code: 'WFH', name: 'WFH', entitlement: 0 }
];

// Seeded random for deterministic demo output
let seed = 123;
function random() {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
}

const generateMockLeaves = () => {
    const records = [];
    const today = dayjs();

    employees.forEach(emp => {
        // Higher used days = more records
        const numRecords = Math.ceil(emp.used / 5) + 1;
        for (let i = 0; i < numRecords; i++) {
            const isPast = random() > 0.3;
            const monthOffset = isPast ? -(random() * 6) : (random() * 2);
            const start = today.add(monthOffset, 'month').add(random() * 20, 'day');
            const duration = Math.floor(random() * 5) + 1;
            const end = start.add(duration - 1, 'day');

            records.push({
                employeeId: emp.id,
                type: random() > 0.8 ? 'SICK' : 'ANNUAL',
                startDate: start.format('YYYY-MM-DD'),
                endDate: end.format('YYYY-MM-DD')
            });
        }
    });
    return records;
};

const leaveRecords = generateMockLeaves();

// ANALYSIS LOGIC
const totalEmployees = employees.length;
const totalEntitlement = employees.reduce((s, e) => s + e.entitlement, 0);
const totalUsed = employees.reduce((s, e) => s + e.used, 0);
const avgUtilization = (totalUsed / totalEntitlement) * 100;

const today = dayjs();
const awayToday = leaveRecords.filter(l => {
    return today.isSameOrAfter(l.startDate) && today.isSameOrBefore(l.endDate);
});
const coverageScore = ((totalEmployees - awayToday.length) / totalEmployees) * 100;

// Risk Segmentation
const risks = employees.map(emp => {
    const utilization = (emp.used / emp.entitlement) * 100;
    let band = 'Low';
    if (utilization > 80) band = 'High';
    else if (utilization > 50) band = 'Medium';
    return { name: emp.name, utilization, band };
});

const riskCounts = risks.reduce((acc, r) => {
    acc[r.band] = (acc[r.band] || 0) + 1;
    return acc;
}, {});

// Forward Looking (Next 30 days)
const next30 = Array.from({ length: 30 }, (_, i) => today.add(i, 'day'));
const coverageTrend = next30.map(day => {
    const away = leaveRecords.filter(l => day.isSameOrAfter(l.startDate) && day.isSameOrBefore(l.endDate)).length;
    return (totalEmployees - away) / totalEmployees * 100;
});
const minCoverage = Math.min(...coverageTrend);
const avgFutureCoverage = coverageTrend.reduce((a, b) => a + b, 0) / 30;

console.log('--- KPI SUMMARY ---');
console.log('Total Employees:', totalEmployees);
console.log('Average Utilization:', avgUtilization.toFixed(2) + '%');
console.log('Current Coverage Score:', coverageScore.toFixed(2) + '%');
console.log('Risk Bands:', JSON.stringify(riskCounts));
console.log('Min Future Coverage (30d):', minCoverage.toFixed(2) + '%');
console.log('Avg Future Coverage (30d):', avgFutureCoverage.toFixed(2) + '%');

// Top Utilization Risks
const topRisks = risks.filter(r => r.band === 'High').sort((a, b) => b.utilization - a.utilization);
console.log('Top Risks:', JSON.stringify(topRisks));

// Monthly Trend (Past 6 months)
const months = [];
for (let i = 5; i >= 0; i--) {
    const m = today.subtract(i, 'month').format('MMM YYYY');
    const count = leaveRecords.filter(l => dayjs(l.startDate).format('MMM YYYY') === m).length;
    months.push({ month: m, count });
}
console.log('Monthly Trends:', JSON.stringify(months));

