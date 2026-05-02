// FILE: src/app/profile/health/page.tsx

'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/providers/auth-provider'
import { getHealthProfile, updateHealthProfile, type UserHealthProfile } from '@/lib/supabase/queries/user-profile'
import {
  CheckCircle2, ChevronRight, ChevronLeft, ArrowLeft,
  User, HeartPulse, AlertTriangle, Salad, Target, Save, Check,
  Trash2, X, Loader2,
} from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

type Step = 'basics' | 'conditions' | 'allergies' | 'diet' | 'goals'

interface StepDef {
  key: Step
  label: string
  description: string
  icon: React.ElementType
}

const STEPS: StepDef[] = [
  { key: 'basics',     label: 'Personal',    description: 'Name, age, country',       icon: User },
  { key: 'conditions', label: 'Conditions',  description: 'Medical history',          icon: HeartPulse },
  { key: 'allergies',  label: 'Allergies',   description: 'Food sensitivities',       icon: AlertTriangle },
  { key: 'diet',       label: 'Diet',        description: 'Dietary preferences',      icon: Salad },
  { key: 'goals',      label: 'Goals',       description: 'What you want to achieve', icon: Target },
]

const DEFAULT_PROFILE = {
  full_name: null,
  age: null, country: null, country_code: null,
  has_diabetes: false, has_hypertension: false, has_heart_disease: false, is_pregnant: false,
  allergy_gluten: false, allergy_lactose: false, allergy_nuts: false,
  allergy_eggs: false, allergy_soy: false, allergy_shellfish: false,
  diet_vegan: false, diet_vegetarian: false, diet_halal: false, diet_kosher: false, diet_keto: false,
  goal_weight_loss: false, goal_muscle: false, goal_heart_health: false,
  goal_diabetes_mgmt: false, goal_general: true,
  health_notes: null, health_completed: false,
} as unknown as UserHealthProfile & { full_name: string | null }

type ProfileShape = typeof DEFAULT_PROFILE

export default function HealthProfilePage() {
  const { user } = useAuth()
  const router = useRouter()
  const [step, setStep] = useState<Step>('basics')
  const [profile, setProfile] = useState<ProfileShape>(DEFAULT_PROFILE)
  const [saving, setSaving] = useState(false)
  const [loaded, setLoaded] = useState(false)

  // ── Delete account state ──────────────────────────────────────────────────
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    if (!user) return
    getHealthProfile(user.id).then(p => {
      if (p) setProfile({ ...DEFAULT_PROFILE, ...p } as ProfileShape)
      setLoaded(true)
    })
  }, [user])

  const toggle = (key: keyof ProfileShape) => {
    setProfile(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const handleSave = async () => {
    if (!user) return
    setSaving(true)
    const result = await updateHealthProfile(user.id, profile as UserHealthProfile)
    setSaving(false)
    if (result.success) {
      router.push('/dashboard')
    }
  }

  // ── Delete account handler ────────────────────────────────────────────────
  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') return
    setDeleting(true)
    setDeleteError('')

    try {
      const res = await fetch('/api/account/delete', { method: 'DELETE' })
      const body = await res.json()

      if (!res.ok) {
        setDeleteError(body.error || 'Deletion failed. Please try again.')
        setDeleting(false)
        return
      }

      // Sign out client session — auth record already deleted server-side
      const supabase = createClient()
      await supabase.auth.signOut()

      router.replace('/')
    } catch {
      setDeleteError('Network error. Please check your connection and try again.')
      setDeleting(false)
    }
  }

  const stepIdx = STEPS.findIndex(s => s.key === step)
  const isLast = stepIdx === STEPS.length - 1
  const next = () => { if (!isLast) setStep(STEPS[stepIdx + 1].key) }
  const prev = () => { if (stepIdx > 0) setStep(STEPS[stepIdx - 1].key) }

  const sectionDone = (s: Step): boolean => {
    switch (s) {
      case 'basics':
        return !!profile.full_name && !!profile.country && profile.age != null
      case 'conditions':
        return profile.has_diabetes || profile.has_hypertension || profile.has_heart_disease || profile.is_pregnant || profile.health_completed === true
      case 'allergies':
        return profile.allergy_gluten || profile.allergy_lactose || profile.allergy_nuts || profile.allergy_eggs || profile.allergy_soy || profile.allergy_shellfish
      case 'diet':
        return profile.diet_vegan || profile.diet_vegetarian || profile.diet_halal || profile.diet_kosher || profile.diet_keto
      case 'goals':
        return profile.goal_weight_loss || profile.goal_muscle || profile.goal_heart_health || profile.goal_diabetes_mgmt
    }
  }

  if (!user) {
    return (
      <div style={S.page}>
        <div style={S.emptyWrap}>
          <p style={{ textAlign: 'center', color: '#9a8f82' }}>Please sign in to set up your health profile.</p>
        </div>
      </div>
    )
  }

  const currentStep = STEPS[stepIdx]
  const CurrentIcon = currentStep.icon

  return (
    <div style={S.page}>
      <div style={S.wrap}>
        {/* ── Back link ─────────────────────────────────── */}
        <Link href="/dashboard" style={S.backLink}>
          <ArrowLeft size={14} /> Back to dashboard
        </Link>

        {/* ── Header ────────────────────────────────────── */}
        <header style={S.header}>
          <div style={S.headerLabel}>
            <span style={S.headerLabelDot} /> HEALTH PROFILE
          </div>
          <h1 style={S.title}>
            Your <span style={S.titleAccent}>health</span> profile
          </h1>
          <p style={S.subtitle}>
            This information powers every safety verdict. It stays private and is only used to flag
            ingredients relevant to you.
          </p>
        </header>

        {/* ── Main layout: rail + panel ─────────────────── */}
        <div style={S.layout}>
          {/* ── Step rail ───────────────────────────────── */}
          <aside style={S.rail}>
            {STEPS.map((s, i) => {
              const active = s.key === step
              const done = sectionDone(s.key)
              const Icon = s.icon
              return (
                <button
                  key={s.key}
                  onClick={() => setStep(s.key)}
                  style={{
                    ...S.railItem,
                    ...(active ? S.railItemActive : {}),
                  }}
                >
                  <div style={{
                    ...S.railIcon,
                    background: active ? '#0D0D0D' : done ? 'rgba(26,107,60,.1)' : 'rgba(0,0,0,.04)',
                    color: active ? 'white' : done ? '#1A6B3C' : '#9a8f82',
                  }}>
                    {done && !active ? <Check size={14} strokeWidth={3} /> : <Icon size={14} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: 13.5,
                      fontWeight: active ? 700 : 600,
                      color: active ? '#0D0D0D' : '#4a4540',
                    }}>
                      {s.label}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#9a8f82', marginTop: 1 }}>
                      {s.description}
                    </div>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 700, color: '#c9c2b8' }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </button>
              )
            })}
          </aside>

          {/* ── Content panel ───────────────────────────── */}
          <main style={S.panel}>
            <div style={S.panelHeader}>
              <div style={S.panelHeaderIcon}>
                <CurrentIcon size={16} />
              </div>
              <div>
                <div style={S.panelStepLabel}>Step {stepIdx + 1} of {STEPS.length}</div>
                <h2 style={S.panelTitle}>{currentStep.label}</h2>
              </div>
            </div>

            <div style={S.panelBody}>
              {step === 'basics' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                  <Field label="Full name" hint="As you'd like it to appear on your profile">
                    <input
                      type="text"
                      value={profile.full_name ?? ''}
                      onChange={e => setProfile(p => ({ ...p, full_name: e.target.value || null }))}
                      placeholder="e.g. Youssef El Amrani"
                      style={S.input}
                    />
                  </Field>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    <Field label="Age" hint="Years">
                      <input
                        type="number"
                        value={profile.age ?? ''}
                        onChange={e => setProfile(p => ({ ...p, age: e.target.value ? parseInt(e.target.value) : null }))}
                        placeholder="e.g. 29"
                        style={S.input}
                        min={1} max={120}
                      />
                    </Field>
                    <Field label="Country" hint="Where you live">
                      <input
                        type="text"
                        value={profile.country ?? ''}
                        onChange={e => setProfile(p => ({ ...p, country: e.target.value || null }))}
                        placeholder="e.g. Morocco"
                        style={S.input}
                      />
                    </Field>
                  </div>
                </div>
              )}

              {step === 'conditions' && (
                <ToggleGroup
                  description="Select any conditions that apply. We'll flag ingredients that matter for each."
                  items={[
                    { key: 'has_diabetes',      label: 'Diabetes',                             desc: 'Flags high-sugar products and hidden sugars' },
                    { key: 'has_hypertension',  label: 'Hypertension (high blood pressure)',   desc: 'Flags high-sodium and high-salt products' },
                    { key: 'has_heart_disease', label: 'Heart disease',                        desc: 'Flags saturated fats and harmful additives' },
                    { key: 'is_pregnant',       label: 'Pregnant',                             desc: 'Flags alcohol, nitrites, caffeine, raw ingredients' },
                  ]}
                  profile={profile}
                  onToggle={toggle}
                />
              )}

              {step === 'allergies' && (
                <ToggleGroup
                  description="Products containing any of these will be flagged as AVOID."
                  items={[
                    { key: 'allergy_gluten',    label: 'Gluten' },
                    { key: 'allergy_lactose',   label: 'Lactose / dairy' },
                    { key: 'allergy_nuts',      label: 'Nuts (tree nuts & peanuts)' },
                    { key: 'allergy_eggs',      label: 'Eggs' },
                    { key: 'allergy_soy',       label: 'Soy' },
                    { key: 'allergy_shellfish', label: 'Shellfish' },
                  ]}
                  profile={profile}
                  onToggle={toggle}
                />
              )}

              {step === 'diet' && (
                <ToggleGroup
                  description="Your dietary preferences help us rank alternatives."
                  items={[
                    { key: 'diet_vegan',      label: 'Vegan',      desc: 'No animal-derived ingredients' },
                    { key: 'diet_vegetarian', label: 'Vegetarian', desc: 'No meat or fish' },
                    { key: 'diet_halal',      label: 'Halal',      desc: 'Compliant with Islamic dietary laws' },
                    { key: 'diet_kosher',     label: 'Kosher',     desc: 'Compliant with Jewish dietary laws' },
                    { key: 'diet_keto',       label: 'Keto',       desc: 'Low-carb, high-fat diet' },
                  ]}
                  profile={profile}
                  onToggle={toggle}
                />
              )}

              {step === 'goals' && (
                <div>
                  <ToggleGroup
                    description="What are you working toward? We'll tailor recommendations accordingly."
                    items={[
                      { key: 'goal_weight_loss',    label: 'Weight loss',         desc: 'Flags high-calorie and high-sugar products' },
                      { key: 'goal_muscle',         label: 'Muscle building',     desc: 'Highlights high-protein products' },
                      { key: 'goal_heart_health',   label: 'Heart health',        desc: 'Flags saturated fats and sodium' },
                      { key: 'goal_diabetes_mgmt',  label: 'Diabetes management', desc: 'Extra sugar monitoring' },
                      { key: 'goal_general',        label: 'General wellness' },
                    ]}
                    profile={profile}
                    onToggle={toggle}
                  />
                  <div style={{ marginTop: 18 }}>
                    <Field label="Additional notes" hint="Optional — anything else we should know">
                      <textarea
                        value={profile.health_notes ?? ''}
                        onChange={e => setProfile(p => ({ ...p, health_notes: e.target.value || null }))}
                        placeholder="e.g. Taking specific medication, recent surgery, etc."
                        style={{ ...S.input, minHeight: 90, resize: 'vertical' as const, lineHeight: 1.5 }}
                      />
                    </Field>
                  </div>
                </div>
              )}
            </div>

            {/* ── Nav row ──────────────────────────────── */}
            <div style={S.panelFooter}>
              {stepIdx > 0 ? (
                <button onClick={prev} style={S.secondaryBtn}>
                  <ChevronLeft size={14} /> Back
                </button>
              ) : <div />}

              {isLast ? (
                <button onClick={handleSave} disabled={saving} style={{ ...S.primaryBtn, opacity: saving ? 0.6 : 1 }}>
                  <Save size={14} /> {saving ? 'Saving…' : 'Save profile'}
                </button>
              ) : (
                <button onClick={next} style={S.primaryBtn}>
                  Continue <ChevronRight size={14} />
                </button>
              )}
            </div>
          </main>
        </div>

        {/* ── Danger Zone — Delete Account ──────────────────────────────────── */}
        <div style={S.dangerZone}>
          <div style={S.dangerHeader}>
            <AlertTriangle size={15} color="#C43B3B" />
            <span style={{ fontSize: 12, fontWeight: 800, color: '#C43B3B', letterSpacing: '.06em', textTransform: 'uppercase' as const }}>
              Danger Zone
            </span>
          </div>
          <div style={S.dangerBody}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 14, fontWeight: 700, color: '#0D0D0D', margin: '0 0 4px' }}>
                Delete your account
              </p>
              <p style={{ fontSize: 13, color: '#9a8f82', margin: 0, lineHeight: 1.55 }}>
                Permanently removes your health profile, scan history, favourites, and all personal data.
                This cannot be undone and complies with GDPR Article 17 (Right to Erasure).
              </p>
            </div>
            <button
              onClick={() => { setShowDeleteModal(true); setDeleteConfirmText(''); setDeleteError('') }}
              style={S.dangerBtn}
            >
              <Trash2 size={13} />
              Delete account
            </button>
          </div>
        </div>
      </div>

      {/* ── Confirmation Modal ──────────────────────────────────────────────── */}
      {showDeleteModal && (
        <div
          style={S.modalOverlay}
          onClick={e => { if (e.target === e.currentTarget && !deleting) setShowDeleteModal(false) }}
        >
          <div style={S.modal}>
            {/* Modal header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 34, height: 34, borderRadius: '50%',
                  background: 'rgba(196,59,59,.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Trash2 size={15} color="#C43B3B" />
                </div>
                <span style={{ fontSize: 16, fontWeight: 900, color: '#0D0D0D' }}>
                  Delete account
                </span>
              </div>
              {!deleting && (
                <button onClick={() => setShowDeleteModal(false)} style={S.modalClose}>
                  <X size={15} />
                </button>
              )}
            </div>

            {/* Warning list */}
            <div style={S.modalWarning}>
              <p style={{ margin: '0 0 8px', fontSize: 13, color: '#92400e', fontWeight: 700 }}>
                This will permanently delete:
              </p>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#92400e', lineHeight: 1.9 }}>
                <li>Your health profile and personal information</li>
                <li>Your complete scan history</li>
                <li>Your favourites list</li>
                <li>Your dietary preferences and settings</li>
                <li>Your search history</li>
              </ul>
            </div>

            {/* Confirm input */}
            <p style={{ fontSize: 13, color: '#6b6059', margin: '18px 0 8px' }}>
              Type <strong style={{ color: '#C43B3B', fontFamily: 'monospace' }}>DELETE</strong> to confirm:
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={e => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE to confirm"
              disabled={deleting}
              autoComplete="off"
              spellCheck={false}
              style={{
                ...S.input,
                border: deleteConfirmText === 'DELETE'
                  ? '1.5px solid #C43B3B'
                  : '1.5px solid rgba(0,0,0,.1)',
              }}
            />

            {/* Error */}
            {deleteError && (
              <div style={{
                marginTop: 10, padding: '10px 13px', borderRadius: 10,
                background: 'rgba(196,59,59,.06)', border: '1px solid rgba(196,59,59,.15)',
                fontSize: 12.5, color: '#C43B3B', fontWeight: 600,
              }}>
                {deleteError}
              </div>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              <button
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
                style={{ ...S.secondaryBtn, flex: 1, justifyContent: 'center' }}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteConfirmText !== 'DELETE' || deleting}
                style={{
                  ...S.dangerConfirmBtn,
                  opacity: deleteConfirmText !== 'DELETE' || deleting ? 0.4 : 1,
                  cursor: deleteConfirmText !== 'DELETE' || deleting ? 'not-allowed' : 'pointer',
                }}
              >
                {deleting
                  ? <><Loader2 size={13} style={{ animation: 'spin .7s linear infinite' }} /> Deleting…</>
                  : <><Trash2 size={13} /> Delete permanently</>
                }
              </button>
            </div>
          </div>
          <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
        </div>
      )}
    </div>
  )
}

// ── Small components ─────────────────────────────────────────────────────

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={S.fieldLabel}>{label}</label>
      {hint && <div style={S.fieldHint}>{hint}</div>}
      {children}
    </div>
  )
}

function ToggleGroup<T extends ProfileShape>({
  description, items, profile, onToggle,
}: {
  description: string
  items: { key: keyof T; label: string; desc?: string }[]
  profile: T
  onToggle: (key: keyof T) => void
}) {
  return (
    <div>
      <p style={S.sectionDesc}>{description}</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {items.map(item => (
          <Toggle
            key={String(item.key)}
            label={item.label}
            desc={item.desc}
            active={!!profile[item.key]}
            onToggle={() => onToggle(item.key)}
          />
        ))}
      </div>
    </div>
  )
}

function Toggle({ label, active, onToggle, desc }: { label: string; active: boolean; onToggle: () => void; desc?: string }) {
  return (
    <button onClick={onToggle} style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      width: '100%', padding: '14px 16px', borderRadius: 12,
      background: active ? 'rgba(13,13,13,.03)' : '#fbfaf7',
      border: `1px solid ${active ? 'rgba(13,13,13,.16)' : 'rgba(0,0,0,.06)'}`,
      cursor: 'pointer', fontFamily: 'inherit',
      textAlign: 'left' as const, transition: 'all .15s',
    }}>
      <div style={{ minWidth: 0, paddingRight: 12 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: active ? '#0D0D0D' : '#4a4540' }}>{label}</div>
        {desc && <div style={{ fontSize: 11.5, color: '#9a8f82', marginTop: 2, lineHeight: 1.45 }}>{desc}</div>}
      </div>
      <div style={{
        width: 42, height: 24, borderRadius: 100,
        background: active ? '#0D0D0D' : '#d4cfc7',
        position: 'relative' as const, transition: 'background .2s',
        flexShrink: 0,
      }}>
        <div style={{
          width: 20, height: 20, borderRadius: '50%', background: '#fff',
          position: 'absolute' as const, top: 2,
          left: active ? 20 : 2, transition: 'left .2s',
          boxShadow: '0 1px 3px rgba(0,0,0,.2)',
        }} />
      </div>
    </button>
  )
}

// ── Styles ─────────────────────────────────────────────────────────────────

const S: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  wrap: {
    maxWidth: 1040, margin: '0 auto',
    padding: '32px 24px 80px',
  },
  backLink: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    fontSize: 12.5, color: '#6b6059', textDecoration: 'none',
    marginBottom: 20, fontWeight: 600,
  },

  // Header
  header: { marginBottom: 32 },
  headerLabel: {
    display: 'inline-flex', alignItems: 'center', gap: 8,
    padding: '5px 12px', borderRadius: 100,
    background: 'rgba(0,0,0,.05)',
    fontSize: 11, fontWeight: 700, color: '#6b6059',
    letterSpacing: '.08em', marginBottom: 16,
  },
  headerLabelDot: {
    width: 6, height: 6, borderRadius: '50%', background: '#C17B2F',
    boxShadow: '0 0 0 3px rgba(193,123,47,.2)',
  },
  title: {
    fontSize: 38, fontWeight: 900, color: '#0D0D0D',
    letterSpacing: '-1px', margin: 0, lineHeight: 1.1,
  },
  titleAccent: {
    fontFamily: "'Instrument Serif', serif",
    fontStyle: 'italic',
    fontWeight: 400,
    color: '#C17B2F',
  },
  subtitle: {
    fontSize: 14.5, color: '#6b6059', margin: '10px 0 0',
    maxWidth: 560, lineHeight: 1.55,
  },

  // Layout
  layout: {
    display: 'grid',
    gridTemplateColumns: '260px 1fr',
    gap: 24,
    alignItems: 'start',
  },

  // Rail
  rail: {
    display: 'flex', flexDirection: 'column' as const, gap: 4,
    padding: 10, borderRadius: 18,
    background: 'white',
    border: '1px solid rgba(0,0,0,.06)',
    boxShadow: '0 1px 3px rgba(0,0,0,.03)',
    position: 'sticky' as const,
    top: 88,
  },
  railItem: {
    display: 'flex', alignItems: 'center', gap: 12,
    width: '100%', padding: '12px 12px', borderRadius: 12,
    background: 'transparent', border: 'none',
    cursor: 'pointer', fontFamily: 'inherit',
    textAlign: 'left' as const, transition: 'all .15s',
  },
  railItemActive: {
    background: 'rgba(0,0,0,.04)',
  },
  railIcon: {
    width: 30, height: 30, borderRadius: 9,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0, transition: 'all .15s',
  },

  // Panel
  panel: {
    background: 'white',
    borderRadius: 20,
    border: '1px solid rgba(0,0,0,.06)',
    boxShadow: '0 1px 3px rgba(0,0,0,.03)',
    overflow: 'hidden',
  },
  panelHeader: {
    display: 'flex', alignItems: 'center', gap: 14,
    padding: '22px 28px',
    borderBottom: '1px solid rgba(0,0,0,.05)',
  },
  panelHeaderIcon: {
    width: 38, height: 38, borderRadius: 11,
    background: '#0D0D0D', color: 'white',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  panelStepLabel: {
    fontSize: 10.5, fontWeight: 700, color: '#9a8f82',
    textTransform: 'uppercase', letterSpacing: '.08em',
  },
  panelTitle: {
    fontSize: 20, fontWeight: 800, color: '#0D0D0D',
    letterSpacing: '-.3px', margin: '2px 0 0',
  },
  panelBody: {
    padding: '24px 28px',
  },
  panelFooter: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '18px 28px',
    borderTop: '1px solid rgba(0,0,0,.05)',
    background: '#fbfaf7',
  },

  // Fields
  fieldLabel: {
    display: 'block', fontSize: 12, fontWeight: 700, color: '#4a4540',
    textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 2,
  },
  fieldHint: {
    fontSize: 12, color: '#9a8f82', marginBottom: 8,
  },
  input: {
    width: '100%', padding: '12px 14px', borderRadius: 11,
    background: 'white', border: '1px solid rgba(0,0,0,.1)',
    fontSize: 14, color: '#0D0D0D', fontFamily: 'inherit',
    outline: 'none', boxSizing: 'border-box' as const,
    transition: 'border-color .15s',
  },
  sectionDesc: {
    fontSize: 13, color: '#6b6059', margin: '0 0 16px', lineHeight: 1.55,
  },

  // Buttons
  primaryBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 7,
    padding: '11px 22px', borderRadius: 100,
    background: '#0D0D0D', border: 'none',
    fontSize: 13, fontWeight: 700, color: '#fff',
    cursor: 'pointer', fontFamily: 'inherit',
    transition: 'all .2s',
  },
  secondaryBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '11px 20px', borderRadius: 100,
    background: 'white', border: '1.5px solid rgba(0,0,0,.1)',
    fontSize: 13, fontWeight: 700, color: '#4a4540',
    cursor: 'pointer', fontFamily: 'inherit',
  },

  // Empty
  emptyWrap: {
    maxWidth: 540, margin: '0 auto', padding: '80px 20px',
  },

  // ── Danger zone ────────────────────────────────────────────────────────
  dangerZone: {
    marginTop: 40,
    borderRadius: 16,
    border: '1.5px solid rgba(196,59,59,.18)',
    background: 'rgba(196,59,59,.015)',
    overflow: 'hidden',
  },
  dangerHeader: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '10px 18px',
    borderBottom: '1px solid rgba(196,59,59,.1)',
    background: 'rgba(196,59,59,.03)',
  },
  dangerBody: {
    padding: '18px',
    display: 'flex', alignItems: 'flex-start',
    justifyContent: 'space-between', gap: 20,
    flexWrap: 'wrap' as const,
  },
  dangerBtn: {
    display: 'inline-flex', alignItems: 'center', gap: 6,
    padding: '10px 18px', borderRadius: 100, flexShrink: 0,
    background: 'transparent', border: '1.5px solid rgba(196,59,59,.3)',
    fontSize: 12.5, fontWeight: 800, color: '#C43B3B',
    cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s',
  },

  // ── Modal ──────────────────────────────────────────────────────────────
  modalOverlay: {
    position: 'fixed' as const, inset: 0, zIndex: 9999,
    background: 'rgba(0,0,0,.5)', backdropFilter: 'blur(4px)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: 16,
  },
  modal: {
    width: '100%', maxWidth: 440,
    background: '#fff', borderRadius: 20,
    padding: 26, boxShadow: '0 24px 64px rgba(0,0,0,.18)',
    border: '1px solid rgba(0,0,0,.07)',
  },
  modalClose: {
    width: 28, height: 28, borderRadius: '50%', border: 'none',
    background: 'rgba(0,0,0,.05)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', color: '#6b6059', fontFamily: 'inherit',
  },
  modalWarning: {
    padding: '13px 15px', borderRadius: 12,
    background: 'rgba(193,123,47,.05)', border: '1px solid rgba(193,123,47,.18)',
  },
  dangerConfirmBtn: {
    flex: 2, display: 'inline-flex', alignItems: 'center',
    justifyContent: 'center', gap: 6,
    padding: '11px 16px', borderRadius: 100,
    background: '#C43B3B', border: 'none',
    fontSize: 13, fontWeight: 800, color: '#fff',
    fontFamily: 'inherit', transition: 'opacity .15s',
  },
}