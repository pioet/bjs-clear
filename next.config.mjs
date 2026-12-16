/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  images: {
    unoptimized: true,
  },
  env: {
    BUILD_DATE: new Date().toISOString().split('T')[0],
  },
}

export default nextConfig
