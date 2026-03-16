// FILE: src/types/admin.ts

export type AdminRole = 'super_admin' | 'admin' | 'moderator';

export interface AdminUser {
  id: string;
  user_id: string;
  role: AdminRole;
  granted_by: string | null;
  granted_at: string;
}

export interface ProductFormData {
  barcode: string;
  name: string;
  brand: string;
  category: string;
  origin_country: string;
  manufacturing_country?: string;
  origin_regions?: string[];
  image_url?: string;
  external_source?: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  is_primary: boolean;
  uploaded_by: string;
  created_at: string;
}