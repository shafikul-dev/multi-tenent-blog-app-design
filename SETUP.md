# Multi-Tenant Subdomain Setup Guide

This guide explains how to set up and run the multi-tenant application with subdomain routing.

## Prerequisites

- Node.js 18+ 
- npm or yarn
- (No external database needed - uses SQLite)

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy the example environment file and configure it:

```bash
cp .env.example .env
```

Update `.env` with your values:

```env
# Database - SQLite file path (no external database needed!)
DATABASE_URL="file:./dev.db"

# NextAuth secret - generate with: openssl rand -base64 32
AUTH_SECRET="your-secret-key-here"

# App URL - IMPORTANT for cross-subdomain cookies
NEXT_PUBLIC_APP_URL="http://lvh.me:3000"
```

### 3. Set Up Database (SQLite - No External DB Required!)

```bash
# Generate Prisma client
npm run db:generate

# Create database and run migrations
npm run db:migrate

# Seed with demo data (recommended for testing)
npm run db:seed
```

The SQLite database file will be created at `prisma/dev.db`.

### 4. Start Development Server

```bash
npm run dev
```

---

## Local Subdomain Development

For subdomains like `clinic1.localhost:3000` to work, you need one of these approaches:

### Option A: Use lvh.me (Recommended - No Config Required)

[lvh.me](http://lvh.me) is a domain that resolves to `127.0.0.1`. Any subdomain works automatically.

```
# These all point to your local server:
http://lvh.me:3000             → Marketing site
http://clinic1.lvh.me:3000     → Clinic 1 tenant
http://clinic2.lvh.me:3000     → Clinic 2 tenant
```

**Pros:** Zero configuration, works immediately
**Cons:** Requires internet connection for DNS resolution

### Option B: Edit /etc/hosts

Add entries for each subdomain you want to test:

```bash
# Linux/Mac
sudo nano /etc/hosts

# Add these lines:
127.0.0.1 localhost
127.0.0.1 clinic1.localhost
127.0.0.1 clinic2.localhost
127.0.0.1 demo.localhost
```

**Pros:** Works offline
**Cons:** Need to add each subdomain manually

### Option C: Use nip.io

Similar to lvh.me, [nip.io](https://nip.io) provides wildcard DNS:

```
http://clinic1.127.0.0.1.nip.io:3000
```

### Option D: Local DNS with dnsmasq

For power users, configure dnsmasq to resolve all `*.localhost` domains:

```bash
# Mac with Homebrew
brew install dnsmasq
echo "address=/localhost/127.0.0.1" >> /usr/local/etc/dnsmasq.conf
sudo brew services start dnsmasq
```

---

## Architecture Overview

### Request Flow

```
1. User visits clinic1.lvh.me:3000
2. Middleware extracts subdomain: "clinic1"
3. Middleware validates tenant exists
4. Tenant slug added to request headers
5. TenantProvider wraps the app with tenant context
6. All database queries are scoped to tenant_id
```

### Key Files

| File | Purpose |
|------|---------|
| `src/middleware.ts` | Extracts subdomain, validates tenant |
| `src/lib/tenant/context.tsx` | React context for tenant data |
| `src/lib/tenant/get-tenant.ts` | Server-side tenant fetching |
| `src/lib/auth/index.ts` | NextAuth with cross-subdomain cookies |
| `prisma/schema.prisma` | Database schema with tenant relations |
| `src/app/(tenant)/` | Tenant-scoped routes |
| `src/app/(marketing)/` | Public marketing pages |

### Database Schema (SQLite)

```
Tenant (id, slug, name, settings)
    ↑
    |  TenantMembership (userId, tenantId, role)
    |       ↑
User (id, email, name)

// All tenant-scoped data includes tenantId
Patient (id, tenantId, name, ...)
```

The database is stored in `prisma/dev.db` - you can view it with any SQLite browser.

---

## Creating a Test Tenant

### Via API (Postman/cURL)

```bash
curl -X POST http://lvh.me:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Dr. John Smith",
    "email": "john@example.com",
    "password": "password123",
    "clinicName": "Smith Clinic",
    "clinicSlug": "smith-clinic"
  }'
```

### Via Prisma Studio

```bash
npx prisma studio
```

Then manually create:
1. A `Tenant` with slug: "demo"
2. A `User` with email: "demo@example.com"
3. A `TenantMembership` linking them with role: "owner"

---

## Production Deployment

### Environment Variables

```env
DATABASE_URL="postgresql://user:pass@host:5432/db"
AUTH_SECRET="generate-a-secure-random-string"
NEXT_PUBLIC_APP_URL="https://yourapp.com"
```

### Domain Configuration

1. Set up wildcard DNS: `*.yourapp.com` → your server IP
2. Configure SSL certificate for wildcard domain
3. Update `NEXT_PUBLIC_APP_URL` in production

### Vercel Deployment

1. Add wildcard domain in Vercel dashboard
2. Set environment variables
3. Deploy

---

## Troubleshooting

### "Tenant not found" error

1. Check the subdomain is correctly extracted (check logs)
2. Verify tenant exists in database with matching slug
3. Ensure DATABASE_URL is configured correctly

### Cookies not working across subdomains

1. Verify `NEXT_PUBLIC_APP_URL` is set correctly
2. Check cookie domain in browser dev tools
3. For production, ensure same root domain

### Login redirects not working

1. Check callback URLs in NextAuth config
2. Verify redirect URLs match allowed domains

---

## Security Considerations

1. **Always validate tenant access** - Check membership on every request
2. **Scope all queries** - Include `WHERE tenant_id = ?` in every query
3. **Validate subdomain format** - Prevent injection attacks
4. **Use HTTPS in production** - Required for secure cookies
5. **Hash passwords** - Use bcrypt or argon2 (demo uses plain text)
