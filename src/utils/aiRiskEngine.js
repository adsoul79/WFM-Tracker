import dayjs from 'dayjs';
import dayOfYear from 'dayjs/plugin/dayOfYear';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';

dayjs.extend(dayOfYear);
dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

/**
 * AI Risk Engine Utilities
 * Shared mathematical model for TAWASOL Leave Intelligence.
 * Pure functions for scoring, features, and simulations.
 */

export const RISK_WEIGHTS = {
    behavioral: 0.30,
    structural: 0.45,
    operational: 0.25
};

export const RISK_COLORS = {
    LOW: '#16A34A',
    MODERATE: '#4F46E5',
    HIGH: '#F59E0B',
    CRITICAL: '#DC2626'
};

export const calculateMLFeatures = (data) => {
    const { employees = [], leaveRecords = [] } = data;
    if (!employees.length) return { featA: {}, featB: {}, featC: {} };

    const now = dayjs();
    const ytdProgress = (now.dayOfYear() / 365);

    // Feature Set A: Behavioral (40%)
    const avgUtilization = employees.reduce((sum, e) => sum + (e.used / (e.entitlement || 1)), 0) / employees.length;
    const zeroUtilCount = employees.filter(e => e.used === 0).length;
    const earlyConsAccel = employees.filter(e => (e.used / (e.entitlement || 1)) > (ytdProgress * 1.15)).length;

    let clusterCount = 0;
    employees.forEach(emp => {
        const empLeaves = leaveRecords.filter(r => String(r.employeeId) === String(emp.id))
            .sort((a, b) => dayjs(a.startDate).diff(dayjs(b.startDate)));
        for (let i = 1; i < empLeaves.length; i++) {
            if (dayjs(empLeaves[i].startDate).diff(dayjs(empLeaves[i - 1].endDate), 'day') <= 3) clusterCount++;
        }
    });

    const featA = {
        utilizationVsCalendar: Math.min(1, avgUtilization / Math.max(0.1, ytdProgress)),
        zeroUtilization: zeroUtilCount / employees.length,
        consumptionAccel: earlyConsAccel / employees.length,
        clusteringFreq: Math.min(1, (clusterCount / employees.length) * 0.35) // Increased from 5 divisions to 0.35 multiplier
    };

    // Feature Set B: Structural (30%)
    const roles = [...new Set(employees.map(e => e.role || 'Employee'))];
    const loneResources = roles.filter(r => employees.filter(e => e.role === r).length === 1).length;
    const tinyTeams = roles.filter(r => {
        const count = employees.filter(e => e.role === r).length;
        return count > 1 && count <= 3;
    }).length;

    const featB = {
        spofExposure: loneResources / (roles.length || 1),
        redundancyDeficit: tinyTeams / (roles.length || 1),
        teamSensitivity: (tinyTeams + loneResources) / (roles.length || 1)
    };

    // Feature Set C: Operational (30%)
    const heatmap = [];
    for (let i = 0; i < 30; i++) {
        const day = now.add(i, 'day');
        const away = leaveRecords.filter(l => day.isSameOrAfter(dayjs(l.startDate), 'day') && day.isSameOrBefore(dayjs(l.endDate), 'day')).length;
        heatmap.push({ percentage: (away / employees.length) * 100 });
    }
    const peakConcentration = [...heatmap].sort((a, b) => b.percentage - a.percentage)[0];

    const featC = {
        peakAbsence: (peakConcentration?.percentage || 0) / 100,
        concentrationIntensity: (peakConcentration?.percentage || 0) / 100,
        burnRateAccel: Math.max(0, (avgUtilization - ytdProgress) * 5)
    };

    return { featA, featB, featC };
};

export const calculateLCI = (data, awrs = 0) => {
    const { employees = [] } = data;
    const now = dayjs();
    const remainingMonths = 12 - now.month();
    const unusedEntitlement = employees.reduce((sum, e) => sum + (e.entitlement - e.used), 0);

    const baseLCI = unusedEntitlement / Math.max(1, remainingMonths * 22); // Target daily density
    const multiplier = 1 + (awrs * 0.75); // Increased sensitivity to current risk

    return baseLCI * multiplier;
};

export const calculateAWRS = (features, lciNormal = 0) => {
    if (!features.featA) return 0;
    const scoreA = Object.values(features.featA).reduce((a, b) => a + Number(b), 0) / Object.keys(features.featA).length;
    const scoreB = Object.values(features.featB).reduce((a, b) => a + Number(b), 0) / Object.keys(features.featB).length;
    const scoreC = Object.values(features.featC).reduce((a, b) => a + Number(b), 0) / Object.keys(features.featC).length;

    const baseAWRS = (scoreA * RISK_WEIGHTS.behavioral) + (scoreB * RISK_WEIGHTS.structural) + (scoreC * RISK_WEIGHTS.operational);

    // Integrate LCI as a 25% weighted booster
    return Math.min(1, baseAWRS + (Math.min(1, lciNormal / 5) * 0.25));
};

export const runMonteCarlo = (awrs, features, leaveRecords, employees, iterations = 1000) => {
    let disruptions = 0;
    const sensitivity = awrs > 0.5 ? 2.0 : 1.2; // Increased sensitivity for proactive alerts

    // Pre-calculate operational triggers for the lookahead period
    const heatmap = [];
    const now = dayjs();
    for (let i = 0; i < 60; i++) { // 60-day lookahead
        const day = now.add(i, 'day');
        const away = leaveRecords.filter(l => day.isSameOrAfter(dayjs(l.startDate), 'day') && day.isSameOrBefore(dayjs(l.endDate), 'day')).length;
        heatmap.push((away / employees.length) * 100);
    }

    const hasPeakAbsence = heatmap.some(p => p > 25);
    const hasLowCoverage = heatmap.some(p => (100 - p) < 70);
    const hasClusters = heatmap.some((p, i, arr) => i > 1 && p > 20 && arr[i - 1] > 20 && arr[i - 2] > 20);

    for (let i = 0; i < iterations; i++) {
        const noise = (Math.random() - 0.5) * awrs * sensitivity;
        const simRisk = Math.min(1, Math.max(0, awrs + noise));

        // Lowered threshold and added operational triggers
        let isDisrupted = simRisk > 0.7; // Lowered from 0.8
        if (hasPeakAbsence || hasLowCoverage || hasClusters) {
            // If operational conditions are met, any risk above 0.5 triggers disruption in simulation
            if (simRisk > 0.5) isDisrupted = true;
        }

        if (isDisrupted) disruptions++;
    }

    const probDisruption = (disruptions / iterations) * 100;
    const riskLevel = awrs >= 0.75 ? 'CRITICAL' : awrs >= 0.55 ? 'HIGH' : awrs >= 0.35 ? 'MODERATE' : 'LOW';

    return {
        probDisruption,
        riskLevel,
        thresholdBreaches: disruptions
    };
};

/**
 * Ranks and prioritizes strategic workforce interventions based on ML features.
 */
export const calculateInterventions = (awrs, features) => {
    const interventions = [
        { id: 'I1', label: 'Mandatory Leave Balancing Window', impact: 0.8, baseUrgency: 0.3, type: 'Behavioral', detail: 'Encourage use of leave in low-risk windows to prevent Q4 clusters.' },
        { id: 'I2', label: 'Stagger Enforcement Policy', impact: 0.9, baseUrgency: 0.5, type: 'Operational', detail: 'Enforce strict 50% max-away rule for small team clusters.' },
        { id: 'I3', label: 'Cross-Training Acceleration', impact: 0.7, baseUrgency: 0.6, type: 'Structural', detail: 'Address lone-resource exposure through tactical knowledge transfer.' },
        { id: 'I4', label: 'Notice Period Reinforcement', impact: 0.4, baseUrgency: 0.2, type: 'Behavioral', detail: 'Reinforce 14-day booking policy to stabilize capacity forecasts.' }
    ];

    if (!features.featA) return [];

    return interventions.map(inv => {
        let urgencyBoost = 0;
        if (inv.type === 'Behavioral') urgencyBoost = (features.featA.consumptionAccel || 0) * 0.5;
        if (inv.type === 'Structural') urgencyBoost = (features.featB.spofExposure || 0) * 0.8;
        if (inv.type === 'Operational') urgencyBoost = (features.featC.peakAbsence || 0) * 0.7;

        const reductionPotential = inv.impact * awrs;
        const finalUrgency = Math.min(1, inv.baseUrgency + urgencyBoost);
        const rankScore = (inv.impact * reductionPotential * finalUrgency);

        return { ...inv, rankScore, reductionPotential: reductionPotential * 100, finalUrgency };
    }).sort((a, b) => b.rankScore - a.rankScore);
};

export const calculateIRS = (employee, leaveRecords) => {
    const records = (leaveRecords || []).filter(r => String(r.employeeId) === String(employee.id));
    const now = dayjs();
    const ytdProgress = Math.max(0.08, now.dayOfYear() / 365);

    const lateNotices = records.filter(r => dayjs(r.startDate).diff(dayjs(r.submissionDate || now), 'day') < 7).length;
    const behaviorScore = Math.min(1, lateNotices / 5);

    const accel = (employee.used / (employee.entitlement || 1)) / ytdProgress;
    const usageAccelScore = Math.min(1, Math.max(0, accel - 1));

    let clusters = 0;
    const sorted = [...records].sort((a, b) => dayjs(a.startDate).diff(dayjs(b.startDate)));
    for (let i = 1; i < sorted.length; i++) {
        if (dayjs(sorted[i].startDate).diff(dayjs(sorted[i - 1].endDate), 'day') <= 3) clusters++;
    }
    const clusterScore = Math.min(1, clusters / 3);

    return (behaviorScore * 0.5) + (usageAccelScore * 0.3) + (clusterScore * 0.2);
};
