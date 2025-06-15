
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Brain, Calendar, TrendingUp, Users, LogOut, AlertTriangle } from 'lucide-react';
import ChatWidget from "@/components/ChatWidget";

const Dashboard = () => {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [lastAssessment, setLastAssessment] = useState<any>(null);
  const [assessmentHistory, setAssessmentHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    getUser();
  }, []);

  const getUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }
      console.log('User found:', user.id);

      setUser(user);

      // --- Logging begin ---
      // Get latest assessment
      const { data: assessmentData, error: assessmentError } = await supabase
        .from('assessments')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      if (assessmentError) {
        console.error('Assessment fetch error:', assessmentError);
      } else {
        console.log('Latest assessment (raw):', assessmentData);
        if (assessmentData && assessmentData.length > 0) {
          setLastAssessment(assessmentData[0]);
        } else {
          console.log('No assessments found for user:', user.id);
        }
      }

      // Get assessment history
      const { data: historyData, error: historyError } = await supabase
        .from('assessments')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);
      if (historyError) {
        console.error('History fetch error:', historyError);
      } else {
        console.log('Assessment history (raw):', historyData);
        setAssessmentHistory(historyData || []);
      }
      // --- Logging end ---

      // Profile section
      // (note: profile may still error due to RLS, but that should NOT block assessments)
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();
      if (profileError) {
        console.error('Profile fetch error:', profileError);
      } else {
        console.log('Profile found:', profileData);
        setProfile(profileData);
      }

    } catch (error) {
      console.error('Error fetching user data:', error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data. Please try refreshing the page.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  const startAssessment = () => {
    navigate('/assessment');
  };

  const getRiskColor = (category: string) => {
    switch (category) {
      case 'High Risk': return 'text-red-600';
      case 'Moderate Risk': return 'text-orange-600';
      case 'Low Risk': return 'text-yellow-600';
      case 'Minimal Risk': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };

  const getRiskBadgeColor = (category: string) => {
    switch (category) {
      case 'High Risk': return 'bg-red-100 text-red-800';
      case 'Moderate Risk': return 'bg-orange-100 text-orange-800';
      case 'Low Risk': return 'bg-yellow-100 text-yellow-800';
      case 'Minimal Risk': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Brain className="h-8 w-8 text-blue-600 animate-pulse mx-auto mb-4" />
          <p>Loading your dashboard...</p>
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
              <Brain className="h-8 w-8 text-blue-600 mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">Mind Bloom Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">Welcome, {profile?.full_name || user?.email}</span>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          <div className="flex-1 w-full">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {/* Assessment Status */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Calendar className="h-5 w-5 mr-2 text-blue-600" />
                    Assessment Status
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {lastAssessment ? (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Last Assessment:</span>
                        <span className="text-sm text-gray-600">
                          {new Date(lastAssessment.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Risk Level:</span>
                        <span className={`text-sm font-semibold px-2.5 py-0.5 rounded-full ${getRiskBadgeColor(lastAssessment.predicted_risk_category || 'Unknown')}`}>
                          {lastAssessment.predicted_risk_category || 'Processing...'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Gender:</span>
                        <span className="text-sm text-gray-600 capitalize">
                          {lastAssessment.gender || 'N/A'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">Occupation:</span>
                        <span className="text-sm text-gray-600 capitalize">
                          {lastAssessment.occupation || 'N/A'}
                        </span>
                      </div>
                      <Button onClick={startAssessment} className="w-full mt-4">
                        Take New Assessment
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <AlertTriangle className="h-8 w-8 text-yellow-500 mx-auto mb-3" />
                      <p className="text-sm text-gray-600 mb-4">No assessments completed yet</p>
                      <Button onClick={startAssessment} className="w-full">
                        Start First Assessment
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Privacy Protection */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Brain className="h-5 w-5 mr-2 text-green-600" />
                    Privacy Protection
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Federated Learning</span>
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Local Processing</span>
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Anonymous Reporting</span>
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    </div>
                    <p className="text-xs text-gray-500 mt-3">
                      Your data is processed locally and only anonymized insights are shared.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Community Insights */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Users className="h-5 w-5 mr-2 text-purple-600" />
                    Community Insights
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-purple-600">
                        {profile?.community || 'General'}
                      </p>
                      <p className="text-sm text-gray-600">Your Community</p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm text-gray-600">Total Assessments</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {assessmentHistory.length}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Assessment History */}
            <Card className="mb-8">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2 text-blue-600" />
                  Recent Assessment History
                </CardTitle>
                <CardDescription>
                  Your recent mental health assessments
                </CardDescription>
              </CardHeader>
              <CardContent>
                {assessmentHistory.length > 0 ? (
                  <div className="space-y-3">
                    {assessmentHistory.slice(0, 3).map((assessment, index) => (
                      <div key={assessment.id} className="flex justify-between items-center py-3 border-b last:border-b-0">
                        <div className="flex flex-col">
                          <div className="flex items-center mb-1">
                            <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                            <span className="text-sm text-gray-500">
                              {new Date(assessment.created_at).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                          </div>
                          <span className={`text-sm font-medium px-2.5 py-0.5 rounded-full ${getRiskBadgeColor(assessment.predicted_risk_category || 'Unknown')} inline-block w-fit`}>
                            {assessment.predicted_risk_category || 'Processing...'}
                          </span>
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-gray-600 capitalize">
                            {assessment.occupation || 'N/A'}
                          </div>
                          <div className="text-xs text-gray-500 capitalize">
                            {assessment.gender || 'N/A'}
                          </div>
                        </div>
                      </div>
                    ))}
                    <Button variant="outline" size="sm" onClick={() => navigate('/history')} className="w-full mt-3">
                      View All History
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Brain className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No assessment history yet</h3>
                    <p className="text-gray-600 mb-4">Take your first mental health assessment to start tracking your progress.</p>
                    <Button onClick={startAssessment}>
                      Take First Assessment
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>
                  Take care of your mental health with these actions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Button onClick={startAssessment} className="h-20 flex flex-col items-center justify-center">
                    <Brain className="h-6 w-6 mb-2" />
                    New Assessment
                  </Button>
                  <Button variant="outline" onClick={() => navigate('/history')} className="h-20 flex flex-col items-center justify-center">
                    <TrendingUp className="h-6 w-6 mb-2" />
                    View History
                  </Button>
                  <Button variant="outline" onClick={() => navigate('/resources')} className="h-20 flex flex-col items-center justify-center">
                    <Users className="h-6 w-6 mb-2" />
                    Resources
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
          {/* Chat UI column */}
          <div className="w-full lg:w-[400px] flex-shrink-0">
            <ChatWidget />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;

