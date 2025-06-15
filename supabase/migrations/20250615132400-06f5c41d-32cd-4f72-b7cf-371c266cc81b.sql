
-- Forcefully drop ALL possible conflicting policies and helper functions on profiles.
DROP POLICY IF EXISTS "Enable all for authenticated" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can select their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Authenticated can view all" ON public.profiles;

DROP FUNCTION IF EXISTS public.get_current_user_id;

-- Recreate helper function used in policies.
CREATE OR REPLACE FUNCTION public.get_current_user_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT auth.uid();
$$;

-- CREATE SAFE SELECT POLICY:
CREATE POLICY "Users can select their profile ONLY"
  ON public.profiles
  FOR SELECT
  USING (id = public.get_current_user_id());

-- CREATE SAFE UPDATE POLICY:
CREATE POLICY "Users can update their profile ONLY"
  ON public.profiles
  FOR UPDATE
  USING (id = public.get_current_user_id());

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
