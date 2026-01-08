# Multi-Tenant Subdomain Application

A production-ready Next.js application with subdomain-based multi-tenancy, allowing each clinic/organization to have their own isolated subdomain (e.g., `clinic1.yourapp.com`).

## 🚀 Features

- **Subdomain Multi-Tenancy** - Each tenant gets their own subdomain
- **Cross-Subdomain Authentication** - Login once, access all your tenants
- **Role-Based Access Control** - Owner, Admin, and Member roles
- **SQLite/PostgreSQL Support** - Easy local development, scalable production
- **NextAuth Integration** - Secure authentication with bcrypt password hashing
- **Type-Safe** - Full TypeScript support
- **Modern UI** - Tailwind CSS with responsive design

## 📋 Table of Contents

- [Quick Start](#quick-start)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Key Concepts](#key-concepts)
- [Development Guide](#development-guide)
- [API Reference](#api-reference)
- [Database Schema](#database-schema)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

---

## Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn
- (Optional) PostgreSQL for production

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd subdomian

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Seed demo data (optional)
npm run db:seed

# Start development server
npm run dev
```

### Access the Application

- **Marketing Site**: http://lvh.me:3000
- **Demo Clinic**: http://demo-clinic.lvh.me:3000
- **Login**: http://lvh.me:3000/login

**Demo Credentials:**
- Email: `demo@example.com`
- Password: `demo123`

---

## Architecture

### High-Level Overview

```
┌─────────────────────────────────────────────────────────┐
│                    User Browser                         │
│  clinic1.lvh.me:3000  |  clinic2.lvh.me:3000          │
└────────────────────┬──────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│              Next.js Middleware                         │
│  • Extracts subdomain from hostname                    │
│  • Validates tenant exists                             │
│  • Injects tenant context via headers                  │
└────────────────────┬──────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│              Next.js App Router                         │
│  • (tenant)/ - Tenant-scoped routes                    │
│  • (marketing)/ - Public pages                         │
│  • api/ - API routes                                   │
└────────────────────┬──────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│              Tenant Context Provider                    │
│  • Provides tenant data to all components              │
│  • Validates user membership                           │
└────────────────────┬──────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│              Prisma ORM + SQLite/PostgreSQL             │
│  • Tenant isolation via tenantId                       │
│  • Shared database, row-level security                 │
└─────────────────────────────────────────────────────────┘
```

### Request Flow

1. **User visits** `clinic1.lvh.me:3000/dashboard`
2. **Middleware** extracts subdomain: `clinic1`
3. **Middleware** validates tenant exists in database
4. **Middleware** sets `x-tenant-slug` header
5. **Layout** fetches tenant data and validates user access
6. **TenantProvider** wraps app with tenant context
7. **Components** access tenant via `useTenant()` hook
8. **All queries** are scoped with `tenantId`

---

## Project Structure

```
subdomian/
├── prisma/
│   ├── schema.prisma          # Database schema
│   ├── dev.db                 # SQLite database (local)
│   ├── migrations/            # Migration history
│   └── seed.ts               # Seed data script
│
├── src/
│   ├── app/
│   │   ├── (tenant)/         # Tenant-scoped routes
│   │   │   ├── layout.tsx    # Tenant layout with auth
│   │   │   ├── dashboard/    # Dashboard page
│   │   │   └── settings/     # Settings page
│   │   │
│   │   ├── (marketing)/      # Public routes
│   │   │   ├── page.tsx      # Landing page
│   │   │   ├── login/        # Login page
│   │   │   └── signup/       # Signup page
│   │   │
│   │   ├── api/
│   │   │   └── auth/         # NextAuth API routes
│   │   │
│   │   ├── no-access/        # Access denied page
│   │   ├── invalid-tenant/   # Invalid subdomain page
│   │   └── not-found.tsx     # 404 page
│   │
│   ├── components/
│   │   └── tenant/
│   │       └── header.tsx   # Tenant header component
│   │
│   ├── lib/
│   │   ├── auth/
│   │   │   └── index.ts     # NextAuth configuration
│   │   │
│   │   ├── db/
│   │   │   └── client.ts    # Prisma client singleton
│   │   │
│   │   └── tenant/
│   │       ├── context.tsx   # Tenant React context
│   │       ├── get-tenant.ts # Server-side tenant helpers
│   │       ├── actions.ts   # Server actions
│   │       └── index.ts      # Public exports
│   │
│   └── middleware.ts         # Subdomain extraction & validation
│
├── .env                      # Environment variables
├── .env.example              # Example env file
├── next.config.ts            # Next.js configuration
├── package.json              # Dependencies
├── README.md                 # This file
├── SETUP.md                  # Detailed setup guide
└── FRONTEND_GUIDE.md         # Frontend developer guide
```

---

## Key Concepts

### 1. Multi-Tenancy

Each **tenant** (clinic/organization) has:
- Unique subdomain: `{slug}.lvh.me:3000`
- Isolated data (all records include `tenantId`)
- Own settings and branding
- Team members with roles

### 2. Subdomain Routing

The middleware automatically:
- Extracts subdomain from `Host` header
- Validates tenant exists
- Passes tenant context to the app

**Supported domains:**
- Development: `*.lvh.me:3000` (auto-resolves to 127.0.0.1)
- Production: `*.yourapp.com` (requires DNS setup)

### 3. Authentication Flow

```
1. User logs in at lvh.me:3000/login
2. Session cookie set on .lvh.me (root domain)
3. Cookie works across all subdomains
4. User can access any tenant they're a member of
```

### 4. Data Isolation

**Critical Rule:** Every tenant-scoped query MUST include `tenantId`:

```typescript
// ✅ CORRECT
const patients = await prisma.patient.findMany({
  where: { tenantId: tenant.id }
});

// ❌ WRONG - Data leak!
const patients = await prisma.patient.findMany();
```

### 5. Role-Based Access

- **Owner**: Full control, can delete tenant
- **Admin**: Manage settings, invite users
- **Member**: View and basic operations

---

## Development Guide

### Environment Variables

Create `.env` file:

```env
# Database (SQLite for local, PostgreSQL for production)
DATABASE_URL="file:./dev.db"

# NextAuth Secret (generate with: openssl rand -base64 32)
AUTH_SECRET="your-secret-key-here"

# App URL (for cross-subdomain cookies)
NEXT_PUBLIC_APP_URL="http://lvh.me:3000"

# Optional: Google OAuth
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
```

### Database Commands

```bash
# Generate Prisma client
npm run db:generate

# Create migration
npm run db:migrate

# Apply migrations (production)
npm run db:push

# Seed demo data
npm run db:seed

# Open Prisma Studio (database GUI)
npm run db:studio
```

### Local Development with Subdomains

**Option 1: Use lvh.me (Recommended)**
- No configuration needed
- Any subdomain works: `anything.lvh.me:3000`
- Requires internet connection

**Option 2: Edit /etc/hosts**
```bash
sudo nano /etc/hosts
# Add:
127.0.0.1 clinic1.localhost
127.0.0.1 clinic2.localhost
```

**Option 3: Use nip.io**
- `clinic1.127.0.0.1.nip.io:3000`

### Creating a New Tenant

**Via Signup Page:**
1. Go to http://lvh.me:3000/signup
2. Fill in clinic details
3. Your subdomain will be: `{slug}.lvh.me:3000`

**Via API:**
```typescript
import { createTenant } from '@/lib/tenant/actions';

await createTenant({
  name: 'My Clinic',
  slug: 'my-clinic',
  ownerId: userId,
});
```

### Adding Tenant-Scoped Features

**1. Create Database Model:**
```prisma
model Appointment {
  id        String   @id @default(cuid())
  tenantId  String   // ALWAYS include this!
  patientId String
  date      DateTime
  
  tenant Tenant @relation(fields: [tenantId], references: [id])
  
  @@index([tenantId])
}
```

**2. Create Page:**
```typescript
// src/app/(tenant)/appointments/page.tsx
import { requireTenant } from '@/lib/tenant/get-tenant';
import { prisma } from '@/lib/db/client';

export default async function AppointmentsPage() {
  const tenant = await requireTenant();
  
  const appointments = await prisma.appointment.findMany({
    where: { tenantId: tenant.id }, // Scope to tenant!
  });
  
  return <div>{/* render appointments */}</div>;
}
```

---

## API Reference

### Authentication

#### POST `/api/auth/signup`

Create a new user and tenant.

**Request:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "clinicName": "John's Clinic",
  "clinicSlug": "johns-clinic"
}
```

**Response:**
```json
{
  "success": true,
  "user": { "id": "...", "email": "..." },
  "tenant": { "id": "...", "slug": "johns-clinic" }
}
```

### Tenant Context

#### Client-Side: `useTenant()`

```typescript
import { useTenant } from '@/lib/tenant';

const { tenant, membership } = useTenant();
// tenant: { id, slug, name, settings }
// membership: { id, role, tenantId, userId }
```

#### Server-Side: `requireTenant()`

```typescript
import { requireTenant } from '@/lib/tenant/get-tenant';

const tenant = await requireTenant(); // Throws if not found
```

### Server Actions

#### `createTenant(input)`

Create a new tenant.

```typescript
await createTenant({
  name: 'Clinic Name',
  slug: 'clinic-slug',
  ownerId: userId,
});
```

#### `updateTenant(input, userId)`

Update tenant settings (requires admin/owner).

```typescript
await updateTenant(
  { name: 'New Name' },
  userId
);
```

#### `inviteUserToTenant(email, role, inviterId)`

Invite a user to the current tenant.

```typescript
await inviteUserToTenant('user@example.com', 'admin', inviterId);
```

---

## Database Schema

### Core Models

#### Tenant
```prisma
model Tenant {
  id        String   @id @default(cuid())
  slug      String   @unique  // Subdomain identifier
  name      String
  settings  String   @default("{}")  // JSON as string (SQLite)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  memberships TenantMembership[]
  patients    Patient[]
}
```

#### User
```prisma
model User {
  id          String   @id @default(cuid())
  email       String   @unique
  name        String?
  passwordHash String?
  createdAt   DateTime @default(now())
  
  memberships TenantMembership[]
  accounts    Account[]
  sessions    Session[]
}
```

#### TenantMembership
```prisma
model TenantMembership {
  id       String @id @default(cuid())
  userId   String
  tenantId String
  role     String @default("member")  // owner, admin, member
  
  user   User   @relation(...)
  tenant Tenant @relation(...)
  
  @@unique([userId, tenantId])
}
```

### Tenant-Scoped Models

**All tenant-scoped models MUST include `tenantId`:**

```prisma
model Patient {
  id        String @id @default(cuid())
  tenantId  String  // Required!
  name      String
  email     String?
  
  tenant Tenant @relation(...)
  
  @@index([tenantId])
  @@unique([tenantId, email])  // Unique per tenant
}
```

---

## Deployment

### Vercel (Recommended)

1. **Push to GitHub**
   ```bash
   git push origin main
   ```

2. **Connect to Vercel**
   - Go to vercel.com
   - Import your repository
   - Add environment variables

3. **Configure Wildcard Domain**
   - Settings → Domains
   - Add: `*.yourapp.com`
   - Add: `yourapp.com`

4. **Set Environment Variables**
   ```env
   DATABASE_URL=postgresql://...
   AUTH_SECRET=your-secret
   NEXT_PUBLIC_APP_URL=https://yourapp.com
   ```

5. **DNS Configuration** (at your domain registrar)
   ```
   Type: A
   Name: *
   Value: 76.76.21.21  (Vercel's IP)
   ```

### Database Setup (Production)

**Option 1: Neon (Free Tier)**
1. Sign up at neon.tech
2. Create database
3. Copy connection string to `DATABASE_URL`

**Option 2: Supabase**
1. Sign up at supabase.com
2. Create project
3. Get connection string

**Option 3: Railway**
1. Create PostgreSQL service
2. Copy connection string

### Migration to PostgreSQL

1. **Update Schema:**
   ```prisma
   datasource db {
     provider = "postgresql"  // Change from "sqlite"
     url      = env("DATABASE_URL")
   }
   ```

2. **Update Settings Field:**
   ```prisma
   settings Json @default("{}")  // Change from String
   ```

3. **Run Migrations:**
   ```bash
   npm run db:migrate
   ```

---

## Troubleshooting

### "Tenant not found" Error

**Cause:** Invalid subdomain or tenant doesn't exist

**Solution:**
- Check subdomain spelling
- Verify tenant exists: `npm run db:studio`
- Ensure you're using `lvh.me` not `localhost`

### "useTenant must be used within TenantProvider"

**Cause:** Component not in tenant route group

**Solution:**
- Move component to `src/app/(tenant)/` directory
- Or wrap with `TenantProvider` manually

### Login Not Working

**Cause:** CSRF token issues or cookie domain

**Solution:**
- Clear browser cookies
- Ensure `NEXT_PUBLIC_APP_URL` is set correctly
- Check browser console for errors

### Data from Wrong Tenant Showing

**Cause:** Missing `tenantId` in query

**Solution:**
- Always include `where: { tenantId: tenant.id }`
- Review queries in server components/actions

### Build Errors

**Cause:** TypeScript or Prisma issues

**Solution:**
```bash
# Regenerate Prisma client
npm run db:generate

# Check TypeScript
npx tsc --noEmit

# Clear Next.js cache
rm -rf .next
npm run build
```

---

## Security Best Practices

1. **Always Scope Queries**
   ```typescript
   // ✅ Good
   where: { tenantId: tenant.id }
   
   // ❌ Bad - Data leak!
   where: { ... }
   ```

2. **Validate Access**
   ```typescript
   const membership = await getCurrentMembership(userId);
   if (!membership || membership.role !== 'admin') {
     throw new Error('Unauthorized');
   }
   ```

3. **Hash Passwords**
   - Already implemented with bcrypt
   - Never store plain text passwords

4. **Use HTTPS in Production**
   - Required for secure cookies
   - Automatic on Vercel

5. **Validate Subdomain Format**
   - Middleware already validates
   - Prevents injection attacks

---

## Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Ensure all queries are tenant-scoped
5. Submit pull request

### Code Style

- Use TypeScript strict mode
- Follow Next.js App Router patterns
- Use server components by default
- Add `'use client'` only when needed

---

## Additional Resources

- [Frontend Developer Guide](./FRONTEND_GUIDE.md) - Detailed frontend patterns
- [Setup Guide](./SETUP.md) - Detailed setup instructions
- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [NextAuth Documentation](https://next-auth.js.org)

---

## License

[Your License Here]

---

## Support

For issues and questions:
- Open an issue on GitHub
- Check [Troubleshooting](#troubleshooting) section
- Review [FRONTEND_GUIDE.md](./FRONTEND_GUIDE.md)

---

**Built with ❤️ using Next.js, Prisma, and NextAuth**
# multi-tenent-blog-app-design
