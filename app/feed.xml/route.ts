import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

const BASE_URL = 'https://www.zapatoscave.com'

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function detectBrand(name: string): string {
  const lower = name.toLowerCase()
  if (lower.includes('nike')) return 'Nike'
  if (lower.includes('adidas')) return 'Adidas'
  if (lower.includes('wilson')) return 'Wilson'
  if (lower.includes('titleist')) return 'Titleist'
  if (lower.includes('levi')) return "Levi's"
  if (lower.includes('baykar')) return 'Baykar'
  return 'Zapatos Cave'
}

export const revalidate = 3600

export async function GET() {
  const { data: products } = await supabase
    .from('products')
    .select('*')
    .eq('is_active', true)

  const { data: variants } = await supabase
    .from('product_variants')
    .select('id, product_id, sku, price, stock_quantity, bundle_parent_id')

  const allVariants = variants || []

  const childrenByParentId = new Map<string, any[]>()
  for (const v of allVariants) {
    if (!v.bundle_parent_id) continue
    const list = childrenByParentId.get(v.bundle_parent_id) || []
    list.push(v)
    childrenByParentId.set(v.bundle_parent_id, list)
  }

  const itemsXml = (products || [])
    .filter((p: any) => Boolean(p.slug) && Boolean(p.name))
    .map((product: any) => {
      const prodVariants = allVariants.filter((v: any) => v.product_id === product.id)

      const prices = prodVariants
        .map((v: any) => Number(v.price))
        .filter((price: number) => price > 0)
      const minPrice = prices.length > 0 ? Math.min(...prices) : Number(product.price) || 0

      if (minPrice <= 0) return ''

      const totalStock = prodVariants.reduce((sum: number, v: any) => {
        const children = childrenByParentId.get(v.id)
        if (children && children.length >= 2) {
          return (
            sum +
            Math.max(0, Math.min(...children.map((c: any) => Number(c.stock_quantity) || 0)))
          )
        }
        return sum + Math.max(0, Number(v.stock_quantity) || 0)
      }, 0)

      let imageUrl = `${BASE_URL}/icon.jpeg`
      if (Array.isArray(product.images) && product.images.length > 0) {
        const firstImg = product.images[0]
        imageUrl = typeof firstImg === 'string' ? firstImg : firstImg?.url || imageUrl
      }

      const cleanDesc =
        (product.description || product.short_description || `${product.name} available at Zapatos Cave Kenya.`)
          .replace(/\s+/g, ' ')
          .trim()

      const availability = totalStock > 0 ? 'in_stock' : 'out_of_stock'
      const brand = detectBrand(product.name)
      const rawId = prodVariants[0]?.sku || product.slug
      const itemId = String(rawId).slice(0, 50)

      return `
    <item>
      <g:id>${escapeXml(String(itemId))}</g:id>
      <g:title>${escapeXml(product.name)}</g:title>
      <g:description>${escapeXml(cleanDesc)}</g:description>
      <g:link>${BASE_URL}/shop/${escapeXml(product.slug)}</g:link>
      <g:image_link>${escapeXml(imageUrl)}</g:image_link>
      <g:condition>new</g:condition>
      <g:availability>${availability}</g:availability>
      <g:price>${minPrice.toFixed(2)} KES</g:price>
      <g:brand>${escapeXml(brand)}</g:brand>
      <g:identifier_exists>false</g:identifier_exists>
    </item>`
    })
    .filter(Boolean)
    .join('\n')

  const rssFeed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Zapatos Cave Kenya Product Feed</title>
    <link>${BASE_URL}</link>
    <description>Athletic sportswear, Dri-Fit T-shirts, gym gear and outdoor equipment in Nakuru and across Kenya.</description>
${itemsXml}
  </channel>
</rss>`

  return new Response(rssFeed, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 's-maxage=3600, stale-while-revalidate',
    },
  })
}