/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  eslint: {
    ignoreDuringBuilds: true
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'via.placeholder.com',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 's3-alpha-sig.figma.com',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'cdn.originfresh.in',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'mm-devlopment.s3.ap-south-1.amazonaws.com',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'cdn.madrasmandi.in',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'admin.webdev.madrasmandi.in',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'cdn.wholesalemandi.com',
        pathname: '/**'
      },
      {
        protocol: 'https',
        hostname: 'admin.webdev.wholesalemandi.com',
        pathname: '/**'
      }
    ]
  },
  async headers() {
    return [
      {
        source: `/:path*`,
        headers: [
          { key: `Strict-Transport-Security`, value: `max-age=31536000; includeSubDomains` },
          { key: `Referrer-Policy`, value: `strict-origin-when-cross-origin` },
          { key: `Permissions-Policy`, value: `camera=(), microphone=(), geolocation=(self)` }
        ]
      },
      {
        source: `/.well-known/assetlinks.json`,
        headers: [
          { key: `Content-Type`, value: `application/json` },
          { key: `Cache-Control`, value: `public, max-age=3600` }
        ]
      },
      {
        source: `/.well-known/apple-app-site-association`,
        headers: [
          { key: `Content-Type`, value: `application/json` },
          { key: `Cache-Control`, value: `public, max-age=3600` }
        ]
      },
      {
        source: `/apple-app-site-association`,
        headers: [
          { key: `Content-Type`, value: `application/json` },
          { key: `Cache-Control`, value: `public, max-age=3600` }
        ]
      }
    ];
  },

  async rewrites() {
    return [{ source: `/sitemap.xml`, destination: `/sitemap/sitemap.xml` }];
  },

  async redirects() {
    return [
      // Canonical host: send www straight to the apex over https in one hop
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.originfresh.in' }],
        destination: 'https://originfresh.in/:path*',
        permanent: true
      },
      // Invoice redirect - handle ?i=invoiceId parameter
      {
        source: '/',
        has: [
          {
            type: 'query',
            key: 'i',
          },
        ],
        destination: '/invoice/:i',
        permanent: false,
      },
      // Default homepage redirect (only when no 'i' parameter)
      // {
      //   source: '/',
      //   missing: [
      //     {
      //       type: 'query',
      //       key: 'i',
      //     },
      //   ],
      //   destination: '/shop',
      //   permanent: false 
      // }
    ];
  }
};

export default nextConfig;