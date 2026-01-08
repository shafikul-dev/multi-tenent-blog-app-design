import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Hash passwords using bcrypt (industry standard)
  const demoPasswordHash = await bcrypt.hash('demo123', 12);
  const adminPasswordHash = await bcrypt.hash('admin123', 12);

  // Create demo users with hashed passwords
  const user1 = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: { passwordHash: demoPasswordHash }, // Update password hash on re-seed
    create: {
      email: 'demo@example.com',
      name: 'Demo User',
      passwordHash: demoPasswordHash,
    },
  });

  const user2 = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: { passwordHash: adminPasswordHash },
    create: {
      email: 'admin@example.com',
      name: 'Admin User',
      passwordHash: adminPasswordHash,
    },
  });

  console.log('✓ Created users:', user1.email, user2.email);

  // Create demo tenants (settings stored as JSON string for SQLite)
  const clinic1 = await prisma.tenant.upsert({
    where: { slug: 'demo-clinic' },
    update: {},
    create: {
      name: 'Demo Clinic',
      slug: 'demo-clinic',
      settings: JSON.stringify({
        theme: {
          primaryColor: '#4F46E5',
        },
      }),
    },
  });

  const clinic2 = await prisma.tenant.upsert({
    where: { slug: 'smith-clinic' },
    update: {},
    create: {
      name: 'Smith Family Clinic',
      slug: 'smith-clinic',
      settings: JSON.stringify({
        theme: {
          primaryColor: '#059669',
        },
      }),
    },
  });

  console.log('✓ Created tenants:', clinic1.slug, clinic2.slug);

  // Create memberships
  // User 1 is owner of clinic1 and member of clinic2
  await prisma.tenantMembership.upsert({
    where: {
      userId_tenantId: {
        userId: user1.id,
        tenantId: clinic1.id,
      },
    },
    update: {},
    create: {
      userId: user1.id,
      tenantId: clinic1.id,
      role: 'owner',
    },
  });

  await prisma.tenantMembership.upsert({
    where: {
      userId_tenantId: {
        userId: user1.id,
        tenantId: clinic2.id,
      },
    },
    update: {},
    create: {
      userId: user1.id,
      tenantId: clinic2.id,
      role: 'member',
    },
  });

  // User 2 is owner of clinic2
  await prisma.tenantMembership.upsert({
    where: {
      userId_tenantId: {
        userId: user2.id,
        tenantId: clinic2.id,
      },
    },
    update: {},
    create: {
      userId: user2.id,
      tenantId: clinic2.id,
      role: 'owner',
    },
  });

  console.log('✓ Created memberships');

  // Create some sample patients
  await prisma.patient.upsert({
    where: {
      tenantId_email: {
        tenantId: clinic1.id,
        email: 'john.doe@email.com',
      },
    },
    update: {},
    create: {
      tenantId: clinic1.id,
      name: 'John Doe',
      email: 'john.doe@email.com',
      phone: '+1-555-0101',
    },
  });

  await prisma.patient.upsert({
    where: {
      tenantId_email: {
        tenantId: clinic1.id,
        email: 'jane.smith@email.com',
      },
    },
    update: {},
    create: {
      tenantId: clinic1.id,
      name: 'Jane Smith',
      email: 'jane.smith@email.com',
      phone: '+1-555-0102',
    },
  });

  console.log('✓ Created sample patients');

  console.log('');
  console.log('🎉 Seed completed successfully!');
  console.log('');
  console.log('Test credentials:');
  console.log('  Email: demo@example.com');
  console.log('  Password: demo123');
  console.log('');
  console.log('Test URLs:');
  console.log('  http://demo-clinic.lvh.me:3000');
  console.log('  http://smith-clinic.lvh.me:3000');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
