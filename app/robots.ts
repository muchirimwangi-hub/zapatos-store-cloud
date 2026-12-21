import { MetadataRoute } from "next"
import { SITE_CONFIG } from "@/lib/site-config"

export default function robots(): MetadataRoute.Robots {
  const disallowed = ["/admin", "/api", "/checkout", "/auth"]

  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: disallowed },
      { userAgent: "OAI-SearchBot", allow: "/", disallow: disallowed },
      { userAgent: "ChatGPT-User", allow: "/", disallow: disallowed },
      { userAgent: "Claude-SearchBot", allow: "/", disallow: disallowed },
      { userAgent: "PerplexityBot", allow: "/", disallow: disallowed },
    ],
    sitemap: `${SITE_CONFIG.url}/sitemap.xml`,
  }
}