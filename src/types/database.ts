// FILE: src/types/database.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      products: {
        Row: {
          id: string
          barcode: string
          name: string
          brand: string | null
          category: string | null
          image_url: string | null
          origin_country: string | null
          origin_regions: string[] | null
          manufacturing_country: string | null
          external_id: string | null
          external_source: string | null
          external_data: Json | null
          description: string | null
          ingredients: string[] | null
          allergens: string[] | null
          certifications: string[] | null
          weight: number | null
          weight_unit: string | null
          volume: number | null
          volume_unit: string | null
          price_range: string | null
          shelf_life_days: number | null
          storage_instructions: string | null
          usage_instructions: string | null
          warnings: string | null
          age_restriction: number | null
          is_organic: boolean | null
          is_vegan: boolean | null
          is_halal: boolean | null
          is_kosher: boolean | null
          is_gluten_free: boolean | null
          external_url: string | null
          search_vector: string | null
          created_at: string
          updated_at: string
          last_fetched_at: string | null
        }
        Insert: {
          id?: string
          barcode: string
          name: string
          brand?: string | null
          category?: string | null
          image_url?: string | null
          origin_country?: string | null
          origin_regions?: string[] | null
          manufacturing_country?: string | null
          external_id?: string | null
          external_source?: string | null
          external_data?: Json | null
          description?: string | null
          ingredients?: string[] | null
          allergens?: string[] | null
          certifications?: string[] | null
          weight?: number | null
          weight_unit?: string | null
          volume?: number | null
          volume_unit?: string | null
          price_range?: string | null
          shelf_life_days?: number | null
          storage_instructions?: string | null
          usage_instructions?: string | null
          warnings?: string | null
          age_restriction?: number | null
          is_organic?: boolean | null
          is_vegan?: boolean | null
          is_halal?: boolean | null
          is_kosher?: boolean | null
          is_gluten_free?: boolean | null
          external_url?: string | null
          created_at?: string
          updated_at?: string
          last_fetched_at?: string | null
        }
        Update: {
          id?: string
          barcode?: string
          name?: string
          brand?: string | null
          category?: string | null
          image_url?: string | null
          origin_country?: string | null
          origin_regions?: string[] | null
          manufacturing_country?: string | null
          external_id?: string | null
          external_source?: string | null
          external_data?: Json | null
          description?: string | null
          ingredients?: string[] | null
          allergens?: string[] | null
          certifications?: string[] | null
          weight?: number | null
          weight_unit?: string | null
          volume?: number | null
          volume_unit?: string | null
          price_range?: string | null
          shelf_life_days?: number | null
          storage_instructions?: string | null
          usage_instructions?: string | null
          warnings?: string | null
          age_restriction?: number | null
          is_organic?: boolean | null
          is_vegan?: boolean | null
          is_halal?: boolean | null
          is_kosher?: boolean | null
          is_gluten_free?: boolean | null
          external_url?: string | null
          created_at?: string
          updated_at?: string
          last_fetched_at?: string | null
        }
      }
      profiles: {
        Row: {
          id: string
          first_name: string | null
          last_name: string | null
          phone: string | null
          country: string | null
          country_code: string | null
          city: string | null
          zip: string | null
          address: string | null
          gender: string | null
          dob: string | null
          interests: string[] | null
          newsletter: boolean | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          first_name?: string | null
          last_name?: string | null
          phone?: string | null
          country?: string | null
          country_code?: string | null
          city?: string | null
          zip?: string | null
          address?: string | null
          gender?: string | null
          dob?: string | null
          interests?: string[] | null
          newsletter?: boolean | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          first_name?: string | null
          last_name?: string | null
          phone?: string | null
          country?: string | null
          country_code?: string | null
          city?: string | null
          zip?: string | null
          address?: string | null
          gender?: string | null
          dob?: string | null
          interests?: string[] | null
          newsletter?: boolean | null
          updated_at?: string
        }
      }
      supply_chain_waypoints: {
        Row: {
          id: string
          product_id: string
          step: number
          label: string
          city: string | null
          country: string | null
          country_code: string | null
          lat: number
          lng: number
          created_at: string
        }
        Insert: {
          id?: string
          product_id: string
          step: number
          label: string
          city?: string | null
          country?: string | null
          country_code?: string | null
          lat: number
          lng: number
          created_at?: string
        }
        Update: {
          step?: number
          label?: string
          city?: string | null
          country?: string | null
          country_code?: string | null
          lat?: number
          lng?: number
        }
      }
      scan_history: {
        Row: {
          id: string
          user_id: string
          product_id: string | null
          barcode: string
          scanned_at: string
          scan_method: string | null
          trust_score: number | null
          counterfeit_risk: string | null
        }
        Insert: {
          id?: string
          user_id: string
          product_id?: string | null
          barcode: string
          scanned_at?: string
          scan_method?: string | null
          trust_score?: number | null
          counterfeit_risk?: string | null
        }
        Update: {
          user_id?: string
          product_id?: string | null
          barcode?: string
          scanned_at?: string
          scan_method?: string | null
          trust_score?: number | null
          counterfeit_risk?: string | null
        }
      }
      favourites: {
        Row: {
          id: string
          user_id: string
          product_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          product_id: string
          created_at?: string
        }
        Update: {
          user_id?: string
          product_id?: string
          created_at?: string
        }
      }
      country_indicators: {
        Row: {
          id: string
          country_code: string
          country_name: string
          labor_rights_score: number
          child_labor_risk: number
          environmental_score: number
          product_safety_standards: number
          counterfeit_risk: number
          lat: number | null
          lng: number | null
          created_at: string
        }
        Insert: {
          id?: string
          country_code: string
          country_name: string
          labor_rights_score?: number
          child_labor_risk?: number
          environmental_score?: number
          product_safety_standards?: number
          counterfeit_risk?: number
          lat?: number | null
          lng?: number | null
          created_at?: string
        }
        Update: {
          country_code?: string
          country_name?: string
          labor_rights_score?: number
          child_labor_risk?: number
          environmental_score?: number
          product_safety_standards?: number
          counterfeit_risk?: number
          lat?: number | null
          lng?: number | null
        }
      }
      admin_roles: {
        Row: {
          id: string
          user_id: string
          role: 'super_admin' | 'admin' | 'moderator'
          granted_by: string | null
          granted_at: string
        }
        Insert: {
          id?: string
          user_id: string
          role: 'super_admin' | 'admin' | 'moderator'
          granted_by?: string | null
          granted_at?: string
        }
        Update: {
          user_id?: string
          role?: 'super_admin' | 'admin' | 'moderator'
          granted_by?: string | null
          granted_at?: string
        }
      }
      product_alternatives: {
        Row: {
          id: string
          product_id: string
          alternative_product_id: string
          reason: string | null
          score_improvement: number
          created_at: string
        }
        Insert: {
          id?: string
          product_id: string
          alternative_product_id: string
          reason?: string | null
          score_improvement?: number
          created_at?: string
        }
        Update: {
          reason?: string | null
          score_improvement?: number
        }
      }
      product_environmental: {
        Row: {
          id: string
          product_id: string
          estimated_co2: number | null
          transport_distance_km: number | null
          impact_score: number | null
          methodology: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          product_id: string
          estimated_co2?: number | null
          transport_distance_km?: number | null
          impact_score?: number | null
          methodology?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          estimated_co2?: number | null
          transport_distance_km?: number | null
          impact_score?: number | null
          methodology?: string | null
          updated_at?: string
        }
      }
    }
  }
}