/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    // Add your DRF/media host(s) here once real book cover images are served,
    // e.g. { protocol: "http", hostname: "127.0.0.1", port: "8000" }.
    remotePatterns: [],
  },
};

export default nextConfig;
