import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
  // Put page metadata (title, description, canonical, Open Graph) in the <head> of the first HTML for every visitor.
  // By default Next streams it into the body for browsers and the edge cache stores whichever version it saw first.
  htmlLimitedBots: /.*/,
  async redirects() {
    const pairs = [
      ["fuel-injection", "injectors"],
      ["front-axle-steering", "front-axle-and-steering"],
      ["emissions-system", "dpf-def-egr-emissions"],
      ["starter-or-alternator", "starter-and-alternator"],
      ["transmission", "transmission-and-rear-end"],
    ];
    return [
      { source: "/share", destination: "/add", permanent: true },
      { source: "/ls-tractor", destination: "/ls", permanent: true },
      { source: "/ls-tractor/:repair", destination: "/ls/:repair", permanent: true },
      ...pairs.flatMap(([from, to]) => [
        { source: `/repairs/${from}`, destination: `/repairs/${to}`, permanent: true },
        { source: `/:brand/${from}`, destination: `/:brand/${to}`, permanent: true },
      ]),
    ];
  },
  async headers() {
    return [
      {
        source: "/admin",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      },
    ];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "5mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
