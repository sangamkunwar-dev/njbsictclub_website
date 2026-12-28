export type SocialNetwork = "github" | "instagram" | "linkedin" | "twitter";

const NETWORK_DOMAINS: Record<SocialNetwork, string[]> = {
  github: ["github.com"],
  instagram: ["instagram.com", "instagr.am"],
  linkedin: ["linkedin.com"],
  twitter: ["x.com", "twitter.com"],
};

const NETWORK_BASE: Record<SocialNetwork, string> = {
  github: "https://github.com/",
  instagram: "https://instagram.com/",
  linkedin: "https://linkedin.com/in/",
  twitter: "https://x.com/",
};

function parseHttpUrl(value: string): URL | null {
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

/** Accepts either a full profile URL or a bare handle and returns a safe https profile URL. */
export function socialProfileUrl(
  value: string | undefined,
  network: SocialNetwork,
): string {
  const raw = value?.trim().replace(/^@+/, "");
  if (!raw) return "";

  const lower = raw.toLowerCase();
  const isUrl = /^https?:\/\//i.test(raw) || lower.startsWith("www.") || NETWORK_DOMAINS[network].some((d) => lower.includes(d));
  if (isUrl) {
    const url = parseHttpUrl(raw);
    return url ? url.toString() : "";
  }

  const handle = raw.replace(/[\s/]+/g, "");
  if (!/^[\w.-]+$/.test(handle)) return "";
  return `${NETWORK_BASE[network]}${handle}`;
}

/** Accepts a URL with or without a scheme and returns a safe https URL. */
export function websiteUrl(value: string | undefined): string {
  const raw = value?.trim();
  if (!raw) return "";
  const url = parseHttpUrl(raw);
  return url ? url.toString() : "";
}

/** Falls back to the raw stored URL for values saved before normalization existed. */
export function profileHref(value: string | undefined, network: SocialNetwork): string {
  return socialProfileUrl(value, network);
}
