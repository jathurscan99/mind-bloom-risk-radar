
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Brain, ArrowLeft, Calendar, TrendingUp, AlertTriangle } from 'lucide-react';
import RiskHistoryChart from '@/components/dashboard/RiskHistoryChart';

const History = () => {
  const [user, setUser] = useState<any>(null);
  const [assessments, setAssessments] = useState<any[]>([]);
  const [userRiskData, setUserRiskData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    getAssessmentHistory();
  }, []);

  const getAssessmentHistory = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }
      
      console.log('User found for history:', user.id);
      setUser(user);

      const { data: assessmentData, error } = await supabase
        .from('assessments')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Assessment history error:', error);
        toast({
          title: "Error Loading History",
          description: "Failed to load assessment history. Please try refreshing the page.",
          variant: "destructive",
        });
        setAssessments([]);
      } else {
        console.log('Assessment data loaded:', assessmentData);
        setAssessments(assessmentData || []);
      }

      // Get user risk trends for the chart
      const { data: riskData, error: riskError } = await supabase
        .from('user_risk_trends')
        .select('*')
        .eq('user_id', user.id)
        .order('month', { ascending: false });

      if (riskError) {
        console.error('Risk data error:', riskError);
      } else {
        setUserRiskData(riskData || []);
      }
    } catch (error: any) {
      console.error('Error fetching assessment history:', error);
      toast({
        title: "Error",
        description: "Failed to load assessment history. Please try refreshing the page.",
        variant: "destructive",
      });
      setAssessments([]);
    } finally {
      setLoading(false);
    }
  };

  const getRiskBadgeColor = (category: string) => {
    switch (category) {
      case 'High Risk': return 'bg-red-100 text-red-800';
      case 'Severe Risk': return 'bg-red-200 text-red-900';
      case 'Moderate Risk': return 'bg-orange-100 text-orange-800';
      case 'Low Risk': return 'bg-yellow-100 text-yellow-800';
      case 'Minimal Risk': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatRiskScore = (riskProbs: any) => {
    if (!riskProbs) return 'N/A';
    if (typeof riskProbs === 'object' && riskProbs.score) {
      return riskProbs.score.toString();
    }
    if (typeof riskProbs === 'number') {
      return riskProbs.toString();
    }
    return 'N/A';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Brain className="h-8 w-8 text-blue-600 animate-pulse mx-auto mb-4" />
          <p>Loading your assessment history...</p>
        </div>
      </div>
    );
  }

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
              <h1 className="text-xl font-semibold text-gray-900">Assessment History</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-8">
          {/* Risk History Chart */}
          <RiskHistoryChart data={userRiskData} />

          {/* Assessment History Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="h-5 w-5 mr-2" />
                Your Assessment History
              </CardTitle>
              <CardDescription>
                Track your mental health assessments over time
              </CardDescription>
            </CardHeader>
            <CardContent>
              {assessments.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Risk Level</TableHead>
                      <TableHead>Risk Score</TableHead>
                      <TableHead>Gender</TableHead>
                      <TableHead>Occupation</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {assessments.map((assessment) => (
                      <TableRow key={assessment.id}>
                        <TableCell>
                          <div className="flex items-center">
                            <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                            {new Date(assessment.created_at).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRiskBadgeColor(assessment.predicted_risk_category)}`}>
                            {assessment.predicted_risk_category || 'Processing...'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="font-medium">
                            {formatRiskScore(assessment.risk_probabilities)}
                          </span>
                        </TableCell>
                        <TableCell className="capitalize">
                          {assessment.gender || 'N/A'}
                        </TableCell>
                        <TableCell className="capitalize">
                          {assessment.occupation || 'N/A'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8">
                  <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No assessments found</h3>
                  <p className="text-gray-600 mb-4">
                    You haven't completed any assessments yet. Take your first assessment to start tracking your mental health progress.
                  </p>
                  <div className="space-y-2">
                    <Button onClick={() => navigate('/assessment')}>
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
