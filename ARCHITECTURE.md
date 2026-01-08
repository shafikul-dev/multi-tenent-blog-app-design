# Architecture Documentation

## System Architecture Overview

This document provides a deep dive into the architecture of the multi-tenant subdomain application.

---

## Table of Contents

1. [System Design](#system-design)
2. [Data Flow](#data-flow)
3. [Authentication Architecture](#authentication-architecture)
4. [Subdomain Resolution](#subdomain-resolution)
5. [Database Design](#database-design)
6. [Security Model](#security-model)
7. [Scalability Considerations](#scalability-considerations)

---

## System Design

### Architecture Pattern

**Multi-Tenant SaaS with Subdomain Isolation**

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                          │
│  Browser → clinic1.lvh.me:3000 → clinic2.lvh.me:3000       │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                    Edge/Middleware Layer                     │
│  • Subdomain extraction                                     │
│  • Tenant validation                                        │
│  • Header injection                                         │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                    Application Layer                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Routing    │  │   Context    │  │   Auth       │     │
│  │   (App Dir)  │  │   Provider   │  │   (NextAuth) │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                      Data Layer                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Prisma     │  │   SQLite/    │  │   Tenant     │     │
│  │   ORM        │  │   PostgreSQL │  │   Isolation  │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
```

### Key Design Decisions

1. **Shared Database, Row-Level Security**
   - Single database for all tenants
   - Isolation via `tenantId` column
   - Cost-effective and simpler operations

2. **JWT Sessions for Cross-Subdomain**
   - Session cookie on root domain (`.lvh.me`)
   - Works across all subdomains
   - No database session lookups needed

3. **Middleware-Based Tenant Resolution**
   - Fast tenant lookup at edge
   - No client-side tenant detection needed
   - Automatic for all routes

---

## Data Flow

### Request Lifecycle

```
1. User Request
   └─> GET clinic1.lvh.me:3000/dashboard

2. Middleware (src/middleware.ts)
   ├─> Extract hostname: "clinic1.lvh.me:3000"
   ├─> Parse subdomain: "clinic1"
   ├─> Validate format (regex)
   └─> Set header: x-tenant-slug = "clinic1"

3. Route Handler (src/app/(tenant)/dashboard/page.tsx)
   ├─> Read header: x-tenant-slug
   ├─> requireTenant() → Database lookup
   ├─> Validate user membership
   └─> Render with tenant context

4. Tenant Provider (src/app/(tenant)/layout.tsx)
   ├─> Wrap app with TenantProvider
   ├─> Inject tenant data into React context
   └─> Components access via useTenant()

5. Component Rendering
   ├─> useTenant() → Get tenant from context
   ├─> Fetch tenant-scoped data
   └─> Render UI with tenant branding
```

### Data Query Flow

```
Component Request
    │
    ▼
useTenant() or requireTenant()
    │
    ▼
Tenant Context / Database
    │
    ▼
Prisma Query
    │
    ├─> WHERE tenantId = currentTenant.id  ← CRITICAL!
    │
    ▼
Database (SQLite/PostgreSQL)
    │
    ▼
Filtered Results (tenant-scoped)
    │
    ▼
Component Display
```

---

## Authentication Architecture

### Authentication Flow

```
┌─────────────┐
│   Browser   │
└──────┬──────┘
       │
       │ 1. POST /api/auth/callback/credentials
       │    { email, password, csrfToken }
       ▼
┌─────────────────────┐
│  NextAuth Handler   │
│  (Credentials)      │
└──────┬──────────────┘
       │
       │ 2. authorize() callback
       │    - Lookup user by email
       │    - Verify password (bcrypt)
       ▼
┌─────────────────────┐
│   Database Query    │
│   User + Password   │
└──────┬──────────────┘
       │
       │ 3. Return user object
       ▼
┌─────────────────────┐
│  JWT Callback       │
│  - Create JWT token │
│  - Include user.id  │
└──────┬──────────────┘
       │
       │ 4. Set cookie: authjs.session-token
       │    Domain: .lvh.me (root domain)
       ▼
┌─────────────────────┐
│   Browser Cookie    │
│   (Shared across    │
│    subdomains)      │
└─────────────────────┘
```

### Session Management

**JWT Strategy:**
- Token stored in HTTP-only cookie
- Cookie domain: `.lvh.me` (works on all subdomains)
- Token includes: `{ id, email, name }`
- Max age: 30 days

**Session Validation:**
```typescript
// Every request
1. Read cookie: authjs.session-token
2. Verify JWT signature
3. Extract user.id from token
4. Check membership in current tenant
5. Allow/deny access
```

### Cross-Subdomain Cookies

**Why it works:**
```
Cookie set on: .lvh.me
├─> Available on: lvh.me ✅
├─> Available on: clinic1.lvh.me ✅
├─> Available on: clinic2.lvh.me ✅
└─> Available on: *.lvh.me ✅
```

**Configuration:**
```typescript
cookies: {
  sessionToken: {
    domain: '.lvh.me',  // Root domain
    httpOnly: true,
    sameSite: 'lax',
    secure: false,  // true in production
  }
}
```

---

## Subdomain Resolution

### Middleware Logic

```typescript
// src/middleware.ts

1. Extract hostname from request
   hostname = "clinic1.lvh.me:3000"

2. Parse subdomain
   if (hostname.includes('lvh.me')) {
     parts = hostname.split('.')
     subdomain = parts[0]  // "clinic1"
   }

3. Validate format
   regex = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/
   if (!regex.test(subdomain)) → redirect to /invalid-tenant

4. Set header
   response.headers.set('x-tenant-slug', subdomain)

5. Continue to route handler
```

### Tenant Lookup

```typescript
// src/lib/tenant/get-tenant.ts

1. Read header: x-tenant-slug
   slug = headers.get('x-tenant-slug')

2. Database query
   tenant = await prisma.tenant.findUnique({
     where: { slug }
   })

3. Return tenant or null
```

### Supported Domains

| Environment | Pattern | Example | How It Works |
|-------------|---------|---------|--------------|
| Development | `*.lvh.me:3000` | `clinic1.lvh.me:3000` | lvh.me DNS → 127.0.0.1 |
| Production | `*.yourapp.com` | `clinic1.yourapp.com` | Wildcard DNS → Server IP |

---

## Database Design

### Isolation Strategy

**Shared Database with Row-Level Security**

```
┌─────────────────────────────────────┐
│         Single Database             │
├─────────────────────────────────────┤
│  Tenant 1 Data                      │
│  ├─> WHERE tenantId = 'tenant-1'   │
│  └─> Isolated from Tenant 2        │
├─────────────────────────────────────┤
│  Tenant 2 Data                      │
│  ├─> WHERE tenantId = 'tenant-2'   │
│  └─> Isolated from Tenant 1        │
└─────────────────────────────────────┘
```

### Data Model Relationships

```
User (1) ──< (N) TenantMembership (N) >── (1) Tenant (1) ──< (N) Patient
                                                              Appointment
                                                              etc.
```

**Key Points:**
- Users can belong to multiple tenants
- Each membership has a role
- All tenant data references Tenant via `tenantId`
- Foreign keys ensure data integrity

### Indexing Strategy

```sql
-- Tenant lookup (most common)
CREATE INDEX idx_tenant_slug ON Tenant(slug);

-- Tenant-scoped queries (critical for performance)
CREATE INDEX idx_patient_tenant ON Patient(tenantId);
CREATE INDEX idx_appointment_tenant ON Appointment(tenantId);

-- Membership lookups
CREATE INDEX idx_membership_tenant ON TenantMembership(tenantId);
CREATE INDEX idx_membership_user ON TenantMembership(userId);
```

---

## Security Model

### Data Isolation

**Layer 1: Middleware**
- Validates subdomain format
- Prevents invalid tenant access

**Layer 2: Route Layout**
- Validates tenant exists
- Checks user authentication
- Verifies membership

**Layer 3: Database Queries**
- Always includes `tenantId` filter
- Prevents cross-tenant data access

**Layer 4: Server Actions**
- Re-validates tenant access
- Checks user permissions
- Scopes all mutations

### Access Control

```
┌─────────────────────────────────────┐
│         Access Decision Tree        │
├─────────────────────────────────────┤
│  1. Is user authenticated?          │
│     NO → Redirect to /login         │
│     YES → Continue                  │
├─────────────────────────────────────┤
│  2. Does tenant exist?              │
│     NO → Show 404                   │
│     YES → Continue                  │
├─────────────────────────────────────┤
│  3. Is user a member?               │
│     NO → Show /no-access            │
│     YES → Continue                  │
├─────────────────────────────────────┤
│  4. Check role for action           │
│     Owner → Full access             │
│     Admin → Most actions            │
│     Member → Limited actions        │
└─────────────────────────────────────┘
```

### Password Security

- **Hashing**: bcrypt with cost factor 12
- **Storage**: Never plain text
- **Verification**: Constant-time comparison
- **Reset**: (To be implemented)

---

## Scalability Considerations

### Current Limitations

1. **Single Database**
   - All tenants share one database
   - Limited by database connection pool
   - **Solution**: Connection pooling, read replicas

2. **Synchronous Tenant Lookup**
   - Every request queries database
   - **Solution**: Redis cache for tenant data

3. **No CDN for Static Assets**
   - All assets served from app
   - **Solution**: Vercel CDN (automatic)

### Scaling Strategies

**Phase 1: Optimize Current Setup**
- Add Redis cache for tenant lookups
- Implement database connection pooling
- Add read replicas for queries

**Phase 2: Horizontal Scaling**
- Multiple app instances
- Load balancer with session affinity
- Shared Redis for sessions

**Phase 3: Database Sharding**
- Split tenants across databases
- Route based on tenant ID
- Maintain single codebase

### Performance Optimizations

1. **Tenant Caching**
   ```typescript
   // Cache tenant data (5 min TTL)
   const tenant = await redis.get(`tenant:${slug}`);
   if (!tenant) {
     tenant = await db.tenant.findUnique({ where: { slug } });
     await redis.setex(`tenant:${slug}`, 300, tenant);
   }
   ```

2. **Query Optimization**
   - Always use indexes
   - Limit result sets
   - Use pagination

3. **Edge Caching**
   - Cache public pages at edge
   - Invalidate on tenant updates

---

## Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Framework | Next.js 16 | React framework with App Router |
| Language | TypeScript | Type safety |
| Database | Prisma ORM | Database abstraction |
| Database | SQLite/PostgreSQL | Data storage |
| Auth | NextAuth v5 | Authentication |
| Styling | Tailwind CSS | Utility-first CSS |
| Password | bcryptjs | Password hashing |

---

## Future Enhancements

1. **Custom Domains**
   - Allow tenants to use their own domain
   - `app.clinic.com` → tenant subdomain

2. **Tenant Switching UI**
   - Dropdown to switch between tenants
   - Maintain session across switches

3. **Advanced Permissions**
   - Granular permissions per feature
   - Role templates

4. **Analytics**
   - Per-tenant analytics
   - Usage tracking

5. **Multi-Region**
   - Deploy to multiple regions
   - Route to nearest region

---

**This architecture is designed for scalability, security, and maintainability.**
