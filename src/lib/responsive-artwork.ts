const web = import.meta.env.VITE_MOBILE !== "true";
export const nafahatOpening = "/web-art/nafahat-opening.webp";
export const domeWebp = web ? "/web-art/green-dome-720.webp 720w, /web-art/green-dome-1440.webp 1440w" : undefined;
export const logoWebp = web ? "/web-art/rihab-logo-clean-96.webp 96w, /web-art/rihab-logo-clean-384.webp 384w" : undefined;
export const heroLogoWebp = web ? "/web-art/rihab-logo-clean-384.webp" : undefined;
export const bookCoverWebp: Partial<Record<string, string>> = web ? {
  sirah: "/web-art/cover-sirah-192.webp 192w, /web-art/cover-sirah-384.webp 384w",
  nafahat: "/web-art/cover-nafahat-192.webp 192w, /web-art/cover-nafahat-384.webp 384w",
} : {};
