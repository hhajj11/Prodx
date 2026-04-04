'use client'
// FILE: src/app/auth/login/page.tsx

import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Loader2, Eye, EyeOff, ArrowRight, AlertCircle, Shield } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import AuthPanel from '@/components/auth/AuthPanel'

const fu = (d = 0) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: .48, delay: d, ease: [.4, 0, .2, 1] as any }
})

function getSafeNext(nextParam: string | null) {
  if (!nextParam) return '/'
  if (!nextParam.startsWith('/')) return '/'
  if (nextParam.startsWith('//')) return '/'
  return nextParam
}

// ── Inner component — uses useSearchParams, must be inside Suspense ──────────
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

    if (!email || !pw) {
      setError('Please fill in all fields.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const s = createClient()
      const { error: err } = await s.auth.signInWithPassword({ email, password: pw })

      if (err) {
        setError(err.message)
        setLoading(false)
        return
      }

      router.push(next)
      router.refresh()
    } catch {
      setError('Something went wrong.')
      setLoading(false)
    }
  }

  const oAuth = async (p: 'google' | 'github') => {
    setError('')

    const s = createClient()
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`

    const { error: e } = await s.auth.signInWithOAuth({
      provider: p,
      options: { redirectTo },
    })

    if (e) setError(e.message)
  }

  return (
    <AuthPanel mode="login">
      <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>

      <motion.div {...fu(0)} style={{ marginBottom: 36 }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          padding: '4px 12px', borderRadius: 100,
          background: 'rgba(26,107,60,.07)', border: '1px solid rgba(26,107,60,.15)',
          fontSize: 11, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase',
          color: '#1A6B3C', marginBottom: 18
        }}>
          <Shield size={10} color="#1A6B3C" /> Secure Sign In
        </div>
        <h1 style={{
          fontSize: 'clamp(30px,3.5vw,44px)', fontWeight: 900,
          letterSpacing: '-2.5px', color: '#0D0D0D', lineHeight: .9, marginBottom: 14
        }}>
          Welcome<br />back.
        </h1>
        <p style={{ fontSize: 15, color: '#888', lineHeight: 1.65 }}>
          Sign in to continue to your product details and saved intelligence.
        </p>
      </motion.div>

      <motion.div {...fu(.08)} style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        <button onClick={() => oAuth('google')} className="social-btn" type="button">
          <svg width="17" height="17" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          Google
        </button>

        <button onClick={() => oAuth('github')} className="social-btn" type="button">
          <svg width="17" height="17" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58v-2.23c-3.34.73-4.03-1.42-4.03-1.42-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.49 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23A11.5 11.5 0 0 1 12 5.8c1.02 0 2.05.14 3.01.41 2.28-1.55 3.29-1.23 3.29-1.23.67 1.66.25 2.88.13 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.8 5.62-5.48 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.21.69.82.58C20.56 21.8 24 17.3 24 12c0-6.63-5.37-12-12-12z" />
          </svg>
          GitHub
        </button>
      </motion.div>

      {error && (
        <motion.div
          {...fu(.12)}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '12px 14px', borderRadius: 14,
            background: 'rgba(184,50,50,.07)', border: '1px solid rgba(184,50,50,.16)',
            color: '#B83232', fontSize: 13, fontWeight: 600, marginBottom: 18,
          }}
        >
          <AlertCircle size={14} />
          {error}
        </motion.div>
      )}

      <motion.form {...fu(.16)} onSubmit={login}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 16 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#666', marginBottom: 8 }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              style={{
                width: '100%', padding: '14px 16px', borderRadius: 14,
                border: '1.5px solid rgba(0,0,0,.1)', background: 'white',
                fontSize: 15, color: '#0D0D0D', outline: 'none',
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#666', marginBottom: 8 }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPw ? 'text' : 'password'}
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                style={{
                  width: '100%', padding: '14px 48px 14px 16px', borderRadius: 14,
                  border: '1.5px solid rgba(0,0,0,.1)', background: 'white',
                  fontSize: 15, color: '#0D0D0D', outline: 'none',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                style={{
                  position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                  width: 28, height: 28, border: 'none', background: 'transparent',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', color: '#888',
                }}
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        </div>

        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: 12, marginBottom: 20,
        }}>
          <label style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            fontSize: 13, color: '#666', cursor: 'pointer',
          }}>
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Remember me
          </label>

          <Link
            href="/auth/forgot-password"
            style={{ fontSize: 13, fontWeight: 700, color: '#0D0D0D', textDecoration: 'none' }}
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%', display: 'inline-flex', alignItems: 'center',
            justifyContent: 'center', gap: 8, padding: '14px 18px',
            borderRadius: 999, background: '#0D0D0D', color: 'white',
            border: 'none', fontSize: 14, fontWeight: 800,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? <Loader2 size={16} style={{ animation: 'spin .7s linear infinite' }} /> : 'Sign in'}
          {!loading && <ArrowRight size={14} />}
        </button>
      </motion.form>

      <motion.div {...fu(.22)} style={{ marginTop: 22, textAlign: 'center', fontSize: 14, color: '#777' }}>
        Don&apos;t have an account?{' '}
        <Link
          href={next && next !== '/' ? `/auth/signup?next=${encodeURIComponent(next)}` : '/auth/signup'}
          style={{ color: '#0D0D0D', fontWeight: 800, textDecoration: 'none' }}
        >
          Create one
        </Link>
      </motion.div>
    </AuthPanel>
  )
}

// ── Page export — wraps LoginForm in Suspense so Next.js can prerender ────────
export default function LoginPage() {
  return (
    <Suspense fallback={
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#F0EDE8', fontFamily: "'DM Sans', sans-serif",
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 36, height: 36, borderRadius: '50%',
            border: '3px solid rgba(0,0,0,.07)',
            borderTopColor: '#C17B2F',
            animation: 'spin .8s linear infinite',
          }} />
          <p style={{ fontSize: 13, color: '#bbb', fontWeight: 500 }}>Loading…</p>
        </div>
        <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
      </div>
    }>
      <LoginForm />
    </Suspense>
  )
}