// Rules the browser enforces on every page. Used by start.mjs and make-website.mjs.
// The important one is connect-src 'self': a game can only talk to the site it came from. MediaPipe,
// the camera library, otherwise sends usage statistics (never pictures) to Google, and has no switch for it.
const PAGE_RULES = [
  "default-src 'none'",
  "script-src 'self' 'wasm-unsafe-eval'", // the camera library is WebAssembly
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "media-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

export const HEADERS = {
  // No other site may show a game inside its own page and borrow the camera permission.
  'Content-Security-Policy': `${PAGE_RULES}; frame-ancestors 'none'`,
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=(), display-capture=()',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};

/** The same headers as a file that Cloudflare reads. */
export const headersFile = () => `/*\n${Object.entries(HEADERS).map(([k, v]) => `  ${k}: ${v}\n`).join('')}`;

/** Writes the page rules into the page itself, for web hosts that ignore the headers file. */
export function protectPage(html) {
  const safe = html.replace(/<head>/i, (head) => `${head}\n<meta http-equiv="Content-Security-Policy" content="${PAGE_RULES}">`);
  if (safe === html) throw new Error('The page has no <head>, so the security rules could not be added.');
  return safe;
}
