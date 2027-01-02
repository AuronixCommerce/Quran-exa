import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The packed Hadith, Tafsir and search files are read at request time, so
  // they have to travel with every server function that opens the library.
  outputFileTracingIncludes: {
    "/*": ["./data/corpus/**/*"],
    "/api/*": ["./data/corpus/**/*"],
  },
};

export default nextConfig;
