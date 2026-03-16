// FILE: src/components/admin/forms/settings-form.tsx
'use client'

import { useState } from 'react'
import { Save, Loader2 } from 'lucide-react'

interface SettingsFormProps {
  settings: any[]
}

export function SettingsForm({ settings }: SettingsFormProps) {
  const [loading, setLoading] = useState(false)
  
  // This is a placeholder - in production you'd want a more sophisticated form
  return (
    <div className="text-sm text-slate-500">
      Settings editor coming soon. Currently in read-only mode.
    </div>
  )
}
