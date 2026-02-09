-- ============================================
-- VIBE CODING PLATFORM - COMPLETE SQL SCHEMA
-- ============================================
-- Execute this script in Supabase SQL Editor
-- This creates ALL tables with RLS policies
-- ============================================

-- Enable UUID extension (usually enabled by default)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- 1. PROJECTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    template_id VARCHAR(100),
    initial_prompt TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Migration: Add initial_prompt column if it doesn't exist (for existing databases)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_schema = 'public' 
                   AND table_name = 'projects' 
                   AND column_name = 'initial_prompt') THEN
        ALTER TABLE public.projects ADD COLUMN initial_prompt TEXT;
    END IF;
END $$;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON public.projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_updated_at ON public.projects(updated_at DESC);

-- Enable RLS
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- RLS Policies for projects
DROP POLICY IF EXISTS "Users can view own projects" ON public.projects;
CREATE POLICY "Users can view own projects" ON public.projects
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own projects" ON public.projects;
CREATE POLICY "Users can create own projects" ON public.projects
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own projects" ON public.projects;
CREATE POLICY "Users can update own projects" ON public.projects
    FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own projects" ON public.projects;
CREATE POLICY "Users can delete own projects" ON public.projects
    FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- 2. PROJECT FILES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.project_files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    file_path VARCHAR(1000) NOT NULL,
    file_content TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Ensure unique file paths within a project
    CONSTRAINT unique_file_path_per_project UNIQUE (project_id, file_path)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_project_files_project_id ON public.project_files(project_id);
CREATE INDEX IF NOT EXISTS idx_project_files_user_id ON public.project_files(user_id);
CREATE INDEX IF NOT EXISTS idx_project_files_path ON public.project_files(file_path);

-- Enable RLS
ALTER TABLE public.project_files ENABLE ROW LEVEL SECURITY;

-- RLS Policies for project_files
DROP POLICY IF EXISTS "Users can view own project files" ON public.project_files;
CREATE POLICY "Users can view own project files" ON public.project_files
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own project files" ON public.project_files;
CREATE POLICY "Users can create own project files" ON public.project_files
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own project files" ON public.project_files;
CREATE POLICY "Users can update own project files" ON public.project_files
    FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own project files" ON public.project_files;
CREATE POLICY "Users can delete own project files" ON public.project_files
    FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- 3. PROJECT SNAPSHOTS TABLE (Versioning)
-- ============================================
CREATE TABLE IF NOT EXISTS public.project_snapshots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    files_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_project_snapshots_project_id ON public.project_snapshots(project_id);
CREATE INDEX IF NOT EXISTS idx_project_snapshots_user_id ON public.project_snapshots(user_id);
CREATE INDEX IF NOT EXISTS idx_project_snapshots_created_at ON public.project_snapshots(created_at DESC);

-- Enable RLS
ALTER TABLE public.project_snapshots ENABLE ROW LEVEL SECURITY;

-- RLS Policies for project_snapshots
DROP POLICY IF EXISTS "Users can view own project snapshots" ON public.project_snapshots;
CREATE POLICY "Users can view own project snapshots" ON public.project_snapshots
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own project snapshots" ON public.project_snapshots;
CREATE POLICY "Users can create own project snapshots" ON public.project_snapshots
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own project snapshots" ON public.project_snapshots;
CREATE POLICY "Users can update own project snapshots" ON public.project_snapshots
    FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own project snapshots" ON public.project_snapshots;
CREATE POLICY "Users can delete own project snapshots" ON public.project_snapshots
    FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- 4. AUTOMATIC UPDATED_AT TRIGGER
-- ============================================
-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for projects table
DROP TRIGGER IF EXISTS update_projects_updated_at ON public.projects;
CREATE TRIGGER update_projects_updated_at
    BEFORE UPDATE ON public.projects
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger for project_files table
DROP TRIGGER IF EXISTS update_project_files_updated_at ON public.project_files;
CREATE TRIGGER update_project_files_updated_at
    BEFORE UPDATE ON public.project_files
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- 5. GRANT PERMISSIONS
-- ============================================
-- Grant usage on schema
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Grant permissions on tables
GRANT ALL ON public.projects TO authenticated;
GRANT ALL ON public.project_files TO authenticated;
GRANT ALL ON public.project_snapshots TO authenticated;

-- Grant SELECT to anon (optional, for public read access)
-- GRANT SELECT ON public.projects TO anon;

-- ============================================
-- 6. VERIFICATION QUERIES
-- ============================================
-- Run these to verify everything was created correctly:

-- Check tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('projects', 'project_files', 'project_snapshots');

-- Check RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('projects', 'project_files', 'project_snapshots');

-- Check policies exist
SELECT schemaname, tablename, policyname, cmd 
FROM pg_policies 
WHERE schemaname = 'public'
ORDER BY tablename, cmd;

-- ============================================
-- SCHEMA COMPLETE!
-- ============================================
-- Tables created:
--   1. projects - User projects
--   2. project_files - Files within projects
--   3. project_snapshots - Version snapshots
--
-- Security features:
--   ✓ UUID primary keys
--   ✓ Row Level Security (RLS) enabled
--   ✓ CRUD policies per table
--   ✓ CASCADE delete for referential integrity
--   ✓ Automatic updated_at timestamps
--   ✓ Indexes for performance
-- ============================================
