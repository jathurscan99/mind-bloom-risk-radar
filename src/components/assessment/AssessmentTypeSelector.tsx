import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Clock, CheckCircle, BarChart3 } from 'lucide-react';
import { ASSESSMENT_TYPES, type AssessmentType } from '@/types/assessment';

interface AssessmentTypeSelectorProps {
  onSelectType: (type: AssessmentType) => void;
  lastAssessment?: { type: AssessmentType; date: string } | null;
}

export const AssessmentTypeSelector: React.FC<AssessmentTypeSelectorProps> = ({
  onSelectType,
  lastAssessment
}) => {
  const getIcon = (type: AssessmentType) => {
    switch (type) {
      case 'daily': return <CheckCircle className="h-6 w-6" />;
      case 'weekly': return <BarChart3 className="h-6 w-6" />;
      case 'full': return <Clock className="h-6 w-6" />;
    }
  };

  const getRecommendation = (type: AssessmentType) => {
    if (!lastAssessment) {
      return type === 'full' ? 'Recommended for new users' : '';
    }

    const daysSince = Math.floor((Date.now() - new Date(lastAssessment.date).getTime()) / (1000 * 60 * 60 * 24));
    
    switch (type) {
      case 'daily':
        return daysSince >= 1 ? 'Available' : 'Complete daily';
      case 'weekly':
        return daysSince >= 7 ? 'Recommended' : `Next in ${7 - daysSince} days`;
      case 'full':
        return daysSince >= 30 ? 'Recommended' : `Next in ${30 - daysSince} days`;
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold">Choose Assessment Type</h2>
        <p className="text-muted-foreground">
          Select the assessment type that best fits your needs today
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {ASSESSMENT_TYPES.map((assessmentType) => {
          const recommendation = getRecommendation(assessmentType.id);
          const isRecommended = recommendation.includes('Recommended');
          
          return (
            <Card 
              key={assessmentType.id} 
              className={`cursor-pointer transition-all hover:shadow-lg ${
                isRecommended ? 'ring-2 ring-primary' : ''
              }`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {getIcon(assessmentType.id)}
                    <CardTitle className="text-lg">{assessmentType.title}</CardTitle>
                  </div>
                  {isRecommended && (
                    <Badge variant="default">Recommended</Badge>
                  )}
                </div>
                <CardDescription>{assessmentType.description}</CardDescription>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>{assessmentType.duration}</span>
                </div>
                
                <div className="space-y-2">
                  <p className="text-sm font-medium">Questions include:</p>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    {assessmentType.questions.map((question, index) => (
                      <li key={index} className="flex items-start space-x-2">
                        <span className="text-primary">•</span>
                        <span>{question}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div className="pt-2">
                  <p className="text-xs text-muted-foreground mb-3">
                    {assessmentType.frequency}
                  </p>
                  {recommendation && (
                    <Badge variant="outline" className="mb-3">
                      {recommendation}
                    </Badge>
                  )}
                  <Button 
                    onClick={() => onSelectType(assessmentType.id)}
                    className="w-full"
                    variant={isRecommended ? "default" : "outline"}
                  >
                    Start {assessmentType.title}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {lastAssessment && (
        <div className="text-center text-sm text-muted-foreground">
          Last assessment: {lastAssessment.type} on {new Date(lastAssessment.date).toLocaleDateString()}
        </div>
      )}
    </div>
  );
};