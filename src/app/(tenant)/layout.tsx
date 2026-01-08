import { redirect, notFound } from 'next/navigation';
import { TenantProvider } from '@/lib/tenant/context';
import { getCurrentTenant, getCurrentMembership } from '@/lib/tenant/get-tenant';
import { auth } from '@/lib/auth';
import { TenantHeader } from '@/components/tenant/header';

interface TenantLayoutProps {
  children: React.ReactNode;
}

/**
 * Tenant Layout - Wraps all tenant-scoped pages with:
 * 1. Tenant validation (from subdomain)
 * 2. Authentication check
 * 3. Membership verification
 * 4. Tenant context provider
 */
export default async function TenantLayout({ children }: TenantLayoutProps) {
  // Get tenant from subdomain (set by middleware)
  const tenant = await getCurrentTenant();

  // If no tenant found, show 404
  if (!tenant) {
    notFound();
  }

  // Check if user is authenticated
  const session = await auth();
  
  if (!session?.user?.id) {
    // Redirect to login, preserving the intended destination
    redirect('/login');
  }

  // Verify user has access to this tenant
  const membership = await getCurrentMembership(session.user.id);

  if (!membership) {
    // User is logged in but not a member of this tenant
    redirect('/no-access');
  }

  return (
    <TenantProvider tenant={tenant} membership={membership}>
      <div className="min-h-screen bg-gray-50">
        <TenantHeader />
        <main className="container mx-auto px-4 py-8">
          {children}
        </main>
      </div>
    </TenantProvider>
  );
}
