import type { Database } from '@/integrations/supabase/types';

export type AssessmentType = 'daily' | 'weekly' | 'full';

export interface AssessmentTypeInfo {
  id: AssessmentType;
  title: string;
  description: string;
  duration: string;
  questions: string[];
  frequency: string;
}

export type BaselineData = {
  mental_health_history: Database['public']['Enums']['yes_no_maybe_type'];
  family_history: Database['public']['Enums']['yes_no_maybe_type'];
  mental_health_interview: Database['public']['Enums']['yes_no_maybe_type'];
  care_options: Database['public']['Enums']['yes_no_maybe_type'];
  treatment: Database['public']['Enums']['yes_no_maybe_type'];
  self_employed: Database['public']['Enums']['yes_no_maybe_type'];
};

export type DailyData = {
  mood_swings: Database['public']['Enums']['mood_level_type'];
  growing_stress: Database['public']['Enums']['yes_no_maybe_type'];
  coping_struggles: Database['public']['Enums']['yes_no_maybe_type'];
  work_interest: Database['public']['Enums']['yes_no_maybe_type'];
  social_weakness: Database['public']['Enums']['yes_no_maybe_type'];
};

export type WeeklyData = DailyData & {
  days_indoors: Database['public']['Enums']['days_indoors_type'];
  changes_habits: Database['public']['Enums']['yes_no_maybe_type'];
};

export type FullAssessmentData = WeeklyData & BaselineData;

export const ASSESSMENT_TYPES: AssessmentTypeInfo[] = [
  {
    id: 'daily',
    title: 'Daily Check-in',
    description: 'Quick daily assessment to track your current state',
    duration: '2-3 minutes',
    questions: ['Current mood', 'Stress levels', 'Coping ability', 'Work motivation', 'Social feelings'],
    frequency: 'Can be used daily'
  },
  {
    id: 'weekly',
    title: 'Weekly Review',
    description: 'Weekly patterns and recent changes assessment',
    duration: '5-7 minutes',
    questions: ['Daily questions', 'Recent activity patterns', 'Habit changes'],
    frequency: 'Weekly or bi-weekly'
  },
  {
    id: 'full',
    title: 'Full Assessment',
    description: 'Complete baseline evaluation including background information',
    duration: '8-10 minutes',
    questions: ['All daily/weekly questions', 'Mental health history', 'Access to care', 'Background info'],
    frequency: 'Monthly, quarterly, or for new users'
  }
];