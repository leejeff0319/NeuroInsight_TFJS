/** @type {import('next').NextConfig} */
const nextConfig = {
  redirects: () =>
    ["/about", "/contact", "/approach", "/code"].map((source) => ({ source, destination: "/", permanent: false })),
};

export default nextConfig;
