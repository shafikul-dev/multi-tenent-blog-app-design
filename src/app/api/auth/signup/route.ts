import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db/client';
import { hashPassword } from '@/lib/auth';

interface SignupRequest {
  name: string;
  email: string;
  password: string;
  clinicName: string;
  clinicSlug: string;
}

export async function POST(request: Request) {
  try {
    const body: SignupRequest = await request.json();
    const { name, email, password, clinicName, clinicSlug } = body;

    // Validate required fields
    if (!name || !email || !password || !clinicName || !clinicSlug) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    // Validate password strength
    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters long' },
        { status: 400 }
      );
    }

    // Validate slug format
    const slugRegex = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;
    if (!slugRegex.test(clinicSlug)) {
      return NextResponse.json(
        { error: 'Invalid subdomain format. Use lowercase letters, numbers, and hyphens.' },
        { status: 400 }
      );
    }

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase();

    // Check if email is already taken
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'Email is already registered' },
        { status: 409 }
      );
    }

    // Check if subdomain is already taken
    const existingTenant = await prisma.tenant.findUnique({
      where: { slug: clinicSlug },
    });

    if (existingTenant) {
      return NextResponse.json(
        { error: 'This subdomain is already taken' },
        { status: 409 }
      );
    }

    // Hash password using bcrypt (industry standard)
    const passwordHash = await hashPassword(password);

    // Create user, tenant, and membership in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create user with normalized email
      const user = await tx.user.create({
        data: {
          name,
          email: normalizedEmail,
          passwordHash,
        },
      });

      // Create tenant (settings as JSON string for SQLite)
      const tenant = await tx.tenant.create({
        data: {
          name: clinicName,
          slug: clinicSlug,
          settings: '{}',
        },
      });

      // Create membership (owner role)
      await tx.tenantMembership.create({
        data: {
          userId: user.id,
          tenantId: tenant.id,
          role: 'owner',
        },
      });

      return { user, tenant };
    });

    return NextResponse.json({
      success: true,
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
      },
      tenant: {
        id: result.tenant.id,
        slug: result.tenant.slug,
        name: result.tenant.name,
      },
    });
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
