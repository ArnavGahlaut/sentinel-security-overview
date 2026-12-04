import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Radar, Search, RefreshCw } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/soc/PageHeader";
import { AlertRow } from "@/components/soc/AlertRow";
import { AlertDetailDialog } from "@/components/soc/AlertDetailDialog";
import { ApiErrorState } from "@/components/soc/ApiErrorState";
import { EmptyState } from "@/components/soc/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { intrusionQuery } from "@/services/queries";
import { threatLabel } from "@/lib/security";
import type { Alert } from "@/services/api";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/blue-team/threats")({
  validateSearch: (search: Record<string, unknown>): { alert?: string } =>
    typeof search["alert"] === "string" ? { alert: search["alert"] } : {},
  head: () => ({
    meta: [
      { title: "Threat Monitor | Sentinel AI Blue Team" },
      {
        name: "description",
        content:
          "Investigate live intrusion detections — port scans, SYN floods and risky port access — with severity filters and search.",
      },
      { property: "og:title", content: "Threat Monitor | Sentinel AI Blue Team" },
      {
        property: "og:description",
        content:
          "Live intrusion detections with severity filtering, search and detailed threat analysis.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Threats,
});

const FILTERS = ["All", "Critical", "High", "Medium", "Low"] as const;

function Threats() {
  const { data, isLoading, isError, error, refetch } = useQuery(intrusionQuery());
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [search, setSearch] = useState("");
  const routeSearch = Route.useSearch();
  const navigate = useNavigate();

  const alerts = useMemo(() => [...(data?.alerts ?? [])].reverse(), [data]);
  const selected = alerts.find((alert) => alert.id === routeSearch.alert) ?? null;
  const selectAlert = (alert: Alert) => {
    void navigate({ to: "/blue-team/threats", search: { alert: alert.id } });
  };
  const closeAlert = () => {
    void navigate({ to: "/blue-team/threats", search: {} });
  };

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return alerts.filter((a) => {
      const sevOk = filter === "All" || a.severity.toLowerCase() === filter.toLowerCase();
      const searchOk =
        !q ||
        a.source_ip.toLowerCase().includes(q) ||
        a.message.toLowerCase().includes(q) ||
        threatLabel(a.type).toLowerCase().includes(q);
      return sevOk && searchOk;
    });
  }, [alerts, filter, search]);

  return (
    <AppShell>
      <PageHeader
        title="Threat Monitor"
        subtitle="Active intrusion detections from the rule-based network monitor"
        actions={
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isLoading}>
            <RefreshCw className="size-4" aria-hidden /> Refresh
          </Button>
        }
      />

      {isError ? (
        <ApiErrorState message={(error as Error)?.message} onRetry={() => refetch()} />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap rounded-lg border border-border/70 p-0.5">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  aria-pressed={filter === f}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                    filter === f
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="relative min-w-[220px] flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search IP, threat type or message"
                aria-label="Search alerts"
                className="pl-9"
              />
            </div>
          </div>

          <section className="panel p-5">
            {isLoading ? (
              <div className="space-y-3">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-20 w-full rounded-xl" />
                ))}
              </div>
            ) : visible.length === 0 ? (
              <EmptyState
                icon={Radar}
                title={alerts.length === 0 ? "No alerts reported" : "No alerts match your filters"}
                description={
                  alerts.length === 0
                    ? "The intrusion monitor is clean for the current window."
                    : undefined
                }
              />
            ) : (
              <div className="space-y-3">
                {visible.map((a) => (
                  <AlertRow key={a.id} alert={a} onSelect={selectAlert} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <AlertDetailDialog alert={selected} onOpenChange={(open) => !open && closeAlert()} />
    </AppShell>
  );
}
