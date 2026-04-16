// FILE: src/app/admin/settings/page.tsx
//
// Converted to creamy premium theme. super_admin-only guard preserved.

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Settings, Shield, Scale, Bell, Lock } from 'lucide-react'
import { adminTheme as t } from '@/lib/admin/theme'

export default async function SettingsPage() {
  const supabase = await createServerSupabaseClient()

  const { data: { user } } = await supabase.auth.getUser()
  const { data: adminRole } = await supabase
    .from('admin_roles')
    .select('role')
    .eq('user_id', user?.id || '')
    .single()

  if (adminRole?.role !== 'super_admin') {
    return (
      <div style={{
        fontFamily: t.font,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        minHeight: '60vh',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: t.dangerBg, border: `1px solid ${t.dangerBorder}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 22px',
          }}>
            <Lock size={34} color={t.danger} />
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 900, color: t.text, margin: 0, letterSpacing: '-0.5px' }}>
            Access Denied
          </h2>
          <p style={{ fontSize: 13, color: t.textFaint, margin: '6px 0 0' }}>
            Only Super Admins can access system settings.
          </p>
        </div>
      </div>
    )
  }

  const { data: settings } = await supabase.from('system_settings').select('*').order('category')

  const groupedSettings = (settings || []).reduce((acc: Record<string, any[]>, setting) => {
    const category = setting.category || 'general'
    if (!acc[category]) acc[category] = []
    acc[category].push(setting)
    return acc
  }, {})

  const categoryIcons: Record<string, React.ElementType> = {
    general: Settings,
    scoring: Scale,
    security: Shield,
    notifications: Bell,
  }

  return (
    <div style={{ fontFamily: t.font, maxWidth: 900, margin: '0 auto' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: t.text, margin: 0, letterSpacing: '-0.8px' }}>
          System Settings
        </h1>
        <p style={{ fontSize: 13, color: t.textFaint, margin: '4px 0 0' }}>
          Configure platform-wide behavior and policies.
        </p>
      </div>

      {Object.entries(groupedSettings).map(([category, categorySettings]) => {
        const Icon = categoryIcons[category] || Settings
        return (
          <div key={category} style={{
            background: t.card, borderRadius: t.radiusXl,
            border: `1px solid ${t.border}`, boxShadow: t.shadowSm,
            padding: '22px 26px', marginBottom: 18,
          }}>
            <h2 style={{
              display: 'flex', alignItems: 'center', gap: 9,
              fontSize: 14, fontWeight: 800, color: t.text,
              margin: '0 0 18px', textTransform: 'capitalize',
              paddingBottom: 12, borderBottom: `1px solid ${t.borderSoft}`,
            }}>
              <Icon size={17} color={t.purple} /> {category} Settings
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {categorySettings.map((setting: any, i) => (
                <div key={setting.key} style={{
                  paddingBottom: i < categorySettings.length - 1 ? 18 : 0,
                  borderBottom: i < categorySettings.length - 1 ? `1px solid ${t.borderSoft}` : 'none',
                }}>
                  <label style={{
                    display: 'block', fontSize: 13, fontWeight: 700,
                    color: t.text, marginBottom: 4,
                  }}>
                    {setting.key.split('_').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                  </label>
                  <p style={{ fontSize: 11.5, color: t.textFaint, margin: '0 0 10px' }}>
                    {setting.description}
                  </p>
                  <div style={{
                    background: t.cardMuted, borderRadius: 10,
                    border: `1px solid ${t.borderSoft}`,
                    padding: '12px 14px',
                  }}>
                    <pre style={{
                      fontSize: 11.5, color: t.textBody, margin: 0,
                      overflowX: 'auto', fontFamily: 'ui-monospace, monospace',
                    }}>
                      {typeof setting.value === 'object'
                        ? JSON.stringify(setting.value, null, 2)
                        : String(setting.value)}
                    </pre>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      })}

      {Object.keys(groupedSettings).length === 0 && (
        <div style={{
          background: t.card, borderRadius: t.radiusXl,
          border: `1px solid ${t.border}`, padding: 60, textAlign: 'center',
        }}>
          <Settings size={44} color={t.borderStrong} style={{ marginBottom: 14 }} />
          <h3 style={{ fontSize: 15, fontWeight: 700, color: t.text, margin: 0 }}>
            No settings found
          </h3>
          <p style={{ fontSize: 12, color: t.textFaint, margin: '6px 0 0' }}>
            System settings will appear here.
          </p>
        </div>
      )}
    </div>
  )
}