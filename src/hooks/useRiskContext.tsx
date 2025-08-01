import React, { createContext, useContext, useState, ReactNode } from 'react';

type RiskLevel = 'Low Risk' | 'Moderate Risk' | 'High Risk' | 'Severe Risk';

interface RiskContextType {
  currentRiskLevel: RiskLevel | null;
  riskScore: number | null;
  lastAssessmentType: string | null;
  updateRiskLevel: (level: RiskLevel, score: number, assessmentType: string) => void;
  shouldShowRiskMessage: boolean;
  clearRiskMessage: () => void;
}

const RiskContext = createContext<RiskContextType | undefined>(undefined);

export const RiskProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentRiskLevel, setCurrentRiskLevel] = useState<RiskLevel | null>(null);
  const [riskScore, setRiskScore] = useState<number | null>(null);
  const [lastAssessmentType, setLastAssessmentType] = useState<string | null>(null);
  const [shouldShowRiskMessage, setShouldShowRiskMessage] = useState(false);

  const updateRiskLevel = (level: RiskLevel, score: number, assessmentType: string) => {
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
      clearRiskMessage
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