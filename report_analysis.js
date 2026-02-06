
import dayjs from 'dayjs';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter.js';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore.js';

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

// Data from AppContext.jsx and notify.js (Updated with more specific roles)
const employees = [
    { id: '1', name: 'Zayed Al Jeaidi', role: 'Admin', entitlement: 33, used: 12, type: 'Full-Time' },
    { id: '2', name: 'Sara Ahmed', role: 'Software Engineer', entitlement: 33, used: 8, type: 'Full-Time' },
    { id: '3', name: 'John Doe', role: 'Project Manager', entitlement: 33, used: 15, type: 'Full-Time' },
    { id: '4', name: 'Fatima Al Mansoori', role: 'HR Manager', entitlement: 33, used: 5, type: 'Full-Time' },
    { id: '5', name: 'Michael Smith', role: 'IT Specialist', entitlement: 33, used: 20, type: 'Full-Time' },
    { id: '6', name: 'Elena Rodriguez', role: 'Designer', entitlement: 33, used: 10, type: 'Full-Time' },
    { id: '7', name: 'David Chen', role: 'QA Engineer', entitlement: 33, used: 30, type: 'Full-Time' },
    { id: '8', name: 'Aisha Salem', role: 'Product Owner', entitlement: 33, used: 4, type: 'Full-Time' },
    { id: '9', name: 'Robert Wilson', role: 'Software Engineer', entitlement: 33, used: 2, type: 'Full-Time' },
    { id: '10', name: 'Mariam Khalifa', role: 'Designer', entitlement: 33, used: 18, type: 'Full-Time' },
    { id: '11', name: 'Klaus Mueller', role: 'Software Engineer', entitlement: 33, used: 7, type: 'Full-Time' },
    { id: '12', name: 'Lina Hassan', role: 'Project Manager', entitlement: 33, used: 9, type: 'Full-Time' },
    { id: '13', name: 'Hamad Al Mansoori', role: 'Employee', entitlement: 33, used: 25, type: 'Full-Time' },
    { id: '14', name: 'Amna Al Zubaidi', role: 'Employee', entitlement: 33, used: 31, type: 'Full-Time' }
];

// Seeded random for deterministic output
let seed = 456;
function random() {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
}

const generateMockLeaves = () => {
    const records = [];
    const today = dayjs();

    employees.forEach(emp => {
        const numRecords = Math.ceil(emp.used / 5) + 1;
        for (let i = 0; i < numRecords; i++) {
            const isPast = random() > 0.4;
            const monthOffset = isPast ? -(random() * 5) : (random() * 3);
            const start = today.add(monthOffset, 'month').add(random() * 20, 'day');
            const duration = Math.floor(random() * 8) + 1;
            const end = start.add(duration - 1, 'day');

            records.push({
                employeeId: emp.id,
                type: 'ANNUAL',
                startDate: start.format('YYYY-MM-DD'),
                endDate: end.format('YYYY-MM-DD')
            });
        }
    });

    // Forced overlap for deep-dive testing (Overlapping Project Managers)
    records.push({
        employeeId: '3', // John Doe (PM)
        type: 'ANNUAL',
        startDate: today.add(15, 'day').format('YYYY-MM-DD'),
        endDate: today.add(20, 'day').format('YYYY-MM-DD')
    });
    records.push({
        employeeId: '12', // Lina Hassan (PM)
        type: 'ANNUAL',
        startDate: today.add(16, 'day').format('YYYY-MM-DD'),
        endDate: today.add(19, 'day').format('YYYY-MM-DD')
    });

    return records;
};

const leaveRecords = generateMockLeaves();

// 1. STRATEGIC GAPS IN BACKUP RESOURCES
const roles = [...new Set(employees.map(e => e.role))];
const roleRisks = [];

roles.forEach(role => {
    const roleStaff = employees.filter(e => e.role === role);
    const staffCount = roleStaff.length;

    // Check for redundancy
    if (staffCount === 1) {
        roleRisks.push({ role, risk: 'CRITICAL', reason: 'Single point of failure (Lone Resource)' });
    } else {
        // Check for concurrent leave (overlap)
        const next90Days = Array.from({ length: 90 }, (_, i) => dayjs().add(i, 'day'));
        let maxConcurrent = 0;
        let peakDate = '';

        next90Days.forEach(day => {
            const away = roleStaff.filter(emp => {
                return leaveRecords.some(l =>
                    l.employeeId === emp.id &&
                    day.isSameOrAfter(l.startDate) &&
                    day.isSameOrBefore(l.endDate)
                );
            }).length;

            if (away > maxConcurrent) {
                maxConcurrent = away;
                peakDate = day.format('YYYY-MM-DD');
            }
        });

        const remainingCapacity = staffCount - maxConcurrent;
        if (remainingCapacity === 0) {
            roleRisks.push({ role, risk: 'HIGH', reason: `Zero redundancy period detected around ${peakDate}`, peakDate });
        } else if (remainingCapacity === 1 && staffCount > 2) {
            roleRisks.push({ role, risk: 'MEDIUM', reason: 'Marginal redundancy (1 asset remaining)', peakDate });
        }
    }
});

// 2. PEAKS OF ABSENCE (RECURSIVE SEARCH)
const dateHeatmap = {};
const next180 = Array.from({ length: 180 }, (_, i) => dayjs().subtract(90, 'day').add(i, 'day'));

next180.forEach(day => {
    const dateStr = day.format('YYYY-MM-DD');
    const away = leaveRecords.filter(l => day.isSameOrAfter(l.startDate) && day.isSameOrBefore(l.endDate)).length;
    dateHeatmap[dateStr] = away;
});

const peaks = Object.entries(dateHeatmap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([date, count]) => ({ date, count, percentage: (count / employees.length * 100).toFixed(1) }));

console.log('--- DEEP DIVE INTELLIGENCE ---');
console.log('Strategic Role Risks:', JSON.stringify(roleRisks));
console.log('Absence Peaks:', JSON.stringify(peaks));

// 3. CONCENTRATION OF LEAVE TYPES
const typeCounts = leaveRecords.reduce((acc, l) => {
    acc[l.type] = (acc[l.type] || 0) + 1;
    return acc;
}, {});
console.log('Leave Type Concentration:', JSON.stringify(typeCounts));

