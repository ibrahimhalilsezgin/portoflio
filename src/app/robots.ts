import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/api/cover'],
        disallow: ['/admin', '/api/'],
      },
      // AI crawlers — explicitly allow for GEO
      {
        userAgent: 'GPTBot',
        allow: ['/', '/api/cover'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'ChatGPT-User',
        allow: ['/', '/api/cover'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'Google-Extended',
        allow: ['/', '/api/cover'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'Amazonbot',
        allow: ['/', '/api/cover'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'anthropic-ai',
        allow: ['/', '/api/cover'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'ClaudeBot',
        allow: ['/', '/api/cover'],
        disallow: ['/admin', '/api/'],
      },
      {
        userAgent: 'PerplexityBot',
        allow: ['/', '/api/cover'],
        disallow: ['/admin', '/api/'],
      },
    ],
    sitemap: 'https://ibrahimhalilsezgin.com/sitemap.xml',
  };
}
