/* eslint-disable @typescript-eslint/no-explicit-any */

import React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, Brain, Users, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

type DashboardCardsProps = {
  lastAssessment: any;
  profile: any;
  assessmentHistory: any[];
  startAssessment: () => void;
  getRiskBadgeColor: (category: string) => string;
};

const DashboardCards: React.FC<DashboardCardsProps> = ({
  lastAssessment,
  profile,
  assessmentHistory,
  startAssessment,
  getRiskBadgeColor,
}) => (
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
              <span className={`text-sm font-semibold px-2.5 py-0.5 rounded-full ${getRiskBadgeColor(lastAssessment.predicted_risk_category || "Unknown")}`}>
                {lastAssessment.predicted_risk_category || "Processing..."}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Gender:</span>
              <span className="text-sm text-gray-600 capitalize">
                {lastAssessment.gender || "N/A"}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Occupation:</span>
              <span className="text-sm text-gray-600 capitalize">
                {lastAssessment.occupation || "N/A"}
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
              {profile?.community || "General"}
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
);

export default DashboardCards;
