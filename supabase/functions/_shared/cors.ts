const defaultOrigins = [
  'https://elliote-the-peace-maker.github.io',
];

function parseOrigin(value: string): string | null {
  try {
    const parsed = new URL(value.trim());
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || parsed.origin !== value.trim()) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

const configuredValue = Deno.env.get('GAMEVAULT_ALLOWED_ORIGINS');
const configured = configuredValue === undefined
  ? defaultOrigins
  : configuredValue.split(',').map(parseOrigin).filter((origin): origin is string => Boolean(origin));

// A present but malformed/empty setting intentionally allows no browser
// origins; it never silently widens to the development defaults.
const allowedOrigins = new Set(configured);

export function isAllowedOrigin(origin: string | null): boolean {
  // Non-browser callers have no Origin header; JWT validation still protects
  // these endpoints. Browser callers must match the explicit allow-list.
  return origin === null || allowedOrigins.has(origin);
}

export function corsHeadersFor(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };

  if (origin && allowedOrigins.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return headers;
}
