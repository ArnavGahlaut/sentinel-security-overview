import { useSyncExternalStore } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Download, FileText, Trash2, XCircle } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/soc/PageHeader";
import { EmptyState } from "@/components/soc/EmptyState";
import { SeverityBadge } from "@/components/soc/SeverityBadge";
import { Button } from "@/components/ui/button";
import { clearIncidentReports, readIncidentReports } from "@/lib/jarvis";
import { threatLabel } from "@/lib/security";
import { buildIncidentReportsPdf, downloadBlob } from "@/lib/incident-pdf";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Incident Reports | Sentinel AI" },
      {
        name: "description",
        content:
          "Local incident reports created when a student acknowledges or ignores real Blue Team alerts.",
      },
      { property: "og:title", content: "Incident Reports | Sentinel AI" },
      {
        property: "og:description",
        content: "Review real alert details and the student's manual incident decision.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Reports,
});

function subscribeReports(callback: () => void) {
  window.addEventListener("sentinel:incident-reports", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("sentinel:incident-reports", callback);
    window.removeEventListener("storage", callback);
  };
}

function Reports() {
  const reports = useSyncExternalStore(subscribeReports, readIncidentReports, () => []);

  return (
    <AppShell>
      <PageHeader
        title="Incident Reports"
        subtitle="Created only when you manually acknowledge or ignore a real Blue Team alert"
        actions={
          reports.length > 0 ? (
            <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() =>
                downloadBlob(
                  buildIncidentReportsPdf(reports),
                  `sentinel-incident-reports-${new Date().toISOString().slice(0, 10)}.pdf`,
                )
              }
            >
              <Download className="size-4" aria-hidden /> Download PDF
            </Button>
            <Button variant="outline" size="sm" onClick={clearIncidentReports}>
              <Trash2 className="size-4" aria-hidden /> Clear local reports
            </Button>
            </div>
          ) : undefined
        }
      />

      <div className="panel mb-6 text-sm text-muted-foreground p-4">
        Reports are saved in this browser only. They do not change the alert, firewall, or Flask
        backend.
      </div>

      {reports.length === 0 ? (
        <div className="panel p-6">
          <EmptyState
            icon={FileText}
            title="No incident reports yet"
            description="Open an alert in Threat Monitor and choose Acknowledge or Ignore to create its report."
          />
          <Button asChild className="mt-5">
            <Link to="/blue-team/threats">Open Threat Monitor</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => {
            const alert = report.alert;
            return (
              <article key={alert.id} className="panel p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <SeverityBadge severity={alert.severity} />
                  <h2 className="font-semibold">{threatLabel(alert.type)}</h2>
                  <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    {report.choice === "acknowledged" ? (
                      <CheckCircle2 className="size-4 text-safe" aria-hidden />
                    ) : (
                      <XCircle className="size-4" aria-hidden />
                    )}
                    {report.choice === "acknowledged" ? "Acknowledged" : "Ignored"} manually
                  </span>
                </div>

                <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <dt className="label-eyebrow">Alert ID</dt>
                    <dd className="mt-1 font-mono text-xs">{alert.id}</dd>
                  </div>
                  <div>
                    <dt className="label-eyebrow">Timestamp</dt>
                    <dd className="mt-1 font-mono text-xs">{alert.timestamp}</dd>
                  </div>
                  <div>
                    <dt className="label-eyebrow">Source IP</dt>
                    <dd className="mt-1 font-mono">{alert.source_ip}</dd>
                  </div>
                  {alert.destination_ip && (
                    <div>
                      <dt className="label-eyebrow">Destination IP</dt>
                      <dd className="mt-1 font-mono">{alert.destination_ip}</dd>
                    </div>
                  )}
                  {alert.destination_port !== undefined && (
                    <div>
                      <dt className="label-eyebrow">Destination port</dt>
                      <dd className="mt-1 font-mono">{alert.destination_port}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="label-eyebrow">Decision saved</dt>
                    <dd className="mt-1 font-mono text-xs">{report.resolvedAt}</dd>
                  </div>
                </dl>

                <div className="mt-5">
                  <p className="label-eyebrow">Action history</p>
                  <ol className="mt-2 space-y-1 text-xs">
                    {report.history.map((h, i) => (
                      <li key={i} className="flex gap-3 font-mono">
                        <span className="text-muted-foreground">{h.at}</span>
                        <span>{h.choice === "acknowledged" ? "Acknowledged" : "Ignored"}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {alert.type === "port_scan" && !!alert.detected_ports?.length && (
                  <div className="mt-5">
                    <p className="label-eyebrow">Detected ports + services</p>
                    <ul className="mt-2 flex flex-wrap gap-2 text-xs">
                      {alert.detected_ports.map((port) => (
                        <li
                          key={port}
                          className="rounded-md border border-border px-2 py-1 font-mono"
                        >
                          {port} · {alert.port_services?.[String(port)] ?? "Unknown"}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-5">
                  <p className="label-eyebrow">Backend recommendations</p>
                  {alert.recommendations?.length ? (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                      {alert.recommendations.map((recommendation, index) => (
                        <li key={index}>{recommendation}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-muted-foreground">
                      None returned by the backend.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
