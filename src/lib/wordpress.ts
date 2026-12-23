import dns from "node:dns";

dns.setDefaultResultOrder("ipv4first");

export interface WordPressConfig {
  baseUrl: string;
  authHeader: string;
}

export function getWordPressConfig(): WordPressConfig {
  const rawBaseUrl = (process.env.WORDPRESS_BASE_URL || "").trim().replace(/\/+$/, "");
  const username = (process.env.WORDPRESS_USERNAME || "").trim();
  const appPassword = (process.env.WORDPRESS_APP_PASSWORD || "").trim();

  if (!rawBaseUrl || !username || !appPassword) {
    throw new Error(
      "Missing WordPress credentials. Ensure WORDPRESS_BASE_URL, WORDPRESS_USERNAME, and WORDPRESS_APP_PASSWORD are set in .env.local."
    );
  }

  const token = Buffer.from(`${username}:${appPassword}`).toString("base64");
  return {
    baseUrl: rawBaseUrl,
    authHeader: `Basic ${token}`,
  };
}

export function getWordPressBaseUrlSafe(): string {
  return (process.env.WORDPRESS_BASE_URL || "").trim().replace(/\/+$/, "");
}

export function sanitizeFilename(rawName: string, mimeType: string): string {
  const extByMime: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };
  const fallbackExt = extByMime[mimeType.toLowerCase()] || "jpg";

  const trimmed = rawName.trim();
  const dotIdx = trimmed.lastIndexOf(".");
  const baseRaw = dotIdx > 0 ? trimmed.slice(0, dotIdx) : trimmed;
  const extRaw = dotIdx > 0 ? trimmed.slice(dotIdx + 1).toLowerCase() : "";

  const cleanBase =
    baseRaw
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "") || `bagpacker-media-${Date.now()}`;

  const validExt = /^(jpe?g|png|webp)$/.test(extRaw) ? extRaw : fallbackExt;
  return `${cleanBase}.${validExt}`;
}

const RETRYABLE_HTTP_STATUSES = new Set([502, 503, 504]);

function isRetryableNetworkError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const cause = (err as Error & { cause?: { code?: string; name?: string } }).cause;
  const code = cause?.code || (err as Error & { code?: string }).code || "";
  const msg = `${err.name} ${err.message} ${cause?.name || ""} ${code}`;
  return /ConnectTimeoutError|UND_ERR_CONNECT_TIMEOUT|ECONNRESET|ETIMEDOUT|TimeoutError|AbortError|ENOTFOUND|EAI_AGAIN/i.test(
    msg
  );
}

/**
 * Fetches from WordPress with IPv4-first DNS, a 25s AbortSignal timeout,
 * and automatic retries on transient connection timeouts or 502/503/504 errors.
 */
export async function wpFetch(
  url: string,
  options: RequestInit = {},
  retries = 3
): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= retries; attempt++) {
    const timeoutSignal = AbortSignal.timeout(25000);
    const signal = options.signal
      ? AbortSignal.any([options.signal, timeoutSignal])
      : timeoutSignal;

    try {
      const res = await fetch(url, {
        ...options,
        signal,
      });

      if (RETRYABLE_HTTP_STATUSES.has(res.status) && attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }

      return res;
    } catch (err) {
      lastError = err;
      if (attempt < retries && isRetryableNetworkError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("WordPress request failed after retries.");
}
