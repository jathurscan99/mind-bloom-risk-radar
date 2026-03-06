import { useState, useEffect } from 'react';

export type AnalysisResult = {
  id: string;
  sentence: string;
  timestamp: Date;
  predicted_status: string;
  confidence: number;
  risk_score: number;
  risk_level: "Low" | "Moderate" | "High" | "Critical";
  recommendations: string[];
  processing_time: number;
};

export const useSessionStats = () => {
  const [history, setHistory] = useState<AnalysisResult[]>([]);
  const [sessionStart] = useState<Date>(new Date());

  const addAnalysis = (result: Omit<AnalysisResult, 'id' | 'timestamp'>) => {
    const newEntry: AnalysisResult = {
      ...result,
      id: Date.now().toString(),
      timestamp: new Date(),
    };
    setHistory(prev => [...prev, newEntry]);
  };

  const getStats = () => {
    const total = history.length;
    const durationMs = Date.now() - sessionStart.getTime();
    const durationMinutes = durationMs / 60000;

    const statusCounts: Record<string, number> = {};
    const riskCounts: Record<string, number> = {};

    history.forEach(entry => {
      statusCounts[entry.predicted_status] = (statusCounts[entry.predicted_status] || 0) + 1;
      riskCounts[entry.risk_level] = (riskCounts[entry.risk_level] || 0) + 1;
    });

    return {
      totalAnalyzed: total,
      sessionDuration: durationMs,
      analysisRate: durationMinutes > 0 ? total / durationMinutes : 0,
      statusCounts,
      riskCounts,
      history
    };
  };

  return {
    history,
    addAnalysis,
    getStats,
    clearHistory: () => setHistory([])
  };
};