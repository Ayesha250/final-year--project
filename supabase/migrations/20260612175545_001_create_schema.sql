-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  avatar_url TEXT,
  bio TEXT DEFAULT '',
  skills_to_teach TEXT[] DEFAULT '{}',
  skills_to_learn TEXT[] DEFAULT '{}',
  rating NUMERIC(3,2) DEFAULT 0.00,
  completed_swaps INTEGER DEFAULT 0,
  availability TEXT DEFAULT 'Part-time',
  location TEXT DEFAULT '',
  earned_badges TEXT[] DEFAULT '{}',
  total_hours_swapped INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Matches table
CREATE TABLE matches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_a_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  user_b_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  match_score INTEGER DEFAULT 0,
  match_type TEXT DEFAULT 'one-way',
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Messages table
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Events table
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  host_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  skill_category TEXT DEFAULT '',
  event_date TIMESTAMPTZ NOT NULL,
  max_slots INTEGER DEFAULT 10,
  current_slots INTEGER DEFAULT 0,
  registered_user_ids UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Badges table (reference)
CREATE TABLE badges (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  icon TEXT DEFAULT '',
  condition TEXT DEFAULT ''
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "profiles_select_all" ON profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "profiles_delete_own" ON profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Matches policies
CREATE POLICY "matches_select_own" ON matches FOR SELECT TO authenticated USING (auth.uid() = user_a_id OR auth.uid() = user_b_id);
CREATE POLICY "matches_insert_own" ON matches FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_a_id);
CREATE POLICY "matches_update_own" ON matches FOR UPDATE TO authenticated USING (auth.uid() = user_a_id OR auth.uid() = user_b_id);
CREATE POLICY "matches_delete_own" ON matches FOR DELETE TO authenticated USING (auth.uid() = user_a_id OR auth.uid() = user_b_id);

-- Messages policies
CREATE POLICY "messages_select_own" ON messages FOR SELECT TO authenticated USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
CREATE POLICY "messages_insert_own" ON messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = sender_id);
CREATE POLICY "messages_update_own" ON messages FOR UPDATE TO authenticated USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
CREATE POLICY "messages_delete_own" ON messages FOR DELETE TO authenticated USING (auth.uid() = sender_id);

-- Events policies
CREATE POLICY "events_select_all" ON events FOR SELECT TO authenticated USING (true);
CREATE POLICY "events_insert_own" ON events FOR INSERT TO authenticated WITH CHECK (auth.uid() = host_id);
CREATE POLICY "events_update_own" ON events FOR UPDATE TO authenticated USING (auth.uid() = host_id);
CREATE POLICY "events_delete_own" ON events FOR DELETE TO authenticated USING (auth.uid() = host_id);

-- Badges policies (read-only reference)
CREATE POLICY "badges_select_all" ON badges FOR SELECT TO authenticated USING (true);

-- Indexes
CREATE INDEX idx_profiles_user_id ON profiles(user_id);
CREATE INDEX idx_matches_users ON matches(user_a_id, user_b_id);
CREATE INDEX idx_messages_match_id ON messages(match_id);
CREATE INDEX idx_messages_created_at ON messages(created_at);
CREATE INDEX idx_events_date ON events(event_date);
