// FILE: src/app/terms/page.tsx
// Terms of Use — clean, readable, matched to ProdX warm cream theme.

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export const metadata = {
  title: 'Terms of Use — ProdX',
  description: 'The rules and guidelines for using ProdX.',
}

const LAST_UPDATED = 'November 2025'

export default function TermsPage() {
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
            Terms of Use.
          </h1>
          <p style={{ fontSize: 16, color: '#6b6059', lineHeight: 1.6 }}>
            Welcome to ProdX. By accessing or using our platform, you agree to the following
            Terms of Use. Please read them carefully.
          </p>
        </header>

        <Section n={1} title="Overview">
          <P>ProdX is a product intelligence platform that allows users to:</P>
          <Ul>
            <li>Scan and search products</li>
            <li>Analyze ingredients, safety, and nutritional information</li>
            <li>Receive personalized recommendations based on their profile</li>
          </Ul>
          <P>Our goal is to help users make more informed purchasing decisions.</P>
        </Section>

        <Section n={2} title="Use of the service">
          <P>You agree to use ProdX only for lawful purposes and in accordance with these Terms. You must not:</P>
          <Ul>
            <li>Use the platform for illegal or harmful activities</li>
            <li>Attempt to interfere with the system or security</li>
            <li>Misuse data or attempt unauthorized access</li>
          </Ul>
          <P>We reserve the right to suspend or terminate accounts that violate these rules.</P>
        </Section>

        <Section n={3} title="Data & accuracy disclaimer">
          <P>ProdX provides insights based on:</P>
          <Ul>
            <li>Public data sources (such as product databases)</li>
            <li>User-provided information</li>
            <li>Algorithmic and AI-based analysis</li>
          </Ul>
          <P>While we strive for accuracy:</P>
          <Ul>
            <li>Information may be incomplete or outdated</li>
            <li>Results are informational only</li>
            <li>We do not guarantee 100% accuracy</li>
          </Ul>
          <P>You should always verify critical information (e.g. allergies, medical concerns) with official sources.</P>
        </Section>

        <Section n={4} title="Personalization & user data">
          <P>ProdX may use your profile data (such as preferences, allergies, and inputs) to:</P>
          <Ul>
            <li>Personalize product analysis</li>
            <li>Improve recommendations</li>
            <li>Enhance your experience</li>
          </Ul>
          <P>You are responsible for ensuring the accuracy of the information you provide.</P>
        </Section>

        <Section n={5} title="Health & safety disclaimer">
          <P><strong>ProdX is not a medical service.</strong></P>
          <Ul>
            <li>We do not provide medical advice</li>
            <li>Our recommendations should not replace professional consultation</li>
            <li>Always consult a qualified professional for health-related decisions</li>
          </Ul>
        </Section>

        <Section n={6} title="External data sources">
          <P>Some product information is sourced from third-party providers.</P>
          <Ul>
            <li>We do not control these sources</li>
            <li>We are not responsible for inaccuracies in third-party data</li>
            <li>External data may change without notice</li>
          </Ul>
        </Section>

        <Section n={7} title="User responsibilities">
          <P>By using ProdX, you agree to:</P>
          <Ul>
            <li>Use the platform responsibly</li>
            <li>Not rely solely on automated recommendations</li>
            <li>Review product details before making decisions</li>
          </Ul>
        </Section>

        <Section n={8} title="Account & security">
          <P>You are responsible for:</P>
          <Ul>
            <li>Keeping your account credentials secure</li>
            <li>All activity under your account</li>
          </Ul>
          <P>If you suspect unauthorized use, you must notify us immediately.</P>
        </Section>

        <Section n={9} title="Limitation of liability">
          <P>To the maximum extent permitted by law, ProdX is not liable for:</P>
          <Ul>
            <li>Decisions made based on platform information</li>
            <li>Errors or omissions in product data</li>
            <li>Any indirect or consequential damages</li>
          </Ul>
        </Section>

        <Section n={10} title="Modifications">
          <P>We may update these Terms at any time.</P>
          <Ul>
            <li>Changes will be posted on this page</li>
            <li>Continued use means you accept the updated Terms</li>
          </Ul>
        </Section>

        <Section n={11} title="Contact">
          <P>
            If you have questions about these Terms, contact us at{' '}
            <a href="mailto:support@prodx.app" style={{ color: '#0D0D0D', fontWeight: 700 }}>
              support@prodx.app
            </a>.
          </P>
        </Section>

        <Section n={12} title="Acceptance">
          <P>By creating an account or using ProdX, you confirm that:</P>
          <Ul>
            <li>You have read these Terms</li>
            <li>You understand them</li>
            <li>You agree to be bound by them</li>
          </Ul>
        </Section>

        <div style={{
          marginTop: 64, padding: '24px 28px',
          background: 'rgba(0,0,0,.02)', border: '1px solid rgba(0,0,0,.05)',
          borderRadius: 16, textAlign: 'center',
        }}>
          <p style={{ fontSize: 14, color: '#6b6059', lineHeight: 1.6, margin: 0 }}>
            <strong style={{ color: '#0D0D0D' }}>ProdX</strong> — helping you make smarter product decisions.
          </p>
        </div>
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