import type { NextConfig } from "next";

type RemotePattern = NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]>[number];

/** Build an image remote pattern from a full URL (e.g. the R2 public URL or the API URL). */
function patternFromUrl(value: string | undefined, pathname = "/**"): RemotePattern | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return {
      protocol: url.protocol.replace(":", "") as "http" | "https",
      hostname: url.hostname,
      port: url.port,
      pathname,
    };
  } catch {
    return null;
  }
}

const apiOrigin = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "");

const remotePatterns: RemotePattern[] = [
  { protocol: "https", hostname: "picsum.photos" },
  { protocol: "https", hostname: "i.pravatar.cc" },
  { protocol: "https", hostname: "commons.wikimedia.org" },
  { protocol: "https", hostname: "upload.wikimedia.org" },
  // Cloudflare R2 public buckets and Stream thumbnails
  { protocol: "https", hostname: "**.r2.dev" },
  { protocol: "https", hostname: "videodelivery.net" },
  { protocol: "https", hostname: "**.cloudflarestream.com" },
  { protocol: "https", hostname: "img.youtube.com" },
  ...[
    // Custom R2 domain (e.g. https://media.example.com)
    patternFromUrl(process.env.NEXT_PUBLIC_MEDIA_URL),
    // Local upload fallback served by the API when R2 isn't configured
    patternFromUrl(apiOrigin, "/uploads/**"),
  ].filter((p): p is RemotePattern => p !== null),
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns,
    // Local dev serves fallback uploads from http://localhost:4000 (a local IP).
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
  },
};

export default nextConfig;
