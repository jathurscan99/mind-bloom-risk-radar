import React, { createContext, useContext, useState, ReactNode } from 'react';

type RiskLevel = 'Low Risk' | 'Moderate Risk' | 'High Risk' | 'Severe Risk';

interface RiskContextType {
  currentRiskLevel: RiskLevel | null;
  riskScore: number | null;
  lastAssessmentType: string | null;
  updateRiskLevel: (level: RiskLevel, score: number, assessmentType: string) => void;
  shouldShowRiskMessage: boolean;
  clearRiskMessage: () => void;
  previousRiskLevel: RiskLevel | null;
  riskTrend: 'improved' | 'declined' | 'stable' | null;
}

const RiskContext = createContext<RiskContextType | undefined>(undefined);

export const RiskProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentRiskLevel, setCurrentRiskLevel] = useState<RiskLevel | null>(null);
  const [riskScore, setRiskScore] = useState<number | null>(null);
  const [lastAssessmentType, setLastAssessmentType] = useState<string | null>(null);
  const [shouldShowRiskMessage, setShouldShowRiskMessage] = useState(false);
  const [previousRiskLevel, setPreviousRiskLevel] = useState<RiskLevel | null>(null);
  const [riskTrend, setRiskTrend] = useState<'improved' | 'declined' | 'stable' | null>(null);

  const updateRiskLevel = (level: RiskLevel, score: number, assessmentType: string) => {
    // Store previous risk level for comparison
    if (currentRiskLevel) {
      setPreviousRiskLevel(currentRiskLevel);
      
      // Calculate trend
      const riskLevels = ['Low Risk', 'Moderate Risk', 'High Risk', 'Severe Risk'];
      const currentIndex = riskLevels.indexOf(currentRiskLevel);
      const newIndex = riskLevels.indexOf(level);
      
      if (newIndex < currentIndex) {
        setRiskTrend('improved');
      } else if (newIndex > currentIndex) {
        setRiskTrend('declined');
      } else {
        setRiskTrend('stable');
      }
    }

    setCurrentRiskLevel(level);
    setRiskScore(score);
    setLastAssessmentType(assessmentType);
    setShouldShowRiskMessage(true);
  };

  const clearRiskMessage = () => {
    setShouldShowRiskMessage(false);
  };

  return (
    <RiskContext.Provider value={{
      currentRiskLevel,
      riskScore,
      lastAssessmentType,
      updateRiskLevel,
      shouldShowRiskMessage,
      clearRiskMessage,
      previousRiskLevel,
      riskTrend
    }}>
      {children}
    </RiskContext.Provider>
  );
};

export const useRiskContext = () => {
  const context = useContext(RiskContext);
  if (context === undefined) {
    throw new Error('useRiskContext must be used within a RiskProvider');
  }
  return context;
};