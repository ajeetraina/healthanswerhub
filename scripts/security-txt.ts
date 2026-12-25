import { site } from "../src/lib/site";

// RFC 9116 requires an expiry date less than a year away. Each build renews it.
export function securityTxt(now = new Date()): string {
  const expires = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);
  return [
    `Contact: mailto:${site.contactEmail}`,
    `Expires: ${expires.toISOString().slice(0, 10)}T00:00:00Z`,
    "Preferred-Languages: en",
    `Canonical: ${site.origin}/.well-known/security.txt`,
    "",
  ].join("\n");
}
