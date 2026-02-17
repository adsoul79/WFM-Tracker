import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import dayjs from 'dayjs';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import isBetween from 'dayjs/plugin/isBetween';
import dayOfYear from 'dayjs/plugin/dayOfYear';
import minMax from 'dayjs/plugin/minMax';

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);
dayjs.extend(isBetween);
dayjs.extend(dayOfYear);
dayjs.extend(minMax);

const AppContext = createContext();
export const useAppContext = () => useContext(AppContext);

export const AppProvider = ({ children }) => {
    const [isLoading, setIsLoading] = useState(true);
    const [employees, setEmployees] = useState([]);
    const [leaveRecords, setLeaveRecords] = useState([]);
    const [leaveTypes, setLeaveTypes] = useState([]);
    const [publicHolidays, setPublicHolidays] = useState([]);
    const [isAdminMode, setIsAdminMode] = useState(() => {
        try {
            const saved = localStorage.getItem('currentUser');
            const user = saved ? JSON.parse(saved) : null;
            return user?.role === 'Admin';
        } catch {
            return false;
        }
    });
    const [adminPassword, setAdminPassword] = useState('admin123');
    const [syncStatus, setSyncStatus] = useState('local-only'); // 'synced', 'syncing', 'error', 'local-only'
    const [reviewedAnomalies, setReviewedAnomalies] = useState(() => {
        try {
            const saved = localStorage.getItem('reviewedAnomalies');
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    });

    const [isMasterAuthenticated, setIsMasterAuthenticated] = useState(
        () => localStorage.getItem('isMasterAuthenticated') === 'true'
    );

    const masterPassword = 'tawasol2026';

    /* ---------------- USERS ---------------- */

    const initialUsers = [
        { id: '1', username: 'Zayed', password: '2454', name: 'Zayed Al Jeaidi', role: 'Admin', mustChangePassword: false },
        { id: '2', username: 'Fatima', password: '2454', name: 'Fatima Al S', role: 'Admin', mustChangePassword: false }
    ];

    const [users, setUsers] = useState(() => {
        try {
            const saved = localStorage.getItem('app_users');
            if (!saved) return initialUsers;
            const parsed = JSON.parse(saved);
            return Array.isArray(parsed) ? parsed : initialUsers;
        } catch {
            return initialUsers;
        }
    });

    useEffect(() => {
        if (!users) return;
        localStorage.setItem('app_users', JSON.stringify(users));
    }, [users]);

    const [currentUser, setCurrentUser] = useState(() => {
        try {
            const saved = localStorage.getItem('currentUser');
            return saved ? JSON.parse(saved) : null;
        } catch {
            return null;
        }
    });

    /* ---------------- DEFAULT DATA ---------------- */

    const defaultEmployees = [
        { id: 1, name: 'Zayed Al Jeaidi', role: 'Admin', entitlement: 33, used: 0, type: 'Full-Time', workPattern: '5-day', joinDate: '2026-01-15', status: 'Active' }
    ];

    const defaultLeaveTypes = [
        { id: '1', name: 'Annual', code: 'ANNUAL', entitlement: 30, color: '#4F46E5', isDeductible: true, deductionValue: 1 },
        { id: '2', name: 'Sick', code: 'SICK', entitlement: 15, color: '#EF4444', isDeductible: false, deductionValue: 1 },
        { id: '3', name: 'Half Day', code: 'HALF', entitlement: 0, color: '#10B981', isDeductible: true, deductionValue: 0.45 },
        { id: '4', name: 'Public Holiday', code: 'HOLIDAY', entitlement: 0, color: '#F59E0B', isDeductible: false, deductionValue: 0 },
        { id: '5', name: 'Personal Hours', code: 'PERSONAL_HOURS', entitlement: 0, color: '#8B5CF6', isDeductible: false, deductionValue: 0 }
    ];

    const defaultHolidays = [
        { id: 1, name: 'New Year', startDate: '2026-01-01', endDate: '2026-01-01' },
        { id: 2, name: 'Spring Holiday', startDate: '2026-03-20', endDate: '2026-03-22' }
    ];

    /* ---------------- LOAD INITIAL DATA ---------------- */

    const loadFromLocalStorage = () => {
        try {
            const emp = localStorage.getItem('employees');
            const records = localStorage.getItem('leaveRecords');
            const types = localStorage.getItem('leaveTypes');
            const holidays = localStorage.getItem('publicHolidays');

            const parseSafely = (data, fallback) => {
                try {
                    const parsed = JSON.parse(data);
                    return Array.isArray(parsed) ? parsed : fallback;
                } catch {
                    return fallback;
                }
            };

            setEmployees(parseSafely(emp, defaultEmployees));

            // Migration for records
            const rawRecords = parseSafely(records, []);
            const migratedRecords = rawRecords.map(r => ({
                ...r,
                type: (r.type === 'PERSONAL' || r.type === 'Personal Permission' || r.type === 'Personal Hours') ? 'PERSONAL_HOURS' : (r.type ? r.type.toUpperCase() : 'ANNUAL')
            }));
            setLeaveRecords(migratedRecords);

            // Migration handling for local storage
            let loadedTypes = parseSafely(types, defaultLeaveTypes);

            // Normalize existing types and ensure PERSONAL_HOURS is present
            let processedTypes = loadedTypes.map(t => {
                const isPersonal = t.code === 'PERSONAL' || t.name === 'Personal Permission' || t.name === 'Personal Hours' || t.code === 'PERSONAL_HOURS';
                if (isPersonal) {
                    return { ...t, name: 'Personal Hours', code: 'PERSONAL_HOURS', isHourly: true };
                }
                return { ...t, code: t.code ? t.code.toUpperCase() : (t.name ? t.name.toUpperCase() : 'ANNUAL') };
            });

            if (!processedTypes.some(t => t.code === 'PERSONAL_HOURS')) {
                processedTypes.push({ ...defaultLeaveTypes.find(t => t.code === 'PERSONAL_HOURS'), isHourly: true });
            }

            const migratedTypes = processedTypes.map(t => ({
                ...t,
                deductionValue: (t.code === 'SICK' && (t.deductionValue === 0 || t.deductionValue === undefined)) ? 1 :
                    (t.deductionValue !== undefined ? t.deductionValue : (t.code === 'HALF' ? 0.45 : 1)),
                isHourly: t.code === 'PERSONAL_HOURS' || t.isHourly
            }));
            setLeaveTypes(migratedTypes);
            setPublicHolidays(parseSafely(holidays, defaultHolidays));
            setAdminPassword(localStorage.getItem('adminPassword') || 'admin123');
            const reviewed = localStorage.getItem('reviewedAnomalies');
            if (reviewed) setReviewedAnomalies(JSON.parse(reviewed));
        } catch (e) {
            console.error('Error loading from local storage:', e);
            setEmployees(defaultEmployees);
            setLeaveRecords([]);
            setLeaveTypes(defaultLeaveTypes);
            setPublicHolidays(defaultHolidays);
        }
    };

    useEffect(() => {
        const load = async () => {
            // Safety timeout: ensure loading screen is removed even if fetch hangs
            const timeout = setTimeout(() => {
                console.warn('Initialization timeout reached. Forcing app render.');
                setIsLoading(false);
            }, 2000);

            try {
                const isDev = import.meta.env.DEV;
                if (isDev) {
                    console.log('Dev Mode: Forcing Local Storage');
                    loadFromLocalStorage();
                    setSyncStatus('local-only');
                    setIsLoading(false);
                    return;
                }

                if (isDev) console.log('Checking Cloud Storage...');

                setSyncStatus('syncing');
                const res = await fetch('/api/storage');
                if (res.ok) {
                    const data = await res.json();
                    if (data && typeof data === 'object') {
                        setEmployees(Array.isArray(data.employees) ? data.employees : defaultEmployees);
                        setLeaveRecords(Array.isArray(data.leaveRecords) ? data.leaveRecords : []);
                        // Migration: Ensure deductionValue exists and fix SICK zero values
                        const loadedTypes = Array.isArray(data.leaveTypes) ? data.leaveTypes : defaultLeaveTypes;
                        const migratedTypes = loadedTypes.map(t => ({
                            ...t,
                            deductionValue: (t.code === 'SICK' && (t.deductionValue === 0 || t.deductionValue === undefined)) ? 1 : (t.deductionValue !== undefined ? t.deductionValue : (t.code === 'HALF' ? 0.45 : 1))
                        }));
                        setLeaveTypes(migratedTypes);
                        setPublicHolidays(Array.isArray(data.publicHolidays) ? data.publicHolidays : defaultHolidays);
                        if (Array.isArray(data.users)) setUsers(data.users);
                        setAdminPassword(data.adminPassword || 'admin123');
                        if (Array.isArray(data.reviewedAnomalies)) setReviewedAnomalies(data.reviewedAnomalies);
                        setSyncStatus('synced');
                    } else {
                        loadFromLocalStorage();
                        setSyncStatus('local-only');
                    }
                } else {
                    loadFromLocalStorage();
                    setSyncStatus('error');
                }
            } catch (error) {
                console.error('Initial load failed:', error);
                loadFromLocalStorage();
                setSyncStatus('error');
            } finally {
                clearTimeout(timeout);
                setIsLoading(false);
            }
        };

        load();

        // Refresh on window focus to catch mobile updates
        const handleFocus = () => load();
        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
    }, []);

    /* ---------------- SYNC TO KV ---------------- */

    // Auto-calculate used days for employees
    useEffect(() => {
        if (isLoading || !Array.isArray(employees) || employees.length === 0) {
            if (!isLoading) console.log('[AppContext] Skip calculation: employees empty');
            return;
        }

        console.log('[AppContext] Recalculating used days...');
        let changed = false;
        const updatedEmployees = employees.map(emp => {
            // Robust ID comparison (String conversion) to fix "zero used days" bug
            const empLeaves = (Array.isArray(leaveRecords) ? leaveRecords : []).filter(l => String(l.employeeId) === String(emp.id));

            const totalUsed = empLeaves.reduce((sum, leave) => {
                const leaveType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === leave.type);
                // SKIP deduction if it's hourly or Personal Hours
                if (!leaveType?.isDeductible || leaveType?.isHourly || leave.type === 'PERSONAL_HOURS' || leave.type === 'Personal Hours') return sum;

                const multiplier = Number(leaveType.deductionValue) || 0;
                const days = calculateUsedDays(leave.startDate, leave.endDate, emp.type);

                return sum + (days * multiplier);
            }, 0);

            const roundedUsed = Number(totalUsed.toFixed(2));

            if (emp.used !== roundedUsed) {
                console.log(`[AppContext] Updating ${emp.name}: ${emp.used} -> ${roundedUsed}`);
                changed = true;
                return { ...emp, used: roundedUsed };
            }
            return emp;
        });

        if (changed) {
            setEmployees(updatedEmployees);
        }
    }, [leaveRecords, leaveTypes, publicHolidays, isLoading]);

    // Data Repair Effect: Fix Amna's Leave and PRUNE incorrectly set holidays
    useEffect(() => {
        if (isLoading) return;

        let dataChanged = false;
        let localEmployees = [...employees];
        let localLeaveRecords = [...leaveRecords];
        let localLeaveTypes = [...leaveTypes];
        let localPublicHolidays = [...publicHolidays];

        // 1. Remove any holiday on March 23, 2026
        const targetHolidayDate = '2026-03-23';
        const filteredHolidays = localPublicHolidays.filter(h => {
            const isTarget = dayjs(h.startDate).isSame(targetHolidayDate, 'day') ||
                (dayjs(targetHolidayDate).isSameOrAfter(h.startDate) && dayjs(targetHolidayDate).isSameOrBefore(h.endDate));
            if (isTarget) {
                console.log(`[Data Repair] Pruning holiday: ${h.name} (${h.startDate} - ${h.endDate})`);
                dataChanged = true;
                return false;
            }
            return true;
        });
        if (dataChanged) localPublicHolidays = filteredHolidays;

        // 2. Ensure required employees exist
        let amna = localEmployees.find(e => e.name.toLowerCase().includes('amna'));
        let jahfer = localEmployees.find(e => e.name.toLowerCase().includes('jahfer'));

        // Create Amna if she doesn't exist
        if (!amna) {
            console.log('[Data Repair] Creating Amna Al Zubaidi');
            amna = {
                id: String(Date.now()),
                name: 'Amna Al Zubaidi',
                role: 'Employee',
                entitlement: 33,
                used: 0,
                type: 'Full-Time',
                workPattern: '5-day',
                joinDate: '2026-01-15',
                status: 'Active'
            };
            localEmployees.push(amna);
            dataChanged = true;
        }

        // Create Jahfer if he doesn't exist
        if (!jahfer) {
            console.log('[Data Repair] Creating Jahfer Sadiq');
            jahfer = {
                id: String(Date.now() + 1),
                name: 'Jahfer Sadiq',
                role: 'Employee',
                entitlement: 33,
                used: 0,
                type: 'Full-Time',
                workPattern: '5-day',
                joinDate: '2026-01-15',
                status: 'Active'
            };
            localEmployees.push(jahfer);
            dataChanged = true;
        }

        // 3. Ensure Amna Al Zubaidi's leave is correctly recorded
        if (amna) {
            const amnaLeaves = localLeaveRecords.filter(l => String(l.employeeId) === String(amna.id));
            const targetLeave = amnaLeaves.find(l => l.startDate === '2026-03-16' && l.endDate === '2026-03-27');
            if (!targetLeave) {
                console.log('[Data Repair] Creating missing leave record for Amna');
                localLeaveRecords = [...localLeaveRecords, {
                    id: String(Date.now() + 2),
                    employeeId: String(amna.id),
                    type: 'Annual',
                    startDate: '2026-03-16',
                    endDate: '2026-03-27',
                    status: 'Approved'
                }];
                dataChanged = true;
            }
        }

        // 4. Ensure Jahfer Sadiq's leave is correctly recorded
        if (jahfer) {
            const jahferLeaves = localLeaveRecords.filter(l => String(l.employeeId) === String(jahfer.id));
            const targetLeave = jahferLeaves.find(l => l.startDate === '2026-03-18' && l.endDate === '2026-03-25');
            if (!targetLeave) {
                console.log('[Data Repair] Creating missing leave record for Jahfer');
                localLeaveRecords = [...localLeaveRecords, {
                    id: String(Date.now() + 3),
                    employeeId: String(jahfer.id),
                    type: 'Annual',
                    startDate: '2026-03-18',
                    endDate: '2026-03-25',
                    status: 'Approved'
                }];
                dataChanged = true;
            }
        }

        // 5. Ensure Maitha Al Thehli exists and her leave is correctly recorded
        let maitha = localEmployees.find(e => e.name.toLowerCase().includes('maitha'));

        // Create Maitha if she doesn't exist
        if (!maitha) {
            console.log('[Data Repair] Creating Maitha Al Thehli');
            maitha = {
                id: String(Date.now() + 4),
                name: 'Maitha Al Thehli',
                role: 'Employee',
                entitlement: 33,
                used: 0,
                type: 'Full-Time',
                workPattern: '5-day',
                joinDate: '2026-01-15',
                status: 'Active'
            };
            localEmployees.push(maitha);
            dataChanged = true;
        }

        // Ensure Maitha's leave records are correctly recorded and have proper status
        if (maitha) {
            console.log('[Data Repair] Maitha found:', maitha);
            const maithaLeaves = localLeaveRecords.filter(l => String(l.employeeId) === String(maitha.id));
            console.log('[Data Repair] Maitha existing leaves:', maithaLeaves);

            // Check for Feb 6 leave
            const feb6Leave = maithaLeaves.find(l => l.startDate === '2026-02-06' && l.endDate === '2026-02-06');
            console.log('[Data Repair] Feb 6 leave found:', feb6Leave);
            if (!feb6Leave) {
                console.log('[Data Repair] Creating missing leave record for Maitha (Feb 6)');
                localLeaveRecords = [...localLeaveRecords, {
                    id: String(Date.now() + 5),
                    employeeId: String(maitha.id),
                    type: 'Annual',
                    startDate: '2026-02-06',
                    endDate: '2026-02-06',
                    status: 'Approved'
                }];
                dataChanged = true;
            } else if (feb6Leave.status !== 'Approved') {
                console.log('[Data Repair] Updating Maitha Feb 6 leave status to Approved. Current status:', feb6Leave.status);
                localLeaveRecords = localLeaveRecords.map(l =>
                    l.id === feb6Leave.id ? { ...l, status: 'Approved' } : l
                );
                dataChanged = true;
            }

            // Check for Mar 30 leave
            const mar30Leave = maithaLeaves.find(l => l.startDate === '2026-03-30' && l.endDate === '2026-03-30');
            if (!mar30Leave) {
                console.log('[Data Repair] Creating missing leave record for Maitha (Mar 30)');
                localLeaveRecords = [...localLeaveRecords, {
                    id: String(Date.now() + 6),
                    employeeId: String(maitha.id),
                    type: 'Annual',
                    startDate: '2026-03-30',
                    endDate: '2026-03-30',
                    status: 'Planned'
                }];
                dataChanged = true;
            }
        }

        // 6. Canonicalize Types
        const canonicalTypes = {
            'annual': 'ANNUAL', 'sick': 'SICK', 'half day': 'HALF', 'half': 'HALF',
            'hd': 'HALF', 'holiday': 'HOLIDAY', 'public holiday': 'HOLIDAY',
            'official': 'OFFICIAL', 'wfh': 'WFH'
        };

        localLeaveRecords = localLeaveRecords.map(l => {
            const lower = String(l.type).toLowerCase();
            if (canonicalTypes[lower] && l.type !== canonicalTypes[lower]) {
                dataChanged = true;
                return { ...l, type: canonicalTypes[lower] };
            }
            return l;
        });

        localLeaveTypes = localLeaveTypes.map(lt => {
            const lower = String(lt.code).toLowerCase();
            if (canonicalTypes[lower] && lt.code !== canonicalTypes[lower]) {
                dataChanged = true;
                return { ...lt, code: canonicalTypes[lower] };
            }
            return lt;
        });

        // 7. Rashed Al Hammadi Fix
        const rashed = localEmployees.find(e => e.name.toLowerCase().includes('rashed'));
        if (rashed) {
            localLeaveRecords = localLeaveRecords.map(l => {
                if (String(l.employeeId) === String(rashed.id) && l.startDate === '2026-02-01' && l.type === 'HALF') {
                    console.log('[Data Repair] Moving Rashed\'s leave from Feb 1 to Feb 9');
                    dataChanged = true;
                    return { ...l, startDate: '2026-02-09', endDate: '2026-02-09' };
                }
                return l;
            });
        }

        // 8. Audit Trail Timestamps
        localLeaveRecords = localLeaveRecords.map(l => {
            const needsSubmission = !l.submissionDate;
            const needsApproval = l.status === 'Approved' && !l.approvedAt;
            if (needsSubmission || needsApproval) {
                dataChanged = true;
                const startDate = dayjs(l.startDate);
                const submissionDate = l.submissionDate || (startDate.subtract(10, 'day').isAfter(dayjs()) ? startDate.subtract(10, 'day') : dayjs().subtract(1, 'day')).format('YYYY-MM-DDTHH:mm:ss');
                const approvedAt = l.approvedAt || (l.status === 'Approved' ? dayjs(submissionDate).add(1, 'day').format('YYYY-MM-DDTHH:mm:ss') : null);
                return { ...l, submissionDate, approvedAt };
            }
            return l;
        });

        // 9. Fatima Al Shehhi Fix (4022-day anomaly)
        const fatima = localEmployees.find(e => e.name.toLowerCase().includes('fatima') && e.name.toLowerCase().includes('shehhi'));
        if (fatima) {
            const legacyDate = dayjs('2026-01-01');
            if (dayjs(fatima.joinDate).isBefore(legacyDate)) {
                console.log('[Data Repair] Normalizing Fatima\'s joinDate (Legacy 2015 -> 2026)');
                localEmployees = localEmployees.map(e =>
                    e.id === fatima.id ? { ...e, joinDate: '2026-01-15' } : e
                );
                dataChanged = true;
            }
        }

        if (dataChanged) {
            setEmployees(localEmployees);
            setLeaveRecords(localLeaveRecords);
            setLeaveTypes(localLeaveTypes);
            setPublicHolidays(localPublicHolidays);
        }
    }, [isLoading]);

    useEffect(() => {
        if (isLoading) return;

        localStorage.setItem('employees', JSON.stringify(employees));
        localStorage.setItem('leaveRecords', JSON.stringify(leaveRecords));
        localStorage.setItem('leaveTypes', JSON.stringify(leaveTypes));
        localStorage.setItem('publicHolidays', JSON.stringify(publicHolidays));
        localStorage.setItem('adminPassword', adminPassword);
        localStorage.setItem('reviewedAnomalies', JSON.stringify(reviewedAnomalies));

        const sync = async () => {
            setSyncStatus('syncing');
            try {
                const res = await fetch('/api/storage', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        employees,
                        leaveRecords,
                        leaveTypes,
                        publicHolidays,
                        users,
                        adminPassword,
                        reviewedAnomalies
                    })
                });
                if (res.ok) {
                    setSyncStatus('synced');
                } else {
                    setSyncStatus('error');
                }
            } catch (err) {
                console.error('Sync failed:', err);
                setSyncStatus('error');
            }
        };

        sync();
    }, [employees, leaveRecords, leaveTypes, publicHolidays, users, adminPassword, isLoading]);

    /* ---------------- HELPERS ---------------- */

    const getDeductionValue = (leaveType) => {
        if (!leaveType) return 1;

        // Standardize strings for check
        const code = String(leaveType.code || '').toLowerCase();
        const name = String(leaveType.name || '').toLowerCase();

        // Forced safe fallback for variations of "Half Day" if value is missing or invalid
        if (code === 'half' || code === 'hd' || code === 'half day' || name.includes('half day')) {
            const val = Number(leaveType.deductionValue);
            return (isNaN(val) || val <= 0) ? 0.45 : val;
        }

        // Normal retrieval for other types
        // Normal retrieval for other types
        const val = Number(leaveType.deductionValue);
        // Special case for SICK or OFFICIAL: if it's 0 (legacy or mistake), we show 1 day in history/reports
        const codeStr = String(leaveType.code || '').toUpperCase();
        if ((codeStr === 'SICK' || codeStr === 'OFFICIAL') && (isNaN(val) || val === 0)) return 1;

        // If isDeductible is false, we technically shouldn't call this, 
        // but if we do, return 0 or the value if it's explicitly set for some reason.
        return (isNaN(val) || val < 0) ? 1 : val;
    };

    const isSuperUser = (user) => {
        if (!user || !user.username) return false;
        // Check for both 'zayed' and 'zayed.aljeaidi' to be flexible
        const username = user.username.toLowerCase();
        return username === 'zayed' || username === 'zayed.aljeaidi';
    };

    const isHoliday = (date) => {
        if (!date || !Array.isArray(publicHolidays)) return false;
        const d = dayjs(date);
        if (!d.isValid()) return false;
        return publicHolidays.some(h => {
            if (!h.startDate || !h.endDate) return false;
            const start = dayjs(h.startDate);
            const end = dayjs(h.endDate);
            return d.isSameOrAfter(start, 'day') && d.isSameOrBefore(end, 'day');
        });
    };

    const calculateUsedDays = (startDate, endDate, employeeType) => {
        if (!startDate || !endDate) return 0;
        let count = 0;
        let current = dayjs(startDate);
        const end = dayjs(endDate);
        if (!current.isValid() || !end.isValid()) return 0;

        // Categorize by type (Default to Full-Time if not specified)
        const type = employeeType ? String(employeeType).trim() : 'Full-Time';

        while (current.isSameOrBefore(end, 'day')) {
            if (type === 'Outsource') {
                // Outsource: Count all calendar days
                count++;
            } else {
                // Full-Time: Exclude weekends and public holidays
                const dayOfWeek = current.day();
                const isWeekend = dayOfWeek === 0 || dayOfWeek === 6; // Sunday = 0, Saturday = 6
                if (!isWeekend && !isHoliday(current)) {
                    count++;
                }
            }
            current = current.add(1, 'day');
        }
        return count;
    };

    const checkLeaveOverlap = (employeeId, startDate, endDate, currentLeaveType = null) => {
        if (!Array.isArray(leaveRecords)) return false;
        const start = dayjs(startDate);
        const end = dayjs(endDate);
        if (!start.isValid() || !end.isValid()) return false;

        // Check if the current leave being added is hourly
        const normalized = String(currentLeaveType || '').toUpperCase().replace(/\s/g, '_');
        const currentTypeObj = (leaveTypes || []).find(t => String(t.code).toUpperCase() === normalized);
        const isCurrentHourly = normalized === 'PERSONAL_HOURS' || normalized === 'PERSONAL' || !!currentTypeObj?.isHourly;

        return leaveRecords.some(l => {
            if (String(l.employeeId) !== String(employeeId)) return false;

            // Check if the existing leave is hourly
            const existingNormalized = String(l.type || '').toUpperCase().replace(/\s/g, '_');
            const existingTypeObj = (leaveTypes || []).find(t => String(t.code).toUpperCase() === existingNormalized);
            const isExistingHourly = existingNormalized === 'PERSONAL_HOURS' || existingNormalized === 'PERSONAL' || !!existingTypeObj?.isHourly;

            // If both are hourly, don't check for overlap (daily limit is checked separately)
            if (isCurrentHourly && isExistingHourly) return false;

            const lStart = dayjs(l.startDate);
            const lEnd = dayjs(l.endDate);
            if (!lStart.isValid() || !lEnd.isValid()) return false;
            return (start.isSameOrBefore(lEnd) && end.isSameOrAfter(lStart));
        });
    };

    /* ---------------- INTELLIGENCE ENGINE ---------------- */

    const utilizationGovernance = useMemo(() => {
        return employees.map(emp => {
            const used = emp.used || 0;
            const entitlement = emp.entitlement || 30;
            const percentUsed = (used / entitlement) * 100;
            const percentRemaining = 100 - percentUsed;

            let band = { label: 'Healthy', color: '#16A34A', status: 'optimal' };
            if (used === 0) band = { label: 'Zero Utilization', color: '#64748B', status: 'zero' };
            else if (percentUsed < 25) band = { label: 'Under-Utilized', color: '#F59E0B', status: 'low' };
            else if (percentRemaining > 75) band = { label: 'Accumulation Risk', color: '#DC2626', status: 'risk' };
            else if (percentUsed > 85) band = { label: 'Burnout Warning', color: '#DC2626', status: 'high' };

            return { employeeId: emp.id, ...band, percentUsed, percentRemaining };
        });
    }, [employees]);

    const anomalies = useMemo(() => {
        const today = dayjs();
        const results = [];

        employees.forEach(emp => {
            // 1. Zero Utilization > 90 Days
            const joinDate = dayjs(emp.joinDate || '2026-01-01');
            const tenureDays = today.diff(joinDate, 'day');
            if (emp.used === 0 && tenureDays > 90) {
                results.push({
                    id: `zero-${emp.id}`,
                    employeeId: emp.id,
                    type: 'Zero Utilization',
                    severity: 'High',
                    explanation: `Employee has not utilized any leave despite being active for over ${tenureDays} days.`,
                    impact: 'Well-being & Liability Risk'
                });
            }

            // 2. High Accumulation Risk
            const remaining = emp.entitlement - emp.used;
            if (remaining > 20 && today.month() >= 9) { // Q4 starts Oct (index 9)
                results.push({
                    id: `accum-${emp.id}`,
                    employeeId: emp.id,
                    type: 'High Accumulation',
                    severity: 'Medium',
                    explanation: `Year-end proximity with ${remaining.toFixed(1)} days remaining. Potential Q4 bottleneck.`,
                    impact: 'Operational Capacity'
                });
            }

            // 3. Pattern Clustering (Sick Leave Bridges)
            const sickLeaves = leaveRecords.filter(l =>
                String(l.employeeId) === String(emp.id) && l.type === 'SICK'
            );
            const bridges = sickLeaves.filter(l => {
                const day = dayjs(l.startDate).day();
                return day === 1 || day === 5; // Mon/Fri
            }).length;

            if (bridges >= 3) {
                results.push({
                    id: `pattern-${emp.id}`,
                    employeeId: emp.id,
                    type: 'Pattern Clustering',
                    severity: 'Medium',
                    explanation: `Detected ${bridges} instances of medical leave adjacent to weekends.`,
                    impact: 'Workforce Reliability'
                });
            }
        });

        // Filter out reviewed items
        return results.filter(a => !reviewedAnomalies.includes(a.id));
    }, [employees, leaveRecords, reviewedAnomalies]);

    const markAnomalyReviewed = (id) => {
        if (!reviewedAnomalies.includes(id)) {
            setReviewedAnomalies([...reviewedAnomalies, id]);
        }
    };

    /* ---------------- CRUD ---------------- */

    const addEmployee = (name, entitlement, type, workPattern, joinDate, status) => {
        setEmployees([...employees, {
            id: String(Date.now()),
            name,
            entitlement: Number(entitlement),
            used: 0,
            type: type || 'Full-Time',
            workPattern: workPattern || '5-day',
            joinDate: joinDate || dayjs().format('YYYY-MM-DD'),
            status: status || 'Active',
            role: 'Employee'
        }]);
    };

    const updateEmployee = (id, data) => {
        setEmployees(employees.map(e => String(e.id) === String(id) ? { ...e, ...data } : e));
    };

    const removeEmployee = (id) => {
        setEmployees(employees.filter(e => String(e.id) !== String(id)));
        setLeaveRecords(leaveRecords.filter(l => String(l.employeeId) !== String(id)));
    };

    const addLeave = (employeeId, type, startDate, endDate, duration = null, startTime = null, endTime = null) => {
        const days = calculateUsedDays(startDate, endDate);
        const status = dayjs(startDate).isSameOrBefore(dayjs(), 'day') ? 'Approved' : 'Planned';
        const strEmployeeId = String(employeeId);

        // Find employee name for notification
        const emp = employees.find(e => String(e.id) === strEmployeeId);
        const leaveTypeObj = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === type);
        const leaveTypeName = leaveTypeObj ? leaveTypeObj.name : type;

        const submissionDate = dayjs().format('YYYY-MM-DDTHH:mm:ss');
        const approvedAt = status === 'Approved' ? dayjs().format('YYYY-MM-DDTHH:mm:ss') : null;

        setLeaveRecords([...leaveRecords, {
            id: String(Date.now()),
            employeeId: strEmployeeId,
            type,
            startDate,
            endDate,
            duration,
            startTime,
            endTime,
            status,
            submissionDate,
            approvedAt
        }]);

        // Trigger Teams Notification (Server-side proxy)
        if (emp) {
            fetch('/api/notify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    employeeName: emp.name,
                    leaveType: `${leaveTypeName} Leave`,
                    startDate,
                    endDate
                })
            }).catch(err => console.warn('[Teams Notify] Failed to trigger notification:', err));
        }

        if (leaveTypeObj?.isDeductible && !leaveTypeObj?.isHourly) {
            const val = getDeductionValue(leaveTypeObj);
            setEmployees(employees.map(e =>
                String(e.id) === strEmployeeId ? { ...e, used: (e.used || 0) + (days * val) } : e
            ));
        }
    };

    const updateLeave = (id, data) => {
        const strId = String(id);
        setLeaveRecords(leaveRecords.map(l => {
            if (String(l.id) === strId) {
                const updated = { ...l, ...data };
                if (data.startDate) {
                    updated.status = dayjs(data.startDate).isSameOrBefore(dayjs(), 'day') ? 'Approved' : 'Planned';
                }
                if (updated.status === 'Approved' && !updated.approvedAt) {
                    updated.approvedAt = dayjs().format('YYYY-MM-DDTHH:mm:ss');
                }
                return updated;
            }
            return l;
        }));
        // Note: Full recalculation of 'used' days would happen in useEffect or on-demand
    };

    const removeLeave = async (id) => {
        const strId = String(id);
        const leave = leaveRecords.find(l => String(l.id) === strId);
        if (!leave) return;

        // Optimistic UI Update
        setLeaveRecords(prev => prev.filter(l => String(l.id) !== strId));

        if (leave) {
            const days = calculateUsedDays(leave.startDate, leave.endDate);
            const leaveType = leaveTypes.find(t => t.code === leave.type);

            if (leaveType?.isDeductible) {
                const val = getDeductionValue(leaveType);
                setEmployees(employees.map(e =>
                    String(e.id) === String(leave.employeeId) ? { ...e, used: Math.max(0, (e.used || 0) - (days * val)) } : e
                ));
            }
        }

        // Persist to Cloud (if applicable)
        try {
            await fetch(`/api/leaves?id=${strId}`, { method: 'DELETE' });
        } catch (error) {
            console.error('Failed to delete leave from cloud:', error);
            // Optional: Revert UI if needed, but for now we prioritize UI responsiveness
        }
    };

    const addHoliday = (name, startDate, endDate) => {
        setPublicHolidays([...publicHolidays, { id: Date.now(), name, startDate, endDate }]);
    };

    const updateHoliday = (id, data) => {
        setPublicHolidays(publicHolidays.map(h => h.id === id ? { ...h, ...data } : h));
    };

    const removeHoliday = (id) => {
        setPublicHolidays(publicHolidays.filter(h => h.id !== id));
    };

    const addLeaveType = (name, code, color, isPaid, isDeductible = true, deductionValue = 1) => {
        setLeaveTypes([...leaveTypes, { id: Date.now(), name, code, color, isPaid, isDeductible, deductionValue: Number(deductionValue) }]);
    };

    const updateLeaveType = (id, data) => {
        setLeaveTypes(leaveTypes.map(t => t.id === id ? { ...t, ...data } : t));
    };

    const removeLeaveType = (id) => {
        setLeaveTypes(leaveTypes.filter(t => t.id !== id));
    };

    /* ---------------- AUTH ---------------- */

    const verifyAdminPassword = (password) => password === adminPassword;

    const addUser = (userData) => {
        if (!userData?.username) return;
        const exists = users.find(u => u.username?.toLowerCase() === userData.username.toLowerCase());
        if (exists) {
            alert("Username already exists.");
            return;
        }
        setUsers([...users, { ...userData, id: Date.now().toString() }]);
    };

    const updateUser = (id, userData) => {
        setUsers(users.map(u => u.id === id ? { ...u, ...userData } : u));
    };

    const deleteUser = (id) => {
        if (users.length <= 1) {
            alert("Cannot delete the last user.");
            return;
        }
        setUsers(users.filter(u => String(u.id) !== String(id)));
    };

    const changePassword = (userId, newPassword) => {
        const strUserId = String(userId);
        const updatedUsers = users.map(u => String(u.id) === strUserId ? { ...u, password: newPassword, mustChangePassword: false } : u);
        setUsers(updatedUsers);

        if (currentUser && String(currentUser.id) === strUserId) {
            const updatedUser = { ...currentUser, password: newPassword, mustChangePassword: false };
            setCurrentUser(updatedUser);
            localStorage.setItem('currentUser', JSON.stringify(updatedUser));
        }
    };

    const login = (username, password) => {
        if (!username || !password) return { success: false, message: 'Please provide credentials' };

        const user = users.find(u =>
            u.username?.toLowerCase() === username.toLowerCase() &&
            u.password === password
        );

        if (!user) return { success: false, message: 'Invalid username or password' };

        setCurrentUser(user);
        setIsMasterAuthenticated(true);
        localStorage.setItem('currentUser', JSON.stringify(user));
        localStorage.setItem('isMasterAuthenticated', 'true');
        setIsAdminMode(user.role === 'Admin');
        return { success: true };
    };

    const logout = () => {
        setCurrentUser(null);
        setIsMasterAuthenticated(false);
        setIsAdminMode(false);
        localStorage.removeItem('currentUser');
        localStorage.removeItem('isMasterAuthenticated');
    };

    return (
        <AppContext.Provider value={{
            isLoading,
            employees,
            setEmployees,
            leaveRecords,
            setLeaveRecords,
            leaveTypes,
            publicHolidays,
            addEmployee,
            updateEmployee,
            removeEmployee,
            addLeave,
            updateLeave,
            removeLeave,
            addHoliday,
            updateHoliday,
            removeHoliday,
            addLeaveType,
            updateLeaveType,
            removeLeaveType,
            calculateUsedDays,
            getDeductionValue,
            checkLeaveOverlap,
            isHoliday,
            verifyAdminPassword,
            users,
            addUser,
            updateUser,
            deleteUser,
            changePassword,
            login,
            logout,
            currentUser,
            isAdminMode,
            setIsAdminMode,
            isMasterAuthenticated,
            isSuperUser,
            utilizationGovernance,
            anomalies,
            markAnomalyReviewed,
            syncStatus,
            refreshData: () => {
                setIsLoading(true);
                const load = async () => {
                    try {
                        if (import.meta.env.DEV) {
                            loadFromLocalStorage();
                            setIsLoading(false);
                            return;
                        }
                        setSyncStatus('syncing');
                        const res = await fetch('/api/storage');
                        if (res.ok) {
                            const data = await res.json();
                            if (data && typeof data === 'object') {
                                setEmployees(Array.isArray(data.employees) ? data.employees : defaultEmployees);
                                setLeaveRecords(Array.isArray(data.leaveRecords) ? data.leaveRecords : []);
                                // Migration: Ensure deductionValue exists
                                const loadedTypes = Array.isArray(data.leaveTypes) ? data.leaveTypes : defaultLeaveTypes;
                                const migratedTypes = loadedTypes.map(t => ({
                                    ...t,
                                    deductionValue: t.deductionValue !== undefined ? t.deductionValue : (t.code === 'Half Day' ? 0.45 : 1)
                                }));
                                setLeaveTypes(migratedTypes);
                                setPublicHolidays(Array.isArray(data.publicHolidays) ? data.publicHolidays : defaultHolidays);
                                if (Array.isArray(data.users)) setUsers(data.users);
                                setAdminPassword(data.adminPassword || 'admin123');
                                if (Array.isArray(data.reviewedAnomalies)) setReviewedAnomalies(data.reviewedAnomalies);
                                setSyncStatus('synced');
                            }
                        }
                    } catch (e) {
                        setSyncStatus('error');
                    } finally {
                        setIsLoading(false);
                    }
                };
                load();
            }
        }}>
            {children}
        </AppContext.Provider>
    );
};
