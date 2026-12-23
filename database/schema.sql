-- SkillSwap PostgreSQL Schema for Supabase
-- Run this script in the Supabase SQL Editor to initialize tables, indexes, and Row Level Security.

-- Enable pgcrypto for UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users Profile Table (linked to Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 100),
  email TEXT UNIQUE NOT NULL,
  profile_picture TEXT DEFAULT '',
  bio TEXT DEFAULT '' CHECK (char_length(bio) <= 600),
  experience_level TEXT NOT NULL DEFAULT 'Intermediate'
    CHECK (experience_level IN ('Beginner', 'Intermediate', 'Advanced', 'Mentor')),
  learning_preferences TEXT DEFAULT '1-on-1 Live Video',
  availability TEXT DEFAULT 'Weekends',
  learning_goals TEXT DEFAULT '' CHECK (char_length(learning_goals) <= 500),
  portfolio_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Skills Catalog
CREATE TABLE IF NOT EXISTS public.skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  skill_name TEXT UNIQUE NOT NULL CHECK (char_length(skill_name) BETWEEN 1 AND 80),
  category TEXT NOT NULL DEFAULT 'General'
);

-- 3. User Skills Junction (Teach / Learn)
CREATE TABLE IF NOT EXISTS public.user_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  skill_type TEXT NOT NULL CHECK (skill_type IN ('teach', 'learn')),
  experience_level TEXT NOT NULL DEFAULT 'Intermediate'
    CHECK (experience_level IN ('Beginner', 'Intermediate', 'Advanced', 'Mentor')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, skill_id, skill_type)
);

-- 4. Connections (Peer Requests & Accepted Matches)
CREATE TABLE IF NOT EXISTS public.connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (sender_id <> receiver_id),
  UNIQUE (sender_id, receiver_id)
);

-- 5. Messages (One-to-One Real-Time Chat)
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  message TEXT NOT NULL CHECK (char_length(message) BETWEEN 1 AND 2000),
  read_status BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (sender_id <> receiver_id)
);

-- 6. Meetings (Jitsi Meet Video Sessions)
CREATE TABLE IF NOT EXISTS public.meetings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  room_id TEXT UNIQUE NOT NULL CHECK (char_length(room_id) BETWEEN 8 AND 120),
  title TEXT NOT NULL DEFAULT 'Skill Exchange Session' CHECK (char_length(title) <= 120),
  notes TEXT DEFAULT '' CHECK (char_length(notes) <= 500),
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 45 CHECK (duration_minutes BETWEEN 15 AND 180),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'scheduled', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (host_id <> participant_id)
);

-- 7. Reviews & Ratings
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reviewer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reviewed_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  meeting_id UUID REFERENCES public.meetings(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  feedback TEXT DEFAULT '' CHECK (char_length(feedback) <= 600),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (reviewer_id <> reviewed_user_id)
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_user_skills_user_id ON public.user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_skill_id ON public.user_skills(skill_id);
CREATE INDEX IF NOT EXISTS idx_connections_sender ON public.connections(sender_id);
CREATE INDEX IF NOT EXISTS idx_connections_receiver ON public.connections(receiver_id);
CREATE INDEX IF NOT EXISTS idx_messages_pair ON public.messages(sender_id, receiver_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_meetings_host ON public.meetings(host_id, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_meetings_participant ON public.meetings(participant_id, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_reviews_target ON public.reviews(reviewed_user_id);

-- Automatic updated_at trigger
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_connections_updated_at ON public.connections;
CREATE TRIGGER trg_connections_updated_at
  BEFORE UPDATE ON public.connections
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Enable Row Level Security (RLS) on every table
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Users Policies: Authenticated users can browse peer profiles (email omitted from public views in production) and edit only their own row
CREATE POLICY "Authenticated users can read profiles"
  ON public.users FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can insert own profile"
  ON public.users FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Skills Policies: Public catalog read, authenticated insert
CREATE POLICY "Anyone can view skills catalog"
  ON public.skills FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can add catalog skills"
  ON public.skills FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- User Skills Policies
CREATE POLICY "Authenticated users can view user skills"
  ON public.user_skills FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users manage own skills"
  ON public.user_skills FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Connections Policies: Only participants can read/update
CREATE POLICY "Users can read own connections"
  ON public.connections FOR SELECT
  TO authenticated
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can create connection requests as sender"
  ON public.connections FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Receivers or senders can update own connections"
  ON public.connections FOR UPDATE
  TO authenticated
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Messages Policies: Strictly private to sender and receiver
CREATE POLICY "Users can read only own messages"
  ON public.messages FOR SELECT
  TO authenticated
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can send messages as themselves"
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Receivers can mark messages as read"
  ON public.messages FOR UPDATE
  TO authenticated
  USING (auth.uid() = receiver_id)
  WITH CHECK (auth.uid() = receiver_id);

-- Meetings Policies: Strictly visible to host and participant
CREATE POLICY "Users can read own meetings"
  ON public.meetings FOR SELECT
  TO authenticated
  USING (auth.uid() = host_id OR auth.uid() = participant_id);

CREATE POLICY "Users can schedule meetings as host"
  ON public.meetings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = host_id);

CREATE POLICY "Host or participant can update meeting status"
  ON public.meetings FOR UPDATE
  TO authenticated
  USING (auth.uid() = host_id OR auth.uid() = participant_id);

-- Reviews Policies
CREATE POLICY "Authenticated users can read reviews"
  ON public.reviews FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can create reviews as themselves"
  ON public.reviews FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reviewer_id);

-- Seed core skills catalog
INSERT INTO public.skills (skill_name, category) VALUES
  ('React', 'Frontend'),
  ('JavaScript', 'Frontend'),
  ('HTML & CSS', 'Frontend'),
  ('UI/UX Design', 'Design'),
  ('Figma', 'Design'),
  ('Graphic Design', 'Design'),
  ('Canva', 'Design'),
  ('Python', 'Data & AI'),
  ('Machine Learning', 'Data & AI'),
  ('Data Analytics', 'Data & AI'),
  ('SQL', 'Data & AI'),
  ('Java', 'Backend'),
  ('Node.js', 'Backend'),
  ('Backend Development', 'Backend'),
  ('Android Development', 'Mobile'),
  ('Video Editing', 'Media'),
  ('Motion Graphics', 'Media'),
  ('Photography', 'Media'),
  ('Photo Editing', 'Media'),
  ('Digital Marketing', 'Marketing'),
  ('SEO', 'Marketing'),
  ('Content Writing', 'Writing'),
  ('Communication', 'Soft Skills')
ON CONFLICT (skill_name) DO NOTHING;

-- Enable Supabase Realtime for messages & meetings (run in Dashboard > Database > Replication if preferred)
-- ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
-- ALTER PUBLICATION supabase_realtime ADD TABLE public.meetings;
