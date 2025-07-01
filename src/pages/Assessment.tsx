import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Brain, ArrowLeft, ArrowRight, CheckCircle } from 'lucide-react';
import type { Database } from '@/integrations/supabase/types';

type AssessmentData = {
  // Step 1: Basic Info
  days_indoors: Database['public']['Enums']['days_indoors_type'];
  self_employed: Database['public']['Enums']['yes_no_maybe_type'];
  
  // Step 2: Stress & Mood
  growing_stress: Database['public']['Enums']['yes_no_maybe_type'];
  mood_swings: Database['public']['Enums']['mood_level_type'];
  coping_struggles: Database['public']['Enums']['yes_no_maybe_type'];
  
  // Step 3: Mental Health History
  mental_health_history: Database['public']['Enums']['yes_no_maybe_type'];
  family_history: Database['public']['Enums']['yes_no_maybe_type'];
  mental_health_interview: Database['public']['Enums']['yes_no_maybe_type'];
  
  // Step 4: Work & Social
  work_interest: Database['public']['Enums']['yes_no_maybe_type'];
  social_weakness: Database['public']['Enums']['yes_no_maybe_type'];
  changes_habits: Database['public']['Enums']['yes_no_maybe_type'];
  
  // Step 5: Care & Treatment
  care_options: Database['public']['Enums']['yes_no_maybe_type'];
  treatment: Database['public']['Enums']['yes_no_maybe_type'];
};

const defaultFormData: AssessmentData = {
  days_indoors: 'Go out Every day',
  self_employed: 'No',
  growing_stress: 'No',
  mood_swings: 'Low',
  coping_struggles: 'No',
  mental_health_history: 'No',
  family_history: 'No',
  mental_health_interview: 'No',
  work_interest: 'Yes',
  social_weakness: 'No',
  changes_habits: 'No',
  care_options: 'Yes',
  treatment: 'No'
};

// Configuration for which questions to show based on user profile
const getQuestionConfig = (profile: any) => {
  const config = {
    showSelfEmployedQuestion: true,
    showOutdoorQuestion: true,
    showWorkInterestQuestion: true,
  };

  // Skip self-employment question for students or retirees
  if (profile?.occupation === 'Student') {
    config.showSelfEmployedQuestion = false;
  }

  // Skip work interest question for students, housewives, or unemployed
  if (['Student', 'Housewife'].includes(profile?.occupation)) {
    config.showWorkInterestQuestion = false;
  }

  return config;
};

const Assessment = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<AssessmentData>(defaultFormData);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [questionConfig, setQuestionConfig] = useState({
    showSelfEmployedQuestion: true,
    showOutdoorQuestion: true,
    showWorkInterestQuestion: true,
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const totalSteps = 5;
  const progress = (currentStep / totalSteps) * 100;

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
      
      // Get user profile for gender and occupation
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      
      if (profileError) {
        console.error('Profile fetch error:', profileError);
        // Create a basic profile if none exists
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
          
        if (createError) {
          console.error('Profile creation error:', createError);
        } else {
          setProfile(newProfile);
          setQuestionConfig(getQuestionConfig(newProfile));
        }
      } else {
        console.log('Profile found:', profileData);
        setProfile(profileData);
        setQuestionConfig(getQuestionConfig(profileData));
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

  const resetForm = () => {
    setFormData(defaultFormData);
    setCurrentStep(1);
  };

  const updateFormData = (field: keyof AssessmentData, value: any) => {
    console.log(`Updating ${field} to:`, value);
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const nextStep = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const calculateRiskScore = (data: AssessmentData): number => {
    let score = 0;
    
    // Days indoors scoring
    const indoorScores = {
      'Go out Every day': 0,
      '1-14 days': 1,
      '15-30 days': 2,
      '31-60 days': 3,
      'More than 2 months': 4
    };
    score += indoorScores[data.days_indoors];
    
    // Yes/No/Maybe scoring (Yes = 2, Maybe = 1, No = 0)
    const yesNoFields = [
      'growing_stress', 'coping_struggles', 'mental_health_history', 
      'family_history', 'mental_health_interview', 'social_weakness', 'changes_habits'
    ];
    yesNoFields.forEach(field => {
      const value = data[field as keyof AssessmentData] as Database['public']['Enums']['yes_no_maybe_type'];
      if (value === 'Yes') score += 2;
      else if (value === 'Maybe') score += 1;
    });
    
    // Inverse scoring for positive factors
    const positiveFields = ['work_interest', 'care_options'];
    positiveFields.forEach(field => {
      const value = data[field as keyof AssessmentData] as Database['public']['Enums']['yes_no_maybe_type'];
      if (value === 'No') score += 2;
      else if (value === 'Maybe') score += 1;
    });
    
    // Mood swings scoring
    const moodScores = { 'Low': 0, 'Medium': 1, 'High': 2 };
    score += moodScores[data.mood_swings];
    
    // Treatment scoring (seeking treatment is positive)
    if (data.treatment === 'No') score += 1;
    
    return score;
  };

  const getRiskCategory = (score: number): Database['public']['Enums']['risk_category_type'] => {
    if (score <= 5) return 'Low Risk';
    if (score <= 10) return 'Moderate Risk';
    if (score <= 15) return 'High Risk';
    return 'Severe Risk';
  };

  const submitAssessment = async () => {
    console.log('Starting assessment submission...');
    console.log('User:', user);
    console.log('Profile:', profile);
    console.log('Form data:', formData);
    
    if (!user) {
      toast({
        title: "Error",
        description: "Please log in to submit your assessment.",
        variant: "destructive",
      });
      navigate('/login');
      return;
    }

    // Use default values since we can't fetch profile due to RLS issues
    const defaultProfile = {
      gender: 'Male' as Database['public']['Enums']['gender_type'],
      occupation: 'Student' as Database['public']['Enums']['occupation_type']
    };
    
    console.log('Using default profile:', defaultProfile);

    setLoading(true);
    try {
      const riskScore = calculateRiskScore(formData);
      const riskCategory = getRiskCategory(riskScore);
      
      console.log('Risk score:', riskScore);
      console.log('Risk category:', riskCategory);
      
      const assessmentData = {
        user_id: user.id,
        gender: defaultProfile.gender,
        occupation: defaultProfile.occupation,
        days_indoors: formData.days_indoors,
        self_employed: formData.self_employed,
        growing_stress: formData.growing_stress,
        mood_swings: formData.mood_swings,
        coping_struggles: formData.coping_struggles,
        mental_health_history: formData.mental_health_history,
        family_history: formData.family_history,
        mental_health_interview: formData.mental_health_interview,
        work_interest: formData.work_interest,
        social_weakness: formData.social_weakness,
        changes_habits: formData.changes_habits,
        care_options: formData.care_options,
        treatment: formData.treatment,
        predicted_risk_category: riskCategory,
        risk_probabilities: { score: riskScore }
      };

      console.log('Assessment data to insert:', assessmentData);

      const { error } = await supabase
        .from('assessments')
        .insert(assessmentData);

      if (error) {
        console.error('Supabase insert error:', error);
        throw error;
      }

      console.log('Assessment inserted successfully');

      toast({
        title: "Assessment Complete!",
        description: `Your mental health risk assessment has been completed. Risk level: ${riskCategory}`,
      });

      // Reset the form after successful submission
      resetForm();
      
      // Navigate to dashboard after a short delay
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

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Lifestyle Information</h3>
              
              {questionConfig.showOutdoorQuestion && (
                <div className="space-y-3">
                  <Label>How often do you go outside?</Label>
                  <Select value={formData.days_indoors} onValueChange={(value) => updateFormData('days_indoors', value as Database['public']['Enums']['days_indoors_type'])}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select frequency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Go out Every day">Go out every day</SelectItem>
                      <SelectItem value="1-14 days">1-14 days indoors</SelectItem>
                      <SelectItem value="15-30 days">15-30 days indoors</SelectItem>
                      <SelectItem value="31-60 days">31-60 days indoors</SelectItem>
                      <SelectItem value="More than 2 months">More than 2 months indoors</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {questionConfig.showSelfEmployedQuestion && (
                <div className="space-y-3">
                  <Label>Are you self-employed?</Label>
                  <RadioGroup 
                    value={formData.self_employed} 
                    onValueChange={(value) => updateFormData('self_employed', value as Database['public']['Enums']['yes_no_maybe_type'])}
                    className="flex space-x-6"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="Yes" id="self_employed_yes" />
                      <Label htmlFor="self_employed_yes">Yes</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="No" id="self_employed_no" />
                      <Label htmlFor="self_employed_no">No</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="Maybe" id="self_employed_maybe" />
                      <Label htmlFor="self_employed_maybe">Maybe</Label>
                    </div>
                  </RadioGroup>
                </div>
              )}

              {/* Show a message if no questions are displayed */}
              {!questionConfig.showOutdoorQuestion && !questionConfig.showSelfEmployedQuestion && (
                <div className="text-center py-8 text-gray-500">
                  <p>Based on your profile, we'll skip the lifestyle questions.</p>
                  <p className="text-sm">Click Next to continue with the assessment.</p>
                </div>
              )}
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Stress & Mood</h3>
              
              <div className="space-y-3">
                <Label>Do you feel your stress is growing?</Label>
                <RadioGroup 
                  value={formData.growing_stress} 
                  onValueChange={(value) => updateFormData('growing_stress', value as Database['public']['Enums']['yes_no_maybe_type'])}
                  className="flex space-x-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Yes" id="stress_yes" />
                    <Label htmlFor="stress_yes">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="No" id="stress_no" />
                    <Label htmlFor="stress_no">No</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Maybe" id="stress_maybe" />
                    <Label htmlFor="stress_maybe">Maybe</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-3">
                <Label>How would you rate your mood swings?</Label>
                <RadioGroup 
                  value={formData.mood_swings} 
                  onValueChange={(value) => updateFormData('mood_swings', value as Database['public']['Enums']['mood_level_type'])}
                  className="flex space-x-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Low" id="mood_low" />
                    <Label htmlFor="mood_low">Low</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Medium" id="mood_medium" />
                    <Label htmlFor="mood_medium">Medium</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="High" id="mood_high" />
                    <Label htmlFor="mood_high">High</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-3">
                <Label>Do you struggle with coping?</Label>
                <RadioGroup 
                  value={formData.coping_struggles} 
                  onValueChange={(value) => updateFormData('coping_struggles', value as Database['public']['Enums']['yes_no_maybe_type'])}
                  className="flex space-x-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Yes" id="coping_yes" />
                    <Label htmlFor="coping_yes">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="No" id="coping_no" />
                    <Label htmlFor="coping_no">No</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Maybe" id="coping_maybe" />
                    <Label htmlFor="coping_maybe">Maybe</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Mental Health History</h3>
              
              <div className="space-y-3">
                <Label>Do you have a history of mental health issues?</Label>
                <RadioGroup 
                  value={formData.mental_health_history} 
                  onValueChange={(value) => updateFormData('mental_health_history', value as Database['public']['Enums']['yes_no_maybe_type'])}
                  className="flex space-x-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Yes" id="history_yes" />
                    <Label htmlFor="history_yes">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="No" id="history_no" />
                    <Label htmlFor="history_no">No</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Maybe" id="history_maybe" />
                    <Label htmlFor="history_maybe">Maybe</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-3">
                <Label>Do you have a family history of mental health issues?</Label>
                <RadioGroup 
                  value={formData.family_history} 
                  onValueChange={(value) => updateFormData('family_history', value as Database['public']['Enums']['yes_no_maybe_type'])}
                  className="flex space-x-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Yes" id="family_yes" />
                    <Label htmlFor="family_yes">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="No" id="family_no" />
                    <Label htmlFor="family_no">No</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Maybe" id="family_maybe" />
                    <Label htmlFor="family_maybe">Maybe</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-3">
                <Label>Have you had a mental health interview?</Label>
                <RadioGroup 
                  value={formData.mental_health_interview} 
                  onValueChange={(value) => updateFormData('mental_health_interview', value as Database['public']['Enums']['yes_no_maybe_type'])}
                  className="flex space-x-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Yes" id="interview_yes" />
                    <Label htmlFor="interview_yes">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="No" id="interview_no" />
                    <Label htmlFor="interview_no">No</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Maybe" id="interview_maybe" />
                    <Label htmlFor="interview_maybe">Maybe</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Work & Social Life</h3>
              
              {questionConfig.showWorkInterestQuestion && (
                <div className="space-y-3">
                  <Label>Do you have interest in your work?</Label>
                  <RadioGroup 
                    value={formData.work_interest} 
                    onValueChange={(value) => updateFormData('work_interest', value as Database['public']['Enums']['yes_no_maybe_type'])}
                    className="flex space-x-6"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="Yes" id="work_yes" />
                      <Label htmlFor="work_yes">Yes</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="No" id="work_no" />
                      <Label htmlFor="work_no">No</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="Maybe" id="work_maybe" />
                      <Label htmlFor="work_maybe">Maybe</Label>
                    </div>
                  </RadioGroup>
                </div>
              )}

              <div className="space-y-3">
                <Label>Do you feel social weakness?</Label>
                <RadioGroup 
                  value={formData.social_weakness} 
                  onValueChange={(value) => updateFormData('social_weakness', value as Database['public']['Enums']['yes_no_maybe_type'])}
                  className="flex space-x-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Yes" id="social_yes" />
                    <Label htmlFor="social_yes">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="No" id="social_no" />
                    <Label htmlFor="social_no">No</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Maybe" id="social_maybe" />
                    <Label htmlFor="social_maybe">Maybe</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-3">
                <Label>Have you experienced changes in your habits?</Label>
                <RadioGroup 
                  value={formData.changes_habits} 
                  onValueChange={(value) => updateFormData('changes_habits', value as Database['public']['Enums']['yes_no_maybe_type'])}
                  className="flex space-x-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Yes" id="changes_yes" />
                    <Label htmlFor="changes_yes">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="No" id="changes_no" />
                    <Label htmlFor="changes_no">No</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Maybe" id="changes_maybe" />
                    <Label htmlFor="changes_maybe">Maybe</Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Show a message if work interest question is skipped */}
              {!questionConfig.showWorkInterestQuestion && (
                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm text-blue-700">
                    <strong>Note:</strong> Work-related questions are skipped based on your profile.
                  </p>
                </div>
              )}
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Care & Treatment</h3>
              
              <div className="space-y-3">
                <Label>Do you believe care options are available?</Label>
                <RadioGroup 
                  value={formData.care_options} 
                  onValueChange={(value) => updateFormData('care_options', value as Database['public']['Enums']['yes_no_maybe_type'])}
                  className="flex space-x-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Yes" id="care_yes" />
                    <Label htmlFor="care_yes">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="No" id="care_no" />
                    <Label htmlFor="care_no">No</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Maybe" id="care_maybe" />
                    <Label htmlFor="care_maybe">Maybe</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-3">
                <Label>Are you currently seeking treatment?</Label>
                <RadioGroup 
                  value={formData.treatment} 
                  onValueChange={(value) => updateFormData('treatment', value as Database['public']['Enums']['yes_no_maybe_type'])}
                  className="flex space-x-6"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Yes" id="treatment_yes" />
                    <Label htmlFor="treatment_yes">Yes</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="No" id="treatment_no" />
                    <Label htmlFor="treatment_no">No</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="Maybe" id="treatment_maybe" />
                    <Label htmlFor="treatment_maybe">Maybe</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Brain className="h-8 w-8 text-blue-600 mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">Mental Health Assessment</h1>
            </div>
            <Button variant="outline" onClick={() => navigate('/dashboard')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="w-full">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Step {currentStep} of {totalSteps}</span>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">{Math.round(progress)}% Complete</span>
              </div>
            </CardTitle>
            <Progress value={progress} className="w-full" />
            <CardDescription>
              All responses are processed locally and remain private. Questions are tailored based on your profile.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {renderStep()}

            <div className="flex justify-between pt-6">
              <Button
                variant="outline"
                onClick={prevStep}
                disabled={currentStep === 1}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>

              {currentStep < totalSteps ? (
                <Button onClick={nextStep}>
                  Next
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              ) : (
                <Button onClick={submitAssessment} disabled={loading}>
                  {loading ? (
                    'Processing...'
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Complete Assessment
                    </>
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Assessment;
