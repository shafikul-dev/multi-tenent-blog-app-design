import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable experimental features for better subdomain handling
  experimental: {
    // Server actions are stable in Next.js 14+
  },

  // Configure allowed image domains if needed
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.googleusercontent.com',
      },
    ],
  },

  // Headers for security
  async headers() {
    return [
      {
        // Apply to all routes
        source: '/:path*',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
    ];
  },

  // Rewrites for subdomain handling (alternative approach)
  // Uncomment if you want to use path-based routing internally
  /*
  async rewrites() {
    return {
      beforeFiles: [
        // Rewrite subdomain requests to a dynamic route
        {
          source: '/:path*',
          has: [
            {
              type: 'host',
              value: '(?<tenant>[^.]+)\\.lvh\\.me',
            },
          ],
          destination: '/tenant/:tenant/:path*',
        },
        {
          source: '/:path*',
          has: [
            {
              type: 'host',
              value: '(?<tenant>[^.]+)\\.localhost',
            },
          ],
          destination: '/tenant/:tenant/:path*',
        },
      ],
    };
  },
  */
};

export default nextConfig;
