import { headers } from 'next/headers';
import { cache } from 'react';
import { prisma } from '@/lib/db/client';
import type { Tenant, TenantMembership } from './context';

/**
 * Get the tenant slug from request headers (set by middleware)
 * This is cached per-request using React's cache function
 */
export const getTenantSlug = cache(async (): Promise<string | null> => {
  const headersList = await headers();
  return headersList.get('x-tenant-slug');
});

/**
 * Get the current tenant from the database
 * Cached per-request to avoid duplicate queries
 */
export const getCurrentTenant = cache(async (): Promise<Tenant | null> => {
  const slug = await getTenantSlug();
  
  if (!slug) {
    return null;
  }

  try {
    const tenant = await prisma.tenant.findUnique({
      where: { slug },
    });

    if (!tenant) {
      return null;
    }

    // Parse settings from JSON string (SQLite stores as string)
    let settings: Tenant['settings'] = {};
    try {
      settings = typeof tenant.settings === 'string' 
        ? JSON.parse(tenant.settings) 
        : tenant.settings as Tenant['settings'];
    } catch {
      settings = {};
    }

    return {
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      settings,
      createdAt: tenant.createdAt,
    };
  } catch (error) {
    console.error('Error fetching tenant:', error);
    return null;
  }
});

/**
 * Get the current tenant or throw if not found
 * Use this when tenant is required (in tenant-scoped routes)
 */
export const requireTenant = cache(async (): Promise<Tenant> => {
  const tenant = await getCurrentTenant();
  
  if (!tenant) {
    throw new Error('Tenant not found');
  }
  
  return tenant;
});

/**
 * Get user's membership in the current tenant
 */
export const getCurrentMembership = cache(async (
  userId: string
): Promise<TenantMembership | null> => {
  const tenant = await getCurrentTenant();
  
  if (!tenant) {
    return null;
  }

  try {
    const membership = await prisma.tenantMembership.findUnique({
      where: {
        userId_tenantId: {
          userId,
          tenantId: tenant.id,
        },
      },
      include: {
        tenant: true,
      },
    });

    if (!membership) {
      return null;
    }

    // Parse settings from JSON string (SQLite stores as string)
    let tenantSettings: Tenant['settings'] = {};
    try {
      tenantSettings = typeof membership.tenant.settings === 'string'
        ? JSON.parse(membership.tenant.settings)
        : membership.tenant.settings as Tenant['settings'];
    } catch {
      tenantSettings = {};
    }

    return {
      id: membership.id,
      tenantId: membership.tenantId,
      userId: membership.userId,
      role: membership.role as TenantMembership['role'],
      tenant: {
        id: membership.tenant.id,
        slug: membership.tenant.slug,
        name: membership.tenant.name,
        settings: tenantSettings,
        createdAt: membership.tenant.createdAt,
      },
    };
  } catch (error) {
    console.error('Error fetching membership:', error);
    return null;
  }
});

/**
 * Check if user has access to the current tenant
 */
export async function hasAccessToTenant(userId: string): Promise<boolean> {
  const membership = await getCurrentMembership(userId);
  return membership !== null;
}

/**
 * Get all tenants a user has access to
 */
export async function getUserTenants(userId: string): Promise<TenantMembership[]> {
  try {
    const memberships = await prisma.tenantMembership.findMany({
      where: { userId },
      include: { tenant: true },
      orderBy: { tenant: { name: 'asc' } },
    });

  return memberships.map((m) => {
    // Parse settings from JSON string (SQLite stores as string)
    let settings: Tenant['settings'] = {};
    try {
      settings = typeof m.tenant.settings === 'string'
        ? JSON.parse(m.tenant.settings)
        : m.tenant.settings as Tenant['settings'];
    } catch {
      settings = {};
    }

    return {
      id: m.id,
      tenantId: m.tenantId,
      userId: m.userId,
      role: m.role as TenantMembership['role'],
      tenant: {
        id: m.tenant.id,
        slug: m.tenant.slug,
        name: m.tenant.name,
        settings,
        createdAt: m.tenant.createdAt,
      },
    };
  });
  } catch (error) {
    console.error('Error fetching user tenants:', error);
    return [];
  }
}
