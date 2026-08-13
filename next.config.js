/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // Keep the native neo4j-driver out of the client bundle / server tracing issues.
    serverComponentsExternalPackages: ["neo4j-driver"],
  },
};
module.exports = nextConfig;
