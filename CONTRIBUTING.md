# Contributing Guide

Thank you for your interest in contributing to this multi-tenant application!

---

## Table of Contents

1. [Getting Started](#getting-started)
2. [Development Workflow](#development-workflow)
3. [Code Standards](#code-standards)
4. [Testing Guidelines](#testing-guidelines)
5. [Pull Request Process](#pull-request-process)

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Git
- Basic understanding of Next.js, TypeScript, and Prisma

### Setup

1. **Fork the repository**

2. **Clone your fork**
   ```bash
   git clone https://github.com/your-username/subdomian.git
   cd subdomian
   ```

3. **Install dependencies**
   ```bash
   npm install
   ```

4. **Set up environment**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

5. **Set up database**
   ```bash
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```

6. **Start development server**
   ```bash
   npm run dev
   ```

---

## Development Workflow

### Branch Naming

Use descriptive branch names:

- `feature/patient-management` - New features
- `fix/login-csrf-issue` - Bug fixes
- `docs/update-readme` - Documentation
- `refactor/auth-flow` - Code refactoring

### Commit Messages

Follow conventional commits:

```
feat: add patient search functionality
fix: resolve CSRF token issue in login
docs: update API documentation
refactor: simplify tenant context provider
test: add tests for tenant actions
```

### Workflow Steps

1. **Create a branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes**
   - Write code
   - Add tests if applicable
   - Update documentation

3. **Test locally**
   ```bash
   npm run build
   npm run lint
   ```

4. **Commit changes**
   ```bash
   git add .
   git commit -m "feat: your commit message"
   ```

5. **Push to your fork**
   ```bash
   git push origin feature/your-feature-name
   ```

6. **Create Pull Request**

---

## Code Standards

### TypeScript

- Use TypeScript strict mode
- Define types for all function parameters and returns
- Avoid `any` type - use `unknown` if needed
- Use interfaces for object shapes

**Good:**
```typescript
interface Patient {
  id: string;
  name: string;
  email: string | null;
}

function getPatient(id: string): Promise<Patient | null> {
  // ...
}
```

**Bad:**
```typescript
function getPatient(id: any): any {
  // ...
}
```

### React Components

- Use Server Components by default
- Add `'use client'` only when needed
- Use TypeScript for props
- Extract reusable logic to hooks

**Good:**
```typescript
// Server Component
export default async function PatientsPage() {
  const tenant = await requireTenant();
  const patients = await getPatients(tenant.id);
  return <PatientsList patients={patients} />;
}

// Client Component (only when needed)
'use client';

interface PatientsListProps {
  patients: Patient[];
}

export function PatientsList({ patients }: PatientsListProps) {
  // ...
}
```

### Database Queries

**CRITICAL: Always scope by tenantId!**

**Good:**
```typescript
const patients = await prisma.patient.findMany({
  where: {
    tenantId: tenant.id, // Always include!
    name: { contains: search },
  },
});
```

**Bad:**
```typescript
// ❌ Data leak - returns all patients!
const patients = await prisma.patient.findMany({
  where: { name: { contains: search } },
});
```

### Error Handling

- Use descriptive error messages
- Validate input before processing
- Handle edge cases

**Good:**
```typescript
if (!email || !password) {
  throw new Error('Email and password are required');
}

const user = await prisma.user.findUnique({ where: { email } });
if (!user) {
  // Don't reveal if user exists (security)
  throw new Error('Invalid credentials');
}
```

### File Organization

- Group related files together
- Use descriptive file names
- Follow Next.js App Router conventions

```
src/
├── app/
│   ├── (tenant)/
│   │   └── patients/
│   │       ├── page.tsx
│   │       ├── actions.ts
│   │       └── components/
│   └── api/
├── lib/
│   └── tenant/
└── components/
```

---

## Testing Guidelines

### Manual Testing Checklist

Before submitting PR, test:

- [ ] Login/logout works
- [ ] Can access tenant dashboard
- [ ] Data is scoped to correct tenant
- [ ] Role-based access works
- [ ] No data leaks between tenants
- [ ] Works on different subdomains
- [ ] Responsive design works
- [ ] No console errors

### Testing Multi-Tenancy

**Critical Tests:**

1. **Data Isolation**
   - Create data in tenant A
   - Verify it doesn't appear in tenant B
   - Check database queries include `tenantId`

2. **Cross-Subdomain Auth**
   - Login on `lvh.me:3000`
   - Access `clinic1.lvh.me:3000`
   - Should be logged in automatically

3. **Permission Checks**
   - Test as owner, admin, member
   - Verify access restrictions work

---

## Pull Request Process

### Before Submitting

1. **Update documentation**
   - README.md if needed
   - API.md for new endpoints
   - FRONTEND_GUIDE.md for new patterns

2. **Run checks**
   ```bash
   npm run build
   npm run lint
   npx tsc --noEmit
   ```

3. **Test thoroughly**
   - Test on multiple subdomains
   - Test different user roles
   - Test edge cases

### PR Description Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Tested locally
- [ ] Verified data isolation
- [ ] Tested different roles

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Comments added for complex code
- [ ] Documentation updated
- [ ] No new warnings
```

### Review Process

1. **Automated Checks**
   - Build must pass
   - Linting must pass
   - TypeScript must compile

2. **Code Review**
   - At least one approval required
   - Address all review comments
   - Keep PR focused (one feature/fix)

3. **Merge**
   - Squash and merge preferred
   - Delete branch after merge

---

## Security Guidelines

### Critical Rules

1. **Always scope queries by tenantId**
   ```typescript
   // ✅ Good
   where: { tenantId: tenant.id }
   
   // ❌ Bad - Security risk!
   where: { ... }
   ```

2. **Validate user permissions**
   ```typescript
   const membership = await getCurrentMembership(userId);
   if (membership?.role !== 'admin') {
     throw new Error('Unauthorized');
   }
   ```

3. **Never expose sensitive data**
   - Don't log passwords
   - Don't return password hashes
   - Sanitize error messages

4. **Validate input**
   ```typescript
   if (!email || !isValidEmail(email)) {
     throw new Error('Invalid email');
   }
   ```

---

## Common Issues

### "Tenant not found" in tests

**Solution:** Make sure you're using a valid subdomain in test URLs.

### TypeScript errors

**Solution:**
```bash
npm run db:generate  # Regenerate Prisma types
npx tsc --noEmit     # Check for errors
```

### Build fails

**Solution:**
```bash
rm -rf .next node_modules
npm install
npm run build
```

---

## Questions?

- Open an issue for bugs
- Start a discussion for questions
- Check existing documentation first

---

**Thank you for contributing! 🎉**
