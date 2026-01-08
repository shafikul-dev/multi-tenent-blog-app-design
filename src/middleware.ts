import { NextRequest, NextResponse } from 'next/server';

// Reserved subdomains that should not be treated as tenant slugs
const RESERVED_SUBDOMAINS = ['www', 'api', 'admin', 'app', 'dashboard'];

// Validate subdomain format (alphanumeric, hyphens, 3-63 chars)
function isValidSubdomain(subdomain: string): boolean {
  const regex = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;
  return regex.test(subdomain) && !subdomain.includes('--');
}

// Extract subdomain from hostname
function extractSubdomain(hostname: string): string | null {
  // Remove port if present
  const host = hostname.split(':')[0];

  // Handle localhost development
  if (host.includes('localhost') || host.includes('lvh.me')) {
    const parts = host.split('.');
    // clinic1.localhost or clinic1.lvh.me
    if (parts.length >= 2) {
      const subdomain = parts[0];
      // Skip if it's just 'localhost' or 'lvh'
      if (subdomain === 'localhost' || subdomain === 'lvh') {
        return null;
      }
      return subdomain;
    }
    return null;
  }

  // Handle nip.io (clinic1.127.0.0.1.nip.io)
  if (host.includes('nip.io')) {
    const parts = host.split('.');
    if (parts.length >= 5) {
      return parts[0];
    }
    return null;
  }

  // Handle production domains (clinic1.yourapp.com)
  const parts = host.split('.');
  if (parts.length >= 3) {
    return parts[0];
  }

  return null;
}

export async function middleware(request: NextRequest) {
  const hostname = request.headers.get('host') || '';
  const subdomain = extractSubdomain(hostname);

  // No subdomain - serve marketing site or main app
  if (!subdomain) {
    return NextResponse.next();
  }

  // Reserved subdomain - skip tenant logic
  if (RESERVED_SUBDOMAINS.includes(subdomain.toLowerCase())) {
    return NextResponse.next();
  }

  // Validate subdomain format
  if (!isValidSubdomain(subdomain)) {
    return NextResponse.redirect(new URL('/invalid-tenant', request.url));
  }

  // TODO: In production, validate tenant exists via edge-compatible method
  // Options:
  // 1. Vercel KV / Upstash Redis for fast lookup
  // 2. Edge-compatible database query
  // 3. In-memory cache with revalidation
  // For now, we pass the subdomain and let the app validate

  // Clone the request headers and add tenant information
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-tenant-slug', subdomain);
  requestHeaders.set('x-tenant-host', hostname);

  // Create response with modified headers
  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  // Also set response headers for client-side access if needed
  response.headers.set('x-tenant-slug', subdomain);

  return response;
}

// Configure which paths the middleware runs on
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
