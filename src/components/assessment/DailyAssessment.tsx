import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { DailyData } from '@/types/assessment';
import type { Database } from '@/integrations/supabase/types';

interface DailyAssessmentProps {
  onComplete: (data: DailyData) => void;
  onBack: () => void;
}

const questions = [
  {
    key: 'mood_swings' as keyof DailyData,
    title: 'How would you rate your mood today?',
    type: 'mood',
    options: [
      { value: 'Low', label: 'Stable/Low' },
      { value: 'Medium', label: 'Some fluctuation' },
      { value: 'High', label: 'High fluctuation' }
    ]
  },
  {
    key: 'growing_stress' as keyof DailyData,
    title: 'Do you feel your stress is growing today?',
    type: 'yes_no_maybe',
    options: [
      { value: 'No', label: 'No' },
      { value: 'Maybe', label: 'Maybe' },
      { value: 'Yes', label: 'Yes' }
    ]
  },
  {
    key: 'coping_struggles' as keyof DailyData,
    title: 'Are you struggling to cope today?',
    type: 'yes_no_maybe',
    options: [
      { value: 'No', label: 'No' },
      { value: 'Maybe', label: 'Maybe' },
      { value: 'Yes', label: 'Yes' }
    ]
  },
  {
    key: 'work_interest' as keyof DailyData,
    title: 'Do you feel motivated about work/activities today?',
    type: 'yes_no_maybe',
    options: [
      { value: 'Yes', label: 'Yes' },
      { value: 'Maybe', label: 'Maybe' },
      { value: 'No', label: 'No' }
    ]
  },
  {
    key: 'social_weakness' as keyof DailyData,
    title: 'Do you feel socially withdrawn today?',
    type: 'yes_no_maybe',
    options: [
      { value: 'No', label: 'No' },
      { value: 'Maybe', label: 'Maybe' },
      { value: 'Yes', label: 'Yes' }
    ]
  }
];

export const DailyAssessment: React.FC<DailyAssessmentProps> = ({ onComplete, onBack }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<DailyData>({
    mood_swings: 'Low',
    growing_stress: 'No',
    coping_struggles: 'No',
    work_interest: 'Yes',
    social_weakness: 'No'
  });

  const progress = ((currentStep + 1) / questions.length) * 100;
  const currentQuestion = questions[currentStep];

  const updateFormData = (field: keyof DailyData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const nextStep = () => {
    if (currentStep < questions.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete(formData);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    } else {
      onBack();
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Daily Check-in</CardTitle>
            <span className="text-sm text-muted-foreground">
              {currentStep + 1} of {questions.length}
            </span>
          </div>
          <Progress value={progress} className="w-full" />
        </CardHeader>
        
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">{currentQuestion.title}</h3>
            
            <RadioGroup 
              value={formData[currentQuestion.key] as string}
              onValueChange={(value) => updateFormData(currentQuestion.key, value)}
              className="space-y-3"
            >
              {currentQuestion.options.map((option) => (
                <div key={option.value} className="flex items-center space-x-3">
                  <RadioGroupItem value={option.value} id={option.value} />
                  <Label htmlFor={option.value} className="flex-1 cursor-pointer">
                    {option.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="flex justify-between pt-4">
            <Button 
              variant="outline" 
              onClick={prevStep}
              className="flex items-center space-x-2"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Button>
            
            <Button 
              onClick={nextStep}
              className="flex items-center space-x-2"
            >
              <span>{currentStep === questions.length - 1 ? 'Complete' : 'Next'}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};