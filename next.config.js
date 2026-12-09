/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["sharp", "mongoose", "bcryptjs"],
};

module.exports = nextConfig;
