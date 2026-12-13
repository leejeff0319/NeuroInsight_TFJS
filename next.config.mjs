/** @type {import('next').NextConfig} */
const nextConfig = {
  // The old pages now live on the home page. Temporary while the site structure settles.
  redirects: () =>
    ["/about", "/contact", "/approach", "/code"].map((source) => ({ source, destination: "/", permanent: false })),
};

export default nextConfig;
