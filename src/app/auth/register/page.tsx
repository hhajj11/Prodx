'use client'
// FILE: src/app/auth/register/page.tsx
// Refactored — same 4-step flow, matched to ProdX warm cream theme

import { useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Loader2, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle, User, Mail, Lock, Phone, Globe, Building2, MapPin, Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import AuthPanel from '@/components/auth/AuthPanel'

/* ═══════════════════════════════════════════
   PASSWORD STRENGTH
═══════════════════════════════════════════ */
function PwStrength({ pw }: { pw: string }) {
  const checks = [
    { l: '8+ chars', ok: pw.length >= 8 },
    { l: 'Uppercase', ok: /[A-Z]/.test(pw) },
    { l: 'Number', ok: /\d/.test(pw) },
    { l: 'Symbol', ok: /[^A-Za-z0-9]/.test(pw) },
  ]
  const score = checks.filter(c => c.ok).length
  const col = ['', '#C43B3B', '#C17B2F', '#C17B2F', '#1A6B3C'][score]
  const lbl = ['', 'Weak', 'Fair', 'Good', 'Strong'][score]
  if (!pw) return null
  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
        {[0, 1, 2, 3].map(i => (
          <div key={i} style={{
            flex: 1, height: 3, borderRadius: 2,
            background: i < score ? col : '#ede8e0',
            transition: 'background .3s',
          }} />
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {checks.map(({ l, ok }) => (
            <span key={l} style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              fontSize: 11, color: ok ? '#1A6B3C' : '#c9c2b8', fontWeight: 600,
              transition: 'color .2s',
            }}>
              <CheckCircle size={9} color={ok ? '#1A6B3C' : '#e8e3db'} />{l}
            </span>
          ))}
        </div>
        {score > 0 && <span style={{ fontSize: 11, fontWeight: 700, color: col }}>{lbl}</span>}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════
   STEP INDICATOR
═══════════════════════════════════════════ */
const STEP_LABELS = ['Account', 'Personal', 'Location', 'Prefs']

function Steps({ step, total }: { step: number; total: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: 28 }}>
      {Array.from({ length: total }, (_, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, flex: 0 }}>
            <motion.div
              animate={{
                background: i < step ? '#0D0D0D' : i === step - 1 ? '#0D0D0D' : '#FEFDFB',
                borderColor: i <= step - 1 ? '#0D0D0D' : '#e8e3db',
              }}
              style={{
                width: 30, height: 30, borderRadius: '50%',
                border: '2px solid #e8e3db',
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}
            >
              {i < step - 1
                ? <CheckCircle size={14} color="white" strokeWidth={2.5} />
                : <span style={{ fontSize: 11, fontWeight: 800, color: i === step - 1 ? 'white' : '#c9c2b8' }}>{i + 1}</span>
              }
            </motion.div>
            <span style={{
              fontSize: 9.5, fontWeight: 700,
              color: i === step - 1 ? '#0D0D0D' : '#c9c2b8',
              transition: 'color .3s', whiteSpace: 'nowrap',
            }}>
              {STEP_LABELS[i]}
            </span>
          </div>
          {i < total - 1 && (
            <motion.div
              animate={{ background: i < step - 1 ? '#0D0D0D' : '#ede8e0' }}
              transition={{ duration: 0.4 }}
              style={{ flex: 1, height: 2, borderRadius: 1, marginBottom: 16, marginLeft: 3, marginRight: 3 }}
            />
          )}
        </div>
      ))}
    </div>
  )
}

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
const COUNTRIES = ['United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France', 'Netherlands', 'Morocco', 'Saudi Arabia', 'UAE', 'Egypt', 'South Africa', 'India', 'Japan', 'Brazil', 'Spain', 'Italy', 'Mexico', 'Argentina', 'Other']
const CATEGORIES = ['Food & Grocery', 'Beauty & Personal Care', 'Health & Medicine', 'Baby Products', 'Pet Supplies', 'Electronics', 'Cleaning Products', 'Sports & Nutrition']

const STEP_TITLES = ['', 'Create your\naccount.', 'Tell us about\nyourself.', 'Where are\nyou based?', 'Almost done.']
const STEP_SUBS = ['', 'Set up your secure credentials.', 'Personalise your experience.', 'We show you local product data.', 'Pick what matters most to you.']

/* ═══════════════════════════════════════════
   REGISTER PAGE
═══════════════════════════════════════════ */
export default function RegisterPage() {
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [dob, setDob] = useState('')
  const [gender, setGender] = useState('')
  const [country, setCountry] = useState('')
  const [city, setCity] = useState('')
  const [address, setAddress] = useState('')
  const [zip, setZip] = useState('')
  const [interests, setInterests] = useState<string[]>([])
  const [newsletter, setNewsletter] = useState(true)
  const [agreed, setAgreed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [dir, setDir] = useState(1)

  const toggle = (c: string) => setInterests(p => p.includes(c) ? p.filter(x => x !== c) : [...p, c])

  const next = () => {
    setError('')
    if (step === 1) { if (!email || !pw) { setError('Email and password required.'); return } if (pw.length < 8) { setError('Password must be at least 8 characters.'); return } }
    if (step === 2 && (!firstName || !lastName)) { setError('Name is required.'); return }
    if (step === 3 && !country) { setError('Please select your country.'); return }
    setDir(1); setStep(s => s + 1)
  }
  const back = () => { setDir(-1); setStep(s => s - 1); setError('') }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!agreed) { setError('Please agree to the terms.'); return }
    setLoading(true); setError('')
    try {
      const s = createClient()
      const country_code = COUNTRY_NAME_TO_CODE[country] || null
      const { error: err } = await s.auth.signUp({
        email, password: pw,
        options: {
          data: {
            first_name: firstName, last_name: lastName,
            phone, dob, gender, country, country_code,
            city, address, zip, interests, newsletter,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      })
      if (err) { setError(err.message); setLoading(false); return }
      setSuccess(true)
    } catch { setError('Something went wrong.'); setLoading(false) }
  }

  const sv = {
    enter: (d: number) => ({ opacity: 0, x: d > 0 ? 16 : -16 }),
    center: { opacity: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, x: d > 0 ? -16 : 16 }),
  }

  return (
    <AuthPanel mode="register">
      <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>

      {success ? (
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
          style={{ textAlign: 'center', paddingTop: 24 }}>
          <div style={{
            width: 72, height: 72, borderRadius: '50%',
            background: 'rgba(26,107,60,.06)', border: '2px solid rgba(26,107,60,.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 22px',
          }}>
            <CheckCircle size={32} color="#1A6B3C" />
          </div>
          <h2 style={{ fontSize: 28, fontWeight: 900, letterSpacing: '-1.5px', color: '#0D0D0D', marginBottom: 12 }}>
            You&apos;re all set!
          </h2>
          <p style={{ fontSize: 14.5, color: '#9a8f82', lineHeight: 1.6, marginBottom: 28 }}>
            Check <strong style={{ color: '#0D0D0D' }}>{email}</strong><br />for your confirmation link.
          </p>
          <Link href="/auth/login" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '14px 28px', borderRadius: 12, background: '#0D0D0D',
            color: 'white', fontWeight: 700, fontSize: 14, textDecoration: 'none',
          }}>
            Go to Sign In <ArrowRight size={14} />
          </Link>
        </motion.div>
      ) : (
        <>
          {/* Heading */}
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.44 }} style={{ marginBottom: 24 }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              padding: '4px 12px', borderRadius: 100,
              background: 'rgba(0,0,0,.04)', border: '1px solid rgba(0,0,0,.07)',
              fontSize: 10.5, fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase',
              color: '#9a8f82', marginBottom: 16,
            }}>
              <Sparkles size={10} /> Step {step} of 4
            </div>
            <h1 style={{
              fontSize: 'clamp(22px, 2.8vw, 32px)', fontWeight: 900,
              letterSpacing: '-1.8px', color: '#0D0D0D', lineHeight: 0.96, marginBottom: 7,
            }}>
              {STEP_TITLES[step].split('\n').map((l, i) => <span key={i}>{l}<br /></span>)}
            </h1>
            <p style={{ fontSize: 14, color: '#9a8f82', lineHeight: 1.55 }}>{STEP_SUBS[step]}</p>
          </motion.div>

          <Steps step={step} total={4} />

          <AnimatePresence mode="wait" custom={dir}>
            <motion.div key={step} custom={dir} variants={sv as any}
              initial="enter" animate="center" exit="exit"
              transition={{ duration: 0.24, ease: [.4, 0, .2, 1] }}>

              {/* STEP 1 — Credentials */}
              {step === 1 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <button onClick={async () => { const s = createClient(); await s.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/auth/callback` } }) }}
                    className="social-btn" style={{ width: '100%' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
                    Continue with Google
                  </button>
                  <div className="or-div"><span style={{ fontSize: 11, color: '#c9c2b8', fontWeight: 600, letterSpacing: '.04em', textTransform: 'uppercase' }}>or</span></div>
                  <div>
                    <label className="label">Email address</label>
                    <div style={{ position: 'relative' }}>
                      <div style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}><Mail size={15} color="#c9c2b8" /></div>
                      <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className="ai" autoComplete="email" />
                    </div>
                  </div>
                  <div>
                    <label className="label">Password</label>
                    <div style={{ position: 'relative' }}>
                      <div style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}><Lock size={15} color="#c9c2b8" /></div>
                      <input type={showPw ? 'text' : 'password'} value={pw} onChange={e => setPw(e.target.value)} placeholder="Minimum 8 characters" className="ai" style={{ paddingRight: 48 }} autoComplete="new-password" />
                      <button type="button" onClick={() => setShowPw(p => !p)} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#c9c2b8', display: 'flex', padding: 3 }}>
                        {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    <PwStrength pw={pw} />
                  </div>
                </div>
              )}

              {/* STEP 2 — Personal */}
              {step === 2 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div><label className="label">First name</label><div style={{ position: 'relative' }}><div style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}><User size={14} color="#c9c2b8" /></div><input type="text" value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="Sara" className="ai" autoComplete="given-name" /></div></div>
                    <div><label className="label">Last name</label><input type="text" value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Johnson" className="ai ni" autoComplete="family-name" /></div>
                  </div>
                  <div><label className="label">Phone <span style={{ color: '#c9c2b8', fontWeight: 500 }}>(optional)</span></label><div style={{ position: 'relative' }}><div style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}><Phone size={14} color="#c9c2b8" /></div><input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+1 555 000 0000" className="ai" autoComplete="tel" /></div></div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div><label className="label">Date of birth <span style={{ color: '#c9c2b8', fontWeight: 500 }}>(opt.)</span></label><input type="date" value={dob} onChange={e => setDob(e.target.value)} className="ai ni" /></div>
                    <div><label className="label">Gender <span style={{ color: '#c9c2b8', fontWeight: 500 }}>(opt.)</span></label><select value={gender} onChange={e => setGender(e.target.value)} className="ai-select" style={{ paddingLeft: 16 }}><option value="">Select…</option><option>Male</option><option>Female</option><option>Non-binary</option><option>Prefer not to say</option></select></div>
                  </div>
                </div>
              )}

              {/* STEP 3 — Location */}
              {step === 3 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div><label className="label">Country</label><div style={{ position: 'relative' }}><div style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', zIndex: 1 }}><Globe size={14} color="#c9c2b8" /></div><select value={country} onChange={e => setCountry(e.target.value)} className="ai-select" style={{ paddingLeft: 46 }}><option value="">Select your country…</option>{COUNTRIES.map(c => <option key={c}>{c}</option>)}</select></div></div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div><label className="label">City <span style={{ color: '#c9c2b8', fontWeight: 500 }}>(opt.)</span></label><div style={{ position: 'relative' }}><div style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}><Building2 size={14} color="#c9c2b8" /></div><input type="text" value={city} onChange={e => setCity(e.target.value)} placeholder="London" className="ai" autoComplete="address-level2" /></div></div>
                    <div><label className="label">ZIP <span style={{ color: '#c9c2b8', fontWeight: 500 }}>(opt.)</span></label><input type="text" value={zip} onChange={e => setZip(e.target.value)} placeholder="EC1A 1BB" className="ai ni" autoComplete="postal-code" /></div>
                  </div>
                  <div><label className="label">Street address <span style={{ color: '#c9c2b8', fontWeight: 500 }}>(optional)</span></label><div style={{ position: 'relative' }}><div style={{ position: 'absolute', left: 15, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}><MapPin size={14} color="#c9c2b8" /></div><input type="text" value={address} onChange={e => setAddress(e.target.value)} placeholder="123 Main Street" className="ai" autoComplete="street-address" /></div></div>
                </div>
              )}

              {/* STEP 4 — Preferences */}
              {step === 4 && (
                <form onSubmit={submit}>
                  <div style={{ marginBottom: 18 }}>
                    <label className="label" style={{ marginBottom: 12 }}>What do you scan most?</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {CATEGORIES.map(cat => {
                        const on = interests.includes(cat)
                        return (
                          <button type="button" key={cat} onClick={() => toggle(cat)}
                            style={{
                              padding: '7px 14px', borderRadius: 100, fontSize: 12, fontWeight: 600,
                              cursor: 'pointer', transition: 'all .2s', fontFamily: "'DM Sans', sans-serif",
                              background: on ? '#0D0D0D' : 'white',
                              color: on ? 'white' : '#6b6059',
                              border: `1.5px solid ${on ? '#0D0D0D' : '#e8e3db'}`,
                            }}>
                            {cat}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Newsletter */}
                  <label style={{
                    display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer',
                    marginBottom: 14, padding: '13px 15px', borderRadius: 14,
                    background: 'rgba(26,107,60,.04)', border: '1.5px solid rgba(26,107,60,.1)',
                  }}>
                    <div onClick={() => setNewsletter(p => !p)} style={{
                      width: 18, height: 18, borderRadius: 5, marginTop: 1, flexShrink: 0,
                      border: `1.5px solid ${newsletter ? '#1A6B3C' : '#e8e3db'}`,
                      background: newsletter ? '#1A6B3C' : 'white',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'all .2s', cursor: 'pointer',
                    }}>
                      {newsletter && <svg width="9" height="9" viewBox="0 0 12 12"><path d="M2 6l3 3 5-5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>}
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: '#0D0D0D', marginBottom: 2 }}>Product safety alerts</div>
                      <div style={{ fontSize: 12, color: '#9a8f82', lineHeight: 1.5 }}>Get notified when scanned products have safety updates.</div>
                    </div>
                  </label>

                  {/* Terms */}
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer', marginBottom: 20 }}>
                    <div onClick={() => setAgreed(p => !p)} style={{
                      width: 18, height: 18, borderRadius: 5, marginTop: 2, flexShrink: 0,
                      border: `1.5px solid ${agreed ? '#0D0D0D' : '#e8e3db'}`,
                      background: agreed ? '#0D0D0D' : 'white',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'all .2s', cursor: 'pointer',
                    }}>
                      {agreed && <svg width="9" height="9" viewBox="0 0 12 12"><path d="M2 6l3 3 5-5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>}
                    </div>
                    <p style={{ fontSize: 13, color: '#6b6059', lineHeight: 1.55 }}>
                      I agree to the <Link href="/terms" style={{ color: '#0D0D0D', fontWeight: 700, textDecoration: 'underline' }}>Terms</Link> and <Link href="/privacy" style={{ color: '#0D0D0D', fontWeight: 700, textDecoration: 'underline' }}>Privacy Policy</Link>.
                    </p>
                  </label>

                  {error && (
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 9, padding: '11px 14px',
                      background: 'rgba(196,59,59,.05)', border: '1px solid rgba(196,59,59,.12)',
                      borderRadius: 12, marginBottom: 16,
                    }}>
                      <AlertCircle size={14} color="#C43B3B" style={{ flexShrink: 0 }} />
                      <span style={{ fontSize: 13, color: '#C43B3B', fontWeight: 600 }}>{error}</span>
                    </div>
                  )}

                  <button type="submit" disabled={loading} className="submit-btn">
                    {loading
                      ? <><Loader2 size={16} style={{ animation: 'spin .9s linear infinite' }} /> Creating account…</>
                      : <>Create Free Account <ArrowRight size={15} /></>
                    }
                  </button>
                </form>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Error (steps 1-3) */}
          {error && step < 4 && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              style={{
                display: 'flex', alignItems: 'center', gap: 9, padding: '11px 14px',
                background: 'rgba(196,59,59,.05)', border: '1px solid rgba(196,59,59,.12)',
                borderRadius: 12, marginTop: 14,
              }}>
              <AlertCircle size={14} color="#C43B3B" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: '#C43B3B', fontWeight: 600 }}>{error}</span>
            </motion.div>
          )}

          {/* Navigation */}
          {step < 4 && (
            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              {step > 1 && <button type="button" onClick={back} className="btn-soft">← Back</button>}
              <button type="button" onClick={next} className="submit-btn" style={{ flex: step > 1 ? 2 : 1 }}>
                Continue <ArrowRight size={15} />
              </button>
            </div>
          )}

          <p style={{ marginTop: 22, textAlign: 'center', fontSize: 14, color: '#9a8f82' }}>
            Already have an account?{' '}
            <Link href="/auth/login" style={{ color: '#0D0D0D', fontWeight: 700, textDecoration: 'none' }}>Sign in →</Link>
          </p>
        </>
      )}
    </AuthPanel>
  )
}