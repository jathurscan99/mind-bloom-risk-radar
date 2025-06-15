
-- Remove all existing policies on profiles
DROP POLICY IF EXISTS "Enable all for authenticated" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to update their own profile" ON public.profiles;

-- Create a security definer function to get the current user's ID (safe for RLS)
CREATE OR REPLACE FUNCTION public.get_current_user_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT auth.uid();
$$;

-- Safe SELECT policy
CREATE POLICY "Allow users to view their own profile"
  ON public.profiles
  FOR SELECT
  USING (id = public.get_current_user_id());

-- Safe UPDATE policy
CREATE POLICY "Allow users to update their own profile"
  ON public.profiles
  FOR UPDATE
  USING (id = public.get_current_user_id());

-- Make sure RLS is enabled
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
