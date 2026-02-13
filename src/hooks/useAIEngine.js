import { useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { calculateMLFeatures, calculateAWRS, runMonteCarlo, calculateIRS, calculateInterventions, calculateLCI, RISK_COLORS } from '../utils/aiRiskEngine';

/**
 * useAIEngine Custom Hook
 * Connects the shared Risk Engine utility to the React lifecycle.
 */
export const useAIEngine = () => {
    const { employees, leaveRecords } = useAppContext();

    const features = useMemo(() =>
        calculateMLFeatures({ employees, leaveRecords }),
        [employees, leaveRecords]);

    const lci = useMemo(() =>
        calculateLCI({ employees }, 0), // Base LCI
        [employees]);

    const awrs = useMemo(() =>
        calculateAWRS(features, lci),
        [features, lci]);

    const monteCarlo = useMemo(() =>
        runMonteCarlo(awrs, features, leaveRecords, employees),
        [awrs, features, leaveRecords, employees]);

    const interventions = useMemo(() =>
        calculateInterventions(awrs, features),
        [awrs, features]);

    const getIRS = (employee) => calculateIRS(employee, leaveRecords);

    return {
        awrs,
        features,
        monteCarlo,
        interventions,
        getEmployeeIRS: getIRS,
        riskColors: {
            low: RISK_COLORS.LOW,
            moderate: RISK_COLORS.MODERATE,
            high: RISK_COLORS.HIGH,
            critical: RISK_COLORS.CRITICAL
        }
    };
};
