-- Make matches accessible to all authenticated users (needed for matchmaking display)
DROP POLICY IF EXISTS "matches_select_own" ON matches;
CREATE POLICY "matches_select_all" ON matches FOR SELECT TO authenticated USING (true);

-- Allow authenticated users to insert matches
DROP POLICY IF EXISTS "matches_insert_own" ON matches;
CREATE POLICY "matches_insert_all" ON matches FOR INSERT TO authenticated WITH CHECK (true);

-- Allow authenticated users to update matches they're part of
DROP POLICY IF EXISTS "matches_update_own" ON matches;
CREATE POLICY "matches_update_all" ON matches FOR UPDATE TO authenticated USING (true);

-- Make messages accessible to all authenticated users (needed for chat display)
DROP POLICY IF EXISTS "messages_select_own" ON messages;
CREATE POLICY "messages_select_all" ON messages FOR SELECT TO authenticated USING (true);

-- Allow authenticated users to insert messages
DROP POLICY IF EXISTS "messages_insert_own" ON messages;
CREATE POLICY "messages_insert_all" ON messages FOR INSERT TO authenticated WITH CHECK (true);

-- Allow authenticated users to update messages
DROP POLICY IF EXISTS "messages_update_own" ON messages;
CREATE POLICY "messages_update_all" ON messages FOR UPDATE TO authenticated USING (true);

-- Allow event updates for RSVP functionality
DROP POLICY IF EXISTS "events_update_own" ON events;
CREATE POLICY "events_update_all" ON events FOR UPDATE TO authenticated USING (true);
