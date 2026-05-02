// FILE: src/app/admin/settings/page.tsx

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { adminTheme as t } from '@/lib/admin/theme'
import { Settings, Shield, Bell, Globe, Database, Sliders } from 'lucide-react'
import { SettingsForm } from './SettingsForm'

// Category metadata
const CATEGORY_META: Record<string, { label: string; icon: typeof Settings; description: string }> = {
  general:     { label: 'General',      icon: Sliders,   description: 'Basic platform configuration' },
  security:    { label: 'Security',     icon: Shield,    description: 'Authentication and access controls' },
  moderation:  { label: 'Moderation',   icon: Bell,      description: 'Report handling and thresholds' },
  integrations:{ label: 'Integrations', icon: Globe,     description: 'External APIs and services' },
  data:        { label: 'Data',         icon: Database,  description: 'Storage and retention policies' },
}

export default async function SettingsPage() {
  const supabase = await createServerSupabaseClient()

  const { data: settings } = await supabase
    .from('system_settings')
    .select('*')
    .order('category')
    .order('key')

  // Group by category
  const grouped: Record<string, any[]> = {}
  for (const s of settings || []) {
    const cat = s.category || 'general'
    if (!grouped[cat]) grouped[cat] = []
    grouped[cat].push(s)
  }

  // Ensure at minimum these default categories/keys exist for display
  const defaultSettings = [
    { key: 'site_name',             category: 'general',      value: '"ProdX"',      description: 'Platform display name' },
    { key: 'maintenance_mode',      category: 'general',      value: 'false',        description: 'Put the platform in maintenance mode' },
    { key: 'allow_registrations',   category: 'security',     value: 'true',         description: 'Allow new user registrations' },
    { key: 'max_reports_per_user',  category: 'moderation',   value: '10',           description: 'Max reports a single user can submit per day' },
    { key: 'auto_flag_threshold',   category: 'moderation',   value: '5',            description: 'Number of reports before a product is auto-flagged' },
    { key: 'barcode_api_enabled',   category: 'integrations', value: 'true',         description: 'Enable external barcode lookup API' },
    { key: 'scan_history_days',     category: 'data',         value: '90',           description: 'Days to retain scan history per user' },
  ]

  // Merge defaults: only add if key doesn't exist in DB
  const existingKeys = new Set((settings || []).map((s: any) => s.key))
  for (const def of defaultSettings) {
    if (!existingKeys.has(def.key)) {
      const cat = def.category
      if (!grouped[cat]) grouped[cat] = []
      grouped[cat].push({ ...def, _isDefault: true })
    }
  }

  const categories = Object.keys(grouped).sort()

  return (
    <div style={{ fontFamily: t.font, maxWidth: 800, margin: '0 auto' }}>

      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: t.text, margin: 0, letterSpacing: '-0.8px' }}>
          Settings
        </h1>
        <p style={{ fontSize: 13, color: t.textFaint, margin: '4px 0 0' }}>
          System-wide configuration. Changes take effect immediately.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {categories.map(cat => {
          const meta = CATEGORY_META[cat] ?? { label: cat, icon: Sliders, description: '' }
          const Icon = meta.icon
          return (
            <div key={cat} style={{
              background: t.card, borderRadius: t.radiusXl,
              border: `1px solid ${t.border}`, boxShadow: t.shadowSm,
              overflow: 'hidden',
            }}>
              {/* Category header */}
              <div style={{
                padding: '16px 22px',
                borderBottom: `1px solid ${t.borderSoft}`,
                background: t.cardMuted,
                display: 'flex', alignItems: 'center', gap: 10,
              }}>
                <div style={{
                  width: 34, height: 34, borderRadius: 10,
                  background: t.warningBg, border: `1px solid ${t.warningBorder}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <Icon size={16} color={t.warning} />
                </div>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 800, color: t.text, margin: 0 }}>
                    {meta.label}
                  </p>
                  {meta.description && (
                    <p style={{ fontSize: 11, color: t.textFaint, margin: 0 }}>{meta.description}</p>
                  )}
                </div>
              </div>

              {/* Settings rows */}
              <div style={{ padding: '4px 0' }}>
                {grouped[cat].map((setting: any, i: number) => (
                  <SettingsForm
                    key={setting.key}
                    setting={setting}
                    isLast={i === grouped[cat].length - 1}
                  />
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {categories.length === 0 && (
        <div style={{
          textAlign: 'center', padding: '80px 20px',
          background: t.card, borderRadius: t.radiusXl,
          border: `1px solid ${t.border}`,
        }}>
          <Settings size={40} color={t.borderStrong} style={{ marginBottom: 12 }} />
          <p style={{ fontSize: 15, fontWeight: 700, color: t.text, margin: 0 }}>
            No settings configured yet
          </p>
          <p style={{ fontSize: 12, color: t.textFaint, margin: '4px 0 0' }}>
            Settings will appear here once added to the system_settings table.
          </p>
        </div>
      )}
    </div>
  )
}