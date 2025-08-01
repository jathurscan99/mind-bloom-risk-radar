import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Brain } from 'lucide-react';
import { AssessmentTypeSelector } from '@/components/assessment/AssessmentTypeSelector';
import { DailyAssessment } from '@/components/assessment/DailyAssessment';
import { WeeklyAssessment } from '@/components/assessment/WeeklyAssessment';
import { useBaselineData } from '@/hooks/useBaselineData';
import { useRiskContext } from '@/hooks/useRiskContext';
import type { AssessmentType, DailyData, WeeklyData, FullAssessmentData } from '@/types/assessment';
import type { Database } from '@/integrations/supabase/types';

const Assessment = () => {
  const [currentView, setCurrentView] = useState<'selector' | 'assessment'>('selector');
  const [assessmentType, setAssessmentType] = useState<AssessmentType | null>(null);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [lastAssessment, setLastAssessment] = useState<{ type: AssessmentType; date: string } | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { updateRiskLevel } = useRiskContext();
  
  const { baselineData, hasBaselineData } = useBaselineData(user?.id);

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
      
      setUser(user);
      
      // Get user profile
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
            gender: 'Male',
            occupation: 'Student'
          })
          .select()
          .single();
          
        if (!createError) {
          setProfile(newProfile);
        }
      } else {
        setProfile(profileData);
      }

      // Get last assessment info
      const { data: lastAssessmentData } = await supabase
        .from('assessments')
        .select('created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      if (lastAssessmentData && lastAssessmentData.length > 0) {
        setLastAssessment({
          type: 'full', // Default for now - could track assessment type in future
          date: lastAssessmentData[0].created_at
        });
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
      toast({
        title: "Error",
        description: "Failed to load user data. Please try refreshing the page.",
        variant: "destructive",
      });
    }
  };

  const handleTypeSelection = (type: AssessmentType) => {
    setAssessmentType(type);
    setCurrentView('assessment');
  };

  const handleBack = () => {
    setCurrentView('selector');
    setAssessmentType(null);
  };

  const calculateRiskScore = (data: DailyData | WeeklyData | FullAssessmentData): number => {
    let score = 0;
    
    // Mood swings scoring
    const moodScores = { 'Low': 0, 'Medium': 1, 'High': 2 };
    score += moodScores[data.mood_swings];
    
    // Yes/No/Maybe scoring for negative factors
    const negativeFields = ['growing_stress', 'coping_struggles', 'social_weakness'];
    negativeFields.forEach(field => {
      if (field in data) {
        const value = data[field as keyof typeof data] as Database['public']['Enums']['yes_no_maybe_type'];
        if (value === 'Yes') score += 2;
        else if (value === 'Maybe') score += 1;
      }
    });
    
    // Inverse scoring for positive factors
    if ('work_interest' in data) {
      const value = data.work_interest;
      if (value === 'No') score += 2;
      else if (value === 'Maybe') score += 1;
    }
    
    // Weekly data scoring
    if ('days_indoors' in data) {
      const indoorScores = {
        'Go out Every day': 0,
        '1-14 days': 1,
        '15-30 days': 2,
        '31-60 days': 3,
        'More than 2 months': 4
      };
      score += indoorScores[data.days_indoors];
    }
    
    if ('changes_habits' in data) {
      const value = data.changes_habits;
      if (value === 'Yes') score += 2;
      else if (value === 'Maybe') score += 1;
    }
    
    // Full assessment scoring (baseline data)
    if ('mental_health_history' in data) {
      const baselineFields = ['mental_health_history', 'family_history', 'mental_health_interview'];
      baselineFields.forEach(field => {
        const value = data[field as keyof typeof data] as Database['public']['Enums']['yes_no_maybe_type'];
        if (value === 'Yes') score += 2;
        else if (value === 'Maybe') score += 1;
      });
      
      // Care access (positive factor)
      if ('care_options' in data) {
        const value = data.care_options;
        if (value === 'No') score += 2;
        else if (value === 'Maybe') score += 1;
      }
      
      // Treatment (seeking treatment is positive)
      if ('treatment' in data && data.treatment === 'No') {
        score += 1;
      }
    }
    
    return score;
  };

  const getRiskCategory = (score: number): Database['public']['Enums']['risk_category_type'] => {
    if (score <= 5) return 'Low Risk';
    if (score <= 10) return 'Moderate Risk';
    if (score <= 15) return 'High Risk';
    return 'Severe Risk';
  };

  const handleAssessmentComplete = async (data: DailyData | WeeklyData) => {
    if (!user || !profile) {
      toast({
        title: "Error",
        description: "Please log in to submit your assessment.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Merge with baseline data for complete assessment
      const fullData: FullAssessmentData = {
        ...baselineData,
        ...data,
        // Ensure all required fields are present
        days_indoors: 'days_indoors' in data ? data.days_indoors : 'Go out Every day' as Database['public']['Enums']['days_indoors_type'],
        changes_habits: 'changes_habits' in data ? data.changes_habits : 'No' as Database['public']['Enums']['yes_no_maybe_type']
      };

      const riskScore = calculateRiskScore(fullData);
      const riskCategory = getRiskCategory(riskScore);
      
      // Update risk context for chatbot
      updateRiskLevel(riskCategory as any, riskScore, assessmentType);
      
      const assessmentData = {
        user_id: user.id,
        gender: profile.gender || 'Male',
        occupation: profile.occupation || 'Student',
        days_indoors: fullData.days_indoors,
        self_employed: fullData.self_employed,
        growing_stress: fullData.growing_stress,
        mood_swings: fullData.mood_swings,
        coping_struggles: fullData.coping_struggles,
        mental_health_history: fullData.mental_health_history,
        family_history: fullData.family_history,
        mental_health_interview: fullData.mental_health_interview,
        work_interest: fullData.work_interest,
        social_weakness: fullData.social_weakness,
        changes_habits: fullData.changes_habits,
        care_options: fullData.care_options,
        treatment: fullData.treatment,
        predicted_risk_category: riskCategory,
        assessment_type: assessmentType,
        risk_probabilities: { 
          score: riskScore, 
          assessmentType: assessmentType,
          hasBaselineData 
        }
      };

      const { error } = await supabase
        .from('assessments')
        .insert(assessmentData);

      if (error) throw error;

      toast({
        title: "Assessment Complete!",
        description: `Your ${assessmentType} assessment has been completed. Risk level: ${riskCategory}`,
      });

      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);

    } catch (error: any) {
      console.error('Assessment submission error:', error);
      toast({
        title: "Assessment failed",
        description: error.message || "An unexpected error occurred. Please try again.",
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
        // For now, use weekly assessment for full - can be extended later
        return (
          <WeeklyAssessment 
            onComplete={handleAssessmentComplete}
            onBack={handleBack}
          />
        );
      default:
        return null;
    }
  };

  if (currentView === 'assessment') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-secondary/20 py-8">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-center mb-8">
            <div className="flex items-center space-x-3">
              <Brain className="h-8 w-8 text-primary" />
              <h1 className="text-3xl font-bold">Mental Health Assessment</h1>
            </div>
          </div>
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
            <h1 className="text-3xl font-bold">Mental Health Assessment</h1>
          </div>
        </div>
        
        <AssessmentTypeSelector 
          onSelectType={handleTypeSelection}
          lastAssessment={lastAssessment}
        />
      </div>
    </div>
  );
};

export default Assessment;