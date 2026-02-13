import { useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { calculateMLFeatures, calculateAWRS, runMonteCarlo, calculateIRS, calculateInterventions, RISK_COLORS } from '../utils/aiRiskEngine';

/**
 * useAIEngine Custom Hook
 * Connects the shared Risk Engine utility to the React lifecycle.
 */
export const useAIEngine = () => {
    const { employees, leaveRecords } = useAppContext();

    const features = useMemo(() =>
        calculateMLFeatures({ employees, leaveRecords }),
        [employees, leaveRecords]);

    const awrs = useMemo(() =>
        calculateAWRS(features),
        [features]);

    const monteCarlo = useMemo(() =>
        runMonteCarlo(awrs),
        [awrs]);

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
