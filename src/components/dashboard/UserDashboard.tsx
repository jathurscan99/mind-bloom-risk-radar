/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Brain, TrendingUp, History, MessageSquare, AlertTriangle, BarChart3, Users } from "lucide-react";
import { useNavigate } from 'react-router-dom';
import RiskHistoryChart from "./RiskHistoryChart";
import AssessmentHistoryList from "./AssessmentHistoryList";
import ChatWidget from "../ChatWidget";
import { MentalHealthIndicatorsChart } from "./MentalHealthIndicatorsChart";
import { useMentalHealthData } from "@/hooks/useMentalHealthData";

// Updated interface to match RiskHistoryChart expectations
interface RiskData {
  month: string;
  average_risk_score?: number;
  avg_risk_score?: number;
  assessment_count: number;
  risk_category?: string;
  predicted_risk_category?: string;
  assessment_type?: string;
}

interface Assessment {
  id: string;
  created_at: string;
  timestamp?: string;
  risk_category: string;
  predicted_risk_category?: string;
  assessment_type: string;
  risk_score?: number;
  responses?: {
    gender?: string;
    occupation?: string;
  };
  model_used?: string;
}

interface UserDashboardProps {
  user: any;
  profile: any;
  lastAssessment?: any;
  assessmentHistory: Assessment[]; 
  userRiskData: RiskData[]; 
  federatedSessions?: any[]; 
  localAssessments?: any[];
  getRiskBadgeColor: (category: string) => string;
}

const UserDashboard: React.FC<UserDashboardProps> = ({
  user,
  profile,
  lastAssessment: providedLastAssessment,
  assessmentHistory = [], 
  userRiskData = [],    
  federatedSessions = [],
  localAssessments = [],
  getRiskBadgeColor,
}) => {
  const navigate = useNavigate();
  const { data: mentalHealthData } = useMentalHealthData(profile?.community || "General");
 
  const getAllAssessments = () => {
    const allAssessments = [];
    
    // Add assessmentHistory (this seems to be where your data is)
    if (assessmentHistory && assessmentHistory.length > 0) {
      allAssessments.push(...assessmentHistory.map(assessment => ({
        ...assessment,
        source: 'history'
      })));
    }
    
    // Add federatedSessions
    if (federatedSessions && federatedSessions.length > 0) {
      allAssessments.push(...federatedSessions.map(session => ({
        id: session.session_id || session.id || `fed-${Date.now()}`,
        created_at: session.timestamp || session.created_at,
        timestamp: session.timestamp || session.created_at,
        risk_category: session.risk_category || session.predicted_risk_category,
        predicted_risk_category: session.predicted_risk_category || session.risk_category,
        assessment_type: session.assessment_type || 'full',
        risk_score: session.risk_score,
        risk_score_range: session.risk_score_range,
        model_used: session.model_used,
        source: 'federated'
      })));
    }
    
    // Add localAssessments
    if (localAssessments && localAssessments.length > 0) {
      allAssessments.push(...localAssessments.map(assessment => ({
        ...assessment,
        source: 'local'
      })));
    }
    
    // Sort by timestamp (most recent first)
    return allAssessments
      .filter(assessment => assessment.created_at || assessment.timestamp)
      .sort((a, b) => {
        const dateA = new Date(a.created_at || a.timestamp).getTime();
        const dateB = new Date(b.created_at || b.timestamp).getTime();
        return dateB - dateA;
      });
  };

  // Get the most recent assessment
  const getLastAssessment = () => {
    if (providedLastAssessment) return providedLastAssessment;
    
    const allAssessments = getAllAssessments();
    return allAssessments.length > 0 ? allAssessments[0] : null;
  };

  const lastAssessment = getLastAssessment();
  const allAssessments = getAllAssessments();

  const startAssessment = () => navigate('/assessment');
  const navigateToHistory = () => navigate('/history');

  // Helper function to get risk category from assessment
  const getRiskCategory = (assessment: any) => {
    return assessment?.predicted_risk_category || 
           assessment?.risk_category || 
           null;
  };

  // Helper function to get risk score display
  const getRiskScoreDisplay = (assessment: any) => {
    if (assessment?.risk_score) {
      return `Score: ${assessment.risk_score}`;
    }
    if (assessment?.risk_score_range) {
      const ranges = {
        'low': '0-5',
        'moderate': '5-10', 
        'high': '10-15',
        'severe': '15-20'
      };
      return `Range: ${ranges[assessment.risk_score_range as keyof typeof ranges] || assessment.risk_score_range}`;
    }
    return null;
  };

  return (
    <div className="space-y-8">
      {/* Main Action Cards */}
      <div className="text-center space-y-8">
        <div className="space-y-4">
          <h1 className="text-4xl font-bold">Welcome to Your Mental Health Journey</h1>
          <p className="text-xl text-muted-foreground">Choose how you'd like to check in today</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
          {/* Take Assessment */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={startAssessment}>
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Brain className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Take Assessment</h3>
              <p className="text-muted-foreground">Start your mental health check-in</p>
            </CardContent>
          </Card>

          {/* My Dashboard */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/user-dashboard')}>
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <BarChart3 className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">My Dashboard</h3>
              <p className="text-muted-foreground">View your progress & history</p>
            </CardContent>
          </Card>

          {/* Get Support */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => window.open('/support', '_blank')}>
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <MessageSquare className="h-8 w-8 text-orange-600" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Get Support</h3>
              <p className="text-muted-foreground">Access resources and help</p>
            </CardContent>
          </Card>
        </div>
      </div>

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
            {lastAssessment && getRiskCategory(lastAssessment) ? (
              <div className="space-y-2">
                <div className={`text-sm font-bold px-3 py-1 rounded-full text-center ${getRiskBadgeColor(getRiskCategory(lastAssessment))}`}>
                  {getRiskCategory(lastAssessment)}
                </div>
                {getRiskScoreDisplay(lastAssessment) && (
                  <p className="text-xs text-muted-foreground text-center">
                    {getRiskScoreDisplay(lastAssessment)}
                  </p>
                )}
                <p className="text-xs text-muted-foreground text-center">
                  Last assessed: {new Date(
                    lastAssessment.created_at || lastAssessment.timestamp
                  ).toLocaleDateString()}
                </p>
                <p className="text-xs text-gray-400 text-center">
                  Source: {lastAssessment.source || 'unknown'}
                </p>
              </div>
            ) : (
              <div className="text-center">
                <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No assessment yet</p>
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={startAssessment}
                  className="mt-2"
                >
                  Take Assessment
                </Button>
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
            <div className="text-2xl font-bold text-primary">
              {allAssessments.length}
            </div>
            <p className="text-xs text-muted-foreground">
              {allAssessments.length > 0 
                ? 'Keep tracking your progress' 
                : 'Start your mental health journey'}
            </p>
            {/* Show breakdown by source */}
            {allAssessments.length > 0 && (
              <div className="text-xs text-gray-500 mt-1">
                {assessmentHistory.length > 0 && `History: ${assessmentHistory.length} `}
                {federatedSessions.length > 0 && `Fed: ${federatedSessions.length} `}
                {localAssessments.length > 0 && `Local: ${localAssessments.length}`}
              </div>
            )}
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
                {(userRiskData[0]?.avg_risk_score || userRiskData[0]?.average_risk_score || 0) > 
                 (userRiskData[1]?.avg_risk_score || userRiskData[1]?.average_risk_score || 0) ? '↗️' : '↘️'}
              </div>
            ) : allAssessments.length >= 2 ? (
              <div className="text-2xl font-bold text-primary">
                {/* Simple trend based on last two assessments */}
                {(allAssessments[0]?.risk_score || 0) > (allAssessments[1]?.risk_score || 0) ? '↗️' : '↘️'}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">Need more data</div>
            )}
            <p className="text-xs text-muted-foreground">
              {(userRiskData.length >= 2 || allAssessments.length >= 2) 
                ? 'Based on recent assessments' 
                : 'Take more assessments to see trends'}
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
          {/* Mental Health Indicators Chart */}
          <MentalHealthIndicatorsChart data={mentalHealthData} />
          
          {/* Risk History Chart - Pass all assessment data */}
          <RiskHistoryChart 
            data={userRiskData}
            federatedSessions={federatedSessions}
            localAssessments={localAssessments}
            assessmentData={allAssessments} 
          />
          
          {/* Assessment History - Pass all assessment data */}
          <AssessmentHistoryList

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