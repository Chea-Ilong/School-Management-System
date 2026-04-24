-- First, temporarily drop the check constraint safely to update it
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;

-- Add the check constraint with 'parent' included
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('admin', 'teacher', 'student', 'parent'));

-- Create the parents table
CREATE TABLE IF NOT EXISTS parents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  phone text,
  address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create a junction table to link students to their parents
CREATE TABLE IF NOT EXISTS student_parents (
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  parent_id uuid NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  relationship_type text DEFAULT 'parent', -- e.g., 'mother', 'father', 'guardian'
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, parent_id)
);

-- Add some useful indexes
CREATE INDEX IF NOT EXISTS idx_student_parents_student_id ON student_parents(student_id);
CREATE INDEX IF NOT EXISTS idx_student_parents_parent_id ON student_parents(parent_id);
