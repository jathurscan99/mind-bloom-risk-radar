
import React from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Calendar, Brain } from "lucide-react";
import { Button } from "@/components/ui/button";

type AssessmentHistoryListProps = {
  assessmentHistory: any[];
  navigateToHistory: () => void;
  startAssessment: () => void;
  getRiskBadgeColor: (category: string) => string;
};

const AssessmentHistoryList: React.FC<AssessmentHistoryListProps> = ({
  assessmentHistory,
  navigateToHistory,
  startAssessment,
  getRiskBadgeColor,
}) => (
  <Card className="mb-8">
    <CardHeader>
      <CardTitle className="flex items-center">
        <span>
          <Calendar className="h-5 w-5 mr-2 text-blue-600" />
          Recent Assessment History
        </span>
      </CardTitle>
      <CardDescription>
        Your recent mental health assessments
      </CardDescription>
    </CardHeader>
    <CardContent>
      {assessmentHistory.length > 0 ? (
        <div className="space-y-3">
          {assessmentHistory.slice(0, 3).map((assessment) => (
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
          <Button variant="outline" size="sm" onClick={navigateToHistory} className="w-full mt-3">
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
);

export default AssessmentHistoryList;
