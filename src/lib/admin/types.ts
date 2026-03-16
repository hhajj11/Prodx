// FILE: src/lib/admin/types.ts
export type AdminRoleType = 'super_admin' | 'admin' | 'moderator';
export type ReportStatus = 'pending' | 'investigating' | 'confirmed' | 'dismissed' | 'resolved';
export type ReportSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface AdminPermissions {
  products: ('view' | 'edit' | 'delete' | 'manage')[];
  users: ('view' | 'edit' | 'delete' | 'manage')[];
  analytics: ('view' | 'export' | 'manage')[];
  reports: ('view' | 'edit' | 'delete' | 'manage')[];
  settings?: ('view' | 'edit' | 'manage')[];
}

export interface AdminRole {
  id: string;
  user_id: string;
  role: AdminRoleType;
  permissions: AdminPermissions;
  granted_by: string | null;
  granted_at: string;
  last_login: string | null;
  login_count: number;
}

export interface AuditLog {
  id: string;
  admin_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  entity_name: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  admin_email?: string;
}

export interface CounterfeitReport {
  id: string;
  product_id: string | null;
  reporter_id: string | null;
  assigned_to: string | null;
  title: string;
  description: string;
  evidence_urls: string[];
  purchase_location: string | null;
  purchase_date: string | null;
  barcode_scanned: string | null;
  status: ReportStatus;
  severity: ReportSeverity;
  resolution_notes: string | null;
  resolved_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  product?: { id: string; name: string; brand: string | null; barcode: string; image_url: string | null };
  reporter?: { email: string };
  assignee?: { email: string };
}

export interface DashboardStats {
  total_products: number;
  total_users: number;
  scans_today: number;
  scans_week: number;
  pending_reports: number;
  critical_reports: number;
  new_products_week: number;
  new_users_week: number;
}

export interface ProductWithStats {
  id: string;
  barcode: string;
  name: string;
  brand: string | null;
  category: string | null;
  image_url: string | null;
  origin_country: string | null;
  manufacturing_country: string | null;
  created_at: string;
  updated_at: string;
  scan_count?: number;
  favourite_count?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}
