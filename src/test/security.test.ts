import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { securityHeaders, withSecurityHeaders } from "@/lib/security-headers";
import { securityTxt } from "../../scripts/security-txt";

describe("security headers", () => {
  it("sends the same headers for static files and Worker responses", () => {
    const [path, ...lines] = readFileSync("public/_headers", "utf8").trim().split("\n");
    const fromFile = Object.fromEntries(
      lines.map((line) => {
        const i = line.indexOf(":");
        return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
      }),
    );
    expect(path).toBe("/*");
    expect(fromFile).toEqual(securityHeaders);
  });

  it("keeps the original status, body and headers", async () => {
    const res = withSecurityHeaders(
      new Response("missing", { status: 404, headers: { "content-type": "text/html" } }),
    );
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toBe("text/html");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await res.text()).toBe("missing");
  });
});

describe("security.txt", () => {
  it("has a contact and an expiry within a year", () => {
    const text = securityTxt(new Date("2026-12-25T10:00:00Z"));
    expect(text).toContain("Contact: mailto:");
    expect(text).toContain("Expires: 2027-06-23T00:00:00Z");
  });
});
