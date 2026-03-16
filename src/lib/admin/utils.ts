// FILE: src/lib/admin/utils.ts
import { AdminRoleType, AdminPermissions, ReportStatus, ReportSeverity } from './types';

export const DEFAULT_PERMISSIONS: Record<AdminRoleType, AdminPermissions> = {
  moderator: { products: ['view', 'edit'], users: ['view'], analytics: ['view'], reports: ['view', 'edit'] },
  admin: { products: ['view', 'edit', 'delete'], users: ['view', 'edit'], analytics: ['view', 'export'], reports: ['view', 'edit', 'delete', 'manage'] },
  super_admin: { products: ['view', 'edit', 'delete', 'manage'], users: ['view', 'edit', 'delete', 'manage'], analytics: ['view', 'export', 'manage'], reports: ['view', 'edit', 'delete', 'manage'], settings: ['view', 'edit', 'manage'] },
};

const ROLE_HIERARCHY: Record<AdminRoleType, number> = { moderator: 1, admin: 2, super_admin: 3 };

export function isRoleAtLeast(userRole: AdminRoleType, requiredRole: AdminRoleType): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

export function hasPermission(permissions: AdminPermissions, resource: keyof AdminPermissions, action: string): boolean {
  const resourcePerms = permissions[resource];
  if (!resourcePerms) return false;
  if (resourcePerms.includes('manage' as never)) return true;
  return resourcePerms.includes(action as never);
}

export function getRoleDisplayName(role: AdminRoleType): string {
  return { moderator: 'Moderator', admin: 'Administrator', super_admin: 'Super Admin' }[role];
}

export function getRoleBadgeClasses(role: AdminRoleType): string {
  return {
    moderator: 'bg-blue-100 text-blue-700 border-blue-200',
    admin: 'bg-purple-100 text-purple-700 border-purple-200',
    super_admin: 'bg-amber-100 text-amber-700 border-amber-200',
  }[role];
}

export function getSeverityBadgeClasses(severity: ReportSeverity): string {
  return {
    low: 'bg-gray-100 text-gray-700 border-gray-200',
    medium: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    high: 'bg-orange-100 text-orange-700 border-orange-200',
    critical: 'bg-red-100 text-red-700 border-red-200',
  }[severity];
}

export function getStatusBadgeClasses(status: ReportStatus): string {
  return {
    pending: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    investigating: 'bg-blue-100 text-blue-700 border-blue-200',
    confirmed: 'bg-red-100 text-red-700 border-red-200',
    dismissed: 'bg-gray-100 text-gray-700 border-gray-200',
    resolved: 'bg-green-100 text-green-700 border-green-200',
  }[status];
}

export function formatRelativeTime(date: string | Date): string {
  const diff = Date.now() - new Date(date).getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return 'Just now';
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toLocaleString();
}

export function truncate(text: string, maxLength: number): string {
  return text.length <= maxLength ? text : text.slice(0, maxLength - 3) + '...';
}

export function getActionColor(action: string): string {
  return { 
    create: 'text-green-600', 
    update: 'text-blue-600', 
    delete: 'text-red-600', 
    login: 'text-purple-600', 
    export: 'text-yellow-600' 
  }[action] || 'text-gray-600';
}

export function getEntityIcon(entityType: string): string {
  return { product: '📦', user: '👤', report: '🚨', settings: '⚙️' }[entityType] || '📄';
}
