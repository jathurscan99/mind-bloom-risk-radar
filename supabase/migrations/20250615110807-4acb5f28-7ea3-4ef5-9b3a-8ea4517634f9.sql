
-- (1) Remove existing policies on `profiles` to avoid recursive errors
DROP POLICY IF EXISTS "Enable all for authenticated" ON public.profiles;
DROP POLICY IF EXISTS "Allow users to view their own profile" ON public.profiles;

-- (2) Create a security definer function to return the current user's id
CREATE OR REPLACE FUNCTION public.get_current_user_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT auth.uid();
$$;

-- (3) Create safe RLS policies using the function (no direct reference to profiles)
-- Allow users to SELECT their own profile
CREATE POLICY "Allow users to view their own profile"
  ON public.profiles
  FOR SELECT
  USING (id = public.get_current_user_id());

-- Allow users to UPDATE their own profile
CREATE POLICY "Allow users to update their own profile"
  ON public.profiles
  FOR UPDATE
  USING (id = public.get_current_user_id());

-- (4) Enable RLS if it is not already enabled
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
