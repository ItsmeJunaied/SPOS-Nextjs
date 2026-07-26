import { pricingPlans, type PricingPlan } from "./pricing-data";

/**
 * Server-side plan loader for the pricing page.
 *
 * CLAUDE.md forbids browser-side API calls on marketing pages, so this runs
 * only on the server and the result is passed down as props. Prices used to be
 * hardcoded in pricing-data.ts, which meant a price changed in the admin panel
 * never reached the public page — the two silently drifted apart.
 *
 * Only the "branch" tier exists in the backend (Plan rows are per-month
 * subscriptions). The per-order and hybrid models have no API equivalent, so
 * they stay static until the backend models them.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "https://saloonpos-backend.onrender.com/api";

/** Re-fetch at most once an hour; the page stays static between rebuilds. */
export const PLANS_REVALIDATE_SECONDS = 3600;

interface ApiPlan {
  id: string;
  name: string;
  tier: string;
  description?: string | null;
  priceMonthly: string | number;
  currency: string;
  isFeatured?: boolean;
  features?: { list?: string[] } | null;
}

/** "4900" → "4,900 /mo" — matches the priceLabel format the cards render. */
function monthlyLabel(amount: string | number): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return String(amount);
  return `${n.toLocaleString("en-US")} /mo`;
}

export async function getPricingPlans(): Promise<PricingPlan[]> {
  let live: ApiPlan[] = [];
  try {
    const res = await fetch(`${API_BASE}/public/plans`, {
      next: { revalidate: PLANS_REVALIDATE_SECONDS },
    });
    if (res.ok) {
      const body: unknown = await res.json();
      const data = (body as { data?: ApiPlan[] })?.data ?? body;
      if (Array.isArray(data)) live = data;
    }
  } catch {
    // Backend unreachable at build time — fall through to the static list so
    // the page always renders rather than failing the build.
  }
  if (live.length === 0) return pricingPlans;

  const byName = new Map(live.map((p) => [p.name.toLowerCase(), p]));

  return pricingPlans.map((plan) => {
    if (plan.model !== "branch") return plan;
    const match = byName.get(plan.name.toLowerCase());
    if (!match) return plan;
    return {
      ...plan,
      priceLabel: monthlyLabel(match.priceMonthly),
      features: match.features?.list?.length ? match.features.list : plan.features,
      highlight: match.isFeatured ?? plan.highlight,
    };
  });
}
