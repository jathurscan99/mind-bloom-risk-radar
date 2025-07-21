-- Add assessment_type column to assessments table
ALTER TABLE public.assessments 
ADD COLUMN assessment_type text DEFAULT 'full';

-- Add check constraint for valid assessment types
ALTER TABLE public.assessments 
ADD CONSTRAINT assessments_type_check CHECK (assessment_type IN ('daily', 'weekly', 'full'));