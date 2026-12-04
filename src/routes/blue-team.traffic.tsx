import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, Radio, RefreshCw, ScanSearch, Waves, Lock } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/soc/PageHeader";
import { AlertRow } from "@/components/soc/AlertRow";
import { TrafficSummary } from "@/components/soc/TrafficSummary";
import { PortManager } from "@/components/soc/PortManager";
import { ApiErrorState } from "@/components/soc/ApiErrorState";
import { EmptyState } from "@/components/soc/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { intrusionQuery } from "@/services/queries";
import { api } from "@/services/api";

export const Route = createFileRoute("/blue-team/traffic")({
  head: () => ({
    meta: [
      { title: "Network Traffic Analysis | Sentinel AI Blue Team" },
      {
        name: "description",
        content:
          "Inspect port-scan, SYN-flood and risky-port detections produced by the Sentinel AI rule-based traffic monitor.",
      },
      { property: "og:title", content: "Network Traffic Analysis | Sentinel AI Blue Team" },
      {
        property: "og:description",
        content:
          "Rule-based intrusion detection over monitored TCP SYN traffic with on-demand attack simulation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Traffic,
});

const RULES = [
  {
    key: "port_scan",
    icon: ScanSearch,
    title: "Port Scan",
    detail: "8 or more distinct destination ports from one source IP within a 5s window",
    severity: "high",
  },
  {
    key: "syn_flood",
    icon: Waves,
    title: "SYN Flood",
    detail: "40 or more SYN packets from one source IP within a 5s window",
    severity: "critical",
  },
  {
    key: "risky_port",
    icon: Lock,
    title: "Risky Port Access",
    detail: "Connections to FTP (21), Telnet (23) or RDP (3389)",
    severity: "medium",
  },
] as const;

function Traffic() {
  const qc = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useQuery(intrusionQuery());

  const simulate = useMutation({
    mutationFn: api.simulate,
    onSuccess: (res) => {
      toast.success(`${res.status} — ${res.alert_count} alerts raised`);
      qc.invalidateQueries({ queryKey: ["intrusion"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const alerts = data?.alerts ?? [];
  const counts = RULES.map((r) => ({
    ...r,
    count: alerts.filter((a) => a.type === r.key).length,
  }));

  return (
    <AppShell>
      <PageHeader
        title="Network Traffic Analysis"
        subtitle="Rule-based detection over monitored TCP SYN traffic"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isLoading}>
              <RefreshCw className="size-4" aria-hidden /> Refresh
            </Button>
            <Button size="sm" onClick={() => simulate.mutate()} disabled={simulate.isPending}>
              <Radio className="size-4" aria-hidden />
              {simulate.isPending ? "Running…" : "Run Security Simulation"}
            </Button>
          </>
        }
      />

      <div className="mb-6 rounded-xl border border-primary/25 bg-primary/8 px-4 py-3 text-xs text-muted-foreground">
        The backend seeds the monitor with simulated traffic on startup and on every simulation run,
        and does not tag alerts as simulated vs. live. Treat current detections as{" "}
        <span className="font-mono font-semibold text-primary">SIMULATED EVENTS</span> unless the
        monitor is switched to live capture mode.
      </div>

      {isError ? (
        <ApiErrorState message={(error as Error)?.message} onRetry={() => refetch()} />
      ) : (
        <div className="space-y-6">
          {/* Traffic Summary */}
          {isLoading ? (
            <Skeleton className="h-48 w-full rounded-xl" />
          ) : alerts.length > 0 ? (
            <TrafficSummary alerts={alerts} />
          ) : null}

          <div className="grid gap-4 md:grid-cols-3">
            {counts.map((r) => {
              const Icon = r.icon;
              return (
                <div key={r.key} className="panel p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">{r.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{r.detail}</p>
                    </div>
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-2/70 text-primary ring-1 ring-border">
                      <Icon className="size-4" aria-hidden />
                    </span>
                  </div>
                  {isLoading ? (
                    <Skeleton className="mt-4 h-8 w-14" />
                  ) : (
                    <p className="mt-4 font-mono text-2xl font-semibold tabular-nums">{r.count}</p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Port Manager */}
          <PortManager />

          <section className="panel p-5">
            <h2 className="mb-4 text-base font-semibold">Detection Log</h2>
            {isLoading ? (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-20 w-full rounded-xl" />
                ))}
              </div>
            ) : alerts.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No traffic detections"
                description="Run a security simulation to exercise the detection rules."
              />
            ) : (
              <div className="space-y-3">
                {[...alerts].reverse().map((a) => (
                  <AlertRow key={a.id} alert={a} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </AppShell>
  );
}
