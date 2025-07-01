
-- Add community leader role to profiles
ALTER TABLE public.profiles 
ADD COLUMN is_community_leader BOOLEAN DEFAULT FALSE;

-- Create a table to track community memberships and leadership
CREATE TABLE public.community_memberships (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  community_name TEXT NOT NULL,
  is_leader BOOLEAN DEFAULT FALSE,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, community_name)
);

-- Enable RLS on community_memberships
ALTER TABLE public.community_memberships ENABLE ROW LEVEL SECURITY;

-- RLS policies for community_memberships
CREATE POLICY "Users can view their own memberships" 
  ON public.community_memberships 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own memberships" 
  ON public.community_memberships 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Community leaders can view their community members" 
  ON public.community_memberships 
  FOR SELECT 
  USING (
    community_name IN (
      SELECT cm.community_name 
      FROM community_memberships cm 
      WHERE cm.user_id = auth.uid() AND cm.is_leader = true
    )
  );

-- Create analytics view for community leaders
CREATE OR REPLACE VIEW public.community_analytics AS
SELECT 
  cm.community_name,
  COUNT(a.id) as total_assessments,
  COUNT(CASE WHEN a.predicted_risk_category = 'High Risk' THEN 1 END) as high_risk_count,
  COUNT(CASE WHEN a.predicted_risk_category = 'Moderate Risk' THEN 1 END) as moderate_risk_count,
  COUNT(CASE WHEN a.predicted_risk_category = 'Low Risk' THEN 1 END) as low_risk_count,
  COUNT(CASE WHEN a.predicted_risk_category = 'Severe Risk' THEN 1 END) as severe_risk_count,
  DATE_TRUNC('month', a.created_at) as assessment_month
FROM community_memberships cm
LEFT JOIN profiles p ON p.id = cm.user_id
LEFT JOIN assessments a ON a.user_id = cm.user_id
GROUP BY cm.community_name, DATE_TRUNC('month', a.created_at);

-- Create a function to check if user is community leader
CREATE OR REPLACE FUNCTION public.is_community_leader(user_id UUID, community TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.community_memberships 
    WHERE user_id = $1 AND community_name = $2 AND is_leader = true
  );
$$;

-- Update assessments to include community context
ALTER TABLE public.assessments 
ADD COLUMN community TEXT;

-- Create monthly risk trends view for charts
CREATE OR REPLACE VIEW public.user_risk_trends AS
SELECT 
  user_id,
  DATE_TRUNC('month', created_at) as month,
  predicted_risk_category,
  COUNT(*) as assessment_count,
  AVG(CASE 
    WHEN predicted_risk_category = 'Low Risk' THEN 1
    WHEN predicted_risk_category = 'Moderate Risk' THEN 2
    WHEN predicted_risk_category = 'High Risk' THEN 3
    WHEN predicted_risk_category = 'Severe Risk' THEN 4
    ELSE 0
  END) as avg_risk_score
FROM assessments
WHERE predicted_risk_category IS NOT NULL
GROUP BY user_id, DATE_TRUNC('month', created_at), predicted_risk_category
ORDER BY month DESC;
