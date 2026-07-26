-- Create jobs table
CREATE TABLE IF NOT EXISTS public.jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    platform TEXT NOT NULL, -- 'Greenhouse', 'Lever', 'Workable', 'Wellfound'
    title TEXT NOT NULL,
    company TEXT NOT NULL,
    company_logo TEXT,
    location TEXT,
    salary TEXT,
    job_type TEXT,
    experience_level TEXT,
    description TEXT,
    tags JSONB DEFAULT '[]'::jsonb,
    match_score INTEGER DEFAULT 0,
    job_url TEXT NOT NULL,
    source_url TEXT,
    applied_status BOOLEAN DEFAULT false,
    saved_status BOOLEAN DEFAULT false,
    fetched_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

-- Create policy to allow users to manage their own jobs
DROP POLICY IF EXISTS "Users can manage their own jobs" ON public.jobs;
CREATE POLICY "Users can manage their own jobs" ON public.jobs 
    FOR ALL USING (auth.uid() = user_id);
