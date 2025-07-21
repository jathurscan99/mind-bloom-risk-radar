
import React from "react";
import { Button } from "@/components/ui/button";
import { Brain, LogOut, BarChart3, Shield } from "lucide-react";
import { useNavigate } from "react-router-dom";

type DashboardHeaderProps = {
  profile: any;
  user: any;
  onLogout: () => void;
  isAdmin?: boolean;
  isCommunityLeader?: boolean;
};

const DashboardHeader: React.FC<DashboardHeaderProps> = ({ 
  profile, 
  user, 
  onLogout, 
  isAdmin, 
  isCommunityLeader 
}) => {
  const navigate = useNavigate();
  
  return (
    <header className="bg-white/80 backdrop-blur-sm border-b sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <Brain className="h-8 w-8 text-blue-600 mr-3" />
            <h1 className="text-xl font-semibold text-gray-900">Mental Wellbeing Compass</h1>
          </div>
          
          <div className="flex items-center space-x-6">
            <span className="text-sm text-gray-600">
              Welcome, {profile?.full_name || user?.email}
            </span>
            
            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => navigate('/user-dashboard')}
                className="flex items-center"
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                My Dashboard
              </Button>
              
              {(isAdmin || isCommunityLeader) && (
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => navigate('/admin-dashboard')}
                  className="flex items-center"
                >
                  <Shield className="h-4 w-4 mr-2" />
                  Admin Dashboard
                </Button>
              )}
              
              <Button variant="outline" size="sm" onClick={onLogout}>
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;
