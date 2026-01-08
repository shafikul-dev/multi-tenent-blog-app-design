'use client';

import { createContext, useContext, ReactNode } from 'react';

// Tenant type definition
export interface Tenant {
  id: string;
  slug: string;
  name: string;
  settings: TenantSettings;
  createdAt: Date;
}

export interface TenantSettings {
  theme?: {
    primaryColor?: string;
    logo?: string;
  };
  features?: {
    [key: string]: boolean;
  };
  [key: string]: unknown;
}

// Membership type for cross-tenant auth
export interface TenantMembership {
  id: string;
  tenantId: string;
  userId: string;
  role: 'owner' | 'admin' | 'member';
  tenant: Tenant;
}

// Context value type
interface TenantContextValue {
  tenant: Tenant;
  membership: TenantMembership | null;
  isLoading: boolean;
}

// Create the context
const TenantContext = createContext<TenantContextValue | null>(null);

// Provider props
interface TenantProviderProps {
  tenant: Tenant;
  membership?: TenantMembership | null;
  children: ReactNode;
}

/**
 * TenantProvider - Wraps the application with tenant context
 * 
 * Usage:
 * ```tsx
 * <TenantProvider tenant={tenantData} membership={membershipData}>
 *   <App />
 * </TenantProvider>
 * ```
 */
export function TenantProvider({ 
  tenant, 
  membership = null, 
  children 
}: TenantProviderProps) {
  return (
    <TenantContext.Provider value={{ tenant, membership, isLoading: false }}>
      {children}
    </TenantContext.Provider>
  );
}

/**
 * useTenant - Hook to access current tenant context
 * 
 * @throws Error if used outside of TenantProvider
 * 
 * Usage:
 * ```tsx
 * const { tenant, membership } = useTenant();
 * console.log(tenant.name); // "Clinic 1"
 * ```
 */
export function useTenant(): TenantContextValue {
  const context = useContext(TenantContext);
  
  if (!context) {
    throw new Error(
      'useTenant must be used within a TenantProvider. ' +
      'Make sure your component is wrapped in (tenant)/layout.tsx'
    );
  }
  
  return context;
}

/**
 * useTenantSlug - Convenience hook to get just the tenant slug
 */
export function useTenantSlug(): string {
  const { tenant } = useTenant();
  return tenant.slug;
}

/**
 * useTenantRole - Get current user's role in the tenant
 */
export function useTenantRole(): TenantMembership['role'] | null {
  const { membership } = useTenant();
  return membership?.role ?? null;
}

/**
 * useHasPermission - Check if user has specific role or higher
 */
export function useHasPermission(requiredRole: TenantMembership['role']): boolean {
  const role = useTenantRole();
  
  if (!role) return false;
  
  const roleHierarchy: Record<TenantMembership['role'], number> = {
    owner: 3,
    admin: 2,
    member: 1,
  };
  
  return roleHierarchy[role] >= roleHierarchy[requiredRole];
}
