/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  experimental: {
    serverComponentsExternalPackages: ["sharp", "mongoose", "bcryptjs", "jose"],
  },
};

module.exports = nextConfig;
