const nextConfig = {
  // Local-dev parity with vercel.json: the BetterAuth client calls
  // same-origin /api/auth/*, which is proxied to the Express backend.
  async rewrites() {
    const api = (process.env.NEXT_PUBLIC_API_URL ||
      "http://localhost:5000").replace(/\/+$/, "");
    return [
      {
        source: "/api/auth/:path*",
        destination: `${api}/api/auth/:path*`,
      },
    ];
  },
};

export default nextConfig;
