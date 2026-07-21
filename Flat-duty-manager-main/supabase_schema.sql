-- SQL Schema for Flat Duty Manager
-- Run this in your Supabase Project -> SQL Editor to set up tables and public access policies.

-- 1. Members Table
CREATE TABLE IF NOT EXISTS members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('member', 'admin')),
  has_morning_tiffin BOOLEAN DEFAULT true,
  has_night_tiffin BOOLEAN DEFAULT true,
  has_cleaning BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Settings Table
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Duty Statuses Table
CREATE TABLE IF NOT EXISTS duty_statuses (
  key TEXT PRIMARY KEY, -- Format: yyyy-MM-dd_dutyType_member
  status TEXT NOT NULL CHECK (status IN ('Pending', 'Completed', 'Missed')),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Penalties Table
CREATE TABLE IF NOT EXISTS penalties (
  id TEXT PRIMARY KEY,
  member_name TEXT NOT NULL,
  duty_type TEXT NOT NULL,
  date TEXT NOT NULL, -- Format: "dd MMMM yyyy"
  reason TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Paid', 'Unpaid')),
  payment_date TEXT, -- Format: "dd MMMM yyyy"
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Admin Logs Table
CREATE TABLE IF NOT EXISTS admin_logs (
  id TEXT PRIMARY KEY,
  timestamp TEXT NOT NULL, -- ISO string
  date TEXT NOT NULL, -- Format: "dd MMMM yyyy"
  duty_type TEXT NOT NULL,
  members TEXT NOT NULL,
  status TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Votes Table
CREATE TABLE IF NOT EXISTS votes (
  key TEXT PRIMARY KEY, -- Format: yyyy-MM-dd_dutyType_memberName
  yes_votes JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of voter names
  no_votes JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of voter names
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Row Level Security (RLS)
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE duty_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE penalties ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

-- Drop existing public policies if they exist (to allow safe re-runs)
DROP POLICY IF EXISTS "Allow public select" ON members;
DROP POLICY IF EXISTS "Allow public insert" ON members;
DROP POLICY IF EXISTS "Allow public update" ON members;
DROP POLICY IF EXISTS "Allow public delete" ON members;

DROP POLICY IF EXISTS "Allow public select" ON settings;
DROP POLICY IF EXISTS "Allow public insert" ON settings;
DROP POLICY IF EXISTS "Allow public update" ON settings;
DROP POLICY IF EXISTS "Allow public delete" ON settings;

DROP POLICY IF EXISTS "Allow public select" ON duty_statuses;
DROP POLICY IF EXISTS "Allow public insert" ON duty_statuses;
DROP POLICY IF EXISTS "Allow public update" ON duty_statuses;
DROP POLICY IF EXISTS "Allow public delete" ON duty_statuses;

DROP POLICY IF EXISTS "Allow public select" ON penalties;
DROP POLICY IF EXISTS "Allow public insert" ON penalties;
DROP POLICY IF EXISTS "Allow public update" ON penalties;
DROP POLICY IF EXISTS "Allow public delete" ON penalties;

DROP POLICY IF EXISTS "Allow public select" ON admin_logs;
DROP POLICY IF EXISTS "Allow public insert" ON admin_logs;
DROP POLICY IF EXISTS "Allow public update" ON admin_logs;
DROP POLICY IF EXISTS "Allow public delete" ON admin_logs;

DROP POLICY IF EXISTS "Allow public select" ON votes;
DROP POLICY IF EXISTS "Allow public insert" ON votes;
DROP POLICY IF EXISTS "Allow public update" ON votes;
DROP POLICY IF EXISTS "Allow public delete" ON votes;

-- Enable Public Access Policies
CREATE POLICY "Allow public select" ON members FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON members FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON members FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON members FOR DELETE USING (true);

CREATE POLICY "Allow public select" ON settings FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON settings FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON settings FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON settings FOR DELETE USING (true);

CREATE POLICY "Allow public select" ON duty_statuses FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON duty_statuses FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON duty_statuses FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON duty_statuses FOR DELETE USING (true);

CREATE POLICY "Allow public select" ON penalties FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON penalties FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON penalties FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON penalties FOR DELETE USING (true);

CREATE POLICY "Allow public select" ON admin_logs FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON admin_logs FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON admin_logs FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON admin_logs FOR DELETE USING (true);

CREATE POLICY "Allow public select" ON votes FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON votes FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON votes FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON votes FOR DELETE USING (true);
