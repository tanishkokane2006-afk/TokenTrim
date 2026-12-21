/**
 * Resolves the canonical public base URL for Metadata, og:image tags, and share/email links.
 * Prioritizes NEXT_PUBLIC_APP_URL, while guarding against accidentally leaving localhost
 * configured in a Vercel deployment when VERCEL_PROJECT_PRODUCTION_URL / VERCEL_URL exists.
 */
export function resolveAppBaseUrl(requestUrl?: string): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");
  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim();

  if (configured) {
    const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured);
    if (!isLocalhost || !vercelHost) {
      return configured;
    }
  }

  if (vercelHost) {
    return `https://${vercelHost.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;
  }

  if (requestUrl) {
    const url = new URL(requestUrl);
    return `${url.protocol}//${url.host}`;
  }

  return "http://localhost:3000";
}
