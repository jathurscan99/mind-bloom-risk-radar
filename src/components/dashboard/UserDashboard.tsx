import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Brain, TrendingUp, History, MessageSquare, AlertTriangle, BarChart3, Users } from "lucide-react";
import { useNavigate } from 'react-router-dom';
import RiskHistoryChart from "./RiskHistoryChart";
import AssessmentHistoryList from "./AssessmentHistoryList";
import ChatWidget from "../ChatWidget";

interface UserDashboardProps {
  user: any;
  profile: any;
  lastAssessment: any;
  assessmentHistory: any[];
  userRiskData: any[];
  getRiskBadgeColor: (category: string) => string;
}

const UserDashboard: React.FC<UserDashboardProps> = ({
  user,
  profile,
  lastAssessment,
  assessmentHistory,
  userRiskData,
  getRiskBadgeColor,
}) => {
  const navigate = useNavigate();

  const startAssessment = () => navigate('/assessment');
  const navigateToHistory = () => navigate('/history');

  return (
    <div className="space-y-8">
      {/* Quick Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Current Risk Level */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Brain className="h-4 w-4 mr-2 text-primary" />
              Current Risk Level
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lastAssessment ? (
              <div className="space-y-2">
                <div className={`text-lg font-bold px-3 py-1 rounded-full text-center ${getRiskBadgeColor(lastAssessment.predicted_risk_category || "Unknown")}`}>
                  {lastAssessment.predicted_risk_category || "Processing..."}
                </div>
                <p className="text-xs text-muted-foreground text-center">
                  Last assessed: {new Date(lastAssessment.created_at).toLocaleDateString()}
                </p>
              </div>
            ) : (
              <div className="text-center">
                <AlertTriangle className="h-8 w-8 text-warning mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No assessment yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Total Assessments */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <Calendar className="h-4 w-4 mr-2 text-primary" />
              Total Assessments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{assessmentHistory.length}</div>
            <p className="text-xs text-muted-foreground">
              {assessmentHistory.length > 0 ? 'Keep tracking your progress' : 'Start your mental health journey'}
            </p>
          </CardContent>
        </Card>

        {/* Risk Trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <TrendingUp className="h-4 w-4 mr-2 text-primary" />
              Risk Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {userRiskData.length >= 2 ? (
              <div className="text-2xl font-bold text-primary">
                {userRiskData[0]?.avg_risk_score > userRiskData[1]?.avg_risk_score ? '↗️' : '↘️'}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">Need more data</div>
            )}
            <p className="text-xs text-muted-foreground">
              {userRiskData.length >= 2 ? 'Based on recent assessments' : 'Take more assessments to see trends'}
            </p>
          </CardContent>
        </Card>

        {/* Quick Assessment */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center">
              <MessageSquare className="h-4 w-4 mr-2 text-primary" />
              Quick Check
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button onClick={startAssessment} className="w-full" size="sm">
              Start Assessment
            </Button>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Daily, Weekly, or Full
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Charts and History */}
        <div className="lg:col-span-2 space-y-8">
          {/* Risk History Chart */}
          <RiskHistoryChart data={userRiskData} assessmentData={assessmentHistory} />
          
          {/* Assessment History */}
          <AssessmentHistoryList
            assessmentHistory={assessmentHistory}
            navigateToHistory={navigateToHistory}
            startAssessment={startAssessment}
            getRiskBadgeColor={getRiskBadgeColor}
          />
        </div>

        {/* Right Column - Chat Widget */}
        <div className="lg:col-span-1">
          <div className="sticky top-4">
            <ChatWidget />
          </div>
        </div>
      </div>

      {/* Main Action Cards */}
      <section className="py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-foreground mb-4">
            Welcome to Your Mental Health Journey
          </h2>
          <p className="text-xl text-muted-foreground">
            Choose how you'd like to check in today
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
          <Card className="text-center hover:shadow-lg transition-shadow cursor-pointer" onClick={startAssessment}>
            <CardHeader>
              <Brain className="h-12 w-12 text-blue-600 mx-auto mb-4" />
              <CardTitle>Take Assessment</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Start your mental health check-in
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center hover:shadow-lg transition-shadow cursor-pointer" onClick={navigateToHistory}>
            <CardHeader>
              <BarChart3 className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <CardTitle>My Dashboard</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                View your progress & history
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/resources')}>
            <CardHeader>
              <Users className="h-12 w-12 text-purple-600 mx-auto mb-4" />
              <CardTitle>Get Support</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Access resources and help
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-muted mt-16 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center mb-4 md:mb-0">
              <Brain className="h-8 w-8 text-primary mr-3" />
              <span className="text-xl font-bold">Mental Wellbeing Compass</span>
            </div>
            <div className="text-muted-foreground text-sm">
              © 2024 Mental Wellbeing Compass. Privacy-first mental health assessment.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default UserDashboard;