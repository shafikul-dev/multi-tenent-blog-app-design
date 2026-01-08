import { requireTenant } from '@/lib/tenant/get-tenant';
import { prisma } from '@/lib/db/client';
import { headers } from 'next/headers';

export default async function DashboardPage() {
  const tenant = await requireTenant();

  // Example: Fetch tenant-scoped data
  const patientCount = await prisma.patient.count({
    where: { tenantId: tenant.id },
  });

  // Get the current hostname for display
  const headersList = await headers();
  const hostname = headersList.get('host') || `${tenant.slug}.lvh.me:3000`;

  return (
    <div className="space-y-8">
      {/* Enhanced Welcome Section with Tenant Branding */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl shadow-lg p-8 text-white">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur">
                <span className="text-2xl font-bold">
                  {tenant.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <h1 className="text-4xl font-bold mb-2">
                  Welcome to {tenant.name}
                </h1>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-white/20 backdrop-blur">
                    <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                    </svg>
                    {hostname}
                  </span>
                  <span className="text-sm text-white/80">
                    You're viewing the dashboard for this clinic
                  </span>
                </div>
              </div>
            </div>
            <p className="mt-4 text-lg text-white/90">
              Manage your clinic operations, patients, and appointments from this centralized dashboard.
            </p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Patients"
          value={patientCount}
          description="Total registered patients"
        />
        <StatCard
          title="Appointments"
          value={0}
          description="Scheduled for today"
        />
        <StatCard
          title="Staff"
          value={0}
          description="Active team members"
        />
        <StatCard
          title="Revenue"
          value="$0"
          description="This month"
        />
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Quick Actions
        </h2>
        <div className="flex flex-wrap gap-4">
          <ActionButton href="/patients/new">Add Patient</ActionButton>
          <ActionButton href="/appointments/new">Schedule Appointment</ActionButton>
          <ActionButton href="/settings">Manage Settings</ActionButton>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  description,
}: {
  title: string;
  value: number | string;
  description: string;
}) {
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <p className="text-sm font-medium text-gray-600">{title}</p>
      <p className="mt-2 text-3xl font-bold text-gray-900">{value}</p>
      <p className="mt-1 text-sm text-gray-500">{description}</p>
    </div>
  );
}

function ActionButton({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
    >
      {children}
    </a>
  );
}
