import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { FullAssessmentData } from '@/types/assessment';
import type { Database } from '@/integrations/supabase/types';

interface FullAssessmentProps {
  onComplete: (data: FullAssessmentData) => void;
  onBack: () => void;
}

const questions = [
  // Background Information
  {
    section: 'Background Information',
    questions: [
      {
        id: 'mental_health_history',
        title: 'Do you have a family history of mental illness?',
        key: 'mental_health_history' as keyof FullAssessmentData,
        type: 'yes_no_maybe',
        options: [
          { value: 'Yes', label: 'Yes' },
          { value: 'No', label: 'No' },
          { value: 'Maybe', label: 'I\'m not sure' }
        ]
      },
      {
        id: 'family_history',
        title: 'Do you have a family history of mental illness?',
        key: 'family_history' as keyof FullAssessmentData,
        type: 'yes_no',
        options: [
          { value: 'Yes', label: 'Yes' },
          { value: 'No', label: 'No' },
        ]
      },
      {
        id: 'mental_health_interview',
        title: 'Have you ever sought help for a mental health concern from a mental health professional?',
        key: 'mental_health_interview' as keyof FullAssessmentData,
        type: 'yes_no_maybe',
        options: [
          { value: 'Yes', label: 'Yes' },
          { value: 'No', label: 'No' },
          { value: 'Maybe', label: 'I\'m not sure' }
        ]
      },
      {
        id: 'care_options',
        title: 'Do you know the options for mental health care in your workplace?',
        key: 'care_options' as keyof FullAssessmentData,
        type: 'yes_no_maybe',
        options: [
          { value: 'Yes', label: 'Yes' },
          { value: 'No', label: 'No' },
          { value: 'not sure', label: 'I\'m not sure' }
        ]
      },
      {
        id: 'treatment',
        title: 'Have you ever been diagnosed or treated for a mental health disorder by a healthcare professional?',
        key: 'treatment' as keyof FullAssessmentData,
        type: 'yes_no',
        options: [
          { value: 'Yes', label: 'Yes' },
          { value: 'No', label: 'No' },
        ]
      },
      {
        id: 'self_employed',
        title: 'Are you self-employed?',
        key: 'self_employed' as keyof FullAssessmentData,
        type: 'yes_no',
        options: [
          { value: 'Yes', label: 'Yes' },
          { value: 'No', label: 'No' },
        ]
      }
    ]
  },
 
  {
    section: 'Current Mental State',
    questions: [
      {
        id: 'mood_swings',
        title: 'How often do you experience changes in your mood?',
        key: 'mood_swings' as keyof FullAssessmentData,
        type: 'mood',
        options: [
          { value: 'Low', label: 'Rarely or never' },
          { value: 'Medium', label: 'Sometimes' },
          { value: 'High', label: 'Frequently' }
        ]
      },
      {
        id: 'growing_stress',
        title: 'Are you experiencing growing stress in your life?',
        key: 'growing_stress' as keyof FullAssessmentData,
        type: 'yes_no_maybe',
        options: [
          { value: 'Yes', label: 'Yes' },
          { value: 'No', label: 'No' },
          { value: 'Maybe', label: 'Somewhat' }
        ]
      },
      {
        id: 'coping_struggles',
        title: 'Do you have trouble coping with day-to-day activities?',
        key: 'coping_struggles' as keyof FullAssessmentData,
        type: 'yes_no',
        options: [
          { value: 'Yes', label: 'Yes' },
          { value: 'No', label: 'No' },
        ]
      },
      {
        id: 'work_interest',
        title: 'Do you still feel motivated and interested in your work?',
        key: 'work_interest' as keyof FullAssessmentData,
        type: 'yes_no_maybe',
        options: [
          { value: 'Yes', label: 'Yes' },
          { value: 'No', label: 'No' },
          { value: 'Maybe', label: 'Sometimes' }
        ]
      },
      {
        id: 'social_weakness',
        title: 'Do you feel like you\'re struggling in social situations?',
        key: 'social_weakness' as keyof FullAssessmentData,
        type: 'yes_no_maybe',
        options: [
          { value: 'Yes', label: 'Yes' },
          { value: 'No', label: 'No' },
          { value: 'Maybe', label: 'Sometimes' }
        ]
      }
    ]
  },
  
  {
    section: 'Recent Patterns',
    questions: [
      {
        id: 'days_indoors',
        title: 'How often do you stay indoors?',
        key: 'days_indoors' as keyof FullAssessmentData,
        type: 'select',
        options: [
          { value: 'Go out Every day', label: 'I go out every day' },
          { value: '1-14 days', label: '1-14 days indoors' },
          { value: '15-30 days', label: '15-30 days indoors' },
          { value: '31-60 days', label: '31-60 days indoors' },
          { value: 'More than 2 months', label: 'More than 2 months indoors' }
        ]
      },
      {
        id: 'changes_habits',
        title: 'Have you noticed significant changes in your habits lately?',
        key: 'changes_habits' as keyof FullAssessmentData,
        type: 'yes_no_maybe',
        options: [
          { value: 'Yes', label: 'Yes' },
          { value: 'No', label: 'No' },
          { value: 'Maybe', label: 'Some changes' }
        ]
      }
    ]
  }
];

export const FullAssessment: React.FC<FullAssessmentProps> = ({ onComplete, onBack }) => {
  const [currentSection, setCurrentSection] = useState(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [formData, setFormData] = useState<Partial<FullAssessmentData>>({});

  const allQuestions = questions.flatMap(section => section.questions);
  const currentQuestion = allQuestions[currentQuestionIndex];
  const totalQuestions = allQuestions.length;
  const progress = ((currentQuestionIndex + 1) / totalQuestions) * 100;

  const updateFormData = (field: keyof FullAssessmentData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const nextStep = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      
      // Update section if needed
      let questionCount = 0;
      for (let i = 0; i < questions.length; i++) {
        if (currentQuestionIndex + 1 < questionCount + questions[i].questions.length) {
          setCurrentSection(i);
          break;
        }
        questionCount += questions[i].questions.length;
      }
    } else {
      onComplete(formData as FullAssessmentData);
    }
  };

  const prevStep = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
      
      // Update section if needed
      let questionCount = 0;
      for (let i = 0; i < questions.length; i++) {
        if (currentQuestionIndex - 1 < questionCount + questions[i].questions.length) {
          setCurrentSection(i);
          break;
        }
        questionCount += questions[i].questions.length;
      }
    } else {
      onBack();
    }
  };

  const renderQuestion = () => {
    if (!currentQuestion) return null;

    if (currentQuestion.type === 'select') {
      return (
        <Select onValueChange={(value) => updateFormData(currentQuestion.key, value)}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Please select an option" />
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
        onValueChange={(value) => updateFormData(currentQuestion.key, value)}
        value={formData[currentQuestion.key] as string}
        className="grid gap-4"
      >
        {currentQuestion.options.map((option) => (
          <div key={option.value} className="flex items-center space-x-2">
            <RadioGroupItem value={option.value} id={option.value} />
            <Label htmlFor={option.value} className="cursor-pointer">
              {option.label}
            </Label>
          </div>
        ))}
      </RadioGroup>
    );
  };

  const isAnswered = currentQuestion && formData[currentQuestion.key];

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center mb-4">
            <CardTitle>Full Mental Health Assessment</CardTitle>
            <span className="text-sm text-muted-foreground">
              {currentQuestionIndex + 1} of {totalQuestions}
            </span>
          </div>
          <Progress value={progress} className="w-full" />
          <div className="mt-4">
            <h3 className="text-lg font-medium text-primary">
              {questions[currentSection]?.section}
            </h3>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {currentQuestion && (
            <div>
              <h4 className="text-lg font-medium mb-4">
                {currentQuestion.title}
              </h4>
              {renderQuestion()}
            </div>
          )}

          <div className="flex justify-between pt-6">
            <Button variant="outline" onClick={prevStep}>
              {currentQuestionIndex === 0 ? 'Back to Types' : 'Previous'}
            </Button>
            
            <Button 
              onClick={nextStep}
              disabled={!isAnswered}
            >
              {currentQuestionIndex === totalQuestions - 1 ? 'Complete Assessment' : 'Next'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};