# Quick Reference Guide

Quick lookup for common tasks and patterns.

---

## 🚀 Quick Commands

```bash
# Development
npm run dev              # Start dev server
npm run build            # Build for production
npm run start            # Start production server

# Database
npm run db:generate      # Generate Prisma client
npm run db:migrate       # Run migrations
npm run db:push          # Push schema changes
npm run db:seed          # Seed demo data
npm run db:studio        # Open Prisma Studio

# Code Quality
npm run lint             # Run ESLint
npx tsc --noEmit         # Type check
```

---

## 📍 Common URLs

| Purpose | URL |
|---------|-----|
| Marketing | http://lvh.me:3000 |
| Login | http://lvh.me:3000/login |
| Signup | http://lvh.me:3000/signup |
| Demo Clinic | http://demo-clinic.lvh.me:3000 |
| Smith Clinic | http://smith-clinic.lvh.me:3000 |

---

## 🔑 Demo Credentials

```
Email:    demo@example.com
Password: demo123
```

---

## 💻 Code Snippets

### Get Tenant (Client)

```typescript
'use client';
import { useTenant } from '@/lib/tenant';

const { tenant, membership } = useTenant();
```

### Get Tenant (Server)

```typescript
import { requireTenant } from '@/lib/tenant/get-tenant';

const tenant = await requireTenant();
```

### Fetch Tenant-Scoped Data

```typescript
const data = await prisma.model.findMany({
  where: { tenantId: tenant.id } // Always include!
});
```

### Check Permissions

```typescript
'use client';
import { useHasPermission } from '@/lib/tenant';

const canEdit = useHasPermission('admin');
```

### Create Tenant-Scoped Record

```typescript
await prisma.model.create({
  data: {
    tenantId: tenant.id, // Always include!
    // ... other fields
  },
});
```

### Server Action with Auth

```typescript
'use server';
import { requireTenant, getCurrentMembership } from '@/lib/tenant/get-tenant';
import { auth } from '@/lib/auth';

export async function myAction() {
  const tenant = await requireTenant();
  const session = await auth();
  const membership = await getCurrentMembership(session.user.id);
  
  if (membership?.role !== 'admin') {
    throw new Error('Unauthorized');
  }
  
  // Your logic here
}
```

---

## 🗂️ File Locations

| What | Where |
|------|-------|
| Database | `prisma/dev.db` |
| Schema | `prisma/schema.prisma` |
| Middleware | `src/middleware.ts` |
| Tenant Context | `src/lib/tenant/context.tsx` |
| Auth Config | `src/lib/auth/index.ts` |
| Tenant Layout | `src/app/(tenant)/layout.tsx` |

---

## 🔍 Common Patterns

### List Page

```typescript
// src/app/(tenant)/items/page.tsx
import { requireTenant } from '@/lib/tenant/get-tenant';
import { prisma } from '@/lib/db/client';

export default async function ItemsPage() {
  const tenant = await requireTenant();
  
  const items = await prisma.item.findMany({
    where: { tenantId: tenant.id },
  });
  
  return <div>{/* render items */}</div>;
}
```

### Create Form

```typescript
// src/app/(tenant)/items/new/page.tsx
'use client';
import { useTenant } from '@/lib/tenant';
import { createItem } from './actions';

export default function NewItemPage() {
  const { tenant } = useTenant();
  
  return (
    <form action={createItem}>
      <h1>Add Item to {tenant.name}</h1>
      {/* form fields */}
    </form>
  );
}
```

### Create Action

```typescript
// src/app/(tenant)/items/actions.ts
'use server';
import { requireTenant } from '@/lib/tenant/get-tenant';
import { prisma } from '@/lib/db/client';

export async function createItem(formData: FormData) {
  const tenant = await requireTenant();
  
  await prisma.item.create({
    data: {
      tenantId: tenant.id,
      name: formData.get('name') as string,
    },
  });
}
```

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| "Tenant not found" | Check subdomain spelling, use `lvh.me` not `localhost` |
| "useTenant must be used..." | Move to `(tenant)` route group |
| Data from wrong tenant | Add `tenantId` to query `where` clause |
| Build fails | Run `npm run db:generate` then rebuild |
| Login not working | Clear cookies, check `NEXT_PUBLIC_APP_URL` |

---

## 📚 Documentation Links

- [README.md](./README.md) - Full documentation
- [FRONTEND_GUIDE.md](./FRONTEND_GUIDE.md) - Frontend patterns
- [ARCHITECTURE.md](./ARCHITECTURE.md) - System architecture
- [API.md](./API.md) - API reference
- [SETUP.md](./SETUP.md) - Setup guide

---

## 🔐 Security Checklist

- [ ] All queries include `tenantId`
- [ ] Permissions checked before actions
- [ ] Input validated
- [ ] Passwords hashed (bcrypt)
- [ ] No sensitive data in logs
- [ ] HTTPS in production

---

## 📦 Environment Variables

```env
DATABASE_URL="file:./dev.db"
AUTH_SECRET="your-secret-key"
NEXT_PUBLIC_APP_URL="http://lvh.me:3000"
```

---

**Need more help? Check the full documentation files!**
