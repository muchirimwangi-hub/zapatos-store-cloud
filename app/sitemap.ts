import { MetadataRoute } from "next"
import { createClient } from "@supabase/supabase-js"
import { SITE_CONFIG } from "@/lib/site-config"
import { COLLECTIONS } from "@/lib/collections"
import { GUIDES } from "@/lib/guides"

export const revalidate = 86400

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

const CORE_LAST_UPDATED = new Date("2026-12-21")

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_CONFIG.url

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: CORE_LAST_UPDATED, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/shop`, lastModified: CORE_LAST_UPDATED, changeFrequency: "daily", priority: 0.95 },
    { url: `${baseUrl}/wholesale`, lastModified: CORE_LAST_UPDATED, changeFrequency: "monthly", priority: 0.85 },
    { url: `${baseUrl}/guides`, lastModified: CORE_LAST_UPDATED, changeFrequency: "monthly", priority: 0.75 },
    { url: `${baseUrl}/about`, lastModified: CORE_LAST_UPDATED, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/quiz`, lastModified: CORE_LAST_UPDATED, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/size-guide`, lastModified: CORE_LAST_UPDATED, changeFrequency: "monthly", priority: 0.65 },
    { url: `${baseUrl}/shipping`, lastModified: CORE_LAST_UPDATED, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/faq`, lastModified: CORE_LAST_UPDATED, changeFrequency: "monthly", priority: 0.65 },
    { url: `${baseUrl}/contact`, lastModified: CORE_LAST_UPDATED, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/privacy`, lastModified: CORE_LAST_UPDATED, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: CORE_LAST_UPDATED, changeFrequency: "yearly", priority: 0.3 },
  ]

  const collectionRoutes: MetadataRoute.Sitemap = COLLECTIONS.map((col) => ({
    url: `${baseUrl}/collections/${col.slug}`,
    lastModified: new Date(col.updatedAt),
    changeFrequency: "weekly",
    priority: 0.9,
  }))

  const guideRoutes: MetadataRoute.Sitemap = GUIDES.map((guide) => ({
    url: `${baseUrl}/guides/${guide.slug}`,
    lastModified: new Date(guide.updatedAt),
    changeFrequency: "monthly",
    priority: 0.75,
  }))

  let productRoutes: MetadataRoute.Sitemap = []

  try {
    const { data: products, error } = await supabase
      .from("products")
      .select("slug, created_at")
      .eq("is_active", true)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Sitemap product query error:", error.message)
    }

    if (products) {
      productRoutes = products
        .filter((product) => Boolean(product.slug))
        .map((product) => ({
          url: `${baseUrl}/shop/${product.slug}`,
          lastModified: product.created_at ? new Date(product.created_at) : CORE_LAST_UPDATED,
          changeFrequency: "weekly",
          priority: 0.85,
        }))
    }
  } catch (error) {
    console.error("Failed to fetch products for sitemap:", error)
  }

  return [...staticRoutes, ...collectionRoutes, ...guideRoutes, ...productRoutes]
}