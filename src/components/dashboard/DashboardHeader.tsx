
import React from "react";
import { Button } from "@/components/ui/button";
import { Brain, LogOut } from "lucide-react";

type DashboardHeaderProps = {
  profile: any;
  user: any;
  onLogout: () => void;
};

const DashboardHeader: React.FC<DashboardHeaderProps> = ({ profile, user, onLogout }) => (
  <header className="bg-white shadow-sm border-b">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between items-center h-16">
        <div className="flex items-center">
          <Brain className="h-8 w-8 text-blue-600 mr-3" />
          <h1 className="text-xl font-semibold text-gray-900">Mind Bloom Dashboard</h1>
        </div>
        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-600">Welcome, {profile?.full_name || user?.email}</span>
          <Button variant="outline" size="sm" onClick={onLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>
    </div>
  </header>
);

export default DashboardHeader;
