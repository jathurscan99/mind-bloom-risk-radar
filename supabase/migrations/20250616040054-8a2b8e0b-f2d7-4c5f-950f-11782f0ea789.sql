
-- First, completely drop ALL policies and functions with CASCADE to remove dependencies
DROP POLICY IF EXISTS "Users can select their profile ONLY" ON public.profiles CASCADE;
DROP POLICY IF EXISTS "Users can update their profile ONLY" ON public.profiles CASCADE;
DROP POLICY IF EXISTS "Users can select their own profile" ON public.profiles CASCADE;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles CASCADE;
DROP POLICY IF EXISTS "Allow users to view their own profile" ON public.profiles CASCADE;
DROP POLICY IF EXISTS "Allow users to update their own profile" ON public.profiles CASCADE;
DROP POLICY IF EXISTS "Enable all for authenticated" ON public.profiles CASCADE;
DROP POLICY IF EXISTS "Authenticated can view all" ON public.profiles CASCADE;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles CASCADE;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles CASCADE;

-- Drop the helper functions with CASCADE to remove all dependencies
DROP FUNCTION IF EXISTS public.get_current_user_id() CASCADE;
DROP FUNCTION IF EXISTS public.get_current_user_profile() CASCADE;

-- Disable RLS temporarily to clean up
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;

-- Re-enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create simple, direct policies using auth.uid() directly (no function calls)
CREATE POLICY "profiles_select_own" 
ON public.profiles 
FOR SELECT 
USING (id = auth.uid());

CREATE POLICY "profiles_update_own" 
ON public.profiles 
FOR UPDATE 
USING (id = auth.uid());

-- Also add INSERT policy in case needed
CREATE POLICY "profiles_insert_own" 
ON public.profiles 
FOR INSERT 
WITH CHECK (id = auth.uid());

-- Grant necessary permissions
GRANT SELECT, UPDATE, INSERT ON public.profiles TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;
