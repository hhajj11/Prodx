-- FILE: supabase/migrations/add_extended_product_fields.sql
-- Migration to add extended product fields to the products table
-- Run this in your Supabase SQL editor

-- Add new columns to products table (if they don't exist)
DO $$ 
BEGIN
    -- Description
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'description') THEN
        ALTER TABLE products ADD COLUMN description TEXT;
    END IF;

    -- Ingredients (array of text)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'ingredients') THEN
        ALTER TABLE products ADD COLUMN ingredients TEXT[];
    END IF;

    -- Allergens (array of text)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'allergens') THEN
        ALTER TABLE products ADD COLUMN allergens TEXT[];
    END IF;

    -- Certifications (array of text)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'certifications') THEN
        ALTER TABLE products ADD COLUMN certifications TEXT[];
    END IF;

    -- Weight
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'weight') THEN
        ALTER TABLE products ADD COLUMN weight DECIMAL(10,2);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'weight_unit') THEN
        ALTER TABLE products ADD COLUMN weight_unit VARCHAR(10) DEFAULT 'g';
    END IF;

    -- Volume
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'volume') THEN
        ALTER TABLE products ADD COLUMN volume DECIMAL(10,2);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'volume_unit') THEN
        ALTER TABLE products ADD COLUMN volume_unit VARCHAR(10) DEFAULT 'ml';
    END IF;

    -- Price range
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'price_range') THEN
        ALTER TABLE products ADD COLUMN price_range VARCHAR(50);
    END IF;

    -- Shelf life
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'shelf_life_days') THEN
        ALTER TABLE products ADD COLUMN shelf_life_days INTEGER;
    END IF;

    -- Instructions
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'storage_instructions') THEN
        ALTER TABLE products ADD COLUMN storage_instructions TEXT;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'usage_instructions') THEN
        ALTER TABLE products ADD COLUMN usage_instructions TEXT;
    END IF;

    -- Warnings
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'warnings') THEN
        ALTER TABLE products ADD COLUMN warnings TEXT;
    END IF;

    -- Age restriction
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'age_restriction') THEN
        ALTER TABLE products ADD COLUMN age_restriction INTEGER;
    END IF;

    -- Dietary flags
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'is_organic') THEN
        ALTER TABLE products ADD COLUMN is_organic BOOLEAN DEFAULT FALSE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'is_vegan') THEN
        ALTER TABLE products ADD COLUMN is_vegan BOOLEAN DEFAULT FALSE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'is_halal') THEN
        ALTER TABLE products ADD COLUMN is_halal BOOLEAN DEFAULT FALSE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'is_kosher') THEN
        ALTER TABLE products ADD COLUMN is_kosher BOOLEAN DEFAULT FALSE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'is_gluten_free') THEN
        ALTER TABLE products ADD COLUMN is_gluten_free BOOLEAN DEFAULT FALSE;
    END IF;

    -- External source info
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'external_url') THEN
        ALTER TABLE products ADD COLUMN external_url TEXT;
    END IF;

END $$;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_origin_country ON products(origin_country);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
CREATE INDEX IF NOT EXISTS idx_products_is_organic ON products(is_organic) WHERE is_organic = TRUE;
CREATE INDEX IF NOT EXISTS idx_products_is_vegan ON products(is_vegan) WHERE is_vegan = TRUE;
CREATE INDEX IF NOT EXISTS idx_products_is_halal ON products(is_halal) WHERE is_halal = TRUE;

-- Add comment to table
COMMENT ON TABLE products IS 'Product catalog with comprehensive information including ingredients, allergens, certifications, and dietary information';
