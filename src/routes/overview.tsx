import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldAlert, Siren, Flame, Gauge, RefreshCw, Radio, Zap, Activity } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/soc/PageHeader";
import { MetricCard } from "@/components/soc/MetricCard";
import { ThreatActivity } from "@/components/soc/ThreatActivity";
import { AlertRow } from "@/components/soc/AlertRow";
import { AlertDetailDialog } from "@/components/soc/AlertDetailDialog";
import { PacketFlowMonitor } from "@/components/soc/PacketFlowMonitor";
import { SecurityScore } from "@/components/soc/SecurityScore";
import { AiInsight } from "@/components/soc/AiInsight";
import { ApiErrorState } from "@/components/soc/ApiErrorState";
import { EmptyState } from "@/components/soc/EmptyState";
import { FridayAgent } from "@/components/soc/FridayAgent";
import { FridayAI } from "@/components/soc/FridayAI";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { intrusionQuery } from "@/services/queries";
import { api } from "@/services/api";
import type { Alert } from "@/services/api";
import { computeSecurityScore, countBySeverity } from "@/lib/security";

export const Route = createFileRoute("/overview")({
  head: () => ({
    meta: [
      { title: "Cyber Defense Overview | Sentinel AI SOC" },
      {
        name: "description",
        content:
          "Real-time SOC overview of intrusion alerts, threat activity and security posture from the Sentinel AI Blue Team backend.",
      },
      { property: "og:title", content: "Cyber Defense Overview | Sentinel AI SOC" },
      {
        property: "og:description",
        content:
          "Real-time monitoring and AI-powered threat detection for the Sentinel AI Blue Team module.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Overview,
});

function Overview() {
  const qc = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useQuery(intrusionQuery());
  const [selected, setSelected] = useState<Alert | null>(null);

  const simulate = useMutation({
    mutationFn: api.simulate,
    onSuccess: (res) => {
      toast.success(`Simulation complete — ${res.alert_count} alerts raised`);
      qc.invalidateQueries({ queryKey: ["intrusion"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const alerts = data?.alerts;
  const counts = countBySeverity(alerts ?? []);
  const score = data ? computeSecurityScore(alerts ?? []) : null;

  return (
    <AppShell>
      <PageHeader
        title="Cyber Defense Overview"
        subtitle="Real-time monitoring and AI-powered threat detection"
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

      {isError ? (
        <ApiErrorState message={(error as Error)?.message} onRetry={() => refetch()} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Total Alerts"
              value={data?.alert_count ?? null}
              icon={ShieldAlert}
              hint="Reported by /detect-intrusion"
              loading={isLoading}
              href="/blue-team/threats"
            />
            <MetricCard
              label="Critical Threats"
              value={data ? (counts["critical"] ?? 0) : null}
              icon={Siren}
              tone="critical"
              hint="In the latest returned alerts"
              loading={isLoading}
              href="/blue-team/threats"
            />
            <MetricCard
              label="High Risk Events"
              value={data ? (counts["high"] ?? 0) : null}
              icon={Flame}
              tone="high"
              hint="In the latest returned alerts"
              loading={isLoading}
              href="/blue-team/threats"
            />
            <MetricCard
              label="Security Score"
              value={score}
              icon={Gauge}
              tone="safe"
              hint="Computed from live alerts"
              loading={isLoading}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <div className="space-y-6 xl:col-span-2">
              {isLoading ? (
                <Skeleton className="h-80 w-full rounded-xl" />
              ) : (
                <ThreatActivity alerts={alerts ?? []} />
              )}

              <section className="panel p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-semibold">Live Threat Intelligence</h2>
                  <span className="label-eyebrow">
                    {data?.threat_detected ? "Threats detected" : "Nominal"}
                  </span>
                </div>
                {isLoading ? (
                  <div className="space-y-3">
                    {[0, 1, 2].map((i) => (
                      <Skeleton key={i} className="h-20 w-full rounded-xl" />
                    ))}
                  </div>
                ) : alerts && alerts.length > 0 ? (
                  <div className="space-y-3">
                    {[...alerts].reverse().map((a) => (
                      <AlertRow key={a.id} alert={a} onSelect={setSelected} />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={ShieldAlert}
                    title="No active alerts"
                    description="The intrusion monitor has not raised any alerts."
                  />
                )}
              </section>
            </div>

            <div className="space-y-6">
              <section className="panel p-5">
                <h2 className="mb-4 text-base font-semibold">Security Score</h2>
                <SecurityScore score={score} />
              </section>
              <AiInsight alerts={alerts} />
              <PacketFlowMonitor />
              <FridayAgent />
            </div>
          </div>
        </div>
      )}

      <AlertDetailDialog alert={selected} onOpenChange={(o) => !o && setSelected(null)} />
      <FridayAI />
    </AppShell>
  );
}
