import Link from 'next/link';

export default function MarketingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Navigation */}
      <nav className="container mx-auto px-6 py-6">
        <div className="flex items-center justify-between">
          <div className="text-2xl font-bold text-white">
            Multi<span className="text-purple-400">Tenant</span>
          </div>
          <div className="flex items-center gap-6">
            <Link 
              href="/login" 
              className="text-gray-300 hover:text-white transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="container mx-auto px-6 pt-20 pb-32">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl md:text-7xl font-bold text-white leading-tight">
            Your own{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
              subdomain
            </span>
            <br />
            for your clinic
          </h1>
          
          <p className="mt-8 text-xl text-gray-300 max-w-2xl mx-auto">
            Launch your clinic management platform in minutes. 
            Get a dedicated subdomain like{' '}
            <code className="px-2 py-1 bg-white/10 rounded text-purple-300">
              your-clinic.ourapp.com
            </code>
          </p>

          <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/signup"
              className="w-full sm:w-auto px-8 py-4 bg-white text-purple-900 rounded-lg font-semibold text-lg hover:bg-gray-100 transition-colors"
            >
              Start Free Trial
            </Link>
            <Link
              href="#features"
              className="w-full sm:w-auto px-8 py-4 border border-white/30 text-white rounded-lg font-semibold text-lg hover:bg-white/10 transition-colors"
            >
              Learn More
            </Link>
          </div>
        </div>

        {/* Features Preview */}
        <div id="features" className="mt-32 grid md:grid-cols-3 gap-8">
          <FeatureCard
            title="Subdomain Isolation"
            description="Each clinic gets their own subdomain with complete data isolation and custom branding."
            icon="🏥"
          />
          <FeatureCard
            title="Multi-Workspace Access"
            description="Team members can access multiple clinics with a single account, just like Slack."
            icon="👥"
          />
          <FeatureCard
            title="Role-Based Access"
            description="Fine-grained permissions with owner, admin, and member roles per clinic."
            icon="🔐"
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="container mx-auto px-6 py-8 border-t border-white/10">
        <p className="text-center text-gray-400 text-sm">
          © 2026 MultiTenant. Built with Next.js and ❤️
        </p>
      </footer>
    </div>
  );
}

function FeatureCard({
  title,
  description,
  icon,
}: {
  title: string;
  description: string;
  icon: string;
}) {
  return (
    <div className="p-6 bg-white/5 backdrop-blur border border-white/10 rounded-xl">
      <div className="text-4xl mb-4">{icon}</div>
      <h3 className="text-xl font-semibold text-white mb-2">{title}</h3>
      <p className="text-gray-400">{description}</p>
    </div>
  );
}
