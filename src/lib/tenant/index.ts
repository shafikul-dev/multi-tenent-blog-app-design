// Client-safe exports only
// Server-only functions should be imported directly from their files

export {
  TenantProvider,
  useTenant,
  useTenantSlug,
  useTenantRole,
  useHasPermission,
  type Tenant,
  type TenantMembership,
  type TenantSettings,
} from './context';

// Note: Server-only exports should be imported directly:
// import { getTenantSlug, getCurrentTenant, ... } from '@/lib/tenant/get-tenant';
// import { createTenant, updateTenant, ... } from '@/lib/tenant/actions';
