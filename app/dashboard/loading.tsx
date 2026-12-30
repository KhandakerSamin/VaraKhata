import { DashboardSkeleton } from "@/components/motion";

/**
 * Dashboard route loading state. Renders inside the dashboard layout, so
 * the real sidebar/topbar/bottom-nav stay in place and only the content
 * area shimmers — no blank flash, no layout jump when data lands.
 */
export default function DashboardLoading() {
  return <DashboardSkeleton withShell={false} />;
}
