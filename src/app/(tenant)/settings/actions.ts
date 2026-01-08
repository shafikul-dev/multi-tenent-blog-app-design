'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db/client';
import { requireTenant, getCurrentMembership } from '@/lib/tenant/get-tenant';

interface UpdateTenantInput {
  name?: string;
  settings?: Record<string, unknown>;
}

export async function updateTenantSettings(input: UpdateTenantInput, userId: string) {
  const tenant = await requireTenant();
  const membership = await getCurrentMembership(userId);

  if (!membership || !['owner', 'admin'].includes(membership.role)) {
    throw new Error('You do not have permission to update this tenant.');
  }

  // Settings are stored as JSON string in SQLite
  const currentSettings = tenant.settings as Record<string, unknown> || {};
  
  const updateData: { name?: string; settings?: string } = {};
  
  if (input.name) {
    updateData.name = input.name;
  }
  
  if (input.settings) {
    // Stringify merged settings for SQLite storage
    updateData.settings = JSON.stringify({
      ...currentSettings,
      ...input.settings,
    });
  }

  const updated = await prisma.tenant.update({
    where: { id: tenant.id },
    data: updateData,
  });

  revalidatePath('/settings');
  
  return {
    id: updated.id,
    slug: updated.slug,
    name: updated.name,
  };
}
