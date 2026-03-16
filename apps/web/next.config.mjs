/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@agencyos/shared"],
  images: {
    domains: ["avatars.githubusercontent.com", "lh3.googleusercontent.com"],
  },
};

export default nextConfig;
