-- Add department and job role fields to profiles table
ALTER TABLE public.profiles 
ADD COLUMN department text,
ADD COLUMN job_role text,
ADD COLUMN community_type text;

-- Create enum for community types
CREATE TYPE public.community_type_enum AS ENUM (
  'university',
  'hospital',
  'corporate',
  'government',
  'ngo',
  'school',
  'other'
);

-- Create department options table for dynamic departments based on community type
CREATE TABLE public.department_options (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  community_type text NOT NULL,
  department_name text NOT NULL,
  job_roles text[] NOT NULL DEFAULT '{}',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on department_options
ALTER TABLE public.department_options ENABLE ROW LEVEL SECURITY;

-- Create policy for department_options (public read access)
CREATE POLICY "Anyone can view department options" 
ON public.department_options 
FOR SELECT 
USING (true);

-- Insert sample department data for different community types
INSERT INTO public.department_options (community_type, department_name, job_roles) VALUES
-- University departments
('university', 'Computer Science', ARRAY['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'Research Fellow', 'PhD Student', 'Masters Student', 'Undergraduate Student', 'Research Assistant', 'Lab Technician']),
('university', 'Medicine', ARRAY['Professor', 'Associate Professor', 'Assistant Professor', 'Medical Student', 'Resident', 'Intern', 'Research Fellow', 'Lab Technician']),
('university', 'Engineering', ARRAY['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'PhD Student', 'Masters Student', 'Undergraduate Student', 'Research Assistant', 'Lab Technician']),
('university', 'Business Administration', ARRAY['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'MBA Student', 'Undergraduate Student', 'Research Assistant']),
('university', 'Liberal Arts', ARRAY['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'PhD Student', 'Masters Student', 'Undergraduate Student', 'Research Assistant']),
('university', 'Sciences', ARRAY['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'PhD Student', 'Masters Student', 'Undergraduate Student', 'Research Fellow', 'Lab Technician']),

-- Hospital departments
('hospital', 'Emergency Medicine', ARRAY['Chief of Emergency', 'Emergency Physician', 'Resident', 'Nurse Practitioner', 'Registered Nurse', 'Emergency Medical Technician', 'Medical Assistant']),
('hospital', 'Internal Medicine', ARRAY['Chief of Internal Medicine', 'Attending Physician', 'Resident', 'Nurse Practitioner', 'Registered Nurse', 'Medical Assistant']),
('hospital', 'Surgery', ARRAY['Chief of Surgery', 'Surgeon', 'Surgical Resident', 'Surgical Nurse', 'Surgical Technician', 'Anesthesiologist']),
('hospital', 'Pediatrics', ARRAY['Chief of Pediatrics', 'Pediatrician', 'Pediatric Resident', 'Pediatric Nurse', 'Child Life Specialist']),
('hospital', 'Radiology', ARRAY['Chief of Radiology', 'Radiologist', 'Radiology Technician', 'Medical Imaging Specialist']),
('hospital', 'Nursing', ARRAY['Chief Nursing Officer', 'Nurse Manager', 'Registered Nurse', 'Licensed Practical Nurse', 'Certified Nursing Assistant']),

-- Corporate departments
('corporate', 'Information Technology', ARRAY['IT Director', 'Software Engineer', 'Systems Administrator', 'Database Administrator', 'Network Engineer', 'Help Desk Technician', 'DevOps Engineer', 'Cybersecurity Analyst']),
('corporate', 'Human Resources', ARRAY['HR Director', 'HR Manager', 'HR Specialist', 'Recruiter', 'Training Specialist', 'Payroll Specialist']),
('corporate', 'Finance', ARRAY['CFO', 'Finance Director', 'Accountant', 'Financial Analyst', 'Bookkeeper', 'Auditor']),
('corporate', 'Marketing', ARRAY['Marketing Director', 'Marketing Manager', 'Digital Marketing Specialist', 'Content Creator', 'Graphic Designer', 'Social Media Manager']),
('corporate', 'Sales', ARRAY['Sales Director', 'Sales Manager', 'Sales Representative', 'Account Manager', 'Business Development Manager']),
('corporate', 'Operations', ARRAY['Operations Director', 'Operations Manager', 'Project Manager', 'Quality Assurance Specialist', 'Process Improvement Analyst']),

-- Government departments
('government', 'Health Services', ARRAY['Health Director', 'Public Health Officer', 'Health Inspector', 'Epidemiologist', 'Health Program Coordinator']),
('government', 'Education', ARRAY['Education Director', 'Principal', 'Teacher', 'Counselor', 'Administrator', 'Support Staff']),
('government', 'Public Safety', ARRAY['Police Chief', 'Police Officer', 'Fire Chief', 'Firefighter', 'Emergency Coordinator']),
('government', 'Administration', ARRAY['City Manager', 'Department Head', 'Administrative Assistant', 'Policy Analyst', 'Program Coordinator']),

-- NGO departments
('ngo', 'Program Management', ARRAY['Executive Director', 'Program Director', 'Program Manager', 'Project Coordinator', 'Field Officer']),
('ngo', 'Fundraising', ARRAY['Development Director', 'Fundraising Manager', 'Grant Writer', 'Donor Relations Coordinator']),
('ngo', 'Communications', ARRAY['Communications Director', 'Communications Manager', 'Content Writer', 'Social Media Coordinator']),
('ngo', 'Operations', ARRAY['Operations Manager', 'Administrative Coordinator', 'Volunteer Coordinator', 'Finance Manager']),

-- School departments
('school', 'Elementary Education', ARRAY['Principal', 'Vice Principal', 'Elementary Teacher', 'Special Education Teacher', 'Reading Specialist', 'Counselor']),
('school', 'Secondary Education', ARRAY['Principal', 'Vice Principal', 'High School Teacher', 'Middle School Teacher', 'Counselor', 'Librarian']),
('school', 'Administration', ARRAY['Superintendent', 'Assistant Superintendent', 'Principal', 'Vice Principal', 'Administrative Assistant']),
('school', 'Support Services', ARRAY['School Psychologist', 'Social Worker', 'Nurse', 'Custodian', 'Food Service', 'Bus Driver']);

-- Update community analytics view to include department-wise analysis
CREATE OR REPLACE VIEW public.community_department_analytics AS
SELECT 
  p.community,
  p.department,
  COUNT(a.id) as total_assessments,
  COUNT(CASE WHEN a.predicted_risk_category = 'low' THEN 1 END) as low_risk_count,
  COUNT(CASE WHEN a.predicted_risk_category = 'moderate' THEN 1 END) as moderate_risk_count,
  COUNT(CASE WHEN a.predicted_risk_category = 'high' THEN 1 END) as high_risk_count,
  COUNT(CASE WHEN a.predicted_risk_category = 'severe' THEN 1 END) as severe_risk_count,
  DATE_TRUNC('month', a.created_at) as assessment_month
FROM public.profiles p
LEFT JOIN public.assessments a ON p.id = a.user_id
WHERE p.department IS NOT NULL
GROUP BY p.community, p.department, DATE_TRUNC('month', a.created_at);