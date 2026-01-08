'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db/client';
import { requireTenant, getCurrentMembership } from './get-tenant';

// Type for creating a new tenant
interface CreateTenantInput {
  name: string;
  slug: string;
  ownerId: string;
}

// Type for updating tenant settings
interface UpdateTenantInput {
  name?: string;
  settings?: Record<string, unknown>;
}

/**
 * Create a new tenant and add the creator as owner
 */
export async function createTenant(input: CreateTenantInput) {
  const { name, slug, ownerId } = input;

  // Validate slug format
  const slugRegex = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;
  if (!slugRegex.test(slug)) {
    throw new Error('Invalid slug format. Use lowercase letters, numbers, and hyphens.');
  }

  // Check if slug is already taken
  const existing = await prisma.tenant.findUnique({
    where: { slug },
  });

  if (existing) {
    throw new Error('This subdomain is already taken.');
  }

  // Create tenant and membership in a transaction
  const tenant = await prisma.$transaction(async (tx) => {
    const newTenant = await tx.tenant.create({
      data: {
        name,
        slug,
        settings: '{}', // JSON stored as string for SQLite
      },
    });

    await tx.tenantMembership.create({
      data: {
        tenantId: newTenant.id,
        userId: ownerId,
        role: 'owner',
      },
    });

    return newTenant;
  });

  return {
    id: tenant.id,
    slug: tenant.slug,
    name: tenant.name,
  };
}

/**
 * Update current tenant's settings (requires admin or owner role)
 */
export async function updateTenant(input: UpdateTenantInput, userId: string) {
  const tenant = await requireTenant();
  const membership = await getCurrentMembership(userId);

  if (!membership || !['owner', 'admin'].includes(membership.role)) {
    throw new Error('You do not have permission to update this tenant.');
  }

  // Settings stored as JSON string in SQLite
  const currentSettings = tenant.settings as Record<string, unknown> || {};
  
  const updateData: { name?: string; settings?: string } = {};
  
  if (input.name) {
    updateData.name = input.name;
  }
  
  if (input.settings) {
    // Stringify for SQLite storage
    updateData.settings = JSON.stringify({
      ...currentSettings,
      ...input.settings,
    });
  }

  const updated = await prisma.tenant.update({
    where: { id: tenant.id },
    data: updateData,
  });

  revalidatePath('/');
  
  return {
    id: updated.id,
    slug: updated.slug,
    name: updated.name,
  };
}

/**
 * Invite a user to the current tenant
 */
export async function inviteUserToTenant(
  email: string,
  role: 'admin' | 'member',
  inviterId: string
) {
  const tenant = await requireTenant();
  const inviterMembership = await getCurrentMembership(inviterId);

  // Check inviter permissions
  if (!inviterMembership || !['owner', 'admin'].includes(inviterMembership.role)) {
    throw new Error('You do not have permission to invite users.');
  }

  // Owners can only be set by other owners
  if (role === 'admin' && inviterMembership.role !== 'owner') {
    throw new Error('Only owners can invite admins.');
  }

  // Find or check user exists
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    // In a real app, you would send an invitation email here
    throw new Error('User not found. Please ask them to sign up first.');
  }

  // Check if already a member
  const existingMembership = await prisma.tenantMembership.findUnique({
    where: {
      userId_tenantId: {
        userId: user.id,
        tenantId: tenant.id,
      },
    },
  });

  if (existingMembership) {
    throw new Error('User is already a member of this tenant.');
  }

  // Create membership
  await prisma.tenantMembership.create({
    data: {
      tenantId: tenant.id,
      userId: user.id,
      role,
    },
  });

  revalidatePath('/settings/members');
  
  return { success: true };
}

/**
 * Remove a user from the current tenant
 */
export async function removeUserFromTenant(
  userIdToRemove: string,
  removerId: string
) {
  const tenant = await requireTenant();
  const removerMembership = await getCurrentMembership(removerId);

  if (!removerMembership || !['owner', 'admin'].includes(removerMembership.role)) {
    throw new Error('You do not have permission to remove users.');
  }

  // Check membership of user to remove
  const membershipToRemove = await prisma.tenantMembership.findUnique({
    where: {
      userId_tenantId: {
        userId: userIdToRemove,
        tenantId: tenant.id,
      },
    },
  });

  if (!membershipToRemove) {
    throw new Error('User is not a member of this tenant.');
  }

  // Prevent removing the last owner
  if (membershipToRemove.role === 'owner') {
    const ownerCount = await prisma.tenantMembership.count({
      where: {
        tenantId: tenant.id,
        role: 'owner',
      },
    });

    if (ownerCount <= 1) {
      throw new Error('Cannot remove the last owner. Transfer ownership first.');
    }
  }

  // Admins cannot remove owners
  if (membershipToRemove.role === 'owner' && removerMembership.role !== 'owner') {
    throw new Error('Only owners can remove other owners.');
  }

  await prisma.tenantMembership.delete({
    where: { id: membershipToRemove.id },
  });

  revalidatePath('/settings/members');
  
  return { success: true };
}

/**
 * Update a user's role in the current tenant
 */
export async function updateMemberRole(
  userId: string,
  newRole: 'owner' | 'admin' | 'member',
  updaterId: string
) {
  const tenant = await requireTenant();
  const updaterMembership = await getCurrentMembership(updaterId);

  if (!updaterMembership || updaterMembership.role !== 'owner') {
    throw new Error('Only owners can change member roles.');
  }

  const membershipToUpdate = await prisma.tenantMembership.findUnique({
    where: {
      userId_tenantId: {
        userId,
        tenantId: tenant.id,
      },
    },
  });

  if (!membershipToUpdate) {
    throw new Error('User is not a member of this tenant.');
  }

  // Prevent demoting the last owner
  if (membershipToUpdate.role === 'owner' && newRole !== 'owner') {
    const ownerCount = await prisma.tenantMembership.count({
      where: {
        tenantId: tenant.id,
        role: 'owner',
      },
    });

    if (ownerCount <= 1) {
      throw new Error('Cannot demote the last owner. Promote another owner first.');
    }
  }

  await prisma.tenantMembership.update({
    where: { id: membershipToUpdate.id },
    data: { role: newRole },
  });

  revalidatePath('/settings/members');
  
  return { success: true };
}
