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
          created_at?: string
          updated_at?: string
          last_fetched_at?: string | null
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
          id?: string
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
          id?: string
          user_id?: string
          product_id?: string
          created_at?: string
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
          id?: string
          user_id?: string
          role?: 'super_admin' | 'admin' | 'moderator'
          granted_by?: string | null
          granted_at?: string
        }
      }
    }
  }
}