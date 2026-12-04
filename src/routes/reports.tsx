import { createFileRoute } from "@tanstack/react-router";
import { FileText, ShieldCheck, Fish, Radar, Clock } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/soc/PageHeader";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Security Reports | Sentinel AI" },
      {
        name: "description",
        content: "Planned security assessment, threat summary, phishing analysis and intrusion reports for the Sentinel AI platform.",
      },
      { property: "og:title", content: "Security Reports | Sentinel AI" },
      { property: "og:description", content: "Exportable SOC reporting for threat, phishing and intrusion activity — coming soon." },
    ],
  }),
  component: Reports,
});

const PLANNED = [
  { icon: ShieldCheck, title: "Security Assessment", desc: "Posture snapshot across monitored detection rules." },
  { icon: Radar, title: "Threat Summary", desc: "Aggregated intrusion alerts by severity and source." },
  { icon: Fish, title: "Phishing Analysis", desc: "Batch URL classification results and risk distribution." },
  { icon: FileText, title: "Intrusion Detection Report", desc: "Timeline of rule triggers with mitigation notes." },
];

function Reports() {
  return (
    <AppShell>
      <PageHeader title="Reports" subtitle="Exportable SOC reporting for audits, viva demos and post-incident review" />

      <div className="panel mb-6 flex items-center gap-3 p-4 text-sm text-muted-foreground">
        <Clock className="size-4 shrink-0 text-primary" aria-hidden />
        No report-generation endpoint exists in the backend yet. These report types are planned once the reporting
        service (and PDF export) is implemented.
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {PLANNED.map((p) => {
          const Icon = p.icon;
          return (
            <div key={p.title} className="panel p-5 opacity-90">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface-2/70 text-primary ring-1 ring-border">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{p.title}</p>
                    <span className="rounded-md border border-border px-2 py-0.5 font-mono text-[0.6rem] uppercase tracking-widest text-muted-foreground">
                      Coming soon
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{p.desc}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
