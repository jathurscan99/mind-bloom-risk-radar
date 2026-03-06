/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Brain, Loader2, AlertCircle, Shield, Database, Wifi, WifiOff } from 'lucide-react';
import { AssessmentTypeSelector } from '@/components/assessment/AssessmentTypeSelector';
import { DailyAssessment } from '@/components/assessment/DailyAssessment';
import { WeeklyAssessment } from '@/components/assessment/WeeklyAssessment';
import { FullAssessment } from '@/components/assessment/FullAssessment';
import { useBaselineData } from '@/hooks/useBaselineData';
import { useRiskContext } from '@/hooks/useRiskContext';
import { AssessmentData, useFederatedModel, PredictionResult } from '@/services/federatedModel';
import type { AssessmentType, DailyData, WeeklyData, FullAssessmentData } from '@/types/assessment';

// Helper functions for federated learning privacy
const hashString = async (str: string): Promise<string> => {
  const encoder = new TextEncoder();
  const data = encoder.encode(str);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

const generateSessionId = (): string => {
  return crypto.randomUUID();
};

const normalizeRiskCategory = (category: string): "Low Risk" | "Moderate Risk" | "High Risk" | "Severe Risk" => {
  const normalized = category.toLowerCase();
  if (normalized.includes('minimal') || normalized.includes('low')) return 'Low Risk';
  if (normalized.includes('moderate')) return 'Moderate Risk';
  if (normalized.includes('high')) return 'High Risk';
  if (normalized.includes('severe')) return 'Severe Risk';
  return 'Low Risk'; // Default fallback
};

// Mock user for offline mode
const createMockUser = () => {
  let mockUser = JSON.parse(sessionStorage.getItem('mockUser') || 'null');
  if (!mockUser) {
    mockUser = {
      id: `mock_user_${Date.now()}`,
      email: 'demo@example.com',
      created_at: new Date().toISOString()
    };
    sessionStorage.setItem('mockUser', JSON.stringify(mockUser));
  }
  return mockUser;
};

const createMockProfile = (userId: string) => {
  let mockProfile = JSON.parse(sessionStorage.getItem('mockProfile') || 'null');
  if (!mockProfile) {
    mockProfile = {
      id: userId,
      email: 'demo@example.com',
      Gender: 'Female',
      Occupation: 'Student',
      Community: 'Local'
    };
    sessionStorage.setItem('mockProfile', JSON.stringify(mockProfile));
  }
  return mockProfile;
};

const Assessment = () => {
  const [currentView, setCurrentView] = useState<'selector' | 'assessment'>('selector');
  const [assessmentType, setAssessmentType] = useState<AssessmentType | null>(null);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [lastAssessment, setLastAssessment] = useState<{ type: AssessmentType; date: string } | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  
  const navigate = useNavigate();
  const { toast } = useToast();
  const { updateRiskLevel } = useRiskContext();
  const { baselineData, hasBaselineData } = useBaselineData(user?.id);
  
  // Monitor online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  
  // Federated model integration with model mapping
  const modelMapping = {
    final_model: "/web_model/final_model_tfjs/model.json",
    final_preprocessor: "/web_model/mental_health_preprocessor.json",
    stage_models: {
      daily: "/web_model/daily_model_tfjs/model.json",
      weekly: "/web_model/weekly_model_tfjs/model.json",
      full: "/web_model/full_model_tfjs/model.json"
    },
    stage_preprocessors: {
      daily: "/web_model/daily_checkin_preprocessor.json",
      weekly: "/web_model/weekly_review_preprocessor.json",
      full: "/web_model/full_assessment_preprocessor.json"
    }
  };

  const { 
    daily: isDailyLoaded,
    weekly: isWeeklyLoaded,
    full: isFullLoaded,
    isInitialized,
    isLoading: isModelLoading, 
    calculateRiskScore: federatedCalculateRiskScore,
    getRiskCategory: federatedGetRiskCategory,
    isModelLoaded,
    error: modelError
  } = useFederatedModel(modelMapping, '/api/models/');

  useEffect(() => {
    getUser();
  }, []);

  const getUser = async () => {
    try {
      // Try to get authenticated user first
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        console.log('No authenticated user found, switching to offline mode');
        setIsOfflineMode(true);
        
        // Use mock user for offline development/demo
        const mockUser = createMockUser();
        const mockProfile = createMockProfile(mockUser.id);
        
        setUser(mockUser);
        setProfile(mockProfile);
        
        // Get last assessment from local storage
        const userAssessments = JSON.parse(localStorage.getItem(`user_assessments_${mockUser.id}`) || '[]');
        if (userAssessments.length > 0) {
          const lastAssessmentData = userAssessments[userAssessments.length - 1];
          setLastAssessment({
            type: lastAssessmentData.assessment_type,
            date: lastAssessmentData.timestamp
          });
        }
        
        toast({
          title: "Offline Mode Active",
          description: "Working in offline mode with local storage. All data will be processed locally.",
        });
        
        return;
      }
      
      setUser(user);
      
      // Try to get user profile
      try {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();
        
        if (profileError) {
          const { data: newProfile, error: createError } = await supabase
            .from('profiles')
            .insert({
              id: user.id,
              email: user.email || '',
              Gender: 'Female',
              Occupation: 'Student'
            })
            .select()
            .single();
            
          if (!createError) {
            setProfile(newProfile);
          } else {
            throw createError;
          }
        } else {
          setProfile(profileData);
        }

        // Get last assessment info from federated_sessions
        const { data: lastSessionData } = await supabase
          .from('federated_sessions')
          .select('created_at, assessment_type')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1);

        if (lastSessionData && lastSessionData.length > 0) {
          setLastAssessment({
            type: lastSessionData[0].assessment_type as AssessmentType,
            date: lastSessionData[0].created_at
          });
        }
        
      } catch (profileError) {
        console.warn('Failed to fetch profile from database, using local data:', profileError);
        
        // Fallback to mock profile if database is unavailable
        const mockProfile = createMockProfile(user.id);
        setProfile(mockProfile);
        setIsOfflineMode(true);
        
        toast({
          title: "Limited Connectivity",
          description: "Using local profile data. Assessment will work in offline mode.",
          variant: "default",
        });
      }
      
    } catch (error) {
      console.error('Error during user setup:', error);
      
      // Complete fallback to offline mode
      setIsOfflineMode(true);
      const mockUser = createMockUser();
      const mockProfile = createMockProfile(mockUser.id);
      
      setUser(mockUser);
      setProfile(mockProfile);
      
      toast({
        title: "Offline Mode",
        description: "Working in offline mode. All assessments will be processed and stored locally.",
        variant: "default",
      });
    }
  };

  const handleTypeSelection = (type: AssessmentType) => {
    // Check if the required model for this assessment type is loaded
    const isRequiredModelLoaded = isModelLoaded(type);
    
    if (!isRequiredModelLoaded && !isModelLoading) {
      toast({
        title: "Model Not Available",
        description: `The ${type} assessment model is not loaded. Please wait for models to load or refresh the page.`,
        variant: "destructive",
      });
      return;
    }
    
    setAssessmentType(type);
    setCurrentView('assessment');
  };

  const handleBack = () => {
    setCurrentView('selector');
    setAssessmentType(null);
  };

  // Store federated metadata offline when database is unavailable
  const storeFederatedMetadataOffline = (metadata: any) => {
    try {
      const offlineMetadataKey = `federated_metadata_${user.id}`;
      const existingMetadata = JSON.parse(localStorage.getItem(offlineMetadataKey) || '[]');
      
      existingMetadata.push({
        ...metadata,
        stored_offline: true,
        stored_at: new Date().toISOString()
      });
      
      // Keep last 50 metadata entries
      const limitedMetadata = existingMetadata.slice(-50);
      localStorage.setItem(offlineMetadataKey, JSON.stringify(limitedMetadata));
      
      console.log('Federated metadata stored offline for user:', user.id);
      return true;
    } catch (error) {
      console.warn('Failed to store metadata offline:', error);
      return false;
    }
  };

  // Updated function to save assessment data with user-specific keys
  const saveAssessmentLocally = (
    assessmentData: any, 
    riskScore: number, 
    riskCategory: string, 
    modelUsed: string,
    assessmentType: AssessmentType,
    userId: string
  ) => {
    try {
      const getFilteredResponses = (data: any, type: AssessmentType) => {
        const baseResponses = {
          mood_swings: data.Mood_Swings || data.mood_swings,
          growing_stress: data.Growing_Stress || data.growing_stress,
          coping_struggles: data.Coping_Struggles || data.coping_struggles,
          work_interest: data.Work_Interest || data.work_interest,
          social_weakness: data.Social_Weakness || data.social_weakness 
        };
  
        switch (type) {
          case 'daily':
            return baseResponses;
  
          case 'weekly':
            return {
              ...baseResponses,
              days_indoors: data.Days_Indoors || data.days_indoors,
              changes_habits: data.Changes_Habits || data.changes_habits 
            };
  
          case 'full':
            return {
              ...baseResponses,
              days_indoors: data.Days_Indoors || data.days_indoors, 
              changes_habits: data.Changes_Habits || data.changes_habits,
              mental_health_history: data.Mental_Health_History || data.mental_health_history,
              family_history: data.family_history,
              mental_health_interview: data.mental_health_interview,
              care_options: data.care_options,
              treatment: data.treatment,
              self_employed: data.self_employed,
            };
  
          default:
            return baseResponses;
        }
      };
  
      const filteredResponses = getFilteredResponses(assessmentData, assessmentType);
  
      const localAssessmentData = {
        id: generateSessionId(),
        timestamp: new Date().toISOString(),
        assessment_type: assessmentType,
        responses: filteredResponses,
        risk_score: riskScore,
        risk_category: riskCategory,
        model_used: modelUsed,
        has_baseline: hasBaselineData,
        userId: userId,
        user_id: userId,
        offline_mode: isOfflineMode,
        network_status: isOnline ? 'online' : 'offline'
      };
      
      // Store in user-specific browser storage keys
      const userSpecificKey = `user_assessments_${userId}`;
      const existingAssessments = JSON.parse(localStorage.getItem(userSpecificKey) || '[]');
      existingAssessments.push(localAssessmentData);
      
      // Keep only last 20 assessments per user
      const recentAssessments = existingAssessments.slice(-20);
      localStorage.setItem(userSpecificKey, JSON.stringify(recentAssessments));
      
      // Also store in legacy key for backward compatibility
      try {
        const legacyAssessments = JSON.parse(localStorage.getItem('user_assessments') || '[]');
        const otherUsersAssessments = legacyAssessments.filter((assessment: any) => 
          assessment.userId !== userId && assessment.user_id !== userId
        );
        
        otherUsersAssessments.push(localAssessmentData);
        const limitedAssessments = otherUsersAssessments.slice(-50);
        localStorage.setItem('user_assessments', JSON.stringify(limitedAssessments));
      } catch (error) {
        console.warn('Failed to update legacy storage:', error);
      }
      
      console.log(`Assessment saved locally for user ${userId} (${isOfflineMode ? 'offline' : 'online'} mode)`);
      
      // Store by assessment type with user ID
      const typeSpecificKey = `${assessmentType}_assessments_${userId}`;
      const typeSpecificAssessments = JSON.parse(localStorage.getItem(typeSpecificKey) || '[]');
      typeSpecificAssessments.push(localAssessmentData);
      const recentTypeAssessments = typeSpecificAssessments.slice(-10);
      localStorage.setItem(typeSpecificKey, JSON.stringify(recentTypeAssessments));
    
      return localAssessmentData;
    } catch (error) {
      console.warn('Failed to save assessment locally:', error);
      return null;
    }
  };

  const handleAssessmentComplete = async (data: DailyData | WeeklyData | FullAssessmentData) => {
    if (!user || !profile) {
      toast({
        title: "Error",
        description: "User data not available. Please refresh the page.",
        variant: "destructive",
      });
      return;
    }

    // Check if required model is available
    if (!isModelLoaded(assessmentType) && !isInitialized) {
      toast({
        title: "Model Not Available",
        description: "The federated learning model is not loaded. Please wait for the model to load and try again.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Merge with baseline data for complete assessment
      const assessmentData: AssessmentData = {
        ...data,
        ...profile,
      };

      let riskScore: number;
      let riskCategory: string;
      let modelUsed: string;
      let confidence: number = 0.8;

      const isSpecificModelLoaded = isModelLoaded(assessmentType!);
      
      if (isSpecificModelLoaded) {
        const predictionResult: PredictionResult = await federatedCalculateRiskScore(assessmentData, assessmentType!);
        
        riskScore = predictionResult.risk_score;
        riskCategory = predictionResult.risk_category;
        confidence = predictionResult.confidence;
        
        modelUsed = `federated_${assessmentType}`;
        
        toast({
          title: "Federated AI Model Active",
          description: `Processing ${assessmentType} assessment locally with privacy protection.`,
        });
      } else if (isInitialized) {
        const predictionResult: PredictionResult = await federatedCalculateRiskScore(assessmentData, 'full');
        
        riskScore = predictionResult.risk_score;
        riskCategory = predictionResult.risk_category;
        confidence = predictionResult.confidence;
        
        modelUsed = 'federated_general';
        
        toast({
          title: "General Federated Model",
          description: "Processing assessment locally with privacy protection.",
        });
      } else {
        throw new Error("No federated learning models are available. Please wait for models to load.");
      }
      
      // Update local risk context for chatbot and dashboard
      updateRiskLevel(riskCategory as any, riskScore, assessmentType!);
      
      // Save assessment locally for user's own tracking
      const savedAssessment = saveAssessmentLocally(
        assessmentData, 
        riskScore, 
        riskCategory, 
        modelUsed,
        assessmentType!,
        user.id
      );

      if (savedAssessment) {
        console.log('Assessment structure saved for user:', user.id, {
          type: savedAssessment.assessment_type,
          responseFields: Object.keys(savedAssessment.responses),
          responseCount: Object.keys(savedAssessment.responses).length,
          mode: isOfflineMode ? 'offline' : 'online'
        });
      }
     
      const sessionId = generateSessionId();
      const deviceHash = await hashString(navigator.userAgent + navigator.language);
      
      const federatedMetadata = {
        user_id: user.id,
        session_id: sessionId,
        assessment_type: assessmentType,
        created_at: new Date().toISOString(),
        community: profile.Community || 'None',
        risk_category: normalizeRiskCategory(riskCategory),
        risk_score_range: riskScore <= 5 ? 'low' : riskScore <= 10 ? 'moderate' : riskScore <= 15 ? 'high' : 'severe',
        model_version: 'federated_v1',
        model_used: modelUsed,
        confidence_level: confidence > 0.8 ? 'high' : confidence > 0.6 ? 'medium' : 'low',
        has_baseline: hasBaselineData,
        processing_info: {
          device_hash: deviceHash.substring(0, 8), 
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          language: navigator.language,
          model_load_time: Date.now(), 
          features_processed: Object.keys(assessmentData).length
        }
      };

      // Try to store federated metadata in database, fallback to local storage
      let metadataStored = false;
      
      if (!isOfflineMode && isOnline) {
        try {
          const { error } = await supabase
            .from('federated_sessions')
            .insert(federatedMetadata);

          if (!error) {
            metadataStored = true;
            console.log('Federated metadata successfully stored in database');
          } else {
            throw error;
          }
        } catch (error) {
          console.warn('Failed to store federated metadata in database:', error);
          metadataStored = storeFederatedMetadataOffline(federatedMetadata);
        }
      } else {
        metadataStored = storeFederatedMetadataOffline(federatedMetadata);
      }

      // Show appropriate success message
      if (metadataStored) {
        const mode = isOfflineMode || !isOnline ? 'offline' : 'online';
        toast({
          title: "Assessment Complete",
          description: `Your ${assessmentType} assessment processed locally (${mode} mode). Risk level: ${riskCategory}`,
        });
      } else {
        toast({
          title: "Assessment Complete (Local Only)",
          description: `Your ${assessmentType} assessment processed locally. Risk level: ${riskCategory}. Data saved to local storage only.`,
        });
      }

      // Log federated learning compliance
      console.log('Federated Learning Process Complete:', {
        session_id: sessionId,
        user_id: user.id,
        mode: isOfflineMode ? 'offline' : 'online',
        network_status: isOnline ? 'online' : 'offline',
        data_privacy: 'Raw responses never stored centrally',
        local_processing: 'All inference done on client device',
        metadata_storage: metadataStored ? 'stored' : 'failed',
        local_storage_key: `user_assessments_${user.id}`
      });

      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);

    } catch (error: any) {
      console.error('Federated assessment error:', error);
      toast({
        title: "Assessment Failed",
        description: error.message || "Local processing failed. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const renderAssessment = () => {
    if (!assessmentType) return null;

    switch (assessmentType) {
      case 'daily':
        return (
          <DailyAssessment 
            onComplete={handleAssessmentComplete}
            onBack={handleBack}
          />
        );
      case 'weekly':
        return (
          <WeeklyAssessment 
            onComplete={handleAssessmentComplete}
            onBack={handleBack}
          />
        );
      case 'full':
        return (
          <FullAssessment
            onComplete={handleAssessmentComplete}
            onBack={handleBack}
          />
        );
      default:
        return null;
    }
  };

  // Enhanced model status with federated learning and connectivity indicators
  const renderModelStatus = () => {
    if (isModelLoading) {
      return (
        <div className="flex items-center justify-center mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <Loader2 className="h-4 w-4 animate-spin mr-2 text-blue-600" />
          <span className="text-sm text-blue-800">Loading Federated Learning Models...</span>
        </div>
      );
    }
    
    if (modelError) {
      return (
        <div className="flex items-center justify-center mb-4 p-3 bg-red-50 rounded-lg border border-red-200">
          <AlertCircle className="h-4 w-4 mr-2 text-red-600" />
          <span className="text-sm text-red-800">Failed to load federated learning models. Please refresh the page.</span>
        </div>
      );
    }
    
    const getModelStatusText = () => {
      const loadedModels = [];
      if (isDailyLoaded) loadedModels.push('Daily');
      if (isWeeklyLoaded) loadedModels.push('Weekly');
      if (isFullLoaded) loadedModels.push('Full');
      
      if (loadedModels.length === 0 && !isInitialized) {
        return "No Federated Models Available";
      }
      
      if (loadedModels.length > 0) {
        return `Federated Models Active: ${loadedModels.join(', ')}`;
      }
      
      return "General Federated Model Ready";
    };
    
    const getStatusColor = () => {
      if (isDailyLoaded || isWeeklyLoaded || isFullLoaded) {
        return "green";
      }
      if (isInitialized) {
        return "yellow";
      }
      return "red";
    };
    
    const statusColor = getStatusColor();
    const statusText = getModelStatusText();
    
    return (
      <div className="space-y-2">
        {/* Connectivity Status */}
        <div className={`flex items-center justify-center p-2 rounded-lg border ${
          isOnline 
            ? 'bg-green-50 border-green-200' 
            : 'bg-orange-50 border-orange-200'
        }`}>
          {isOnline ? (
            <Wifi className="h-4 w-4 mr-2 text-green-600" />
          ) : (
            <WifiOff className="h-4 w-4 mr-2 text-orange-600" />
          )}
          <span className={`text-xs ${isOnline ? 'text-green-800' : 'text-orange-800'}`}>
            {isOnline ? 'Online Mode' : 'Offline Mode'} 
            {isOfflineMode && ' (Local Processing Only)'}
          </span>
        </div>

        {/* Model Status */}
        <div className={`flex items-center justify-center p-3 bg-${statusColor}-50 rounded-lg border border-${statusColor}-200`}>
          <div className={`h-2 w-2 bg-${statusColor}-500 rounded-full mr-2`}></div>
          <span className={`text-sm text-${statusColor}-800`}>{statusText}</span>
          {assessmentType && (
            <span className={`text-xs text-${statusColor}-600 ml-2`}>
              ({assessmentType} assessment)
            </span>
          )}
        </div>
        
        {/* Privacy Status */}
        {(isInitialized || isDailyLoaded || isWeeklyLoaded || isFullLoaded) && (
          <div className="flex items-center justify-center p-2 bg-green-50 rounded-lg border border-green-200">
            <Shield className="h-4 w-4 mr-2 text-green-600" />
            <span className="text-xs text-green-800">
              Privacy Protected: Data processed locally, responses stored per user ID
            </span>
          </div>
        )}
        
        {/* User Info */}
        {/*{user && (
          <div className="flex items-center justify-center p-2 bg-gray-50 rounded-lg border border-gray-200">
            <Database className="h-4 w-4 mr-2 text-gray-600" />
            <span className="text-xs text-gray-800">
              User: {user.email} | Storage: user_assessments_{user.id.substring(0, 8)}...
              {isOfflineMode && ' | Demo Mode'}
            </span>
          </div>
        )}*/}
      </div>
    );
  };

  // Show warning if no models are available
  const shouldShowWarning = !isModelLoading && !isInitialized && !isDailyLoaded && !isWeeklyLoaded && !isFullLoaded;

  if (currentView === 'assessment') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-secondary/20 py-8">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center mb-8">
            <div className="flex items-center space-x-3">
              <Brain className="h-8 w-8 text-primary" />
              <h1 className="text-3xl font-bold">
                Federated Learning Assessment
                {isOfflineMode && <span className="text-lg text-orange-600 ml-2">(Offline Mode)</span>}
              </h1>
            </div>
          </div>
          {renderModelStatus()}
          {renderAssessment()}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary/20 py-8">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center space-x-3">
            <Brain className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">
              Mental Health Assessment
              {isOfflineMode && <span className="text-lg text-orange-600 ml-2">(Offline Mode)</span>}
            </h1>
          </div>
        </div>
        
        
        {/* Federated Learning Info */}
        {(isInitialized || isDailyLoaded || isWeeklyLoaded || isFullLoaded) && (
          <div className="flex items-center justify-center mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <Database className="h-5 w-5 mr-3 text-blue-600" />
            <div className="text-sm text-blue-800">
              <p className="font-medium">Federated Learning Active</p>
              <p>
                Your responses are processed locally and stored per user ID. 
                {isOfflineMode 
                  ? ' Working in offline mode - all data stored locally.' 
                  : ' Only anonymized metadata is collected for model improvement.'
                }
              </p>
            </div>
          </div>
        )}
        
        {/* Offline Mode Info */}
        {isOfflineMode && (
          <div className="flex items-center justify-center mb-6 p-4 bg-orange-50 rounded-lg border border-orange-200">
            <WifiOff className="h-5 w-5 mr-3 text-orange-600" />
            <div className="text-sm text-orange-800">
              <p className="font-medium">Offline Mode Active</p>
              <p>
                You're working in offline/demo mode. All assessments will be processed locally and stored in your browser. 
                No data will be sent to external servers.
              </p>
            </div>
          </div>
        )}
        
        {shouldShowWarning && (
          <div className="flex items-center justify-center mb-6 p-4 bg-amber-50 rounded-lg border border-amber-200">
            <AlertCircle className="h-5 w-5 mr-3 text-amber-600" />
            <div className="text-sm text-amber-800">
              <p className="font-medium">Federated Learning Models Required</p>
              <p>Assessment is only available when federated learning models are loaded. Please wait or refresh the page.</p>
            </div>
          </div>
        )}
        
        <AssessmentTypeSelector 
          onSelectType={handleTypeSelection}
          lastAssessment={lastAssessment}
          disabled={shouldShowWarning}
        />
      </div>
    </div>
  );
};

export default Assessment;