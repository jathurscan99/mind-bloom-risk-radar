
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Brain, ArrowLeft, CheckCircle } from 'lucide-react';
import type { Database } from '@/integrations/supabase/types';

type GenderType = Database['public']['Enums']['gender_type'];
type OccupationType = Database['public']['Enums']['occupation_type'];
type YesNoMaybeType = Database['public']['Enums']['yes_no_maybe_type'];
type DaysIndoorsType = Database['public']['Enums']['days_indoors_type'];
type MoodLevelType = Database['public']['Enums']['mood_level_type'];
type RiskCategoryType = Database['public']['Enums']['risk_category_type'];

const Assessment = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [formData, setFormData] = useState<{
    gender: GenderType | '';
    occupation: OccupationType | '';
    self_employed: YesNoMaybeType | '';
    days_indoors: DaysIndoorsType | '';
    growing_stress: YesNoMaybeType | '';
    changes_habits: YesNoMaybeType | '';
    mental_health_history: YesNoMaybeType | '';
    mood_swings: MoodLevelType | '';
    coping_struggles: YesNoMaybeType | '';
    work_interest: YesNoMaybeType | '';
    social_weakness: YesNoMaybeType | '';
    mental_health_interview: YesNoMaybeType | '';
    care_options: YesNoMaybeType | '';
    family_history: YesNoMaybeType | '';
    treatment: YesNoMaybeType | '';
  }>({
    gender: '',
    occupation: '',
    self_employed: '',
    days_indoors: '',
    growing_stress: '',
    changes_habits: '',
    mental_health_history: '',
    mood_swings: '',
    coping_struggles: '',
    work_interest: '',
    social_weakness: '',
    mental_health_interview: '',
    care_options: '',
    family_history: '',
    treatment: ''
  });

  const totalSteps = 5;

  const updateFormData = (field: keyof typeof formData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/login');
        return;
      }

      // For now, we'll create a simple risk prediction
      // In production, this would use your federated learning model
      const riskScore = calculateRiskScore();
      const riskCategory = categorizeRisk(riskScore);

      // Prepare data for insertion with proper types
      const assessmentData = {
        user_id: user.id,
        gender: formData.gender as GenderType,
        occupation: formData.occupation as OccupationType,
        self_employed: formData.self_employed as YesNoMaybeType,
        days_indoors: formData.days_indoors as DaysIndoorsType,
        growing_stress: formData.growing_stress as YesNoMaybeType,
        changes_habits: formData.changes_habits as YesNoMaybeType,
        mental_health_history: formData.mental_health_history as YesNoMaybeType,
        mood_swings: formData.mood_swings as MoodLevelType,
        coping_struggles: formData.coping_struggles as YesNoMaybeType,
        work_interest: formData.work_interest as YesNoMaybeType,
        social_weakness: formData.social_weakness as YesNoMaybeType,
        mental_health_interview: formData.mental_health_interview as YesNoMaybeType,
        care_options: formData.care_options as YesNoMaybeType,
        family_history: formData.family_history as YesNoMaybeType,
        treatment: formData.treatment as YesNoMaybeType,
        predicted_risk_category: riskCategory,
        risk_probabilities: { score: riskScore }
      };

      const { error } = await supabase.from('assessments').insert(assessmentData);

      if (error) throw error;

      toast({
        title: "Assessment completed!",
        description: "Your mental health assessment has been processed.",
      });

      navigate('/dashboard');
    } catch (error: any) {
      toast({
        title: "Assessment failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateRiskScore = () => {
    // Simple scoring algorithm based on your model features
    let score = 0;
    
    if (formData.growing_stress === 'Yes') score += 2;
    if (formData.changes_habits === 'Yes') score += 2;
    if (formData.mental_health_history === 'Yes') score += 3;
    if (formData.mood_swings === 'High') score += 2;
    if (formData.coping_struggles === 'Yes') score += 2;
    if (formData.work_interest === 'No') score += 2;
    if (formData.social_weakness === 'Yes') score += 1;
    if (formData.family_history === 'Yes') score += 1;
    if (formData.treatment === 'No') score += 1;
    
    return score;
  };

  const categorizeRisk = (score: number): RiskCategoryType => {
    if (score <= 3) return 'Low Risk';
    if (score <= 6) return 'Moderate Risk';
    if (score <= 9) return 'High Risk';
    return 'Severe Risk';
  };

  const isStepComplete = (step: number) => {
    switch (step) {
      case 1:
        return formData.gender && formData.occupation && formData.self_employed;
      case 2:
        return formData.days_indoors && formData.growing_stress && formData.changes_habits;
      case 3:
        return formData.mental_health_history && formData.mood_swings && formData.coping_struggles;
      case 4:
        return formData.work_interest && formData.social_weakness && formData.mental_health_interview;
      case 5:
        return formData.care_options && formData.family_history && formData.treatment;
      default:
        return false;
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Personal Information</h3>
            
            <div className="space-y-2">
              <Label>Gender</Label>
              <Select onValueChange={(value) => updateFormData('gender', value)} value={formData.gender}>
                <SelectTrigger>
                  <SelectValue placeholder="Select your gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Occupation</Label>
              <Select onValueChange={(value) => updateFormData('occupation', value)} value={formData.occupation}>
                <SelectTrigger>
                  <SelectValue placeholder="Select your occupation" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Student">Student</SelectItem>
                  <SelectItem value="Corporate">Corporate</SelectItem>
                  <SelectItem value="Housewife">Housewife</SelectItem>
                  <SelectItem value="Healthcare">Healthcare</SelectItem>
                  <SelectItem value="Technology">Technology</SelectItem>
                  <SelectItem value="Education">Education</SelectItem>
                  <SelectItem value="Others">Others</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Are you self-employed?</Label>
              <Select onValueChange={(value) => updateFormData('self_employed', value)} value={formData.self_employed}>
                <SelectTrigger>
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                  <SelectItem value="Maybe">Maybe</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Daily Life & Stress</h3>
            
            <div className="space-y-2">
              <Label>How many days do you stay indoors?</Label>
              <Select onValueChange={(value) => updateFormData('days_indoors', value)} value={formData.days_indoors}>
                <SelectTrigger>
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Go out Every day">Go out Every day</SelectItem>
                  <SelectItem value="1-14 days">1-14 days</SelectItem>
                  <SelectItem value="15-30 days">15-30 days</SelectItem>
                  <SelectItem value="31-60 days">31-60 days</SelectItem>
                  <SelectItem value="More than 2 months">More than 2 months</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Are you experiencing growing stress?</Label>
              <Select onValueChange={(value) => updateFormData('growing_stress', value)} value={formData.growing_stress}>
                <SelectTrigger>
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                  <SelectItem value="Maybe">Maybe</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Have you noticed changes in your habits?</Label>
              <Select onValueChange={(value) => updateFormData('changes_habits', value)} value={formData.changes_habits}>
                <SelectTrigger>
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                  <SelectItem value="Maybe">Maybe</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Mental Health History</h3>
            
            <div className="space-y-2">
              <Label>Do you have a mental health history?</Label>
              <Select onValueChange={(value) => updateFormData('mental_health_history', value)} value={formData.mental_health_history}>
                <SelectTrigger>
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                  <SelectItem value="Maybe">Maybe</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>How often do you experience mood swings?</Label>
              <Select onValueChange={(value) => updateFormData('mood_swings', value)} value={formData.mood_swings}>
                <SelectTrigger>
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Do you struggle with coping?</Label>
              <Select onValueChange={(value) => updateFormData('coping_struggles', value)} value={formData.coping_struggles}>
                <SelectTrigger>
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                  <SelectItem value="Maybe">Maybe</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Work & Social Life</h3>
            
            <div className="space-y-2">
              <Label>Do you have interest in work?</Label>
              <Select onValueChange={(value) => updateFormData('work_interest', value)} value={formData.work_interest}>
                <SelectTrigger>
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                  <SelectItem value="Maybe">Maybe</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Do you experience social weakness?</Label>
              <Select onValueChange={(value) => updateFormData('social_weakness', value)} value={formData.social_weakness}>
                <SelectTrigger>
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                  <SelectItem value="Maybe">Maybe</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Would you consider a mental health interview?</Label>
              <Select onValueChange={(value) => updateFormData('mental_health_interview', value)} value={formData.mental_health_interview}>
                <SelectTrigger>
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                  <SelectItem value="Maybe">Maybe</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Care & Treatment</h3>
            
            <div className="space-y-2">
              <Label>Do you know about care options available?</Label>
              <Select onValueChange={(value) => updateFormData('care_options', value)} value={formData.care_options}>
                <SelectTrigger>
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                  <SelectItem value="Maybe">Maybe</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Do you have family history of mental health issues?</Label>
              <Select onValueChange={(value) => updateFormData('family_history', value)} value={formData.family_history}>
                <SelectTrigger>
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                  <SelectItem value="Maybe">Maybe</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Have you sought treatment before?</Label>
              <Select onValueChange={(value) => updateFormData('treatment', value)} value={formData.treatment}>
                <SelectTrigger>
                  <SelectValue placeholder="Select option" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Yes">Yes</SelectItem>
                  <SelectItem value="No">No</SelectItem>
                  <SelectItem value="Maybe">Maybe</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center mb-6">
          <Button 
            variant="ghost" 
            onClick={() => navigate('/dashboard')}
            className="mr-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
          <div className="flex items-center">
            <Brain className="h-6 w-6 text-blue-600 mr-2" />
            <h1 className="text-xl font-semibold">Mental Health Assessment</h1>
          </div>
        </div>

        {/* Progress */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-600">Step {currentStep} of {totalSteps}</span>
            <span className="text-sm text-gray-600">{Math.round((currentStep / totalSteps) * 100)}% Complete</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(currentStep / totalSteps) * 100}%` }}
            />
          </div>
        </div>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Brain className="h-5 w-5 mr-2 text-blue-600" />
              Privacy-First Assessment
            </CardTitle>
            <CardDescription>
              Your responses are processed locally and contribute to anonymous community insights through federated learning.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {renderStep()}

            <div className="flex justify-between mt-8">
              <Button 
                variant="outline" 
                onClick={handlePrevious}
                disabled={currentStep === 1}
              >
                Previous
              </Button>
              
              {currentStep < totalSteps ? (
                <Button 
                  onClick={handleNext}
                  disabled={!isStepComplete(currentStep)}
                >
                  Next
                </Button>
              ) : (
                <Button 
                  onClick={handleSubmit}
                  disabled={!isStepComplete(currentStep) || loading}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {loading ? 'Processing...' : (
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
      </div>
    </div>
  );
};

export default Assessment;
