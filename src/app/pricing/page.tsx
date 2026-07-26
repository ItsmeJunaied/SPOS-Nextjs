import { getPricingPlans, PLANS_REVALIDATE_SECONDS } from "@/lib/plans-server";
import PricingClient from "./PricingClient";

// Server component: plans are fetched here and passed down as props, so the
// page stays static for visitors (no browser-side API call, per CLAUDE.md)
// while still reflecting whatever pricing the admin panel has saved.
export const revalidate = PLANS_REVALIDATE_SECONDS;

export default async function PricingPage() {
  const allPlans = await getPricingPlans();
  return <PricingClient allPlans={allPlans} />;
}
