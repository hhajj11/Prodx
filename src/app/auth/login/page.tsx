'use client'
// FILE: src/app/auth/login/page.tsx
// v2 — Fast, race-free login flow.
//
// FIXES:
//   • Single navigation: removed router.refresh() (it was causing middleware
//     to run twice, once before cookies were written and once after, which
//     occasionally redirected users back to login even after success).
//     Instead we use router.replace(next) which Next.js re-runs server
//     components with the NEW cookies already written by signInWithPassword().
//   • Removed duplicate onAuthStateChange — the provider handles state.
//   • Open redirect protection on the `next` param.
//   • Error codes from Supabase are mapped to readable messages.

import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Loader2, Eye, EyeOff, ArrowRight, AlertCircle, Shield } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import AuthPanel from '@/components/auth/AuthPanel'

const fu = (d = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, delay: d, ease: [.4, 0, .2, 1] as any },
})

function getSafeNext(nextParam: string | null) {
  if (!nextParam) return '/dashboard'
  // Must be a relative path, must not be protocol-relative
  if (!nextParam.startsWith('/')) return '/dashboard'
  if (nextParam.startsWith('//')) return '/dashboard'
  // Never send users back to auth pages
  if (nextParam.startsWith('/auth/')) return '/dashboard'
  return nextParam
}

// Human-readable error messages
function mapAuthError(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('invalid login') || m.includes('invalid credentials')) return 'Incorrect email or password.'
  if (m.includes('email not confirmed')) return 'Please confirm your email before signing in. Check your inbox.'
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many attempts. Please wait a moment and try again.'
  if (m.includes('network')) return 'Network error. Check your connection and try again.'
  return message
}

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = getSafeNext(searchParams.get('next'))

  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [remember, setRemember] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(
    searchParams.get('error') === 'auth_callback_failed'
      ? 'Authentication failed. Please try again.'
      : ''
  )

  const login = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loading) return
    if (!email || !pw) { setError('Please fill in all fields.'); return }

    setLoading(true)
    setError('')

    try {
      const supabase = createClient()
      const { error: err } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: pw,
      })

      if (err) {
        setError(mapAuthError(err.message))
        setLoading(false)
        return
      }

      // Success — navigate. We intentionally do NOT call router.refresh()
      // because router.replace() triggers a fresh server-side render with
      // the new session cookies already set by signInWithPassword().
      // Calling refresh() on top causes a double navigation that sometimes
      // races the cookie write in middleware → occasional false logouts.
      router.replace(next)
    } catch {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  const oAuth = async (p: 'google' | 'github') => {
    if (loading) return
    setError('')
    try {
      const supabase = createClient()
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`
      const { error: e } = await supabase.auth.signInWithOAuth({
        provider: p,
        options: { redirectTo },
      })
      if (e) setError(mapAuthError(e.message))
    } catch {
      setError('Could not connect to sign-in provider.')
    }
  }

  return (
    <AuthPanel mode="login">
      {/* Header */}
      <motion.div {...fu(0)} style={{ marginBottom: 32 }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          padding: '4px 12px', borderRadius: 100,
          background: 'rgba(26,107,60,.06)', border: '1px solid rgba(26,107,60,.12)',
          fontSize: 10.5, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase',
          color: '#1A6B3C', marginBottom: 18,
        }}>
          <Shield size={10} /> Secure Sign In
        </div>
        <h1 style={{
          fontSize: 'clamp(28px, 3.2vw, 40px)', fontWeight: 900,
          letterSpacing: '-2px', color: '#0D0D0D', lineHeight: 0.92, marginBottom: 12,
        }}>
          Welcome<br />back.
        </h1>
        <p style={{ fontSize: 14.5, color: '#9a8f82', lineHeight: 1.6 }}>
          Sign in to access your saved products and personalised intelligence.
        </p>
      </motion.div>

      {/* OAuth buttons */}
      <motion.div {...fu(0.06)} style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        <button onClick={() => oAuth('google')} className="social-btn" type="button" disabled={loading}>
          <svg width="16" height="16" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          Google
        </button>
        <button onClick={() => oAuth('github')} className="social-btn" type="button" disabled={loading}>
          <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58v-2.23c-3.34.73-4.03-1.42-4.03-1.42-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.49 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23A11.5 11.5 0 0 1 12 5.8c1.02 0 2.05.14 3.01.41 2.28-1.55 3.29-1.23 3.29-1.23.67 1.66.25 2.88.13 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.8 5.62-5.48 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.21.69.82.58C20.56 21.8 24 17.3 24 12c0-6.63-5.37-12-12-12z" />
          </svg>
          GitHub
        </button>
      </motion.div>

      {/* Divider */}
      <motion.div {...fu(0.08)} className="or-div" style={{ marginBottom: 20 }}>
        <span style={{ fontSize: 11, color: '#c9c2b8', fontWeight: 600, letterSpacing: '.04em', textTransform: 'uppercase' }}>or</span>
      </motion.div>

      {/* Error */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '11px 14px', borderRadius: 12,
            background: 'rgba(196,59,59,.06)', border: '1px solid rgba(196,59,59,.14)',
            color: '#C43B3B', fontSize: 13, fontWeight: 600, marginBottom: 16,
          }}
        >
          <AlertCircle size={14} style={{ flexShrink: 0 }} />
          {error}
        </motion.div>
      )}

      {/* Form */}
      <motion.form {...fu(0.12)} onSubmit={login}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 16 }}>
          <div>
            <label className="label">Email address</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
              disabled={loading}
              style={{
                width: '100%', padding: '13px 16px', borderRadius: 12,
                border: '1.5px solid #e8e3db', background: 'white',
                fontSize: 14, color: '#0D0D0D', outline: 'none',
                fontFamily: "'DM Sans', sans-serif",
                transition: 'all .2s',
              }}
              onFocus={e => { e.target.style.borderColor = '#0D0D0D'; e.target.style.boxShadow = '0 0 0 3px rgba(13,13,13,.04)' }}
              onBlur={e => { e.target.style.borderColor = '#e8e3db'; e.target.style.boxShadow = 'none' }}
            />
          </div>

          <div>
            <label className="label">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPw ? 'text' : 'password'}
                value={pw}
                onChange={e => setPw(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                disabled={loading}
                style={{
                  width: '100%', padding: '13px 48px 13px 16px', borderRadius: 12,
                  border: '1.5px solid #e8e3db', background: 'white',
                  fontSize: 14, color: '#0D0D0D', outline: 'none',
                  fontFamily: "'DM Sans', sans-serif",
                  transition: 'all .2s',
                }}
                onFocus={e => { e.target.style.borderColor = '#0D0D0D'; e.target.style.boxShadow = '0 0 0 3px rgba(13,13,13,.04)' }}
                onBlur={e => { e.target.style.borderColor = '#e8e3db'; e.target.style.boxShadow = 'none' }}
              />
              <button
                type="button"
                onClick={() => setShowPw(v => !v)}
                tabIndex={-1}
                style={{
                  position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                  width: 28, height: 28, border: 'none', background: 'transparent',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', color: '#c9c2b8',
                }}
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        </div>

        {/* Remember + Forgot */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: 12, marginBottom: 22,
        }}>
          <label style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            fontSize: 13, color: '#6b6059', cursor: 'pointer',
          }}>
            <div
              onClick={() => setRemember(r => !r)}
              style={{
                width: 18, height: 18, borderRadius: 5, flexShrink: 0,
                border: `1.5px solid ${remember ? '#0D0D0D' : '#e8e3db'}`,
                background: remember ? '#0D0D0D' : 'white',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all .2s', cursor: 'pointer',
              }}
            >
              {remember && (
                <svg width="9" height="9" viewBox="0 0 12 12">
                  <path d="M2 6l3 3 5-5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </svg>
              )}
            </div>
            Remember me
          </label>

          <Link
            href="/auth/forgot-password"
            style={{ fontSize: 13, fontWeight: 700, color: '#92400e', textDecoration: 'none' }}
          >
            Forgot password?
          </Link>
        </div>

        {/* Submit */}
        <button type="submit" disabled={loading} className="submit-btn">
          {loading
            ? <Loader2 size={16} style={{ animation: 'spin .7s linear infinite' }} />
            : <>Sign in <ArrowRight size={14} /></>
          }
        </button>
      </motion.form>

      {/* Footer */}
      <motion.div {...fu(0.18)} style={{ marginTop: 22, textAlign: 'center', fontSize: 14, color: '#9a8f82' }}>
        Don&apos;t have an account?{' '}
        <Link
          href={next && next !== '/dashboard' ? `/auth/register?next=${encodeURIComponent(next)}` : '/auth/register'}
          style={{ color: '#0D0D0D', fontWeight: 700, textDecoration: 'none' }}
        >
          Create one →
        </Link>
      </motion.div>
    </AuthPanel>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#F7F4EF', fontFamily: "'DM Sans', sans-serif",
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            border: '3px solid #ede8e0', borderTopColor: '#C17B2F',
            animation: 'spin .8s linear infinite',
          }} />
          <p style={{ fontSize: 13, color: '#c9c2b8', fontWeight: 500 }}>Loading…</p>
        </div>
        <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
      </div>
    }>
      <LoginForm />
    </Suspense>
  )
}