import { getApiBaseUrl } from "./apiConfig";

/**
 * Centralized client for the existing Flask backend (network-security-module/app.py).
 * Contract implemented by the backend — do not extend with invented endpoints:
 *   GET  /health           -> { status, module }
 *   GET  /detect-intrusion -> { status, threat_detected, alert_count, alerts[], severity }
 *   POST /scan-url  {url}  -> { url, is_phishing, risk_score }  | 400 { error }
 *   POST /simulate         -> { status, alert_count }
 *   GET  /ports            -> { status, ports{}, monitored_count, total_count }
 *   GET  /ports/:port      -> { status, port, config{} }
 *   POST /ports/:port/toggle -> { status, port, enabled, message }
 *   POST /ports/:port/enable -> { status, port, enabled, message }
 *   POST /ports/:port/disable -> { status, port, enabled, message }
 *   GET  /ports/stats      -> { status, total, monitored, disabled, by_risk{}, enabled_ports[], disabled_ports[] }
 */

export type Severity = "critical" | "high" | "medium" | "none";

export interface Alert {
  id: string;
  timestamp: string;
  source_ip: string;
  destination_ip?: string;
  destination_port?: number;
  /** rule id produced by traffic_monitor.py */
  type: "port_scan" | "syn_flood" | "risky_port" | string;
  severity: Exclude<Severity, "none">;
  message: string;
  recommendations?: string[];
  /** port_scan only: list of detected ports */
  detected_ports?: number[];
  /** port_scan only: map of port -> service name */
  port_services?: Record<string, string>;
}

export interface IntrusionResponse {
  status: string;
  threat_detected: boolean;
  alert_count: number;
  alerts: Alert[];
  severity: Severity;
}

export interface ScanUrlResponse {
  url: string;
  is_phishing: boolean;
  risk_score: number;
}

export interface HealthResponse {
  status: string;
  module: string;
}

export interface SimulateResponse {
  status: string;
  alert_count: number;
}

export interface PortConfig {
  service: string;
  risk: "high" | "medium" | "low";
  description: string;
  enabled: boolean;
}

export interface PortsResponse {
  status: string;
  ports: Record<string, PortConfig>;
  monitored_count: number;
  total_count: number;
}

export interface PortResponse {
  status: string;
  port: string;
  config: PortConfig;
}

export interface PortToggleResponse {
  status: string;
  port: string;
  enabled: boolean;
  message: string;
}

export interface PortStatsResponse {
  status: string;
  total: number;
  monitored: number;
  disabled: number;
  by_risk: {
    high: number;
    medium: number;
    low: number;
  };
  enabled_ports: string[];
  disabled_ports: string[];
}

export class ApiError extends Error {
  status: number | undefined;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit, timeoutMs = 15000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${getApiBaseUrl()}${path}`, {
      ...init,
      signal: controller.signal,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
    const text = await res.text();
    let body: unknown = undefined;
    try {
      body = text ? JSON.parse(text) : undefined;
    } catch {
      body = text;
    }
    if (!res.ok) {
      const msg =
        (body && typeof body === "object" && "error" in body
          ? String((body as { error: unknown }).error)
          : `Request failed with status ${res.status}`) || "Request failed";
      throw new ApiError(msg, res.status);
    }
    return body as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("Request timed out — is the Flask backend running?");
    }
    throw new ApiError(
      "Cannot reach the Sentinel backend. Check the API base URL in Settings and that Flask is running.",
    );
  }
}

export const api = {
  health: () => request<HealthResponse>("/health"),
  detectIntrusion: () => request<IntrusionResponse>("/detect-intrusion"),
  scanUrl: (url: string) =>
    request<ScanUrlResponse>("/scan-url", { method: "POST", body: JSON.stringify({ url }) }),
  simulate: () => request<SimulateResponse>("/simulate", { method: "POST" }),

  // Port Management APIs
  getPorts: () => request<PortsResponse>("/ports"),
  getPort: (port: string) => request<PortResponse>(`/ports/${port}`),
  togglePort: (port: string) => request<PortToggleResponse>(`/ports/${port}/toggle`, { method: "POST" }),
  enablePort: (port: string) => request<PortToggleResponse>(`/ports/${port}/enable`, { method: "POST" }),
  disablePort: (port: string) => request<PortToggleResponse>(`/ports/${port}/disable`, { method: "POST" }),
  getPortStats: () => request<PortStatsResponse>("/ports/stats"),
};
