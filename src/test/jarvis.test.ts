import { beforeEach, describe, expect, it } from "vitest";
import type { Alert } from "@/services/api";
import {
  alertAnnouncement,
  alertRecommendations,
  explainAlert,
  findNewAlerts,
  readIncidentReports,
  recordIncidentReport,
} from "@/lib/jarvis";

const alert: Alert = {
  id: "alert-42",
  timestamp: "2026-12-04 12:00:00",
  source_ip: "192.168.1.20",
  destination_ip: "192.168.1.10",
  destination_port: 22,
  type: "port_scan",
  severity: "high",
  message: "Port scan detected from 192.168.1.20",
  recommendations: ["Close unused ports."],
  detected_ports: [22, 80],
  port_services: { "22": "SSH", "80": "HTTP" },
};

describe("JARVIS alert workflow", () => {
  beforeEach(() => window.localStorage.clear());

  it("uses stable alert IDs and does not re-trigger for an updated alert", () => {
    expect(findNewAlerts(new Set(["alert-42"]), [{ ...alert, message: "Updated" }])).toEqual([]);
    expect(
      findNewAlerts(new Set(["alert-42"]), [alert, { ...alert, id: "alert-43" }]).map((a) => a.id),
    ).toEqual(["alert-43"]);
  });

  it("builds the announcement from the real severity and type", () => {
    expect(alertAnnouncement(alert)).toBe(
      "Sir, a high Port Scan has been detected. Opening your cyber project dashboard.",
    );
  });

  it("explains detected ports from the real alert object", () => {
    expect(explainAlert(alert)).toContain("2 ports were detected: 22, 80.");
    expect(explainAlert(alert)).toContain("192.168.1.20");
  });

  it("reads only backend recommendations and never substitutes invented advice", () => {
    expect(alertRecommendations(alert)).toContain("Close unused ports.");
    const { recommendations: _recommendations, ...withoutRecommendations } = alert;
    expect(alertRecommendations(withoutRecommendations)).toContain(
      "The backend did not return recommendations",
    );
  });

  it("creates a report with the student's manual choice and replaces a repeat decision", () => {
    recordIncidentReport(alert, "acknowledged");
    recordIncidentReport(alert, "ignored");
    const reports = readIncidentReports();
    expect(reports).toHaveLength(1);
    expect(reports[0]?.choice).toBe("ignored");
    expect(reports[0]?.alert.id).toBe("alert-42");
    expect(reports[0]?.alert.recommendations).toEqual(["Close unused ports."]);
  });
});
