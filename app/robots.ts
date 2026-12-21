import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const disallowed = ['/admin/', '/api/', '/checkout/']

  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: disallowed },
      { userAgent: 'OAI-SearchBot', allow: '/', disallow: disallowed },
      { userAgent: 'ChatGPT-User', allow: '/', disallow: disallowed },
      { userAgent: 'Claude-SearchBot', allow: '/', disallow: disallowed },
      { userAgent: 'PerplexityBot', allow: '/', disallow: disallowed },
    ],
    sitemap: 'https://www.zapatoscave.com/sitemap.xml',
  }
}