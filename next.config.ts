import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.shinigami.gg' },
      { protocol: 'https', hostname: 'cdn.shngm.id' },
      { protocol: 'https', hostname: 'assets.shngm.id' },
      { protocol: 'https', hostname: 'storage.shngm.id' },
      { protocol: 'https', hostname: 'delivery.shngm.id' },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ]
  },
}

export default nextConfig
