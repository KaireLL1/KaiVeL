import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/profile', '/auth/', '/chat'] }],
    sitemap: 'https://kaivel.kairel.my.id/sitemap.xml',
    host: 'https://kaivel.kairel.my.id',
  }
}
