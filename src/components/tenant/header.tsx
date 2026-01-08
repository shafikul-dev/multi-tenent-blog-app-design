'use client';

import Link from 'next/link';
import { useTenant } from '@/lib/tenant';

export function TenantHeader() {
  const { tenant, membership } = useTenant();
  
  // Get current hostname for display
  const hostname = typeof window !== 'undefined' 
    ? window.location.host 
    : `${tenant.slug}.lvh.me:3000`;

  return (
    <header className="bg-white border-b border-gray-200 shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Enhanced Tenant Branding */}
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="flex items-center gap-3 group">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center shadow-md group-hover:shadow-lg transition-shadow">
                <span className="text-white font-bold text-lg">
                  {tenant.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-gray-900 leading-tight">
                  {tenant.name}
                </span>
                <span className="text-xs text-gray-500 font-mono flex items-center gap-1">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                  </svg>
                  {hostname}
                </span>
              </div>
            </Link>
            
            {/* Subdomain Badge */}
            <span className="hidden md:inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
              <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2 animate-pulse"></span>
              {tenant.slug}
            </span>
          </div>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            <NavLink href="/dashboard">Dashboard</NavLink>
            <NavLink href="/patients">Patients</NavLink>
            <NavLink href="/appointments">Appointments</NavLink>
            <NavLink href="/settings">Settings</NavLink>
          </nav>

          {/* User Menu */}
          <div className="flex items-center gap-4">
            <TenantSwitcher />
            <UserMenu role={membership?.role} />
          </div>
        </div>
      </div>
    </header>
  );
}

function NavLink({ 
  href, 
  children 
}: { 
  href: string; 
  children: React.ReactNode 
}) {
  return (
    <Link
      href={href}
      className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
    >
      {children}
    </Link>
  );
}

function TenantSwitcher() {
  // In a real implementation, this would fetch all tenants the user has access to
  // and allow switching between them
  return (
    <button
      className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
      title="Switch workspace"
    >
      <svg 
        className="w-4 h-4" 
        fill="none" 
        stroke="currentColor" 
        viewBox="0 0 24 24"
      >
        <path 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          strokeWidth={2} 
          d="M8 9l4-4 4 4m0 6l-4 4-4-4" 
        />
      </svg>
      <span>Switch</span>
    </button>
  );
}

function UserMenu({ role }: { role?: string }) {
  return (
    <div className="flex items-center gap-3">
      {role && (
        <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-100 text-indigo-700 capitalize">
          {role}
        </span>
      )}
      <button className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center hover:bg-gray-300 transition-colors">
        <svg 
          className="w-5 h-5 text-gray-600" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth={2} 
            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" 
          />
        </svg>
      </button>
    </div>
  );
}
