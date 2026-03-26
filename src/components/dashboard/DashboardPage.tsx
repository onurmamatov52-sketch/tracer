import { DashboardClient } from "@/components/dashboard/DashboardClient";
import type { NavId } from "@/components/dashboard/dashboard-data";
import { getDashboardPageData } from "@/lib/dashboard-server";

export async function DashboardPage({ activeNav }: { activeNav: NavId }) {
  const dashboardData = await getDashboardPageData();

  return <DashboardClient {...dashboardData} activeNav={activeNav} />;
}
