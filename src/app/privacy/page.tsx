// FILE: src/app/privacy/page.tsx
// Privacy Policy — companion to Terms, matched style.

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export const metadata = {
  title: 'Privacy Policy — ProdX',
  description: 'How ProdX collects, uses, and protects your data.',
}

const LAST_UPDATED = 'November 2025'

export default function PrivacyPage() {
  return (
    <main style={{
      minHeight: '100vh',
      background: '#FEFDFB',
      fontFamily: "'DM Sans', sans-serif",
      color: '#0D0D0D',
    }}>
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '56px 24px 96px' }}>
        <Link
          href="/auth/register"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            fontSize: 13, fontWeight: 600, color: '#6b6059',
            textDecoration: 'none', marginBottom: 32,
          }}
        >
          <ArrowLeft size={14} /> Back
        </Link>

        <header style={{ marginBottom: 40 }}>
          <p style={{
            fontSize: 11, fontWeight: 700, color: '#9a8f82',
            letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: 10,
          }}>
            Last updated: {LAST_UPDATED}
          </p>
          <h1 style={{
            fontSize: 'clamp(32px, 5vw, 48px)',
            fontWeight: 900, letterSpacing: '-2px',
            lineHeight: 1, marginBottom: 16,
          }}>
            Privacy Policy.
          </h1>
          <p style={{ fontSize: 16, color: '#6b6059', lineHeight: 1.6 }}>
            This policy explains what data we collect, why we collect it, and how we protect it.
          </p>
        </header>

        <Section n={1} title="What we collect">
          <P>When you use ProdX, we collect:</P>
          <Ul>
            <li>Account information — name, email, country, language</li>
            <li>Preferences — categories you scan, optional dietary/health profile</li>
            <li>Usage data — products scanned, searches, device and browser info</li>
          </Ul>
        </Section>

        <Section n={2} title="How we use your data">
          <P>We use your data to:</P>
          <Ul>
            <li>Provide personalized product analysis and recommendations</li>
            <li>Improve accuracy of our product database</li>
            <li>Secure your account and prevent abuse</li>
            <li>Send product safety alerts (if enabled)</li>
          </Ul>
        </Section>

        <Section n={3} title="Data sharing">
          <P>We do not sell your personal data. We share data only with:</P>
          <Ul>
            <li>Service providers needed to operate ProdX (hosting, authentication)</li>
            <li>Authorities when required by law</li>
          </Ul>
        </Section>

        <Section n={4} title="Your rights">
          <P>You can:</P>
          <Ul>
            <li>Access, edit, or export your data from your account settings</li>
            <li>Delete your account at any time</li>
            <li>Opt out of non-essential emails</li>
          </Ul>
        </Section>

        <Section n={5} title="Security">
          <P>
            We use industry-standard security practices including encrypted connections
            and hashed credentials. No system is perfectly secure, so please use a strong,
            unique password.
          </P>
        </Section>

        <Section n={6} title="Contact">
          <P>
            Privacy questions? Email{' '}
            <a href="mailto:privacy@prodx.app" style={{ color: '#0D0D0D', fontWeight: 700 }}>
              privacy@prodx.app
            </a>.
          </P>
        </Section>
      </div>
    </main>
  )
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section style={{ marginBottom: 36 }}>
      <h2 style={{
        fontSize: 20, fontWeight: 800,
        letterSpacing: '-.5px', marginBottom: 14,
        display: 'flex', alignItems: 'baseline', gap: 12,
      }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#c9c2b8' }}>{String(n).padStart(2, '0')}</span>
        {title}
      </h2>
      <div style={{ color: '#3a3530' }}>{children}</div>
    </section>
  )
}

function P({ children }: { children: React.ReactNode }) {
  return <p style={{ fontSize: 15, lineHeight: 1.7, marginBottom: 12, color: '#3a3530' }}>{children}</p>
}

function Ul({ children }: { children: React.ReactNode }) {
  return (
    <ul style={{
      fontSize: 15, lineHeight: 1.7, marginBottom: 14, color: '#3a3530',
      paddingLeft: 22,
    }}>
      {children}
    </ul>
  )
}