import dayjs from 'dayjs';

/**
 * Generates realistic dummy leave data for testing
 * Creates leave records distributed over the past 6 months and next 3 months
 */
/**
 * Generates a realistic set of dummy employees
 */
export const generateDummyEmployees = () => {
    const roles = ['Software Engineer', 'Project Manager', 'HR Manager', 'IT Specialist', 'Designer', 'QA Engineer', 'Product Owner'];
    const types = ['Full-Time', 'Outsource'];
    const departments = ['Engineering', 'Product', 'Human Resources', 'Operations'];

    const names = [
        'Zayed Al Jeaidi', 'Sara Ahmed', 'John Doe', 'Fatima Al Mansoori',
        'Michael Smith', 'Elena Rodriguez', 'David Chen', 'Aisha Salem',
        'Robert Wilson', 'Mariam Khalifa', 'Klaus Mueller', 'Lina Hassan'
    ];

    return names.map((name, index) => {
        const type = Math.random() > 0.8 ? 'Outsource' : 'Full-Time';
        const role = roles[Math.floor(Math.random() * roles.length)];
        const isZayed = name === 'Zayed Al Jeaidi';

        return {
            id: isZayed ? '1' : (index + 2).toString(),
            name: name,
            role: isZayed ? 'Admin' : role,
            entitlement: type === 'Outsource' ? 0 : 33,
            used: 0,
            type: type,
            workPattern: '5-day',
            joinDate: dayjs().subtract(Math.floor(Math.random() * 24), 'month').format('YYYY-MM-DD'),
            status: 'Active'
        };
    });
};

export const generateDummyLeaveData = (employees, leaveTypes) => {
    const leaveRecords = [];
    const today = dayjs();
    const leaveTypesArray = leaveTypes || [];

    // Get annual leave type (most common)
    const annualLeaveType = leaveTypesArray.find(lt => lt.code === 'Annual')?.code || 'Annual';
    const sickLeaveType = leaveTypesArray.find(lt => lt.code === 'Sick')?.code || 'Sick';
    const wfhType = leaveTypesArray.find(lt => lt.code === 'WFH')?.code || 'WFH';

    employees.forEach((employee, empIndex) => {
        const joinDate = dayjs(employee.joinDate || '2026-01-01');
        const monthsSinceJoin = today.diff(joinDate, 'month');

        // Skip if employee just joined
        if (monthsSinceJoin < 1) return;

        // Generate 2-5 leave records per employee
        const numLeaves = Math.floor(Math.random() * 4) + 2;

        for (let i = 0; i < numLeaves; i++) {
            // Random date in the past 6 months or next 3 months
            const isPast = Math.random() > 0.3; // 70% past, 30% future
            const monthsOffset = isPast
                ? -(Math.random() * 6) // Past 6 months
                : Math.random() * 3;   // Next 3 months

            const baseDate = today.add(monthsOffset, 'month');
            const dayOffset = Math.floor(Math.random() * 28); // Random day in month
            const startDate = baseDate.add(dayOffset, 'day');

            // Leave duration: 1-7 days for annual, 1-3 for sick
            const leaveType = Math.random() > 0.7 ? sickLeaveType :
                Math.random() > 0.5 ? wfhType : annualLeaveType;
            const duration = leaveType === sickLeaveType
                ? Math.floor(Math.random() * 3) + 1
                : Math.floor(Math.random() * 7) + 1;

            const endDate = startDate.add(duration - 1, 'day');

            // Don't create leaves before join date
            if (startDate.isBefore(joinDate)) continue;

            // Don't create overlapping leaves
            const hasOverlap = leaveRecords.some(lr => {
                if (lr.employeeId !== employee.id) return false;
                const lrStart = dayjs(lr.startDate);
                const lrEnd = dayjs(lr.endDate);
                return (startDate.isSameOrBefore(lrEnd) && endDate.isSameOrAfter(lrStart));
            });

            if (hasOverlap) continue;

            leaveRecords.push({
                id: Date.now() + Math.random(),
                employeeId: employee.id,
                type: leaveType,
                startDate: startDate.format('YYYY-MM-DD'),
                endDate: endDate.format('YYYY-MM-DD'),
                status: 'Approved'
            });
        }
    });

    return leaveRecords;
};

/**
 * Updates employee used days based on generated leave records
 */
export const updateEmployeeUsedDays = (employees, leaveRecords, leaveTypes, publicHolidays) => {
    const calculateUsedDays = (startDate, endDate, employeeType) => {
        if (!startDate || !endDate) return 0;
        const start = dayjs(startDate);
        const end = dayjs(endDate);
        if (!start.isValid() || !end.isValid()) return 0;

        const type = employeeType ? String(employeeType).trim() : 'Full-Time';

        // If explicitly Outsource, count all calendar days
        if (type === 'Outsource') {
            return end.diff(start, 'day') + 1;
        }

        // Default / Full-Time: Exclude Weekends (Sat, Sun) and Public Holidays
        let count = 0;
        let currentDate = start;

        while (currentDate.isBefore(end) || currentDate.isSame(end)) {
            const dayOfWeek = currentDate.day(); // 0 = Sunday, 6 = Saturday
            const dateString = currentDate.format('YYYY-MM-DD');

            const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
            const isHoliday = publicHolidays.some(h => {
                const hStart = dayjs(h.startDate);
                const hEnd = dayjs(h.endDate);
                return (currentDate.isSame(hStart, 'day') || currentDate.isAfter(hStart, 'day')) &&
                    (currentDate.isSame(hEnd, 'day') || currentDate.isBefore(hEnd, 'day'));
            });

            if (!isWeekend && !isHoliday) {
                count++;
            }
            currentDate = currentDate.add(1, 'day');
        }
        return count;
    };

    return employees.map(emp => {
        const empLeaves = leaveRecords.filter(lr => lr.employeeId === emp.id);
        const deductibleLeaves = empLeaves.filter(lr => {
            const leaveType = leaveTypes.find(lt => lt.code === lr.type);
            return leaveType?.isDeductible;
        });

        const totalUsed = deductibleLeaves.reduce((sum, leave) => {
            return sum + calculateUsedDays(leave.startDate, leave.endDate, emp.type);
        }, 0);

        return {
            ...emp,
            used: totalUsed
        };
    });
};
