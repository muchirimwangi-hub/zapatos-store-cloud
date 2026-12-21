/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
      {
        protocol: 'https',
        hostname: 'fmnyrfsgzpypwrfuamhh.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  async redirects() {
    return [
      // Add confirmed 301 redirects here after reviewing your GSC 404 export, e.g.:
      // { source: '/old-slug', destination: '/shop/new-slug', permanent: true },
    ]
  },
}

export default nextConfig