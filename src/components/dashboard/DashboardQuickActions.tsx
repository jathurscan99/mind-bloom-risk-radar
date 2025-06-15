
import React from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Brain, TrendingUp, Users } from "lucide-react";

type DashboardQuickActionsProps = {
  startAssessment: () => void;
  navigateToHistory: () => void;
  navigateToResources: () => void;
};

const DashboardQuickActions: React.FC<DashboardQuickActionsProps> = ({
  startAssessment,
  navigateToHistory,
  navigateToResources,
}) => (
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
        <Button variant="outline" onClick={navigateToHistory} className="h-20 flex flex-col items-center justify-center">
          <TrendingUp className="h-6 w-6 mb-2" />
          View History
        </Button>
        <Button variant="outline" onClick={navigateToResources} className="h-20 flex flex-col items-center justify-center">
          <Users className="h-6 w-6 mb-2" />
          Resources
        </Button>
      </div>
    </CardContent>
  </Card>
);

export default DashboardQuickActions;
