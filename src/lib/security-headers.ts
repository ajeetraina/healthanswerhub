// Security headers for responses rendered by the Worker. Prerendered pages and
// static files never reach the Worker, so public/_headers sends the same set.
// src/test/security.test.ts fails if the two lists drift apart.
//
// The CSP is limited to directives that cannot block the site's own scripts,
// styles, fonts or video embeds. HSTS covers only the requested host.
export const securityHeaders: Record<string, string> = {
  "strict-transport-security": "max-age=15552000",
  "x-content-type-options": "nosniff",
  "x-frame-options": "SAMEORIGIN",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "content-security-policy": "frame-ancestors 'self'; base-uri 'self'; object-src 'none'",
};

export function withSecurityHeaders(response: Response): Response {
  // Copy first: headers on some responses are immutable.
  const secured = new Response(response.body, response);
  for (const [name, value] of Object.entries(securityHeaders)) secured.headers.set(name, value);
  return secured;
}
