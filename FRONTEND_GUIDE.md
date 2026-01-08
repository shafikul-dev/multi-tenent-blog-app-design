# Frontend Developer Guide: Multi-Tenant App

This guide explains how to work with tenant-scoped data and features in this multi-tenant application.

---

## Table of Contents

1. [Understanding Multi-Tenancy](#understanding-multi-tenancy)
2. [Accessing Tenant Data](#accessing-tenant-data)
3. [Client-Side Patterns](#client-side-patterns)
4. [Server-Side Patterns](#server-side-patterns)
5. [Data Fetching](#data-fetching)
6. [Best Practices](#best-practices)
7. [Common Patterns](#common-patterns)
8. [Troubleshooting](#troubleshooting)

---

## Understanding Multi-Tenancy

### What is a Tenant?

A **tenant** is an organization/clinic that has its own:
- Subdomain: `clinic1.lvh.me:3000`
- Isolated data (patients, appointments, etc.)
- Settings and branding
- Team members

### How Subdomains Work

```
demo-clinic.lvh.me:3000  → Tenant: "Demo Clinic"
smith-clinic.lvh.me:3000 → Tenant: "Smith Family Clinic"
```

The middleware automatically:
1. Extracts subdomain from URL
2. Looks up tenant in database
3. Injects tenant context into your components

---

## Accessing Tenant Data

### Client-Side: `useTenant()` Hook

Use this in **Client Components** (`'use client'`):

```tsx
'use client';

import { useTenant } from '@/lib/tenant';

export function MyComponent() {
  const { tenant, membership } = useTenant();
  
  return (
    <div>
      <h1>Welcome to {tenant.name}</h1>
      <p>Subdomain: {tenant.slug}</p>
      <p>Your role: {membership?.role}</p>
    </div>
  );
}
```

**Available Properties:**
- `tenant.id` - Unique tenant ID
- `tenant.slug` - Subdomain (e.g., "demo-clinic")
- `tenant.name` - Display name (e.g., "Demo Clinic")
- `tenant.settings` - Tenant-specific settings (JSON)
- `membership` - Your membership in this tenant
- `membership.role` - Your role: "owner" | "admin" | "member"

### Server-Side: `getCurrentTenant()` or `requireTenant()`

Use in **Server Components** or **Server Actions**:

```tsx
import { requireTenant } from '@/lib/tenant/get-tenant';
import { prisma } from '@/lib/db/client';

export default async function MyPage() {
  // requireTenant() throws error if tenant not found
  const tenant = await requireTenant();
  
  // Or use getCurrentTenant() for optional tenant
  // const tenant = await getCurrentTenant();
  
  // Fetch tenant-scoped data
  const patients = await prisma.patient.findMany({
    where: { tenantId: tenant.id }, // ALWAYS scope by tenantId!
  });
  
  return <div>Welcome to {tenant.name}</div>;
}
```

---

## Client-Side Patterns

### Pattern 1: Display Tenant Info

```tsx
'use client';

import { useTenant } from '@/lib/tenant';

export function TenantInfo() {
  const { tenant } = useTenant();
  
  return (
    <div className="p-4 bg-blue-50 rounded">
      <h2>{tenant.name}</h2>
      <p className="text-sm text-gray-600">
        Subdomain: {tenant.slug}.lvh.me:3000
      </p>
    </div>
  );
}
```

### Pattern 2: Role-Based Rendering

```tsx
'use client';

import { useTenant, useHasPermission } from '@/lib/tenant';

export function AdminPanel() {
  const { tenant } = useTenant();
  const canEdit = useHasPermission('admin'); // true if owner or admin
  
  return (
    <div>
      {canEdit ? (
        <button>Edit Settings</button>
      ) : (
        <p>You need admin access</p>
      )}
    </div>
  );
}
```

### Pattern 3: Tenant-Specific Theming

```tsx
'use client';

import { useTenant } from '@/lib/tenant';

export function ThemedButton() {
  const { tenant } = useTenant();
  
  // Get theme from tenant settings
  const primaryColor = tenant.settings?.theme?.primaryColor || '#4F46E5';
  
  return (
    <button 
      style={{ backgroundColor: primaryColor }}
      className="text-white px-4 py-2 rounded"
    >
      Click Me
    </button>
  );
}
```

---

## Server-Side Patterns

### Pattern 1: Fetch Tenant-Scoped Data

```tsx
import { requireTenant } from '@/lib/tenant/get-tenant';
import { prisma } from '@/lib/db/client';

export default async function PatientsPage() {
  const tenant = await requireTenant();
  
  // ALWAYS include tenantId in WHERE clause!
  const patients = await prisma.patient.findMany({
    where: {
      tenantId: tenant.id, // Critical: scope to current tenant
    },
    orderBy: { createdAt: 'desc' },
  });
  
  return (
    <div>
      <h1>Patients for {tenant.name}</h1>
      {patients.map(patient => (
        <div key={patient.id}>{patient.name}</div>
      ))}
    </div>
  );
}
```

### Pattern 2: Create Tenant-Scoped Records

```tsx
'use server';

import { requireTenant } from '@/lib/tenant/get-tenant';
import { prisma } from '@/lib/db/client';

export async function createPatient(name: string, email: string) {
  const tenant = await requireTenant();
  
  // ALWAYS include tenantId when creating!
  const patient = await prisma.patient.create({
    data: {
      tenantId: tenant.id, // Critical: associate with tenant
      name,
      email,
    },
  });
  
  return patient;
}
```

### Pattern 3: Check User Access

```tsx
import { requireTenant, getCurrentMembership } from '@/lib/tenant/get-tenant';
import { auth } from '@/lib/auth';

export default async function SettingsPage() {
  const tenant = await requireTenant();
  const session = await auth();
  
  if (!session?.user?.id) {
    redirect('/login');
  }
  
  const membership = await getCurrentMembership(session.user.id);
  
  if (!membership || membership.role !== 'owner') {
    return <div>Access denied</div>;
  }
  
  return <div>Settings for {tenant.name}</div>;
}
```

---

## Data Fetching

### ✅ DO: Always Scope Queries

```tsx
// ✅ CORRECT
const data = await prisma.patient.findMany({
  where: { tenantId: tenant.id }
});

// ❌ WRONG - Missing tenantId!
const data = await prisma.patient.findMany(); // Returns ALL patients!
```

### ✅ DO: Use Server Actions for Mutations

```tsx
// src/app/(tenant)/patients/actions.ts
'use server';

import { requireTenant } from '@/lib/tenant/get-tenant';
import { prisma } from '@/lib/db/client';

export async function createPatient(data: { name: string; email: string }) {
  const tenant = await requireTenant();
  
  return await prisma.patient.create({
    data: {
      ...data,
      tenantId: tenant.id, // Always include!
    },
  });
}
```

### ✅ DO: Use React Query for Client-Side Fetching

```tsx
'use client';

import { useTenant } from '@/lib/tenant';
import { useQuery } from '@tanstack/react-query';

export function PatientsList() {
  const { tenant } = useTenant();
  
  const { data: patients } = useQuery({
    queryKey: ['patients', tenant.id],
    queryFn: async () => {
      const res = await fetch(`/api/patients?tenantId=${tenant.id}`);
      return res.json();
    },
  });
  
  return <div>{/* render patients */}</div>;
}
```

---

## Best Practices

### 1. Always Scope Data by `tenantId`

```tsx
// ✅ Good
WHERE tenantId = currentTenant.id

// ❌ Bad - Data leak!
WHERE ... (no tenantId)
```

### 2. Use Tenant Context, Not Props

```tsx
// ✅ Good - Use context
const { tenant } = useTenant();

// ❌ Bad - Prop drilling
function Component({ tenant }) { ... }
```

### 3. Validate Access in Server Actions

```tsx
'use server';

export async function deletePatient(patientId: string) {
  const tenant = await requireTenant();
  const session = await auth();
  
  // Verify patient belongs to tenant
  const patient = await prisma.patient.findFirst({
    where: {
      id: patientId,
      tenantId: tenant.id, // Security check!
    },
  });
  
  if (!patient) {
    throw new Error('Patient not found');
  }
  
  // Check permissions
  const membership = await getCurrentMembership(session.user.id);
  if (membership?.role !== 'admin' && membership?.role !== 'owner') {
    throw new Error('Unauthorized');
  }
  
  await prisma.patient.delete({ where: { id: patientId } });
}
```

### 4. Handle Tenant Switching

```tsx
'use client';

import { useTenant } from '@/lib/tenant';

export function TenantSwitcher() {
  const { tenant } = useTenant();
  
  const switchTenant = (newSlug: string) => {
    // Navigate to new subdomain
    window.location.href = `http://${newSlug}.lvh.me:3000/dashboard`;
  };
  
  return (
    <select onChange={(e) => switchTenant(e.target.value)}>
      <option value={tenant.slug}>{tenant.name}</option>
      {/* Add other tenants user has access to */}
    </select>
  );
}
```

---

## Common Patterns

### Pattern 1: Tenant-Scoped List Page

```tsx
// src/app/(tenant)/patients/page.tsx
import { requireTenant } from '@/lib/tenant/get-tenant';
import { prisma } from '@/lib/db/client';

export default async function PatientsPage() {
  const tenant = await requireTenant();
  
  const patients = await prisma.patient.findMany({
    where: { tenantId: tenant.id },
    orderBy: { name: 'asc' },
  });
  
  return (
    <div>
      <h1>Patients - {tenant.name}</h1>
      <ul>
        {patients.map(patient => (
          <li key={patient.id}>{patient.name}</li>
        ))}
      </ul>
    </div>
  );
}
```

### Pattern 2: Tenant-Scoped Form

```tsx
// src/app/(tenant)/patients/new/page.tsx
'use client';

import { useTenant } from '@/lib/tenant';
import { createPatient } from './actions';

export default function NewPatientPage() {
  const { tenant } = useTenant();
  
  const handleSubmit = async (formData: FormData) => {
    await createPatient({
      name: formData.get('name') as string,
      email: formData.get('email') as string,
    });
  };
  
  return (
    <form action={handleSubmit}>
      <h1>Add Patient to {tenant.name}</h1>
      <input name="name" required />
      <input name="email" type="email" required />
      <button type="submit">Create</button>
    </form>
  );
}
```

### Pattern 3: Conditional Features by Tenant

```tsx
'use client';

import { useTenant } from '@/lib/tenant';

export function FeatureToggle() {
  const { tenant } = useTenant();
  
  // Check if tenant has feature enabled
  const hasFeature = tenant.settings?.features?.advancedReports || false;
  
  if (!hasFeature) {
    return <p>Upgrade to enable this feature</p>;
  }
  
  return <AdvancedReports />;
}
```

---

## Troubleshooting

### Problem: "Tenant not found"

**Solution:** Make sure you're accessing a valid subdomain:
- ✅ `demo-clinic.lvh.me:3000`
- ❌ `localhost:3000` (no tenant)

### Problem: "useTenant must be used within TenantProvider"

**Solution:** Make sure your component is inside the `(tenant)` route group:
- ✅ `src/app/(tenant)/dashboard/page.tsx`
- ❌ `src/app/dashboard/page.tsx`

### Problem: Data from wrong tenant showing

**Solution:** Always include `tenantId` in queries:
```tsx
// ✅ Fixed
where: { tenantId: tenant.id, ...otherFilters }
```

### Problem: Can't access tenant in API route

**Solution:** Use `getTenantSlug()` from headers:
```tsx
// src/app/api/patients/route.ts
import { getTenantSlug } from '@/lib/tenant/get-tenant';

export async function GET() {
  const slug = await getTenantSlug();
  if (!slug) return new Response('No tenant', { status: 400 });
  
  // Look up tenant and fetch data
}
```

---

## Quick Reference

| Task | Client Component | Server Component |
|------|----------------|------------------|
| Get tenant | `useTenant()` | `requireTenant()` |
| Get user role | `useTenantRole()` | `getCurrentMembership()` |
| Check permission | `useHasPermission('admin')` | Check membership role |
| Get tenant slug | `useTenantSlug()` | `getTenantSlug()` |

---

## Next Steps

1. **Read the code examples** in `src/app/(tenant)/dashboard/page.tsx`
2. **Check the tenant context** in `src/lib/tenant/context.tsx`
3. **See server patterns** in `src/lib/tenant/get-tenant.ts`
4. **Review actions** in `src/lib/tenant/actions.ts`

Happy coding! 🚀
