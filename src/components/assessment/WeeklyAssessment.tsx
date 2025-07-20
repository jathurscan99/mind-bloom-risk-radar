import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { WeeklyData } from '@/types/assessment';
import type { Database } from '@/integrations/supabase/types';

interface WeeklyAssessmentProps {
  onComplete: (data: WeeklyData) => void;
  onBack: () => void;
}

const questions = [
  {
    id: 'daily',
    title: 'Current State (Past Week)',
    questions: [
      {
        key: 'mood_swings' as keyof WeeklyData,
        title: 'How would you rate your mood swings this week?',
        type: 'mood',
        options: [
          { value: 'Low', label: 'Stable/Low' },
          { value: 'Medium', label: 'Some fluctuation' },
          { value: 'High', label: 'High fluctuation' }
        ]
      },
      {
        key: 'growing_stress' as keyof WeeklyData,
        title: 'Has your stress been growing this week?',
        type: 'yes_no_maybe',
        options: [
          { value: 'No', label: 'No' },
          { value: 'Maybe', label: 'Maybe' },
          { value: 'Yes', label: 'Yes' }
        ]
      },
      {
        key: 'coping_struggles' as keyof WeeklyData,
        title: 'Have you struggled with coping this week?',
        type: 'yes_no_maybe',
        options: [
          { value: 'No', label: 'No' },
          { value: 'Maybe', label: 'Maybe' },
          { value: 'Yes', label: 'Yes' }
        ]
      }
    ]
  },
  {
    id: 'patterns',
    title: 'Recent Patterns',
    questions: [
      {
        key: 'days_indoors' as keyof WeeklyData,
        title: 'How often have you gone outside this week?',
        type: 'select',
        options: [
          { value: 'Go out Every day', label: 'Every day' },
          { value: '1-14 days', label: '1-14 days indoors' },
          { value: '15-30 days', label: '15-30 days indoors' },
          { value: '31-60 days', label: '31-60 days indoors' },
          { value: 'More than 2 months', label: 'More than 2 months indoors' }
        ]
      },
      {
        key: 'work_interest' as keyof WeeklyData,
        title: 'Have you felt motivated about work/activities this week?',
        type: 'yes_no_maybe',
        options: [
          { value: 'Yes', label: 'Yes' },
          { value: 'Maybe', label: 'Maybe' },
          { value: 'No', label: 'No' }
        ]
      },
      {
        key: 'social_weakness' as keyof WeeklyData,
        title: 'Have you felt socially withdrawn this week?',
        type: 'yes_no_maybe',
        options: [
          { value: 'No', label: 'No' },
          { value: 'Maybe', label: 'Maybe' },
          { value: 'Yes', label: 'Yes' }
        ]
      },
      {
        key: 'changes_habits' as keyof WeeklyData,
        title: 'Have you noticed changes in your habits this week?',
        type: 'yes_no_maybe',
        options: [
          { value: 'No', label: 'No' },
          { value: 'Maybe', label: 'Maybe' },
          { value: 'Yes', label: 'Yes' }
        ]
      }
    ]
  }
];

export const WeeklyAssessment: React.FC<WeeklyAssessmentProps> = ({ onComplete, onBack }) => {
  const [currentSection, setCurrentSection] = useState(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [formData, setFormData] = useState<WeeklyData>({
    mood_swings: 'Low',
    growing_stress: 'No',
    coping_struggles: 'No',
    work_interest: 'Yes',
    social_weakness: 'No',
    days_indoors: 'Go out Every day',
    changes_habits: 'No'
  });

  const totalQuestions = questions.reduce((sum, section) => sum + section.questions.length, 0);
  const currentOverallIndex = questions.slice(0, currentSection).reduce((sum, section) => sum + section.questions.length, 0) + currentQuestionIndex;
  const progress = ((currentOverallIndex + 1) / totalQuestions) * 100;

  const currentSection_ = questions[currentSection];
  const currentQuestion = currentSection_.questions[currentQuestionIndex];

  const updateFormData = (field: keyof WeeklyData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const nextStep = () => {
    if (currentQuestionIndex < currentSection_.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else if (currentSection < questions.length - 1) {
      setCurrentSection(currentSection + 1);
      setCurrentQuestionIndex(0);
    } else {
      onComplete(formData);
    }
  };

  const prevStep = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    } else if (currentSection > 0) {
      setCurrentSection(currentSection - 1);
      setCurrentQuestionIndex(questions[currentSection - 1].questions.length - 1);
    } else {
      onBack();
    }
  };

  const renderQuestion = () => {
    if (currentQuestion.type === 'select') {
      return (
        <Select 
          value={formData[currentQuestion.key] as string}
          onValueChange={(value) => updateFormData(currentQuestion.key, value as any)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select an option" />
          </SelectTrigger>
          <SelectContent>
            {currentQuestion.options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }

    return (
      <RadioGroup 
        value={formData[currentQuestion.key] as string}
        onValueChange={(value) => updateFormData(currentQuestion.key, value as any)}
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
    );
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Weekly Review</CardTitle>
            <span className="text-sm text-muted-foreground">
              {currentOverallIndex + 1} of {totalQuestions}
            </span>
          </div>
          <Progress value={progress} className="w-full" />
        </CardHeader>
        
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-primary">{currentSection_.title}</h2>
              <h3 className="text-lg font-medium">{currentQuestion.title}</h3>
            </div>
            
            {renderQuestion()}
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
              <span>{currentSection === questions.length - 1 && currentQuestionIndex === currentSection_.questions.length - 1 ? 'Complete' : 'Next'}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};