/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Calendar, Brain, Database, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

type LocalAssessment = {
  id: string;
  created_at: string;
  timestamp?: string;
  risk_category: string;
  predicted_risk_category?: string;
  assessment_type: string;
  source: 'local';
  gender?: string;
  occupation?: string;
  model_used?: string;
  risk_score?: number;
  responses?: any;
};

type AssessmentHistoryListProps = {
  navigateToHistory: () => void;
  startAssessment: () => void;
  getRiskBadgeColor: (category: string) => string;
};

const AssessmentHistoryList: React.FC<AssessmentHistoryListProps> = ({
  navigateToHistory,
  startAssessment,
  getRiskBadgeColor,
}) => {
  const [localStorageData, setLocalStorageData] = useState<LocalAssessment[]>([]);
  const [loading, setLoading] = useState(true);

  // Get data from localStorage
  useEffect(() => {
    loadLocalStorageData();
  }, []);

  const loadLocalStorageData = () => {
    try {
      setLoading(true);
      
      // Try common localStorage keys for mental health assessments
      const possibleKeys = [
        'user_assessments',
        'mentalHealthAssessments',
        'assessments', 
        'userAssessments',
        'assessmentHistory',
        'riskAssessments'
      ];
      
      let foundData: any[] = [];
      let usedKey = '';
      
      for (const key of possibleKeys) {
        const stored = localStorage.getItem(key);
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            foundData = Array.isArray(parsed) ? parsed : [parsed];
            usedKey = key;
            console.log(`Found assessment data in localStorage key: ${key}`, foundData);
            break; // Use the first found storage
          } catch (parseError) {
            console.warn(`Failed to parse localStorage data for key ${key}:`, parseError);
          }
        }
      }
      
      // Transform to consistent format
      const transformedData: LocalAssessment[] = foundData.map((assessment, index) => ({
        id: assessment.id || `local-${Date.now()}-${index}`,
        created_at: assessment.timestamp || assessment.created_at || new Date().toISOString(),
        timestamp: assessment.timestamp || assessment.created_at,
        risk_category: assessment.risk_category || assessment.predicted_risk_category || 'Unknown',
        predicted_risk_category: assessment.predicted_risk_category || assessment.risk_category,
        assessment_type: assessment.assessment_type || 'full',
        source: 'local' as const,
        risk_score: assessment.risk_score,
        gender: assessment.responses?.gender || assessment.gender,
        occupation: assessment.responses?.occupation || assessment.occupation,
        model_used: assessment.model_used,
        responses: assessment.responses
      }));
      
      // Sort by date (newest first)
      const sortedData = transformedData
        .filter(item => item.created_at) // Only items with timestamps
        .sort((a, b) => 
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime() // Oldest first
        );
      
      setLocalStorageData(sortedData);
      console.log(`Loaded ${sortedData.length} assessments from localStorage${usedKey ? ` (key: ${usedKey})` : ''}`);
      
    } catch (error) {
      console.error('Error loading localStorage assessment data:', error);
      setLocalStorageData([]);
    } finally {
      setLoading(false);
    }
  };

  const formatRiskScore = (assessment: LocalAssessment): string => {
    if (assessment.risk_score !== undefined && assessment.risk_score !== null) {
      return assessment.risk_score.toString();
    }
    return 'N/A';
  };

  const refreshData = () => {
    loadLocalStorageData();
  };

  const clearLocalData = () => {
    if (confirm('Are you sure you want to clear all local assessment data? This action cannot be undone.')) {
      const possibleKeys = [
        'user_assessments',
        'mentalHealthAssessments',
        'assessments', 
        'userAssessments',
        'assessmentHistory',
        'riskAssessments'
      ];
      
      possibleKeys.forEach(key => {
        localStorage.removeItem(key);
      });
      
      setLocalStorageData([]);
      console.log('Local assessment data cleared');
    }
  };

  if (loading) {
    return (
      <Card className="mb-8">
        <CardContent className="py-8">
          <div className="text-center">
            <Database className="h-8 w-8 text-green-600 animate-pulse mx-auto mb-4" />
            <p>Loading local assessment data...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mb-8">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center">
            <Database className="h-5 w-5 mr-2 text-green-600" />
            Local Assessment History
          </span>
          <div className="flex items-center text-xs text-gray-500">
            <span className="mr-2">{localStorageData.length} total</span>
            <Database className="h-3 w-3" />
          </div>
        </CardTitle>
        <CardDescription>
          Your mental health assessments stored locally in your browser
          <span className="block mt-1 text-xs text-gray-500">
            Source: Browser Local Storage • Privacy: Data stays on your device
          </span>
        </CardDescription>
      </CardHeader>
      <CardContent>
        {localStorageData.length > 0 ? (
          <div className="space-y-3">
            {localStorageData.slice(0, 5).map((assessment, index) => (
              <div key={assessment.id || index} className="flex justify-between items-center py-3 border-b last:border-b-0">
                <div className="flex flex-col space-y-2">
                  <div className="flex items-center mb-1">
                    <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                    <span className="text-sm text-gray-500">
                      {new Date(assessment.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                    <span className="text-xs text-gray-400 ml-2 capitalize">
                      ({assessment.assessment_type})
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <span className={`text-sm font-medium px-2.5 py-0.5 rounded-full ${getRiskBadgeColor(assessment.risk_category)} inline-block w-fit`}>
                      {assessment.risk_category}
                    </span>
                    
                    <div className="flex items-center text-green-600">
                      <Database className="h-3 w-3" />
                      <span className="text-xs ml-1">
                        Local Only
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="text-right space-y-1">
                  <div className="text-sm font-medium text-gray-700">
                    Score: {formatRiskScore(assessment)}
                  </div>
                  {assessment.occupation && (
                    <div className="text-xs text-gray-500 capitalize">
                      {assessment.occupation}
                    </div>
                  )}
                  {assessment.gender && (
                    <div className="text-xs text-gray-400 capitalize">
                      {assessment.gender}
                    </div>
                  )}
                  {assessment.model_used && (
                    <div className="text-xs text-gray-400">
                      {assessment.model_used}
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {localStorageData.length > 5 && (
              <div className="text-center py-2">
                <Button variant="ghost" size="sm" onClick={navigateToHistory}>
                  View {localStorageData.length - 5} more assessments...
                </Button>
              </div>
            )}
            
            <div className="flex items-center justify-between mt-4 pt-2 border-t">
              <div className="text-xs text-gray-500 flex items-center">
                <Database className="h-3 w-3 mr-1" />
                {localStorageData.length} assessments stored locally
              </div>
              <div className="flex space-x-2">
                <Button variant="outline" size="sm" onClick={refreshData}>
                  <RefreshCw className="h-3 w-3 mr-1" />
                  Refresh
                </Button>
                <Button variant="outline" size="sm" onClick={navigateToHistory}>
                  View All History
                </Button>
                {process.env.NODE_ENV === 'development' && (
                  <Button variant="destructive" size="sm" onClick={clearLocalData}>
                    Clear Data
                  </Button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            {/* Debug info when no assessments */}
            {process.env.NODE_ENV === 'development' && (
              <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded text-xs text-left">
                <strong>Debug Info:</strong><br/>
                localStorage keys checked: user_assessments, mentalHealthAssessments, assessments, userAssessments, assessmentHistory, riskAssessments<br/>
                Found assessments: {localStorageData.length}<br/>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="mt-2"
                  onClick={refreshData}
                >
                  <RefreshCw className="h-3 w-3 mr-1" />
                  Refresh Data
                </Button>
              </div>
            )}

            <div className="flex justify-center mb-4">
              <div className="relative">
                <Brain className="h-12 w-12 text-gray-400" />
                <Database className="h-5 w-5 text-green-500 absolute -top-1 -right-1" />
              </div>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No local assessments found</h3>
            <p className="text-gray-600 mb-2">
              Take your first mental health assessment to start tracking your progress locally.
            </p>
            <p className="text-sm text-gray-500 mb-4">
              Your assessment data will be stored securely in your browser's local storage and never leave your device.
            </p>
            <div className="space-y-2">
              <Button onClick={startAssessment} className="flex items-center">
                <Brain className="h-4 w-4 mr-2" />
                Take First Assessment
              </Button>
              <Button variant="outline" size="sm" onClick={refreshData}>
                <RefreshCw className="h-3 w-3 mr-1" />
                Check Again
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AssessmentHistoryList;