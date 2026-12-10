import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Freelancer pages moved from /worker to /freelancer on 2026-12-10. Old links
   * — bookmarks and emails already sent — keep working through permanent
   * redirects, so nothing that went out before the rename leads to a 404.
   */
  async redirects() {
    return [
      { source: "/worker", destination: "/freelancer", permanent: true },
      { source: "/worker/:path*", destination: "/freelancer/:path*", permanent: true },
      { source: "/signup/worker", destination: "/signup/freelancer", permanent: true },
      {
        source: "/signup/worker/:path*",
        destination: "/signup/freelancer/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
