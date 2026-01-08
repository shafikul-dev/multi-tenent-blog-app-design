import { PrismaClient } from '@prisma/client';

// Prevent multiple instances of Prisma Client in development
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' 
    ? ['query', 'error', 'warn'] 
    : ['error'],
});

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

// Helper to scope queries to current tenant
// Use this in server components and server actions
export function withTenantScope(tenantId: string) {
  return {
    where: {
      tenantId,
    },
  };
}

// Type-safe tenant-scoped create helper
export function tenantCreate<T extends { tenantId: string }>(
  tenantId: string,
  data: Omit<T, 'tenantId'>
): T {
  return {
    ...data,
    tenantId,
  } as T;
}
