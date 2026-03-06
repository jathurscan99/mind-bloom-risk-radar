/* eslint-disable @typescript-eslint/no-explicit-any */
import { supabase } from '@/integrations/supabase/client';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { Brain, ArrowLeft, Calendar, TrendingUp, AlertTriangle, Database } from 'lucide-react';
import RiskHistoryChart from '@/components/dashboard/RiskHistoryChart';

const History = () => {
  const [localAssessments, setLocalAssessments] = useState<any[]>([]);
  const [userRiskData, setUserRiskData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    getLocalAssessmentHistory();
  }, []);

  const getLocalAssessmentHistory = async () => {
    try {
      setLoading(true);
      
      // Get current user to build user-specific key
      const { data: { user } } = await supabase.auth.getUser();
      const userSpecificKey = user ? `user_assessments_${user.id}` : null;
      
      // Prioritize user-specific storage
      const possibleKeys = [
        ...(userSpecificKey ? [userSpecificKey] : []),
        'user_assessments',
        'mentalHealthAssessments',
        'assessments', 
        'userAssessments',
        'assessmentHistory',
        'riskAssessments'
      ];
      
      let foundData: any[] = [];
      
      for (const key of possibleKeys) {
        const stored = localStorage.getItem(key);
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            foundData = Array.isArray(parsed) ? parsed : [parsed];
            console.log(`Found assessment data in localStorage key: ${key}`, foundData);
            break; // Use the first found storage
          } catch (parseError) {
            console.warn(`Failed to parse localStorage data for key ${key}:`, parseError);
          }
        }
      }
  
      if (foundData.length > 0) {
        console.log('Local assessment data loaded:', foundData.length, 'items');
        setLocalAssessments(foundData);
        
        const trendData = generateRiskTrendData(foundData);
        setUserRiskData(trendData);
      } else {
        setLocalAssessments([]);
        setUserRiskData([]);
      }
  
    } catch (error: any) {
      console.error('Error fetching local assessment history:', error);
      toast({
        title: "Error",
        description: "Failed to load local assessment history. Please try refreshing the page.",
        variant: "destructive",
      });
      setLocalAssessments([]);
    } finally {
      setLoading(false);
    }
  };

  const generateRiskTrendData = (assessments: any[]) => {
    // Instead of grouping by month, create individual entries for each assessment
    return assessments.map((assessment, index) => {
      const date = new Date(assessment.timestamp || assessment.created_at);
      
      // Use actual risk score if available, otherwise convert category to numeric
      let numericScore = assessment.risk_score || 0;
      if (!numericScore) {
        const category = assessment.risk_category?.toLowerCase() || '';
        switch (category) {
          case 'minimal risk': numericScore = 2.5; break;
          case 'low risk': numericScore = 5; break;
          case 'moderate risk': numericScore = 7.5; break;
          case 'high risk': numericScore = 12.5; break;
          case 'severe risk': numericScore = 17.5; break;
          default: numericScore = 5;
        }
      }
      
      return {
        // Use date + time or index to make each point unique
        month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${date.toLocaleTimeString()}`,
        average_risk_score: numericScore,
        risk_category: assessment.risk_category || assessment.predicted_risk_category || 'Unknown',
        assessment_count: 1,
        assessment_id: assessment.id || `assessment-${index}`,
        timestamp: assessment.timestamp || assessment.created_at
      };
    }).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  };
    
    
  const getRiskBadgeColor = (category: string) => {
    const normalizedCategory = category?.toLowerCase() || '';
    switch (normalizedCategory) {
      case 'severe risk': return 'bg-red-200 text-red-900';
      case 'high risk': return 'bg-red-100 text-red-800';
      case 'moderate risk': return 'bg-orange-100 text-orange-800';
      case 'low risk': return 'bg-yellow-100 text-yellow-800';
      case 'minimal risk': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatRiskScore = (assessment: any) => {
    if (assessment.risk_score !== undefined && assessment.risk_score !== null) {
      return assessment.risk_score.toString();
    }
    return 'N/A';
  };

  // Transform and sort local assessments
  const getFormattedAssessments = () => {
    return localAssessments
      .map((local, index) => ({
        id: local.id || `local-${Date.now()}-${index}`,
        created_at: local.timestamp || local.created_at || new Date().toISOString(),
        predicted_risk_category: local.risk_category || local.predicted_risk_category || 'Unknown',
        risk_score: local.risk_score,
        assessment_type: local.assessment_type || 'full',
        gender: local.responses?.gender || local.gender,
        occupation: local.responses?.occupation || local.occupation,
        source: 'local',
        model_used: local.model_used
      }))
      .sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Brain className="h-8 w-8 text-blue-600 animate-pulse mx-auto mb-4" />
          <p>Loading your local assessment history...</p>
        </div>
      </div>
    );
  }

  const formattedAssessments = getFormattedAssessments();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Button variant="ghost" onClick={() => navigate('/dashboard')} className="mr-4">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
              <Brain className="h-8 w-8 text-blue-600 mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">Local Assessment History</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-8">
          <Card className="border-green-200 bg-green-50">
            <CardHeader>
              <CardTitle className="flex items-center text-green-800">
                <Database className="h-5 w-5 mr-2" />
                Local Storage Data
              </CardTitle>
              <CardDescription className="text-green-700">
                This page shows only your assessment data stored locally in your browser. 
                Your responses and scores are kept private on your device.
              </CardDescription>
            </CardHeader>
          </Card>

          {userRiskData.length > 0 && (
            <RiskHistoryChart 
              data={userRiskData}
              federatedSessions={[]}
              localAssessments={localAssessments}
              assessmentData={formattedAssessments}
            />
          )}

          {/* Assessment History Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="h-5 w-5 mr-2" />
                Your Local Assessment History
                <Database className="h-4 w-4 ml-2 text-green-600" />
              </CardTitle>
              <CardDescription>
                Mental health assessments stored locally in your browser ({formattedAssessments.length} total)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {formattedAssessments.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Risk Level</TableHead>
                      <TableHead>Risk Score</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {formattedAssessments.map((assessment) => (
                      <TableRow key={assessment.id}>
                        <TableCell>
                          <div className="flex items-center">
                            <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                            {new Date(assessment.created_at).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                        </TableCell>
                        <TableCell className="capitalize">
                          <span className="px-2 py-1 bg-gray-100 rounded-md text-xs font-medium">
                            {assessment.assessment_type}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRiskBadgeColor(assessment.predicted_risk_category)}`}>
                            {assessment.predicted_risk_category}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="font-medium">
                            {formatRiskScore(assessment)}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8">
                  <div className="flex justify-center mb-4">
                    <div className="relative">
                      <AlertTriangle className="h-12 w-12 text-yellow-500" />
                      <Database className="h-5 w-5 text-green-500 absolute -top-1 -right-1" />
                    </div>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No local assessments found</h3>
                  <p className="text-gray-600 mb-4">
                    No assessment data found in your browser's local storage. Take your first assessment to start tracking your mental health progress locally.
                  </p>
                  <div className="space-y-2">
                    <Button onClick={() => navigate('/assessment')}>
                      <Brain className="h-4 w-4 mr-2" />
                      Take New Assessment
                    </Button>
                    <div>
                      <Button variant="outline" onClick={() => window.location.reload()}>
                        Refresh Page
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default History;