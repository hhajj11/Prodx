// FILE: src/app/(app)/profile/page.tsx
// Health profile setup — multi-section form for health conditions, allergies, diet, goals
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/providers/auth-provider'
import { getHealthProfile, updateHealthProfile, type UserHealthProfile } from '@/lib/supabase/queries/user-profile'
import { CheckCircle, ChevronRight, Heart, Shield, AlertTriangle, Sparkles, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

type Step = 'basics' | 'conditions' | 'allergies' | 'diet' | 'goals'

const STEPS: { key: Step; label: string; icon: string }[] = [
  { key: 'basics',     label: 'Basics',       icon: '👤' },
  { key: 'conditions', label: 'Conditions',   icon: '🏥' },
  { key: 'allergies',  label: 'Allergies',    icon: '⚠️' },
  { key: 'diet',       label: 'Diet',         icon: '🥗' },
  { key: 'goals',      label: 'Goals',        icon: '🎯' },
]

const DEFAULT_PROFILE: UserHealthProfile = {
  age: null, country: null, country_code: null,
  has_diabetes: false, has_hypertension: false, has_heart_disease: false, is_pregnant: false,
  allergy_gluten: false, allergy_lactose: false, allergy_nuts: false,
  allergy_eggs: false, allergy_soy: false, allergy_shellfish: false,
  diet_vegan: false, diet_vegetarian: false, diet_halal: false, diet_kosher: false, diet_keto: false,
  goal_weight_loss: false, goal_muscle: false, goal_heart_health: false,
  goal_diabetes_mgmt: false, goal_general: true,
  health_notes: null, health_completed: false, health_none: false,
  allergy_none: false, diet_none: false, goal_none: false,
  full_name: null, interests: null,
}

export default function HealthProfilePage() {
  const { user } = useAuth()
  const router = useRouter()
  const [step, setStep] = useState<Step>('basics')
  const [profile, setProfile] = useState<UserHealthProfile>(DEFAULT_PROFILE)
  const [saving, setSaving] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!user) return
    getHealthProfile(user.id).then(p => {
      if (p) setProfile(p)
      setLoaded(true)
    })
  }, [user])

  const toggle = (key: keyof UserHealthProfile) => {
    setProfile(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const handleSave = async () => {
    if (!user) return
    setSaving(true)
    const result = await updateHealthProfile(user.id, profile)
    setSaving(false)
    if (result.success) {
      router.push('/dashboard')
    }
  }

  const stepIdx = STEPS.findIndex(s => s.key === step)
  const isLast = stepIdx === STEPS.length - 1
  const next = () => { if (!isLast) setStep(STEPS[stepIdx + 1].key) }
  const prev = () => { if (stepIdx > 0) setStep(STEPS[stepIdx - 1].key) }

  if (!user) {
    return (
      <div style={S.container}>
        <p style={{ textAlign: 'center', color: '#9a8f82', padding: 60 }}>Please sign in to set up your health profile.</p>
      </div>
    )
  }

  return (
    <div style={S.container}>
      <Link href="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#9a8f82', textDecoration: 'none', marginBottom: 16 }}>
        <ArrowLeft size={14} /> Back to Dashboard
      </Link>

      <div style={S.header}>
        <Sparkles size={20} color="#C17B2F" />
        <h1 style={S.title}>Health Profile</h1>
        <p style={S.subtitle}>Personalize your product safety analysis</p>
      </div>

      {/* Step indicator */}
      <div style={S.stepBar}>
        {STEPS.map((s, i) => (
          <button key={s.key} onClick={() => setStep(s.key)} style={{
            ...S.stepDot,
            background: i <= stepIdx ? '#C17B2F' : '#ede8e0',
            color: i <= stepIdx ? '#fff' : '#9a8f82',
          }}>
            {i < stepIdx ? <CheckCircle size={14} /> : s.icon}
          </button>
        ))}
      </div>
      <div style={{ textAlign: 'center', fontSize: 12, color: '#9a8f82', marginBottom: 20 }}>
        Step {stepIdx + 1} of {STEPS.length}: {STEPS[stepIdx].label}
      </div>

      {/* Form sections */}
      <div style={S.card}>
        {step === 'basics' && (
          <div>
            <h2 style={S.sectionTitle}>Basic Information</h2>
            <label style={S.label}>Age</label>
            <input
              type="number"
              value={profile.age ?? ''}
              onChange={e => setProfile(p => ({ ...p, age: e.target.value ? parseInt(e.target.value) : null }))}
              placeholder="Enter your age"
              style={S.input}
              min={1} max={120}
            />
            <label style={S.label}>Country</label>
            <input
              type="text"
              value={profile.country ?? ''}
              onChange={e => setProfile(p => ({ ...p, country: e.target.value || null }))}
              placeholder="e.g. Morocco"
              style={S.input}
            />
          </div>
        )}

        {step === 'conditions' && (
          <div>
            <h2 style={S.sectionTitle}>Health Conditions</h2>
            <p style={S.sectionDesc}>Select any conditions that apply to you. This helps us flag risky ingredients.</p>
            <Toggle label="Diabetes" active={profile.has_diabetes} onToggle={() => toggle('has_diabetes')} desc="We'll flag high-sugar products and hidden sugars" />
            <Toggle label="Hypertension (High Blood Pressure)" active={profile.has_hypertension} onToggle={() => toggle('has_hypertension')} desc="We'll flag high-salt and high-sodium products" />
            <Toggle label="Heart Disease" active={profile.has_heart_disease} onToggle={() => toggle('has_heart_disease')} desc="We'll flag saturated fats and harmful additives" />
            <Toggle label="Pregnant" active={profile.is_pregnant} onToggle={() => toggle('is_pregnant')} desc="We'll flag alcohol, nitrites, caffeine, and raw ingredients" />
          </div>
        )}

        {step === 'allergies' && (
          <div>
            <h2 style={S.sectionTitle}>Allergies</h2>
            <p style={S.sectionDesc}>Select your food allergies. Products containing these will be flagged as AVOID.</p>
            <Toggle label="Gluten" active={profile.allergy_gluten} onToggle={() => toggle('allergy_gluten')} />
            <Toggle label="Lactose / Dairy" active={profile.allergy_lactose} onToggle={() => toggle('allergy_lactose')} />
            <Toggle label="Nuts (Tree Nuts & Peanuts)" active={profile.allergy_nuts} onToggle={() => toggle('allergy_nuts')} />
            <Toggle label="Eggs" active={profile.allergy_eggs} onToggle={() => toggle('allergy_eggs')} />
            <Toggle label="Soy" active={profile.allergy_soy} onToggle={() => toggle('allergy_soy')} />
            <Toggle label="Shellfish" active={profile.allergy_shellfish} onToggle={() => toggle('allergy_shellfish')} />
          </div>
        )}

        {step === 'diet' && (
          <div>
            <h2 style={S.sectionTitle}>Dietary Preferences</h2>
            <Toggle label="Vegan" active={profile.diet_vegan} onToggle={() => toggle('diet_vegan')} desc="No animal-derived ingredients" />
            <Toggle label="Vegetarian" active={profile.diet_vegetarian} onToggle={() => toggle('diet_vegetarian')} desc="No meat or fish" />
            <Toggle label="Halal" active={profile.diet_halal} onToggle={() => toggle('diet_halal')} desc="Compliant with Islamic dietary laws" />
            <Toggle label="Kosher" active={profile.diet_kosher} onToggle={() => toggle('diet_kosher')} desc="Compliant with Jewish dietary laws" />
            <Toggle label="Keto" active={profile.diet_keto} onToggle={() => toggle('diet_keto')} desc="Low-carb, high-fat diet" />
          </div>
        )}

        {step === 'goals' && (
          <div>
            <h2 style={S.sectionTitle}>Health Goals</h2>
            <Toggle label="Weight Loss" active={profile.goal_weight_loss} onToggle={() => toggle('goal_weight_loss')} desc="We'll flag high-calorie and high-sugar products" />
            <Toggle label="Muscle Building" active={profile.goal_muscle} onToggle={() => toggle('goal_muscle')} desc="We'll highlight high-protein products" />
            <Toggle label="Heart Health" active={profile.goal_heart_health} onToggle={() => toggle('goal_heart_health')} desc="We'll flag saturated fats and sodium" />
            <Toggle label="Diabetes Management" active={profile.goal_diabetes_mgmt} onToggle={() => toggle('goal_diabetes_mgmt')} desc="Extra sugar monitoring" />
            <Toggle label="General Wellness" active={profile.goal_general} onToggle={() => toggle('goal_general')} />
            <label style={{ ...S.label, marginTop: 16 }}>Additional Notes</label>
            <textarea
              value={profile.health_notes ?? ''}
              onChange={e => setProfile(p => ({ ...p, health_notes: e.target.value || null }))}
              placeholder="Any other health information..."
              style={{ ...S.input, minHeight: 80, resize: 'vertical' as const }}
            />
          </div>
        )}
      </div>

      {/* Navigation */}
      <div style={S.navBar}>
        {stepIdx > 0 ? (
          <button onClick={prev} style={S.backBtn}>← Back</button>
        ) : <div />}
        {isLast ? (
          <button onClick={handleSave} disabled={saving} style={S.saveBtn}>
            {saving ? 'Saving...' : '✓ Save Profile'}
          </button>
        ) : (
          <button onClick={next} style={S.nextBtn}>
            Next <ChevronRight size={14} />
          </button>
        )}
      </div>
    </div>
  )
}

// ── Toggle component ──────────────────────────────────────────────────────

function Toggle({ label, active, onToggle, desc }: { label: string; active: boolean; onToggle: () => void; desc?: string }) {
  return (
    <button onClick={onToggle} style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      width: '100%', padding: '12px 14px', borderRadius: 12,
      background: active ? 'rgba(193,123,47,.06)' : '#faf8f5',
      border: `1px solid ${active ? 'rgba(193,123,47,.2)' : '#ede8e0'}`,
      cursor: 'pointer', fontFamily: 'inherit', marginBottom: 8,
      textAlign: 'left' as const, transition: 'all .15s',
    }}>
      <div>
        <div style={{ fontSize: 14, fontWeight: 700, color: active ? '#92400e' : '#4a4540' }}>{label}</div>
        {desc && <div style={{ fontSize: 11, color: '#9a8f82', marginTop: 2 }}>{desc}</div>}
      </div>
      <div style={{
        width: 40, height: 22, borderRadius: 11,
        background: active ? '#C17B2F' : '#d4cfc7',
        position: 'relative' as const, transition: 'background .2s',
        flexShrink: 0,
      }}>
        <div style={{
          width: 18, height: 18, borderRadius: '50%', background: '#fff',
          position: 'absolute' as const, top: 2,
          left: active ? 20 : 2, transition: 'left .2s',
          boxShadow: '0 1px 3px rgba(0,0,0,.15)',
        }} />
      </div>
    </button>
  )
}

// ── Styles ─────────────────────────────────────────────────────────────────

const S: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: 540, margin: '0 auto', padding: '24px 16px 60px',
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  header: { textAlign: 'center' as const, marginBottom: 24 },
  title: { fontSize: 24, fontWeight: 900, color: '#0D0D0D', margin: '8px 0 4px' },
  subtitle: { fontSize: 13, color: '#9a8f82', margin: 0 },
  stepBar: {
    display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 8,
  },
  stepDot: {
    width: 36, height: 36, borderRadius: '50%', border: 'none',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
    transition: 'all .2s',
  },
  card: {
    padding: '24px', borderRadius: 18,
    background: '#fff', border: '1px solid #ede8e0',
    boxShadow: '0 2px 8px rgba(0,0,0,.04)',
  },
  sectionTitle: { fontSize: 18, fontWeight: 800, color: '#0D0D0D', margin: '0 0 6px' },
  sectionDesc: { fontSize: 13, color: '#9a8f82', margin: '0 0 16px', lineHeight: 1.5 },
  label: { display: 'block', fontSize: 12, fontWeight: 700, color: '#6b6059', marginBottom: 6, marginTop: 12 },
  input: {
    width: '100%', padding: '10px 14px', borderRadius: 10,
    background: '#faf8f5', border: '1px solid #ede8e0',
    fontSize: 14, color: '#0D0D0D', fontFamily: 'inherit',
    outline: 'none', boxSizing: 'border-box' as const,
  },
  navBar: {
    display: 'flex', justifyContent: 'space-between', marginTop: 16,
  },
  backBtn: {
    padding: '10px 18px', borderRadius: 10,
    background: '#faf8f5', border: '1px solid #ede8e0',
    fontSize: 13, fontWeight: 700, color: '#6b6059',
    cursor: 'pointer', fontFamily: 'inherit',
  },
  nextBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 4,
    padding: '10px 20px', borderRadius: 10,
    background: '#0D0D0D', border: 'none',
    fontSize: 13, fontWeight: 700, color: '#fff',
    cursor: 'pointer', fontFamily: 'inherit',
  },
  saveBtn: {
    padding: '10px 24px', borderRadius: 10,
    background: '#1A6B3C', border: 'none',
    fontSize: 13, fontWeight: 700, color: '#fff',
    cursor: 'pointer', fontFamily: 'inherit',
  },
}