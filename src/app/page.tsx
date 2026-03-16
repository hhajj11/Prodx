// FILE: src/app/page.tsx
import Link from 'next/link'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { 
  Search, Scan, Shield, TrendingUp, Sparkles, Zap, Eye, Award, 
  ArrowRight, Globe, CheckCircle, Star, Users, BarChart3, Lock,
  MapPin, Package, AlertTriangle
} from 'lucide-react'

export default async function HomePage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  // Check if user is admin
  let isAdmin = false
  if (user) {
    const { data: adminRole } = await supabase
      .from('admin_roles')
      .select('role')
      .eq('user_id', user.id)
      .single()
    isAdmin = !!adminRole
  }

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-black/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center transition-transform group-hover:scale-105">
                <span className="text-white font-bold text-lg">PX</span>
              </div>
              <div>
                <div className="font-bold text-lg text-black">ProdX</div>
                <div className="text-xs text-gray-500">Product Intelligence</div>
              </div>
            </Link>
            
            {/* Navigation */}
            <nav className="hidden md:flex items-center gap-8">
              <Link href="/scan" className="nav-link">Scan</Link>
              <Link href="/search" className="nav-link">Search</Link>
              <Link href="/dashboard" className="nav-link">Dashboard</Link>
              {isAdmin && (
                <Link href="/admin" className="nav-link">Admin</Link>
              )}
            </nav>
            
            {/* Actions */}
            <div className="flex items-center gap-3">
              {user ? (
                <>
                  <Link 
                    href="/dashboard" 
                    className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-black transition-colors"
                  >
                    My Dashboard
                  </Link>
                  <Link 
                    href="/auth/signout"
                    className="clear-btn clear-btn-primary text-sm !py-2 !px-4"
                  >
                    Sign Out
                  </Link>
                </>
              ) : (
                <>
                  <Link 
                    href="/auth/login" 
                    className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-black transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link 
                    href="/auth/register"
                    className="clear-btn clear-btn-primary text-sm !py-2 !px-4"
                  >
                    Start Free
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-5xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-black/5 rounded-full text-sm font-medium text-gray-700 mb-8 fade-in">
            <Globe className="w-4 h-4" />
            Trusted by consumers in 50+ countries
          </div>
          
          {/* Main Heading */}
          <h1 className="text-5xl md:text-7xl font-black mb-6 tracking-tight fade-in-up">
            <span className="text-black">Know what you're</span>
            <br />
            <span className="text-black">really buying</span>
          </h1>
          
          {/* Subheading */}
          <p className="text-xl md:text-2xl text-gray-600 mb-12 max-w-2xl mx-auto leading-relaxed fade-in-up delay-100">
            Scan any product barcode. Get clear safety ratings, ingredient analysis, and better alternatives in seconds.
          </p>
          
          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center fade-in-up delay-200">
            <Link 
              href="/scan"
              className="clear-btn clear-btn-primary group"
            >
              <Scan className="w-5 h-5" />
              Scan Product Now
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link 
              href="/search"
              className="clear-btn clear-btn-secondary"
            >
              <Search className="w-5 h-5" />
              Search Products
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <StatCard number="10K+" label="Products Analyzed" />
            <StatCard number="92%" label="Accuracy Rate" highlight />
            <StatCard number="1.2K" label="Brands Covered" />
            <StatCard number="4.8" label="User Rating" icon={<Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />} />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block px-3 py-1 bg-black/5 rounded-full text-sm font-medium text-gray-600 mb-4">
              Features
            </span>
            <h2 className="text-4xl md:text-5xl font-bold text-black mb-4">
              Everything you need to shop smart
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Powerful tools to help you make informed purchasing decisions
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard
              icon={<Scan className="w-7 h-7" />}
              title="Instant Barcode Scanning"
              description="Point your camera at any barcode for immediate product intelligence and safety scores."
              link="/scan"
            />
            <FeatureCard
              icon={<Shield className="w-7 h-7" />}
              title="Counterfeit Detection"
              description="AI-powered analysis identifies potential fake products with confidence scoring."
              link="/search"
            />
            <FeatureCard
              icon={<TrendingUp className="w-7 h-7" />}
              title="Trust Score Analysis"
              description="Comprehensive ratings based on origin, safety standards, and ethical practices."
              link="/search"
            />
            <FeatureCard
              icon={<Eye className="w-7 h-7" />}
              title="Safety Insights"
              description="Know allergen warnings, age restrictions, and who the product is suitable for."
              link="/search"
            />
            <FeatureCard
              icon={<MapPin className="w-7 h-7" />}
              title="Origin Tracking"
              description="See exactly where products come from and their manufacturing locations."
              link="/search"
            />
            <FeatureCard
              icon={<Package className="w-7 h-7" />}
              title="Better Alternatives"
              description="Discover safer, more ethical alternatives to products you scan."
              link="/search"
            />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-4 bg-black/[0.02]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-block px-3 py-1 bg-black/5 rounded-full text-sm font-medium text-gray-600 mb-4">
              How It Works
            </span>
            <h2 className="text-4xl md:text-5xl font-bold text-black mb-4">
              Three simple steps
            </h2>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <StepCard
              number="01"
              title="Scan or Search"
              description="Use your camera to scan a barcode or search by product name"
            />
            <StepCard
              number="02"
              title="Get Intelligence"
              description="Receive instant trust scores, safety data, and origin information"
            />
            <StepCard
              number="03"
              title="Make Better Choices"
              description="Use insights to choose safer, more ethical products"
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-black rounded-3xl p-12 text-center">
            <Award className="w-16 h-16 text-white mx-auto mb-6" />
            <h2 className="text-4xl font-bold text-white mb-4">
              Ready to shop smarter?
            </h2>
            <p className="text-xl text-white/80 mb-8 max-w-xl mx-auto">
              Join thousands of consumers making informed purchasing decisions every day.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link 
                href="/auth/register"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-white text-black rounded-xl font-semibold hover:opacity-90 transition-opacity"
              >
                Create Free Account
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link 
                href="/scan"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 border-2 border-white/30 text-white rounded-xl font-semibold hover:bg-white/10 transition-colors"
              >
                Try Without Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Badges */}
      <section className="py-12 px-4 border-t border-black/5">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-wrap items-center justify-center gap-8 text-gray-500">
            <div className="flex items-center gap-2">
              <Lock className="w-5 h-5" />
              <span className="text-sm font-medium">Secure & Private</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              <span className="text-sm font-medium">Verified Data</span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              <span className="text-sm font-medium">10K+ Users</span>
            </div>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              <span className="text-sm font-medium">Real-time Updates</span>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-black/5">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-12">
            {/* Company */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">PX</span>
                </div>
                <span className="font-bold text-black">ProdX</span>
              </div>
              <p className="text-sm text-gray-600">
                Clear product intelligence for everyone. Know what you're buying.
              </p>
            </div>
            
            {/* Product Links */}
            <div>
              <h4 className="font-semibold text-black mb-4">Product</h4>
              <div className="space-y-2">
                <Link href="/scan" className="block text-sm text-gray-600 hover:text-black">Barcode Scanner</Link>
                <Link href="/search" className="block text-sm text-gray-600 hover:text-black">Product Search</Link>
                <Link href="/dashboard" className="block text-sm text-gray-600 hover:text-black">My Dashboard</Link>
              </div>
            </div>
            
            {/* Resources */}
            <div>
              <h4 className="font-semibold text-black mb-4">Resources</h4>
              <div className="space-y-2">
                <Link href="/search" className="block text-sm text-gray-600 hover:text-black">Product Database</Link>
                <Link href="/dashboard" className="block text-sm text-gray-600 hover:text-black">Scan History</Link>
                <Link href="/dashboard" className="block text-sm text-gray-600 hover:text-black">Favourites</Link>
              </div>
            </div>
            
            {/* Account */}
            <div>
              <h4 className="font-semibold text-black mb-4">Account</h4>
              <div className="space-y-2">
                <Link href="/auth/login" className="block text-sm text-gray-600 hover:text-black">Sign In</Link>
                <Link href="/auth/register" className="block text-sm text-gray-600 hover:text-black">Create Account</Link>
                {isAdmin && (
                  <Link href="/admin" className="block text-sm text-gray-600 hover:text-black">Admin Panel</Link>
                )}
              </div>
            </div>
          </div>
          
          {/* Bottom */}
          <div className="pt-8 border-t border-black/5 text-center">
            <p className="text-sm text-gray-500">
              © {new Date().getFullYear()} ProdX. All rights reserved.
            </p>
            <p className="text-xs text-gray-400 mt-2">
              Made with clarity for informed consumers
            </p>
          </div>
        </div>
      </footer>

      {/* Disclaimer */}
      <div className="px-4 pb-8">
        <div className="max-w-4xl mx-auto p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
          <p className="text-xs text-yellow-800 text-center flex items-center justify-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span><strong>Disclaimer:</strong> ProdX provides informational intelligence only. Results are not legal or medical advice. Always verify with official sources.</span>
          </p>
        </div>
      </div>
    </div>
  )
}

function StatCard({ number, label, highlight = false, icon }: { 
  number: string
  label: string
  highlight?: boolean
  icon?: React.ReactNode 
}) {
  return (
    <div className={`stat-card p-6 rounded-2xl border ${highlight ? 'bg-black border-black' : 'bg-white border-black/5'}`}>
      <div className={`text-4xl font-black mb-1 flex items-center gap-2 ${highlight ? 'text-white' : 'text-black'}`}>
        {number}
        {icon}
      </div>
      <div className={`text-sm font-medium ${highlight ? 'text-white/70' : 'text-gray-500'}`}>
        {label}
      </div>
    </div>
  )
}

function FeatureCard({ icon, title, description, link }: {
  icon: React.ReactNode
  title: string
  description: string
  link: string
}) {
  return (
    <Link href={link} className="feature-card block p-6 bg-white rounded-2xl border border-black/5 hover:border-black/20">
      <div className="feature-icon w-14 h-14 bg-black/5 rounded-xl flex items-center justify-center mb-4 text-black">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-black mb-2">{title}</h3>
      <p className="text-gray-600 text-sm leading-relaxed">{description}</p>
    </Link>
  )
}

function StepCard({ number, title, description }: {
  number: string
  title: string
  description: string
}) {
  return (
    <div className="text-center">
      <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center mx-auto mb-6">
        <span className="text-2xl font-black text-white">{number}</span>
      </div>
      <h3 className="text-xl font-bold text-black mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  )
}