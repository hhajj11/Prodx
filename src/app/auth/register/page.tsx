'use client'
// FILE: src/app/auth/register/page.tsx
// Refactored registration — 2-step flow, per-field validation, enforced ToS,
// no data loss on errors, single-flight submit, success → dashboard + profile toast.

import { useCallback, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Loader2, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle,
  User, Mail, Lock, Globe, Sparkles,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import AuthPanel from '@/components/auth/AuthPanel'
import Field from '@/components/auth/Field'
import PwStrength from '@/components/auth/PwStrength'
import Steps from '@/components/auth/Steps'
import {
  validateFullName, validateEmail, validatePassword,
  validateConfirmPassword, validateCountry, mapAuthErrorToField,
  type FieldError,
} from '@/lib/validation/register'

/* ═══════════════════════════════════════════
   DATA
═══════════════════════════════════════════ */
const COUNTRY_NAME_TO_CODE: Record<string, string> = {
  'United States': 'US', 'United Kingdom': 'GB', 'Canada': 'CA', 'Australia': 'AU',
  'Germany': 'DE', 'France': 'FR', 'Netherlands': 'NL', 'Morocco': 'MA', 'Saudi Arabia': 'SA',
  'UAE': 'AE', 'Egypt': 'EG', 'South Africa': 'ZA', 'India': 'IN', 'Japan': 'JP', 'Brazil': 'BR',
  'Spain': 'ES', 'Italy': 'IT', 'Mexico': 'MX', 'Argentina': 'AR', 'Belgium': 'BE',
  'Switzerland': 'CH', 'Singapore': 'SG', 'South Korea': 'KR', 'Turkey': 'TR',
  'Portugal': 'PT', 'Poland': 'PL', 'Thailand': 'TH', 'Malaysia': 'MY', 'China': 'CN',
}
const COUNTRIES = Object.keys(COUNTRY_NAME_TO_CODE).concat(['Other'])

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
  { code: 'de', label: 'Deutsch' },
  { code: 'ar', label: 'العربية' },
  { code: 'pt', label: 'Português' },
  { code: 'it', label: 'Italiano' },
  { code: 'nl', label: 'Nederlands' },
]

const CATEGORIES = [
  'Food & Grocery', 'Beauty & Personal Care', 'Health & Medicine',
  'Baby Products', 'Pet Supplies', 'Electronics',
  'Cleaning Products', 'Sports & Nutrition',
]

const STEP_TITLES = ['', 'Create your\naccount.', 'A few\npreferences.']
const STEP_SUBS = ['', 'Set up your secure credentials.', 'Help us personalise your experience.']

/* ═══════════════════════════════════════════
   PAGE
═══════════════════════════════════════════ */
export default function RegisterPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  // ── Step ────────────────────────────────────────────────
  const [step, setStep] = useState<1 | 2>(1)
  const [dir, setDir] = useState(1)

  // ── Form state (preserved across errors — never reset) ──
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [pwConfirm, setPwConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [showPw2, setShowPw2] = useState(false)

  const [country, setCountry] = useState('')
  const [language, setLanguage] = useState('en')
  const [interests, setInterests] = useState<string[]>([])
  const [agreed, setAgreed] = useState(false)

  // ── Per-field errors ────────────────────────────────────
  type Errors = {
    fullName?: FieldError; email?: FieldError; pw?: FieldError;
    pwConfirm?: FieldError; country?: FieldError; terms?: FieldError;
    form?: FieldError;
  }
  const [errors, setErrors] = useState<Errors>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  // ── Submit state ────────────────────────────────────────
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const submittingRef = useRef(false) // guards against double-submit

  const setErr = useCallback((k: keyof Errors, v: FieldError) => {
    setErrors(prev => ({ ...prev, [k]: v || undefined }))
  }, [])

  const markTouched = (k: string) => setTouched(prev => (prev[k] ? prev : { ...prev, [k]: true }))

  // ── Live revalidation: re-run a field's validator on every change
  //    *if* it's already been touched. Keeps the user informed as they
  //    fix an error, without nagging before they've tried once.
  const onNameChange = (v: string) => {
    setFullName(v)
    if (touched.fullName) setErr('fullName', validateFullName(v))
  }
  const onEmailChange = (v: string) => {
    setEmail(v)
    if (touched.email) setErr('email', validateEmail(v))
  }
  const onPwChange = (v: string) => {
    setPw(v)
    if (touched.pw) setErr('pw', validatePassword(v))
    if (touched.pwConfirm) setErr('pwConfirm', validateConfirmPassword(v, pwConfirm))
  }
  const onPwConfirmChange = (v: string) => {
    setPwConfirm(v)
    if (touched.pwConfirm) setErr('pwConfirm', validateConfirmPassword(pw, v))
  }
  const onCountryChange = (v: string) => {
    setCountry(v)
    if (touched.country) setErr('country', validateCountry(v))
  }

  const toggleInterest = (c: string) =>
    setInterests(p => p.includes(c) ? p.filter(x => x !== c) : [...p, c])

  // ── Step 1 validation gate ──────────────────────────────
  const validateStep1 = (): boolean => {
    const n = validateFullName(fullName)
    const e = validateEmail(email)
    const p = validatePassword(pw)
    const c = validateConfirmPassword(pw, pwConfirm)
    setErrors(prev => ({ ...prev, fullName: n || undefined, email: e || undefined, pw: p || undefined, pwConfirm: c || undefined }))
    setTouched(prev => ({ ...prev, fullName: true, email: true, pw: true, pwConfirm: true }))
    return !n && !e && !p && !c
  }

  const next = () => {
    setErr('form', null)
    if (!validateStep1()) return
    setDir(1); setStep(2)
  }

  const back = () => {
    setDir(-1); setStep(1); setErr('form', null)
  }

  // ── Submit ──────────────────────────────────────────────
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Single-flight guard — blocks rapid re-submits even before React state settles.
    if (submittingRef.current) return

    // Re-check step 1 in case user bypassed (e.g. browser back-forward cache).
    if (!validateStep1()) {
      setDir(-1); setStep(1); return
    }

    const cErr = validateCountry(country)
    setErr('country', cErr)
    setTouched(prev => ({ ...prev, country: true }))
    if (cErr) return

    if (!agreed) {
      setErr('terms', 'You must accept the Terms of Use to continue.')
      return
    }
    setErr('terms', null)

    submittingRef.current = true
    setLoading(true)
    setErr('form', null)

    try {
      // Derive first/last for legacy columns on `profiles` — keeps existing
      // downstream code (triggers, views, etc.) working without changes.
      const trimmedName = fullName.trim().replace(/\s+/g, ' ')
      const parts = trimmedName.split(' ')
      const first_name = parts[0]
      const last_name = parts.slice(1).join(' ')

      const country_code = COUNTRY_NAME_TO_CODE[country] || null

      const { error: signErr } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password: pw,
        options: {
          data: {
            full_name: trimmedName,
            first_name,
            last_name,
            country,
            country_code,
            language,
            interests,
            newsletter: true,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      })

      if (signErr) {
        const mapped = mapAuthErrorToField(signErr.message)
        if (mapped.field === 'email') setErr('email', mapped.message)
        else if (mapped.field === 'password') setErr('pw', mapped.message)
        else setErr('form', mapped.message)

        if (mapped.goToStep === 1) { setDir(-1); setStep(1) }
        return
      }

      setSuccess(true)

      // Post-registration: redirect to dashboard, let it show the
      // "complete your profile" nudge via query param. Short delay
      // so the success state is visible for a beat.
      setTimeout(() => {
        router.push('/dashboard?welcome=1')
      }, 1400)
    } catch {
      setErr('form', 'Network error. Please check your connection and try again.')
    } finally {
      submittingRef.current = false
      setLoading(false)
    }
  }

  // ── Slide animation ─────────────────────────────────────
  const sv = {
    enter: (d: number) => ({ opacity: 0, x: d > 0 ? 16 : -16 }),
    center: { opacity: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, x: d > 0 ? -16 : 16 }),
  }

  /* ═════════════════════════════════════════
     RENDER
  ═════════════════════════════════════════ */
  return (
    <AuthPanel mode="register">
      <style>{`
        @keyframes spin { from { transform: rotate(0) } to { transform: rotate(360deg) } }
        .ai:focus, .ai-select:focus {
          outline: none;
          border-color: #0D0D0D !important;
          box-shadow: 0 0 0 3px rgba(13,13,13,.06);
        }
        .ai[aria-invalid="true"], .ai-select[aria-invalid="true"] {
          border-color: #C43B3B !important;
        }
        .ai[aria-invalid="true"]:focus, .ai-select[aria-invalid="true"]:focus {
          box-shadow: 0 0 0 3px rgba(196,59,59,.08);
        }
      `}</style>

      {success ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          style={{ textAlign: 'center', paddingTop: 24 }}
        >
          <div style={{
            width: 72, height: 72, borderRadius: '50%',
            background: 'rgba(26,107,60,.06)', border: '2px solid rgba(26,107,60,.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 22px',
          }}>
            <CheckCircle size={32} color="#1A6B3C" />
          </div>
          <h2 style={{ fontSize: 28, fontWeight: 900, letterSpacing: '-1.5px', color: '#0D0D0D', marginBottom: 12 }}>
            Welcome to ProdX!
          </h2>
          <p style={{ fontSize: 14.5, color: '#9a8f82', lineHeight: 1.6, marginBottom: 8 }}>
            We sent a confirmation link to<br />
            <strong style={{ color: '#0D0D0D' }}>{email}</strong>
          </p>
          <p style={{ fontSize: 13, color: '#9a8f82', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Loader2 size={13} style={{ animation: 'spin .9s linear infinite' }} />
            Taking you to your dashboard…
          </p>
        </motion.div>
      ) : (
        <>
          {/* Heading */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.44 }}
            style={{ marginBottom: 24 }}
          >
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              padding: '4px 12px', borderRadius: 100,
              background: 'rgba(0,0,0,.04)', border: '1px solid rgba(0,0,0,.07)',
              fontSize: 10.5, fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase',
              color: '#9a8f82', marginBottom: 16,
            }}>
              <Sparkles size={10} /> Step {step} of 2
            </div>
            <h1 style={{
              fontSize: 'clamp(22px, 2.8vw, 32px)', fontWeight: 900,
              letterSpacing: '-1.8px', color: '#0D0D0D', lineHeight: 0.96, marginBottom: 7,
            }}>
              {STEP_TITLES[step].split('\n').map((l, i) => <span key={i}>{l}<br /></span>)}
            </h1>
            <p style={{ fontSize: 14, color: '#9a8f82', lineHeight: 1.55 }}>{STEP_SUBS[step]}</p>
          </motion.div>

          <Steps step={step} total={2} />

          <AnimatePresence mode="wait" custom={dir}>
            <motion.div
              key={step}
              custom={dir}
              variants={sv as any}
              initial="enter" animate="center" exit="exit"
              transition={{ duration: 0.24, ease: [.4, 0, .2, 1] }}
            >
              {/* ═════ STEP 1 ═════ */}
              {step === 1 && (
                <form
                  onSubmit={e => { e.preventDefault(); next() }}
                  style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
                  noValidate
                >
                  {/* Google OAuth */}
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await supabase.auth.signInWithOAuth({
                          provider: 'google',
                          options: { redirectTo: `${window.location.origin}/auth/callback` },
                        })
                      } catch {
                        setErr('form', 'Could not start Google sign-in. Please try again.')
                      }
                    }}
                    className="social-btn"
                    style={{ width: '100%' }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </svg>
                    Continue with Google
                  </button>

                  <div className="or-div">
                    <span style={{
                      fontSize: 11, color: '#c9c2b8', fontWeight: 600,
                      letterSpacing: '.04em', textTransform: 'uppercase',
                    }}>or</span>
                  </div>

                  {/* Full name */}
                  <Field label="Full name" error={errors.fullName} icon={<User size={15} color="#c9c2b8" />}>
                    {({ id, describedBy, invalid }) => (
                      <input
                        id={id}
                        type="text"
                        value={fullName}
                        onChange={e => onNameChange(e.target.value)}
                        onBlur={() => { markTouched('fullName'); setErr('fullName', validateFullName(fullName)) }}
                        placeholder="Sara Johnson"
                        className="ai"
                        autoComplete="name"
                        aria-invalid={invalid}
                        aria-describedby={describedBy}
                        required
                      />
                    )}
                  </Field>

                  {/* Email */}
                  <Field label="Email address" error={errors.email} icon={<Mail size={15} color="#c9c2b8" />}>
                    {({ id, describedBy, invalid }) => (
                      <input
                        id={id}
                        type="email"
                        value={email}
                        onChange={e => onEmailChange(e.target.value)}
                        onBlur={() => { markTouched('email'); setErr('email', validateEmail(email)) }}
                        placeholder="you@example.com"
                        className="ai"
                        autoComplete="email"
                        inputMode="email"
                        aria-invalid={invalid}
                        aria-describedby={describedBy}
                        required
                      />
                    )}
                  </Field>

                  {/* Password */}
                  <Field label="Password" error={errors.pw} icon={<Lock size={15} color="#c9c2b8" />}>
                    {({ id, describedBy, invalid }) => (
                      <>
                        <input
                          id={id}
                          type={showPw ? 'text' : 'password'}
                          value={pw}
                          onChange={e => onPwChange(e.target.value)}
                          onBlur={() => { markTouched('pw'); setErr('pw', validatePassword(pw)) }}
                          placeholder="At least 8 characters"
                          className="ai"
                          style={{ paddingRight: 48 }}
                          autoComplete="new-password"
                          aria-invalid={invalid}
                          aria-describedby={describedBy}
                          required
                          minLength={8}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPw(p => !p)}
                          aria-label={showPw ? 'Hide password' : 'Show password'}
                          style={{
                            position: 'absolute', right: 14, top: '50%',
                            transform: 'translateY(-50%)', background: 'none',
                            border: 'none', cursor: 'pointer', color: '#c9c2b8',
                            display: 'flex', padding: 3,
                          }}
                        >
                          {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </>
                    )}
                  </Field>
                  <PwStrength pw={pw} />

                  {/* Confirm password */}
                  <Field label="Confirm password" error={errors.pwConfirm} icon={<Lock size={15} color="#c9c2b8" />}>
                    {({ id, describedBy, invalid }) => (
                      <>
                        <input
                          id={id}
                          type={showPw2 ? 'text' : 'password'}
                          value={pwConfirm}
                          onChange={e => onPwConfirmChange(e.target.value)}
                          onBlur={() => { markTouched('pwConfirm'); setErr('pwConfirm', validateConfirmPassword(pw, pwConfirm)) }}
                          placeholder="Re-enter your password"
                          className="ai"
                          style={{ paddingRight: 48 }}
                          autoComplete="new-password"
                          aria-invalid={invalid}
                          aria-describedby={describedBy}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPw2(p => !p)}
                          aria-label={showPw2 ? 'Hide password' : 'Show password'}
                          style={{
                            position: 'absolute', right: 14, top: '50%',
                            transform: 'translateY(-50%)', background: 'none',
                            border: 'none', cursor: 'pointer', color: '#c9c2b8',
                            display: 'flex', padding: 3,
                          }}
                        >
                          {showPw2 ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </>
                    )}
                  </Field>

                  {errors.form && <FormError message={errors.form} />}

                  <button type="submit" className="submit-btn" style={{ marginTop: 4 }}>
                    Continue <ArrowRight size={15} />
                  </button>
                </form>
              )}

              {/* ═════ STEP 2 ═════ */}
              {step === 2 && (
                <form onSubmit={submit} noValidate>
                  {/* Country */}
                  <div style={{ marginBottom: 16 }}>
                    <Field label="Country" error={errors.country} icon={<Globe size={14} color="#c9c2b8" />}>
                      {({ id, describedBy, invalid }) => (
                        <select
                          id={id}
                          value={country}
                          onChange={e => onCountryChange(e.target.value)}
                          onBlur={() => { markTouched('country'); setErr('country', validateCountry(country)) }}
                          className="ai-select"
                          style={{ paddingLeft: 46 }}
                          aria-invalid={invalid}
                          aria-describedby={describedBy}
                          required
                        >
                          <option value="">Select your country…</option>
                          {COUNTRIES.map(c => <option key={c}>{c}</option>)}
                        </select>
                      )}
                    </Field>
                  </div>

                  {/* Language */}
                  <div style={{ marginBottom: 18 }}>
                    <Field label="Preferred language" hint="Used for product labels and notifications.">
                      {({ id }) => (
                        <select
                          id={id}
                          value={language}
                          onChange={e => setLanguage(e.target.value)}
                          className="ai-select"
                          style={{ paddingLeft: 16 }}
                        >
                          {LANGUAGES.map(l => (
                            <option key={l.code} value={l.code}>{l.label}</option>
                          ))}
                        </select>
                      )}
                    </Field>
                  </div>

                  {/* Interests */}
                  <div style={{ marginBottom: 18 }}>
                    <label className="label" style={{ marginBottom: 12 }}>
                      What do you scan most?
                      <span style={{ color: '#c9c2b8', fontWeight: 500, marginLeft: 6 }}>(optional)</span>
                    </label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {CATEGORIES.map(cat => {
                        const on = interests.includes(cat)
                        return (
                          <button
                            type="button"
                            key={cat}
                            onClick={() => toggleInterest(cat)}
                            aria-pressed={on}
                            style={{
                              padding: '7px 14px', borderRadius: 100,
                              fontSize: 12, fontWeight: 600, cursor: 'pointer',
                              transition: 'all .2s', fontFamily: "'DM Sans', sans-serif",
                              background: on ? '#0D0D0D' : 'white',
                              color: on ? 'white' : '#6b6059',
                              border: `1.5px solid ${on ? '#0D0D0D' : '#e8e3db'}`,
                            }}
                          >
                            {cat}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Terms — required */}
                  <label style={{
                    display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer',
                    marginBottom: 8, padding: '13px 15px', borderRadius: 14,
                    background: errors.terms ? 'rgba(196,59,59,.04)' : 'rgba(0,0,0,.02)',
                    border: `1.5px solid ${errors.terms ? 'rgba(196,59,59,.25)' : 'rgba(0,0,0,.06)'}`,
                    transition: 'all .2s',
                  }}>
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={e => { setAgreed(e.target.checked); if (e.target.checked) setErr('terms', null) }}
                      style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}
                      aria-invalid={!!errors.terms}
                      aria-describedby={errors.terms ? 'terms-err' : undefined}
                    />
                    <div
                      aria-hidden
                      style={{
                        width: 18, height: 18, borderRadius: 5, marginTop: 2, flexShrink: 0,
                        border: `1.5px solid ${agreed ? '#0D0D0D' : errors.terms ? '#C43B3B' : '#e8e3db'}`,
                        background: agreed ? '#0D0D0D' : 'white',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        transition: 'all .2s',
                      }}
                    >
                      {agreed && (
                        <svg width="9" height="9" viewBox="0 0 12 12">
                          <path d="M2 6l3 3 5-5" stroke="white" strokeWidth="1.8"
                            strokeLinecap="round" strokeLinejoin="round" fill="none" />
                        </svg>
                      )}
                    </div>
                    <p style={{ fontSize: 13, color: '#6b6059', lineHeight: 1.55, margin: 0 }}>
                      I agree to the{' '}
                      <Link
                        href="/terms" target="_blank" rel="noopener"
                        style={{ color: '#0D0D0D', fontWeight: 700, textDecoration: 'underline' }}
                        onClick={e => e.stopPropagation()}
                      >Terms of Use</Link>
                      {' '}and{' '}
                      <Link
                        href="/privacy" target="_blank" rel="noopener"
                        style={{ color: '#0D0D0D', fontWeight: 700, textDecoration: 'underline' }}
                        onClick={e => e.stopPropagation()}
                      >Privacy Policy</Link>.
                    </p>
                  </label>
                  {errors.terms && (
                    <p id="terms-err" role="alert" style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      fontSize: 12, color: '#C43B3B', fontWeight: 600,
                      marginTop: 6, marginBottom: 12,
                    }}>
                      <AlertCircle size={12} /> {errors.terms}
                    </p>
                  )}

                  {errors.form && <div style={{ marginTop: 12 }}><FormError message={errors.form} /></div>}

                  <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                    <button type="button" onClick={back} disabled={loading} className="btn-soft">
                      ← Back
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      aria-busy={loading}
                      className="submit-btn"
                      style={{ flex: 2, opacity: loading ? 0.75 : 1 }}
                    >
                      {loading
                        ? <><Loader2 size={16} style={{ animation: 'spin .9s linear infinite' }} /> Creating account…</>
                        : <>Create account <ArrowRight size={15} /></>
                      }
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </AnimatePresence>

          <p style={{ marginTop: 22, textAlign: 'center', fontSize: 14, color: '#9a8f82' }}>
            Already have an account?{' '}
            <Link href="/auth/login" style={{ color: '#0D0D0D', fontWeight: 700, textDecoration: 'none' }}>
              Sign in →
            </Link>
          </p>
        </>
      )}
    </AuthPanel>
  )
}

/* ═══════════════════════════════════════════
   FORM-LEVEL ERROR (non-field)
═══════════════════════════════════════════ */
function FormError({ message }: { message: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      role="alert"
      style={{
        display: 'flex', alignItems: 'center', gap: 9, padding: '11px 14px',
        background: 'rgba(196,59,59,.05)', border: '1px solid rgba(196,59,59,.12)',
        borderRadius: 12,
      }}
    >
      <AlertCircle size={14} color="#C43B3B" style={{ flexShrink: 0 }} />
      <span style={{ fontSize: 13, color: '#C43B3B', fontWeight: 600 }}>{message}</span>
    </motion.div>
  )
}