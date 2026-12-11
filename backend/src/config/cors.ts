type OriginCallback = (err: Error | null, allow?: boolean) => void;

/** Turn "https://blejta-*-me.vercel.app" into a regex where * matches one DNS label fragment. */
function toMatcher(pattern: string): (origin: string) => boolean {
  if (!pattern.includes('*')) return (origin) => origin === pattern;
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[a-z0-9-]+');
  const re = new RegExp(`^${escaped}$`, 'i');
  return (origin) => re.test(origin);
}

/**
 * Allowed origins = FRONTEND_URL plus the comma-separated CORS_ORIGINS. Entries may contain `*`
 * for Vercel preview URLs, e.g. "https://blejta-frontend-*-yourteam.vercel.app".
 * Never use a bare "https://*.vercel.app": anyone can deploy to vercel.app.
 */
export function buildCorsOriginCheck(frontendUrl: string | undefined, extra: string) {
  const allowed = [frontendUrl, ...extra.split(',')]
    .map((o) => o?.trim().replace(/\/$/, ''))
    .filter((o): o is string => !!o);
  const matchers = allowed.map(toMatcher);

  const origin = (requestOrigin: string | undefined, callback: OriginCallback) => {
    // Requests without an Origin header (curl, Stripe webhooks, server-side rendering) aren't CORS.
    if (!requestOrigin) return callback(null, true);
    callback(null, matchers.some((match) => match(requestOrigin)));
  };

  return { origin, allowed };
}
