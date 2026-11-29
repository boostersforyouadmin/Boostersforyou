import type { Metadata } from "next";

import { BoosterDesk } from "@/components/booster-desk";

export const metadata: Metadata = {
  title: "Booster dashboard",
  description: "Signed-in desk for Boostersforyou boosters.",
};

export default function BoosterDashboardPage() {
  return <BoosterDesk />;
}
