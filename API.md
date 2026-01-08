# API Documentation

Complete API reference for the multi-tenant application.

---

## Table of Contents

1. [Authentication APIs](#authentication-apis)
2. [Tenant APIs](#tenant-apis)
3. [Server Actions](#server-actions)
4. [Hooks & Utilities](#hooks--utilities)
5. [Error Handling](#error-handling)

---

## Authentication APIs

### NextAuth Endpoints

All authentication is handled by NextAuth v5. Base path: `/api/auth`

#### GET `/api/auth/providers`

Get available authentication providers.

**Response:**
```json
{
  "credentials": {
    "id": "credentials",
    "name": "Credentials",
    "type": "credentials"
  },
  "google": {
    "id": "google",
    "name": "Google",
    "type": "oauth"
  }
}
```

#### POST `/api/auth/callback/credentials`

Authenticate with email and password.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "csrfToken": "csrf-token-from-csrf-endpoint"
}
```

**Response:**
- Success: 200, sets `authjs.session-token` cookie
- Failure: 200 with error in response body

#### GET `/api/auth/csrf`

Get CSRF token for form submissions.

**Response:**
```json
{
  "csrfToken": "abc123..."
}
```

---

## Tenant APIs

### POST `/api/auth/signup`

Create a new user account and tenant.

**Request Body:**
```typescript
{
  name: string;           // User's full name
  email: string;          // User's email (will be normalized to lowercase)
  password: string;       // Min 8 characters
  clinicName: string;     // Name of the clinic/tenant
  clinicSlug: string;     // Subdomain slug (alphanumeric + hyphens)
}
```

**Example:**
```json
{
  "name": "Dr. John Smith",
  "email": "john@example.com",
  "password": "securepass123",
  "clinicName": "Smith Family Clinic",
  "clinicSlug": "smith-clinic"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "user": {
    "id": "clxxx...",
    "email": "john@example.com",
    "name": "Dr. John Smith"
  },
  "tenant": {
    "id": "clxxx...",
    "slug": "smith-clinic",
    "name": "Smith Family Clinic"
  }
}
```

**Error Responses:**

**400 Bad Request:**
```json
{
  "error": "All fields are required"
}
```

**400 Bad Request (Invalid Password):**
```json
{
  "error": "Password must be at least 8 characters long"
}
```

**400 Bad Request (Invalid Slug):**
```json
{
  "error": "Invalid subdomain format. Use lowercase letters, numbers, and hyphens."
}
```

**409 Conflict (Email Taken):**
```json
{
  "error": "Email is already registered"
}
```

**409 Conflict (Slug Taken):**
```json
{
  "error": "This subdomain is already taken"
}
```

---

## Server Actions

### Tenant Management

#### `createTenant(input)`

Create a new tenant (typically used during signup).

**Location:** `src/lib/tenant/actions.ts`

**Type:**
```typescript
interface CreateTenantInput {
  name: string;
  slug: string;
  ownerId: string;
}

async function createTenant(input: CreateTenantInput): Promise<{
  id: string;
  slug: string;
  name: string;
}>
```

**Example:**
```typescript
import { createTenant } from '@/lib/tenant/actions';

const tenant = await createTenant({
  name: 'My Clinic',
  slug: 'my-clinic',
  ownerId: userId,
});
```

**Throws:**
- `Error('Invalid slug format...')` - Invalid subdomain format
- `Error('This subdomain is already taken.')` - Slug conflict

#### `updateTenant(input, userId)`

Update tenant settings (requires admin or owner role).

**Type:**
```typescript
interface UpdateTenantInput {
  name?: string;
  settings?: Record<string, unknown>;
}

async function updateTenant(
  input: UpdateTenantInput,
  userId: string
): Promise<{
  id: string;
  slug: string;
  name: string;
}>
```

**Example:**
```typescript
import { updateTenant } from '@/lib/tenant/actions';

await updateTenant(
  { name: 'New Clinic Name' },
  userId
);
```

**Throws:**
- `Error('You do not have permission...')` - Insufficient permissions

#### `updateTenantSettings(input, userId)`

Update tenant settings from settings page.

**Location:** `src/app/(tenant)/settings/actions.ts`

**Type:**
```typescript
interface UpdateTenantInput {
  name?: string;
  settings?: Record<string, unknown>;
}

async function updateTenantSettings(
  input: UpdateTenantInput,
  userId: string
): Promise<{
  id: string;
  slug: string;
  name: string;
}>
```

### User Management

#### `inviteUserToTenant(email, role, inviterId)`

Invite a user to the current tenant.

**Type:**
```typescript
async function inviteUserToTenant(
  email: string,
  role: 'admin' | 'member',
  inviterId: string
): Promise<{ success: true }>
```

**Example:**
```typescript
import { inviteUserToTenant } from '@/lib/tenant/actions';

await inviteUserToTenant(
  'newuser@example.com',
  'admin',
  currentUserId
);
```

**Throws:**
- `Error('You do not have permission...')` - Not admin/owner
- `Error('Only owners can invite admins.')` - Member trying to invite admin
- `Error('User not found...')` - User doesn't exist
- `Error('User is already a member...')` - Already a member

#### `removeUserFromTenant(userIdToRemove, removerId)`

Remove a user from the current tenant.

**Type:**
```typescript
async function removeUserFromTenant(
  userIdToRemove: string,
  removerId: string
): Promise<{ success: true }>
```

**Throws:**
- `Error('You do not have permission...')` - Not admin/owner
- `Error('Cannot remove the last owner...')` - Last owner protection
- `Error('Only owners can remove other owners.')` - Admin trying to remove owner

#### `updateMemberRole(userId, newRole, updaterId)`

Update a user's role in the current tenant.

**Type:**
```typescript
async function updateMemberRole(
  userId: string,
  newRole: 'owner' | 'admin' | 'member',
  updaterId: string
): Promise<{ success: true }>
```

**Throws:**
- `Error('Only owners can change member roles.')` - Not owner
- `Error('Cannot demote the last owner...')` - Last owner protection

---

## Hooks & Utilities

### Client-Side Hooks

#### `useTenant()`

Get current tenant and membership data.

**Location:** `src/lib/tenant/context.tsx`

**Returns:**
```typescript
{
  tenant: {
    id: string;
    slug: string;
    name: string;
    settings: TenantSettings;
    createdAt: Date;
  };
  membership: {
    id: string;
    tenantId: string;
    userId: string;
    role: 'owner' | 'admin' | 'member';
    tenant: Tenant;
  } | null;
  isLoading: boolean;
}
```

**Example:**
```typescript
'use client';

import { useTenant } from '@/lib/tenant';

export function MyComponent() {
  const { tenant, membership } = useTenant();
  
  return (
    <div>
      <h1>{tenant.name}</h1>
      <p>Your role: {membership?.role}</p>
    </div>
  );
}
```

**Throws:**
- `Error('useTenant must be used within TenantProvider')` - Not in tenant route

#### `useTenantSlug()`

Get just the tenant slug.

**Returns:** `string`

**Example:**
```typescript
const slug = useTenantSlug(); // "demo-clinic"
```

#### `useTenantRole()`

Get current user's role in the tenant.

**Returns:** `'owner' | 'admin' | 'member' | null`

**Example:**
```typescript
const role = useTenantRole(); // "owner"
```

#### `useHasPermission(requiredRole)`

Check if user has required role or higher.

**Type:**
```typescript
function useHasPermission(
  requiredRole: 'owner' | 'admin' | 'member'
): boolean
```

**Example:**
```typescript
const canEdit = useHasPermission('admin'); // true if owner or admin
```

### Server-Side Utilities

#### `getTenantSlug()`

Get tenant slug from request headers.

**Location:** `src/lib/tenant/get-tenant.ts`

**Returns:** `Promise<string | null>`

**Example:**
```typescript
import { getTenantSlug } from '@/lib/tenant/get-tenant';

const slug = await getTenantSlug(); // "demo-clinic" or null
```

#### `getCurrentTenant()`

Get current tenant (returns null if not found).

**Returns:** `Promise<Tenant | null>`

**Example:**
```typescript
import { getCurrentTenant } from '@/lib/tenant/get-tenant';

const tenant = await getCurrentTenant();
if (!tenant) {
  // Handle no tenant
}
```

#### `requireTenant()`

Get current tenant (throws if not found).

**Returns:** `Promise<Tenant>`

**Example:**
```typescript
import { requireTenant } from '@/lib/tenant/get-tenant';

const tenant = await requireTenant(); // Throws if tenant not found
```

**Throws:**
- `Error('Tenant not found')` - Tenant doesn't exist

#### `getCurrentMembership(userId)`

Get user's membership in the current tenant.

**Type:**
```typescript
async function getCurrentMembership(
  userId: string
): Promise<TenantMembership | null>
```

**Example:**
```typescript
import { getCurrentMembership } from '@/lib/tenant/get-tenant';
import { auth } from '@/lib/auth';

const session = await auth();
const membership = await getCurrentMembership(session.user.id);
```

#### `hasAccessToTenant(userId)`

Check if user has access to current tenant.

**Type:**
```typescript
async function hasAccessToTenant(
  userId: string
): Promise<boolean>
```

#### `getUserTenants(userId)`

Get all tenants a user has access to.

**Type:**
```typescript
async function getUserTenants(
  userId: string
): Promise<TenantMembership[]>
```

**Example:**
```typescript
import { getUserTenants } from '@/lib/tenant/get-tenant';

const tenants = await getUserTenants(userId);
// Returns array of memberships with tenant data
```

### Auth Utilities

#### `hashPassword(password)`

Hash a password using bcrypt.

**Location:** `src/lib/auth/index.ts`

**Type:**
```typescript
async function hashPassword(
  password: string
): Promise<string>
```

**Example:**
```typescript
import { hashPassword } from '@/lib/auth';

const hashed = await hashPassword('mypassword');
// Returns: "$2b$12$..."
```

#### `verifyPassword(password, hashedPassword)`

Verify a password against a hash.

**Type:**
```typescript
async function verifyPassword(
  password: string,
  hashedPassword: string
): Promise<boolean>
```

**Example:**
```typescript
import { verifyPassword } from '@/lib/auth';

const isValid = await verifyPassword('mypassword', hashedPassword);
```

#### `auth()`

Get current session (server-side).

**Location:** `src/lib/auth/index.ts`

**Returns:** `Promise<Session | null>`

**Example:**
```typescript
import { auth } from '@/lib/auth';

const session = await auth();
if (session?.user) {
  const userId = session.user.id;
}
```

---

## Error Handling

### Common Error Types

#### Authentication Errors

```typescript
// Missing session
if (!session) {
  redirect('/login');
}

// Invalid credentials
// NextAuth returns null from authorize() callback
```

#### Tenant Errors

```typescript
// Tenant not found
try {
  const tenant = await requireTenant();
} catch (error) {
  // Handle: Tenant doesn't exist
  notFound();
}

// No access
const membership = await getCurrentMembership(userId);
if (!membership) {
  redirect('/no-access');
}
```

#### Permission Errors

```typescript
// Insufficient permissions
if (membership?.role !== 'owner') {
  throw new Error('Only owners can perform this action');
}
```

### Error Response Format

**API Routes:**
```json
{
  "error": "Error message here"
}
```

**Server Actions:**
```typescript
// Throws Error with message
throw new Error('User-friendly error message');
```

---

## Rate Limiting

Currently not implemented. Recommended for production:

- Signup: 5 requests per hour per IP
- Login: 10 requests per 15 minutes per IP
- API endpoints: 100 requests per minute per user

---

## Versioning

Current version: **1.0.0**

API endpoints are stable. Breaking changes will be versioned.

---

## Testing

### Manual Testing

**Test Signup:**
```bash
curl -X POST http://lvh.me:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@test.com",
    "password": "test12345",
    "clinicName": "Test Clinic",
    "clinicSlug": "test-clinic"
  }'
```

**Test Login:**
```bash
# First get CSRF token
curl http://lvh.me:3000/api/auth/csrf

# Then login
curl -X POST http://lvh.me:3000/api/auth/callback/credentials \
  -H "Content-Type: application/json" \
  -d '{
    "email": "demo@example.com",
    "password": "demo123",
    "csrfToken": "token-from-csrf-endpoint"
  }'
```

---

**For more examples, see [FRONTEND_GUIDE.md](./FRONTEND_GUIDE.md)**
