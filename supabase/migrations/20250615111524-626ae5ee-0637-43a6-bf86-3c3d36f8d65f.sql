
-- (1) Ensure RLS is enabled (safe if run again)
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;

-- (2) Drop policies if they exist to avoid conflicts, then (re-)create each (idempotent)
DROP POLICY IF EXISTS "Users can view their own assessments" ON public.assessments;
CREATE POLICY "Users can view their own assessments"
  ON public.assessments
  FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert their own assessments" ON public.assessments;
CREATE POLICY "Users can insert their own assessments"
  ON public.assessments
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update their own assessments" ON public.assessments;
CREATE POLICY "Users can update their own assessments"
  ON public.assessments
  FOR UPDATE
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete their own assessments" ON public.assessments;
CREATE POLICY "Users can delete their own assessments"
  ON public.assessments
  FOR DELETE
  USING (user_id = auth.uid());
