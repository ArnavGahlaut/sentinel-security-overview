import { useQuery } from "@tanstack/react-query";
import { Activity, ArrowDownUp, Network, Zap, Radio } from "lucide-react";
import { api } from "@/services/api";

interface PacketStats {
  incoming: number;
  outgoing: number;
  total: number;
  protocols: {
    tcp: number;
    udp: number;
    icmp: number;
    other?: number;
  };
  packets_per_second?: number;
  last_update?: string;
  capture_active?: boolean;
}

export function PacketFlowMonitor() {
  // Fetch REAL packet stats from Scapy backend
  const { data: statsData, isLoading } = useQuery({
    queryKey: ["packet-stats"],
    queryFn: async () => {
      const response = await fetch("http://localhost:5001/packet-stats");
      if (!response.ok) throw new Error("Failed to fetch packet stats");
      return response.json();
    },
    refetchInterval: 2000, // Update every 2 seconds
  });

  const stats: PacketStats = statsData || {
    incoming: 0,
    outgoing: 0,
    total: 0,
    protocols: { tcp: 0, udp: 0, icmp: 0, other: 0 },
    packets_per_second: 0,
    capture_active: false,
  };

  const isActive = stats.total > 0;

  return (
    <section className="panel p-5">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="text-base font-semibold">Live Network Traffic</h2>
        <div className="flex items-center gap-2">
          <span
            className={`size-2 rounded-full ${isActive ? "bg-critical pulse-dot" : "bg-safe"}`}
            title={isActive ? "Activity detected" : "Normal traffic"}
          />
          <span className="label-eyebrow">Real-time</span>
        </div>
      </div>
      <p className="mb-5 text-xs text-muted-foreground">
        Live packet flow monitoring with protocol distribution
      </p>

      {/* Packet Flow Stats */}
      <div className="mb-4 grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-border/50 bg-card/30 p-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ArrowDownUp className="size-3.5" />
            Total
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{stats.total || 0}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {stats.packets_per_second ? `${stats.packets_per_second.toFixed(1)} pkts/sec` : "real-time"}
          </p>
        </div>

        <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
          <div className="flex items-center gap-2 text-xs text-primary">
            <Activity className="size-3.5" />
            Incoming
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-primary">
            {stats.incoming || 0}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">packets</p>
        </div>

        <div className="rounded-lg border border-border/50 bg-card/30 p-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Network className="size-3.5" />
            Outgoing
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{stats.outgoing || 0}</p>
          <p className="mt-1 text-xs text-muted-foreground">packets</p>
        </div>
      </div>

      {/* Protocol Distribution */}
      <div className="rounded-lg border border-border/50 bg-surface-2/30 p-4">
        <p className="mb-3 text-xs font-medium text-muted-foreground">Protocol Distribution</p>
        <div className="space-y-3">
          {/* TCP */}
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium">TCP</span>
              <span className="font-mono tabular-nums text-muted-foreground">
                {stats.protocols?.tcp || 0} pkts
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{
                  width: `${stats.total ? ((stats.protocols?.tcp || 0) / stats.total) * 100 : 0}%`,
                }}
              />
            </div>
          </div>

          {/* UDP */}
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium">UDP</span>
              <span className="font-mono tabular-nums text-muted-foreground">
                {stats.protocols?.udp || 0} pkts
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-medium transition-all duration-500"
                style={{
                  width: `${stats.total ? ((stats.protocols?.udp || 0) / stats.total) * 100 : 0}%`,
                }}
              />
            </div>
          </div>

          {/* ICMP */}
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium">ICMP</span>
              <span className="font-mono tabular-nums text-muted-foreground">
                {stats.protocols?.icmp || 0} pkts
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-safe transition-all duration-500"
                style={{
                  width: `${stats.total ? ((stats.protocols?.icmp || 0) / stats.total) * 100 : 0}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Status Indicator */}
      <div className="mt-4 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          {stats.capture_active ? (
            <>
              <Radio className="size-3.5 text-primary animate-pulse" />
              <span className="text-primary font-medium">
                ✅ Live Scapy Capture
              </span>
            </>
          ) : (
            <>
              <Zap className={`size-3.5 ${isActive ? "text-critical" : "text-safe"}`} />
              <span className={isActive ? "text-critical font-medium" : "text-muted-foreground"}>
                {isActive ? "High activity detected" : "Normal traffic flow"}
              </span>
            </>
          )}
        </div>
        <span className="font-mono text-muted-foreground">
          Updated: {stats.last_update || new Date().toLocaleTimeString()}
        </span>
      </div>
    </section>
  );
}
