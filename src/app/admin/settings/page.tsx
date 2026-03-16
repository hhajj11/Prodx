// FILE: src/app/admin/settings/page.tsx
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Settings, Shield, Scale, Bell, Lock } from 'lucide-react'
import { SettingsForm } from '@/components/admin/forms/settings-form'

export default async function SettingsPage() {
  const supabase = await createServerSupabaseClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  const { data: adminRole } = await supabase.from('admin_roles').select('role').eq('user_id', user?.id || '').single()
  
  if (adminRole?.role !== 'super_admin') {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-500/20 flex items-center justify-center">
            <Lock className="w-10 h-10 text-red-400" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Access Denied</h2>
          <p className="text-slate-400">Only Super Admins can access system settings.</p>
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
    <div className="max-w-4xl mx-auto space-y-8">
      {Object.entries(groupedSettings).map(([category, categorySettings]) => {
        const Icon = categoryIcons[category] || Settings
        return (
          <div key={category} className="bg-white/5 border border-white/10 rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2 capitalize">
              <Icon className="w-5 h-5 text-purple-400" />
              {category} Settings
            </h2>
            <div className="space-y-6">
              {categorySettings.map((setting: any) => (
                <div key={setting.key} className="border-b border-white/5 pb-6 last:border-b-0 last:pb-0">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-white mb-1">
                        {setting.key.split('_').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                      </label>
                      <p className="text-xs text-slate-500 mb-3">{setting.description}</p>
                      <div className="bg-white/5 rounded-xl p-4">
                        <pre className="text-xs text-slate-300 overflow-x-auto">
                          {typeof setting.value === 'object' ? JSON.stringify(setting.value, null, 2) : String(setting.value)}
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      })}

      {Object.keys(groupedSettings).length === 0 && (
        <div className="text-center py-16">
          <Settings className="w-16 h-16 mx-auto mb-4 text-slate-600" />
          <h3 className="text-lg font-medium text-white mb-2">No settings found</h3>
          <p className="text-slate-500">System settings will appear here.</p>
        </div>
      )}
    </div>
  )
}
