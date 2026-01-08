import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db/client';

// Extend the built-in session type
declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      image?: string | null;
    };
  }
}

// Get the root domain for cross-subdomain cookies
function getRootDomain(): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const url = new URL(appUrl);
  
  // For localhost development
  if (url.hostname === 'localhost' || url.hostname.endsWith('.lvh.me')) {
    return url.hostname.includes('.lvh.me') ? '.lvh.me' : 'localhost';
  }
  
  // For production: extract root domain (e.g., .yourapp.com)
  const parts = url.hostname.split('.');
  if (parts.length >= 2) {
    return '.' + parts.slice(-2).join('.');
  }
  
  return url.hostname;
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  // NOTE: Do NOT use PrismaAdapter with Credentials provider + JWT strategy
  // The adapter is designed for OAuth flows with database sessions.
  // For Credentials + JWT, we handle user lookup manually in the authorize callback.
  
  // Trust the host header (needed for cross-subdomain setups)
  trustHost: true,
  
  // Session configuration - JWT for cross-subdomain compatibility
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  
  // Cookie configuration for cross-subdomain auth
  cookies: {
    sessionToken: {
      name: 'authjs.session-token',
      options: {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        domain: getRootDomain(),
      },
    },
    callbackUrl: {
      name: 'authjs.callback-url',
      options: {
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        domain: getRootDomain(),
      },
    },
    csrfToken: {
      name: 'authjs.csrf-token',
      options: {
        httpOnly: false, // Must be false so client JS can read the token
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        domain: getRootDomain(),
      },
    },
  },
  
  // Auth providers
  providers: [
    // Google OAuth (optional)
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    
    // Credentials provider for email/password
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        // Validate input
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email as string;
        const password = credentials.password as string;

        // Find user by email
        const user = await prisma.user.findUnique({
          where: { email: email.toLowerCase() },
        });

        // User not found or no password set
        if (!user || !user.passwordHash) {
          // Don't reveal whether user exists (security best practice)
          return null;
        }

        // Verify password using bcrypt
        const isValidPassword = await bcrypt.compare(password, user.passwordHash);
        
        if (!isValidPassword) {
          return null;
        }

        // Return user object (this becomes the JWT payload via callbacks)
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        };
      },
    }),
  ],
  
  // Callbacks for JWT and session handling
  callbacks: {
    async jwt({ token, user }) {
      // On sign in, add user data to token
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.picture = user.image;
      }
      return token;
    },
    
    async session({ session, token }) {
      // Add user data from token to session
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
        session.user.name = token.name as string | null;
        session.user.image = token.picture as string | null;
      }
      return session;
    },
    
    async redirect({ url, baseUrl }) {
      // Handle cross-subdomain redirects
      if (url.startsWith('/')) {
        return `${baseUrl}${url}`;
      }
      
      // Allow redirects to same domain or subdomains
      try {
        const urlHost = new URL(url).host;
        const baseHost = new URL(baseUrl).host;
        const rootDomain = getRootDomain().replace(/^\./, '');
        
        if (urlHost.endsWith(rootDomain) || urlHost === baseHost) {
          return url;
        }
      } catch {
        // Invalid URL, fallback to base
      }
      
      return baseUrl;
    },
  },
  
  // Custom pages
  pages: {
    signIn: '/login',
    signOut: '/logout',
    error: '/auth/error',
  },
  
  // Enable debug in development
  debug: process.env.NODE_ENV === 'development',
});

// Helper function to hash passwords (use in signup routes)
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

// Helper function to verify passwords
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}
