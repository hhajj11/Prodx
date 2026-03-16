-- FILE: supabase/migrations/003_fix_admin_trigger.sql

-- Drop the existing trigger if it exists
DROP TRIGGER IF EXISTS auto_admin_first_user ON auth.users;
DROP FUNCTION IF EXISTS make_first_user_admin();

-- Create a safer version that won't cause errors
CREATE OR REPLACE FUNCTION make_first_user_admin()
RETURNS TRIGGER AS $$
BEGIN
  -- Only run if admin_roles table exists and is empty
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'admin_roles') THEN
    IF NOT EXISTS (SELECT 1 FROM admin_roles LIMIT 1) THEN
      INSERT INTO admin_roles (user_id, role)
      VALUES (NEW.id, 'super_admin')
      ON CONFLICT (user_id) DO NOTHING;
    END IF;
  END IF;
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- If anything fails, just continue without making admin
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger
CREATE TRIGGER auto_admin_first_user
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION make_first_user_admin();