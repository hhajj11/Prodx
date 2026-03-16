-- FILE: supabase/migrations/004_admin_dashboard.sql
-- Phase 6: Enhanced Admin Dashboard Features

-- AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    admin_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID,
    entity_name TEXT,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_admin ON audit_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

-- COUNTERFEIT REPORTS
DO $$ BEGIN CREATE TYPE report_status AS ENUM ('pending', 'investigating', 'confirmed', 'dismissed', 'resolved'); EXCEPTION WHEN duplicate_object THEN null; END $$;
DO $$ BEGIN CREATE TYPE report_severity AS ENUM ('low', 'medium', 'high', 'critical'); EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS counterfeit_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    reporter_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    evidence_urls TEXT[] DEFAULT '{}',
    purchase_location TEXT,
    purchase_date DATE,
    barcode_scanned TEXT,
    status report_status DEFAULT 'pending',
    severity report_severity DEFAULT 'medium',
    resolution_notes TEXT,
    resolved_at TIMESTAMPTZ,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON counterfeit_reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_severity ON counterfeit_reports(severity);

-- ANALYTICS
CREATE TABLE IF NOT EXISTS analytics_daily (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    date DATE NOT NULL UNIQUE,
    total_scans INTEGER DEFAULT 0,
    unique_users INTEGER DEFAULT 0,
    unique_products INTEGER DEFAULT 0,
    camera_scans INTEGER DEFAULT 0,
    manual_scans INTEGER DEFAULT 0,
    products_added INTEGER DEFAULT 0,
    new_users INTEGER DEFAULT 0,
    reports_submitted INTEGER DEFAULT 0,
    top_products JSONB DEFAULT '[]',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- SYSTEM SETTINGS
CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    category TEXT DEFAULT 'general',
    updated_by UUID REFERENCES auth.users(id),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO system_settings (key, value, description, category) VALUES
('trust_score_weights', '{"origin": 0.25, "safety": 0.30, "authenticity": 0.20, "environmental": 0.15, "ethical": 0.10}', 'Trust score weights', 'scoring'),
('maintenance_mode', 'false', 'Maintenance mode', 'general')
ON CONFLICT (key) DO NOTHING;

-- EXTEND ADMIN ROLES
ALTER TABLE admin_roles ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT '{}';
ALTER TABLE admin_roles ADD COLUMN IF NOT EXISTS last_login TIMESTAMPTZ;
ALTER TABLE admin_roles ADD COLUMN IF NOT EXISTS login_count INTEGER DEFAULT 0;

-- RLS
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can view audit logs" ON audit_logs;
CREATE POLICY "Admins can view audit logs" ON audit_logs FOR SELECT USING (is_admin(auth.uid()));

ALTER TABLE counterfeit_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can create reports" ON counterfeit_reports;
CREATE POLICY "Users can create reports" ON counterfeit_reports FOR INSERT WITH CHECK (auth.uid() = reporter_id);
DROP POLICY IF EXISTS "Admins can manage reports" ON counterfeit_reports;
CREATE POLICY "Admins can manage reports" ON counterfeit_reports FOR ALL USING (is_admin(auth.uid()));

ALTER TABLE analytics_daily ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can view analytics" ON analytics_daily;
CREATE POLICY "Admins can view analytics" ON analytics_daily FOR SELECT USING (is_admin(auth.uid()));

ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can manage settings" ON system_settings;
CREATE POLICY "Admins can manage settings" ON system_settings FOR ALL USING (is_admin(auth.uid()));
