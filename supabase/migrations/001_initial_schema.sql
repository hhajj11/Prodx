-- FILE: supabase/migrations/001_initial_schema.sql

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For fuzzy text search

-- ============================================================================
-- PRODUCTS TABLE
-- ============================================================================
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  barcode TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  brand TEXT,
  category TEXT,
  image_url TEXT,
  
  -- Origin information
  origin_country TEXT,
  origin_regions TEXT[],
  manufacturing_country TEXT,
  
  -- External API data
  external_id TEXT, -- ID from Open Food Facts or other API
  external_source TEXT, -- 'openfoodfacts', 'upc_database', etc.
  external_data JSONB, -- Raw API response for reference
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_fetched_at TIMESTAMPTZ,
  
  -- Search optimization
  search_vector TSVECTOR
);

-- Indexes for products
CREATE INDEX idx_products_barcode ON products(barcode);
CREATE INDEX idx_products_name_trgm ON products USING gin(name gin_trgm_ops);
CREATE INDEX idx_products_brand_trgm ON products USING gin(brand gin_trgm_ops);
CREATE INDEX idx_products_search_vector ON products USING gin(search_vector);
CREATE INDEX idx_products_category ON products(category);

-- Trigger to update search_vector
CREATE OR REPLACE FUNCTION products_search_vector_update() RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := 
    setweight(to_tsvector('english', COALESCE(NEW.name, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW.brand, '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(NEW.category, '')), 'C') ||
    setweight(to_tsvector('english', COALESCE(NEW.barcode, '')), 'D');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER products_search_vector_trigger
  BEFORE INSERT OR UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION products_search_vector_update();

-- ============================================================================
-- COUNTRY INDICATORS TABLE (for ethical/environmental scoring)
-- ============================================================================
CREATE TABLE country_indicators (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  country_code TEXT UNIQUE NOT NULL, -- ISO 3166-1 alpha-2
  country_name TEXT NOT NULL,
  
  -- Labor & Ethics (0-100 scale)
  labor_rights_score INTEGER CHECK (labor_rights_score >= 0 AND labor_rights_score <= 100),
  child_labor_risk INTEGER CHECK (child_labor_risk >= 0 AND child_labor_risk <= 100),
  environmental_score INTEGER CHECK (environmental_score >= 0 AND environmental_score <= 100),
  
  -- Regulatory
  product_safety_standards INTEGER CHECK (product_safety_standards >= 0 AND product_safety_standards <= 100),
  counterfeit_risk INTEGER CHECK (counterfeit_risk >= 0 AND counterfeit_risk <= 100),
  
  -- Metadata
  data_source TEXT,
  last_updated TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_country_indicators_code ON country_indicators(country_code);

-- ============================================================================
-- PRODUCT ALTERNATIVES TABLE (safer/better alternatives)
-- ============================================================================
CREATE TABLE product_alternatives (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  alternative_product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  reason TEXT NOT NULL, -- Why this is a better alternative
  score_improvement INTEGER, -- Expected trust score improvement
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_alternatives_product ON product_alternatives(product_id);

-- ============================================================================
-- USER SCAN HISTORY
-- ============================================================================
CREATE TABLE scan_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  barcode TEXT NOT NULL,
  scanned_at TIMESTAMPTZ DEFAULT NOW(),
  scan_method TEXT, -- 'camera', 'manual', 'search'
  
  -- Cached score at time of scan
  trust_score INTEGER,
  counterfeit_risk TEXT
);

CREATE INDEX idx_scan_history_user ON scan_history(user_id, scanned_at DESC);
CREATE INDEX idx_scan_history_product ON scan_history(product_id);

-- RLS Policies for scan_history
ALTER TABLE scan_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own scan history"
  ON scan_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own scans"
  ON scan_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own scans"
  ON scan_history FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- USER FAVOURITES
-- ============================================================================
CREATE TABLE favourites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, product_id)
);

CREATE INDEX idx_favourites_user ON favourites(user_id, created_at DESC);
CREATE INDEX idx_favourites_product ON favourites(product_id);

-- RLS Policies for favourites
ALTER TABLE favourites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own favourites"
  ON favourites FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own favourites"
  ON favourites FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own favourites"
  ON favourites FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- USER PREFERENCES (for GDPR compliance and personalization)
-- ============================================================================
CREATE TABLE user_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  dietary_restrictions TEXT[],
  allergens TEXT[],
  ethical_priorities TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own preferences"
  ON user_preferences FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own preferences"
  ON user_preferences FOR ALL
  USING (auth.uid() = user_id);

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- VIEWS (for easier querying)
-- ============================================================================

-- Popular products view
CREATE OR REPLACE VIEW popular_products AS
SELECT 
  p.*,
  COUNT(DISTINCT sh.user_id) as scan_count,
  COUNT(DISTINCT f.user_id) as favourite_count
FROM products p
LEFT JOIN scan_history sh ON p.id = sh.product_id
LEFT JOIN favourites f ON p.id = f.product_id
GROUP BY p.id
ORDER BY scan_count DESC, favourite_count DESC;