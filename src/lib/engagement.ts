/**
 * Privacy-preserving aggregate engagement events (issue #13, PR5).
 *
 * Every event is a fixed name plus, at most, one value from a closed list.
 * Free text (questions, answers, names, emails, slugs, URLs) can never be sent:
 * `buildEvent()` rebuilds the payload from allowlists and drops anything else.
 *
 * Sink: Cloudflare Web Analytics does not support custom events
 * (https://developers.cloudflare.com/web-analytics/faq/ — "Does Web Analytics
 * support custom events? Not yet"). Cloudflare's documented route for custom
 * events is Zaraz `zaraz.track()`, enabled from the Cloudflare dashboard with
 * no site code or backend. So events go to `window.zaraz.track` WHEN Zaraz is
 * present; otherwise this is a no-op and nothing leaves the browser. Visitors
 * with Do Not Track or Global Privacy Control enabled are never tracked.
 */

export const ENGAGEMENT_EVENTS = {
  chatbot_open: null,
  chatbot_first_question: null,
  chatbot_answer: { outcome: ["answered", "no_match", "greeting"] },
  chatbot_article_click: { link: ["source", "related", "explore", "search"] },
  contributor_cta_click: { placement: ["hero_email", "pitch_email", "pitch_copy"] },
} as const;

type Spec = typeof ENGAGEMENT_EVENTS;
export type EngagementName = keyof Spec;
type PropsOf<N extends EngagementName> = Spec[N] extends null
  ? Record<string, never>
  : { [K in keyof Spec[N]]: Spec[N][K] extends readonly (infer V)[] ? V : never };

export type EngagementPayload = { name: EngagementName; props: Record<string, string> };

/** Allowlist rebuild: unknown names, keys or values are dropped (null = don't send). */
export function buildEvent(
  name: string,
  props: Record<string, unknown> = {},
): EngagementPayload | null {
  if (!Object.prototype.hasOwnProperty.call(ENGAGEMENT_EVENTS, name)) return null;
  const spec = ENGAGEMENT_EVENTS[name as EngagementName] as Record<
    string,
    readonly string[]
  > | null;
  const out: Record<string, string> = {};
  if (spec) {
    for (const [key, allowed] of Object.entries(spec)) {
      const v = props[key];
      if (typeof v !== "string" || !allowed.includes(v)) return null;
      out[key] = v;
    }
  }
  return { name: name as EngagementName, props: out };
}

type ZarazWindow = {
  zaraz?: { track?: (event: string, props?: Record<string, string>) => unknown };
  navigator?: { doNotTrack?: string | null; globalPrivacyControl?: boolean };
};

function optedOut(w: ZarazWindow): boolean {
  return w.navigator?.doNotTrack === "1" || w.navigator?.globalPrivacyControl === true;
}

/** Fire-and-forget; never throws and never blocks the UI. */
export function track<N extends EngagementName>(
  name: N,
  ...[props]: PropsOf<N> extends Record<string, never> ? [] : [PropsOf<N>]
): void {
  if (typeof window === "undefined") return;
  const w = window as unknown as ZarazWindow;
  if (optedOut(w) || typeof w.zaraz?.track !== "function") return;
  const event = buildEvent(name, props as Record<string, unknown> | undefined);
  if (!event) return;
  try {
    w.zaraz.track(event.name, event.props);
  } catch {
    // analytics must never break the page
  }
}
