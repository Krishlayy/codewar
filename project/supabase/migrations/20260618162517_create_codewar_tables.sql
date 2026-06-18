/*
# CodeWar Game Tables

Creates the real-time multiplayer CodeWar game backend using Supabase.

## Tables

### rooms
Stores game room state. Each room has a 6-char code, a status, and the chosen problem index.
- id: uuid primary key
- code: 6-char room code (unique)
- status: waiting | starting | playing | finished
- problem_index: which problem is being played
- winner_id: player_id of the winner
- created_at: timestamp

### players
Stores each player's state within a room.
- id: uuid primary key
- room_code: references rooms.code
- player_id: client-generated ID (localStorage)
- player_name: display name
- socket_id: realtime presence key
- is_ready: whether player clicked ready
- code: current editor code
- language: javascript | python | cpp
- joined_at: timestamp

### chat_messages
Stores in-game chat messages.
- id: uuid primary key
- room_code: which room
- sender_name: display name of sender
- text: message content
- created_at: timestamp

## Security
RLS enabled on all tables with anon+authenticated access (no login required).
*/

CREATE TABLE IF NOT EXISTS rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'waiting',
  problem_index integer,
  winner_id text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code text NOT NULL REFERENCES rooms(code) ON DELETE CASCADE,
  player_id text NOT NULL,
  player_name text NOT NULL,
  is_ready boolean NOT NULL DEFAULT false,
  code text NOT NULL DEFAULT '',
  language text NOT NULL DEFAULT 'javascript',
  joined_at timestamptz DEFAULT now(),
  UNIQUE(room_code, player_id)
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code text NOT NULL REFERENCES rooms(code) ON DELETE CASCADE,
  sender_name text NOT NULL,
  text text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_players_room_code ON players(room_code);
CREATE INDEX IF NOT EXISTS idx_chat_messages_room_code ON chat_messages(room_code);

-- RLS
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Rooms policies (public, no auth needed)
DROP POLICY IF EXISTS "anon_select_rooms" ON rooms;
CREATE POLICY "anon_select_rooms" ON rooms FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_rooms" ON rooms;
CREATE POLICY "anon_insert_rooms" ON rooms FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_rooms" ON rooms;
CREATE POLICY "anon_update_rooms" ON rooms FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

-- Players policies
DROP POLICY IF EXISTS "anon_select_players" ON players;
CREATE POLICY "anon_select_players" ON players FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_players" ON players;
CREATE POLICY "anon_insert_players" ON players FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_players" ON players;
CREATE POLICY "anon_update_players" ON players FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_players" ON players;
CREATE POLICY "anon_delete_players" ON players FOR DELETE TO anon, authenticated USING (true);

-- Chat messages policies
DROP POLICY IF EXISTS "anon_select_chat" ON chat_messages;
CREATE POLICY "anon_select_chat" ON chat_messages FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_chat" ON chat_messages;
CREATE POLICY "anon_insert_chat" ON chat_messages FOR INSERT TO anon, authenticated WITH CHECK (true);
