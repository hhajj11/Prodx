-- FILE: supabase/seed_complete.sql
-- Complete seed data including Morocco and local brands
-- Run this instead of the original seed.sql

-- ============================================================================
-- SEED DATA FOR COUNTRY INDICATORS
-- ============================================================================
INSERT INTO country_indicators (country_code, country_name, labor_rights_score, child_labor_risk, environmental_score, product_safety_standards, counterfeit_risk, data_source) VALUES
-- High standards countries
('US', 'United States', 85, 10, 70, 95, 20, 'Mock Data 2024'),
('DE', 'Germany', 90, 5, 85, 98, 15, 'Mock Data 2024'),
('JP', 'Japan', 88, 8, 80, 97, 18, 'Mock Data 2024'),
('GB', 'United Kingdom', 87, 10, 75, 95, 20, 'Mock Data 2024'),
('FR', 'France', 88, 8, 82, 96, 18, 'Mock Data 2024'),
('CA', 'Canada', 86, 10, 78, 94, 20, 'Mock Data 2024'),
('AU', 'Australia', 85, 10, 76, 93, 22, 'Mock Data 2024'),
('CH', 'Switzerland', 92, 5, 88, 99, 12, 'Mock Data 2024'),
('SE', 'Sweden', 93, 5, 90, 98, 10, 'Mock Data 2024'),
('NL', 'Netherlands', 90, 7, 86, 97, 15, 'Mock Data 2024'),

-- Medium standards countries
('CN', 'China', 55, 45, 50, 65, 60, 'Mock Data 2024'),
('IN', 'India', 60, 40, 55, 70, 55, 'Mock Data 2024'),
('BR', 'Brazil', 65, 35, 60, 72, 50, 'Mock Data 2024'),
('MX', 'Mexico', 68, 32, 62, 75, 48, 'Mock Data 2024'),
('TH', 'Thailand', 62, 38, 58, 73, 52, 'Mock Data 2024'),
('VN', 'Vietnam', 58, 42, 53, 68, 58, 'Mock Data 2024'),
('TR', 'Turkey', 66, 34, 61, 74, 50, 'Mock Data 2024'),
('PL', 'Poland', 78, 20, 72, 85, 35, 'Mock Data 2024'),
('IT', 'Italy', 82, 15, 74, 90, 30, 'Mock Data 2024'),
('ES', 'Spain', 80, 18, 73, 88, 32, 'Mock Data 2024'),
('MA', 'Morocco', 72, 28, 65, 78, 42, 'Mock Data 2024'),
('LB', 'Lebanon', 70, 30, 60, 75, 45, 'Mock Data 2024'),

-- Lower standards countries
('BD', 'Bangladesh', 45, 60, 40, 50, 70, 'Mock Data 2024'),
('PK', 'Pakistan', 48, 58, 42, 52, 68, 'Mock Data 2024'),
('MM', 'Myanmar', 40, 65, 38, 45, 75, 'Mock Data 2024');

-- ============================================================================
-- SEED DATA FOR PRODUCTS
-- ============================================================================
INSERT INTO products (barcode, name, brand, category, origin_country, manufacturing_country, image_url, external_source) VALUES

-- ============================================================================
-- MOROCCAN WATER BRANDS
-- ============================================================================
('6111000283015', 'Sidi Ali Natural Mineral Water 1.5L', 'Sidi Ali', 'Beverages', 'MA', 'MA', null, 'mock'),
('6111000283022', 'Sidi Ali Natural Mineral Water 0.5L', 'Sidi Ali', 'Beverages', 'MA', 'MA', null, 'mock'),
('6111000284012', 'Sidi Harazem Natural Mineral Water 1.5L', 'Sidi Harazem', 'Beverages', 'MA', 'MA', null, 'mock'),
('6111000284029', 'Sidi Harazem Natural Mineral Water 0.5L', 'Sidi Harazem', 'Beverages', 'MA', 'MA', null, 'mock'),
('6111000285019', 'Aïn Atlas Natural Spring Water 1.5L', 'Aïn Atlas', 'Beverages', 'MA', 'MA', null, 'mock'),
('6111000285026', 'Aïn Atlas Natural Spring Water 0.5L', 'Aïn Atlas', 'Beverages', 'MA', 'MA', null, 'mock'),
('6111000286016', 'Aïn Saïss Mineral Water 1.5L', 'Aïn Saïss', 'Beverages', 'MA', 'MA', null, 'mock'),
('6111000287013', 'Oulmès Sparkling Water 1L', 'Oulmès', 'Beverages', 'MA', 'MA', null, 'mock'),
('6111000287020', 'Oulmès Sparkling Water 0.5L', 'Oulmès', 'Beverages', 'MA', 'MA', null, 'mock'),
('6111000288010', 'Bahia Natural Spring Water 1.5L', 'Bahia', 'Beverages', 'MA', 'MA', null, 'mock'),
('6111000289017', 'Ciel Natural Spring Water 1.5L', 'Ciel', 'Beverages', 'MA', 'MA', null, 'mock'),

-- ============================================================================
-- MOROCCAN FOOD & BEVERAGE BRANDS
-- ============================================================================
-- Dairy Products
('6111001100015', 'Centrale Danone Milk 1L', 'Centrale', 'Dairy', 'MA', 'MA', null, 'mock'),
('6111001100022', 'Danone Activia Yogurt', 'Danone', 'Dairy', 'MA', 'MA', null, 'mock'),
('6111001100039', 'Danino Kids Yogurt', 'Danone', 'Dairy', 'MA', 'MA', null, 'mock'),
('6111001100046', 'Jaouda Lben (Buttermilk)', 'Centrale', 'Dairy', 'MA', 'MA', null, 'mock'),

-- Juices
('6111002200016', 'Pom''s Orange Juice 1L', 'Pom''s', 'Beverages', 'MA', 'MA', null, 'mock'),
('6111002200023', 'Miami Orange Drink 1L', 'Miami', 'Beverages', 'MA', 'MA', null, 'mock'),
('6111002200030', 'Fruiboom Mixed Fruit 1L', 'Fruiboom', 'Beverages', 'MA', 'MA', null, 'mock'),
('6111002200047', 'Hawai Tropical Juice 1L', 'Hawai', 'Beverages', 'MA', 'MA', null, 'mock'),

-- Biscuits & Snacks
('6111003300017', 'Bimo Gouter Time Chocolate', 'Bimo', 'Snacks', 'MA', 'MA', null, 'mock'),
('6111003300024', 'Bimo Prince Chocolate Biscuits', 'Bimo', 'Snacks', 'MA', 'MA', null, 'mock'),
('6111003300031', 'Bimo Tria Sandwich Biscuits', 'Bimo', 'Snacks', 'MA', 'MA', null, 'mock'),
('6111003400018', 'Bimo Chips Nature 120g', 'Bimo', 'Snacks', 'MA', 'MA', null, 'mock'),
('6111003400025', 'Bimo Chips Paprika 120g', 'Bimo', 'Snacks', 'MA', 'MA', null, 'mock'),

-- Coffee & Tea
('6111004400019', 'Café Najjar Lebanese Coffee 200g', 'Najjar', 'Beverages', 'LB', 'MA', null, 'mock'),
('6111004400026', 'Sultan Tea Moroccan Green Tea 200g', 'Sultan', 'Beverages', 'MA', 'MA', null, 'mock'),

-- Cooking Oils
('6111005500011', 'Lesieur Cristal Sunflower Oil 1L', 'Lesieur Cristal', 'Food', 'MA', 'MA', null, 'mock'),
('6111005500028', 'Huilor Vegetable Oil 1L', 'Huilor', 'Food', 'MA', 'MA', null, 'mock'),

-- Canned Foods
('6111006600012', 'Aicha Harira Soup 400g', 'Aicha', 'Food', 'MA', 'MA', null, 'mock'),
('6111006600029', 'Aicha Tomato Paste 400g', 'Aicha', 'Food', 'MA', 'MA', null, 'mock'),
('6111006600036', 'Aicha Sardines in Oil 125g', 'Aicha', 'Food', 'MA', 'MA', null, 'mock'),

-- Flour & Grains
('6111007700013', 'Forafric All Purpose Flour 1kg', 'Forafric', 'Food', 'MA', 'MA', null, 'mock'),

-- Personal Care
('6111009900015', 'Hygiene Plus Soap', 'Hygiene Plus', 'Personal Care', 'MA', 'MA', null, 'mock'),
('6111009900022', 'Mabrooka Shampoo', 'Mabrooka', 'Personal Care', 'MA', 'MA', null, 'mock'),

-- Household Products
('6111010100016', 'Javel Lacroix Bleach 1L', 'Javel Lacroix', 'Household', 'MA', 'MA', null, 'mock'),
('6111010100023', 'Omo Washing Powder 400g', 'Omo', 'Household', 'MA', 'MA', null, 'mock'),

-- International brands in Morocco
('5449000054227', 'Coca-Cola 1.5L', 'Coca-Cola', 'Beverages', 'US', 'MA', null, 'mock'),
('5449000054234', 'Fanta Orange 1.5L', 'Fanta', 'Beverages', 'US', 'MA', null, 'mock'),
('5449000054241', 'Sprite 1.5L', 'Sprite', 'Beverages', 'US', 'MA', null, 'mock'),
('8712561040280', 'Lipton Ice Tea Peach', 'Lipton', 'Beverages', 'NL', 'MA', null, 'mock'),
('7622210419040', 'Milka Oreo Chocolate', 'Milka', 'Chocolate', 'DE', 'MA', null, 'mock'),

-- ============================================================================
-- INTERNATIONAL PRODUCTS (from original seed)
-- ============================================================================
('3017620422003', 'Nutella Hazelnut Spread', 'Ferrero', 'Spreads', 'FR', 'FR', 'https://images.openfoodfacts.org/images/products/301/762/042/2003/front_en.jpg', 'openfoodfacts'),
('5449000000996', 'Coca-Cola Classic', 'Coca-Cola', 'Beverages', 'US', 'US', 'https://images.openfoodfacts.org/images/products/544/900/000/0996/front_en.jpg', 'openfoodfacts'),
('4000417025005', 'Kinder Bueno', 'Kinder', 'Chocolate', 'IT', 'IT', 'https://images.openfoodfacts.org/images/products/400/041/702/5005/front_en.jpg', 'openfoodfacts'),
('8410000000001', 'Doritos Nacho Cheese', 'Doritos', 'Snacks', 'US', 'US', null, 'mock'),
('5000159484695', 'Cadbury Dairy Milk', 'Cadbury', 'Chocolate', 'GB', 'GB', null, 'mock'),
('3600550469141', 'Nivea Creme', 'Nivea', 'Skincare', 'DE', 'DE', null, 'mock'),
('3574660645705', 'L''Oreal Paris Excellence', 'L''Oreal', 'Hair Care', 'FR', 'FR', null, 'mock'),
('5410076971084', 'Dove Beauty Bar', 'Dove', 'Personal Care', 'NL', 'NL', null, 'mock'),
('0885909950805', 'Apple AirPods Pro', 'Apple', 'Electronics', 'CN', 'CN', null, 'mock'),
('8806090846038', 'Samsung Galaxy Buds', 'Samsung', 'Electronics', 'VN', 'VN', null, 'mock'),
('5010158002088', 'Fairy Liquid', 'Fairy', 'Household', 'GB', 'GB', null, 'mock'),
('3014260299408', 'Ariel Washing Powder', 'Ariel', 'Household', 'DE', 'DE', null, 'mock');

-- ============================================================================
-- PRODUCT ALTERNATIVES
-- ============================================================================
DO $$
DECLARE
  -- Original products
  nutella_id UUID;
  kinder_id UUID;
  doritos_id UUID;
  coca_id UUID;
  
  -- Moroccan products
  sidi_ali_id UUID;
  sidi_harazem_id UUID;
  poms_id UUID;
  coca_morocco_id UUID;
  sprite_morocco_id UUID;
  bimo_chips_id UUID;
BEGIN
  -- Get original product IDs
  SELECT id INTO nutella_id FROM products WHERE barcode = '3017620422003';
  SELECT id INTO kinder_id FROM products WHERE barcode = '4000417025005';
  SELECT id INTO doritos_id FROM products WHERE barcode = '8410000000001';
  SELECT id INTO coca_id FROM products WHERE barcode = '5449000000996';
  
  -- Get Moroccan product IDs
  SELECT id INTO sidi_ali_id FROM products WHERE barcode = '6111000283015';
  SELECT id INTO sidi_harazem_id FROM products WHERE barcode = '6111000284012';
  SELECT id INTO poms_id FROM products WHERE barcode = '6111002200016';
  SELECT id INTO coca_morocco_id FROM products WHERE barcode = '5449000054227';
  SELECT id INTO sprite_morocco_id FROM products WHERE barcode = '5449000054241';
  SELECT id INTO bimo_chips_id FROM products WHERE barcode = '6111003400018';

  -- Original alternatives
  IF nutella_id IS NOT NULL AND kinder_id IS NOT NULL THEN
    INSERT INTO product_alternatives (product_id, alternative_product_id, reason, score_improvement) VALUES
    (nutella_id, kinder_id, 'Lower sugar content and better sourcing practices', 15);
  END IF;

  -- Suggest water as healthier alternative to sodas
  IF coca_morocco_id IS NOT NULL AND sidi_ali_id IS NOT NULL THEN
    INSERT INTO product_alternatives (product_id, alternative_product_id, reason, score_improvement) VALUES
    (coca_morocco_id, sidi_ali_id, 'Zero sugar, natural mineral water sourced locally from Morocco', 35);
  END IF;

  IF sprite_morocco_id IS NOT NULL AND sidi_harazem_id IS NOT NULL THEN
    INSERT INTO product_alternatives (product_id, alternative_product_id, reason, score_improvement) VALUES
    (sprite_morocco_id, sidi_harazem_id, 'Natural mineral water with no artificial sweeteners or colors', 35);
  END IF;

  -- Suggest natural juice over soft drinks
  IF coca_morocco_id IS NOT NULL AND poms_id IS NOT NULL THEN
    INSERT INTO product_alternatives (product_id, alternative_product_id, reason, score_improvement) VALUES
    (coca_morocco_id, poms_id, 'Natural orange juice with vitamins, locally produced in Morocco', 25);
  END IF;

  -- Suggest local chips over imported
  IF doritos_id IS NOT NULL AND bimo_chips_id IS NOT NULL THEN
    INSERT INTO product_alternatives (product_id, alternative_product_id, reason, score_improvement) VALUES
    (doritos_id, bimo_chips_id, 'Locally produced in Morocco, supporting local economy and reducing carbon footprint', 15);
  END IF;

END $$;