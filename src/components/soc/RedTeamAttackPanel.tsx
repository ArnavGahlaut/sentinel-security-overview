import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Radio, Scan, Shield, Zap, AlertTriangle, CheckCircle, Wifi, WifiOff, Antenna } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface AttackResult {
  status: string;
  attack_type: string;
  mode: string;
  result: any;
}

export function RedTeamAttackPanel() {
  const qc = useQueryClient();
  const [lastAttack, setLastAttack] = useState<string | null>(null);

  const portScan = useMutation({
    mutationFn: async () => {
      const response = await fetch("http://localhost:5002/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_ip: "127.0.0.1",
          port_start: 20,
          port_end: 100,
        }),
      });
      if (!response.ok) throw new Error("Port scan failed");
      return response.json() as Promise<AttackResult>;
    },
    onSuccess: (data) => {
      toast.success(`Port Scan executed - ${data.result.scanned} ports scanned, ${data.result.open_ports.length} open`);
      setLastAttack(`Port Scan: ${data.result.open_ports.length} ports open`);
      qc.invalidateQueries({ queryKey: ["intrusion"] });
    },
    onError: () => {
      toast.error("Port scan failed - Red Team API not running?");
    },
  });

  const synFlood = useMutation({
    mutationFn: async () => {
      const response = await fetch("http://localhost:5002/flood", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_ip: "127.0.0.1",
          target_port: 80,
          packet_count: 50,
        }),
      });
      if (!response.ok) throw new Error("SYN flood failed");
      return response.json() as Promise<AttackResult>;
    },
    onSuccess: (data) => {
      toast.success(`SYN Flood executed - ${data.result.packets_sent} packets sent`);
      setLastAttack(`SYN Flood: ${data.result.packets_sent} packets sent`);
      qc.invalidateQueries({ queryKey: ["intrusion"] });
    },
    onError: () => {
      toast.error("SYN flood failed - Red Team API not running?");
    },
  });

  const riskyProbe = useMutation({
    mutationFn: async () => {
      const response = await fetch("http://localhost:5002/probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_ip: "127.0.0.1",
          ports: [21, 23, 3389],
        }),
      });
      if (!response.ok) throw new Error("Risky probe failed");
      return response.json() as Promise<AttackResult>;
    },
    onSuccess: (data) => {
      toast.success(`Risky Port Probe executed - ${data.result.probed_ports.length} ports probed`);
      setLastAttack(`Risky Probe: ${data.result.probed_ports.join(", ")}`);
      qc.invalidateQueries({ queryKey: ["intrusion"] });
    },
    onError: () => {
      toast.error("Risky probe failed - Red Team API not running?");
    },
  });

  const fullChain = useMutation({
    mutationFn: async () => {
      const response = await fetch("http://localhost:5002/attack-chain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_ip: "127.0.0.1",
        }),
      });
      if (!response.ok) throw new Error("Attack chain failed");
      return response.json() as Promise<AttackResult>;
    },
    onSuccess: (data) => {
      toast.success("Full attack chain executed successfully!");
      setLastAttack(
        `Full Chain: ${data.result.scan.scanned} ports scanned, ${data.result.flood.packets_sent} packets sent`
      );
      qc.invalidateQueries({ queryKey: ["intrusion"] });
    },
    onError: () => {
      toast.error("Attack chain failed - Red Team API not running?");
    },
  });

  const wifiDeauth = useMutation({
    mutationFn: async () => {
      const response = await fetch("http://localhost:5002/wifi-deauth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_ssid: "Sentinel_Network",
          packet_count: 20,
        }),
      });
      if (!response.ok) throw new Error("WiFi deauth failed");
      return response.json() as Promise<AttackResult>;
    },
    onSuccess: (data) => {
      toast.success(`WiFi Deauth executed - T1547.009 attack simulated`);
      setLastAttack(`WiFi Deauth: 20 deauth frames sent`);
      qc.invalidateQueries({ queryKey: ["intrusion"] });
    },
    onError: () => {
      toast.error("WiFi deauth failed - Red Team API not running?");
    },
  });

  const wifiSniffing = useMutation({
    mutationFn: async () => {
      const response = await fetch("http://localhost:5002/wifi-sniff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          duration: 10,
        }),
      });
      if (!response.ok) throw new Error("WiFi sniffing failed");
      return response.json() as Promise<AttackResult>;
    },
    onSuccess: (data) => {
      toast.success(`WiFi Sniffing executed - T1040 attack detected`);
      setLastAttack(`WiFi Sniffing: 10 seconds of packet capture`);
      qc.invalidateQueries({ queryKey: ["intrusion"] });
    },
    onError: () => {
      toast.error("WiFi sniffing failed - Red Team API not running?");
    },
  });

  const wifiEvilTwin = useMutation({
    mutationFn: async () => {
      const response = await fetch("http://localhost:5002/wifi-evil-twin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fake_ssid: "Free_WiFi_Hotspot",
        }),
      });
      if (!response.ok) throw new Error("Evil twin failed");
      return response.json() as Promise<AttackResult>;
    },
    onSuccess: (data) => {
      toast.success(`Evil Twin executed - T1563.002 rogue AP created`);
      setLastAttack(`Evil Twin: Rogue AP "Free_WiFi_Hotspot" active`);
      qc.invalidateQueries({ queryKey: ["intrusion"] });
    },
    onError: () => {
      toast.error("Evil twin failed - Red Team API not running?");
    },
  });

  const isRunning = portScan.isPending || synFlood.isPending || riskyProbe.isPending || fullChain.isPending || wifiDeauth.isPending || wifiSniffing.isPending || wifiEvilTwin.isPending;

  return (
    <div className="rounded-xl border-2 border-critical/30 bg-card p-4">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-full bg-critical/20">
            <Zap className="size-5 text-critical" />
          </div>
          <div>
            <h3 className="font-bold text-lg">Red Team Attacks</h3>
            <p className="text-xs text-muted-foreground">
              Execute simulated attacks against localhost
            </p>
          </div>
        </div>
      </div>

      {/* Network Attacks */}
      <div className="mb-3">
        <p className="text-xs font-semibold text-muted-foreground mb-2">Network Attacks</p>
        <div className="grid grid-cols-2 gap-2">
          <Button
            onClick={() => portScan.mutate()}
            disabled={isRunning}
            variant="outline"
            className="h-20 flex flex-col gap-1 border-critical/30 hover:border-critical hover:bg-critical/10"
          >
            <Scan className="size-5" />
            <span className="text-xs font-medium">Port Scan</span>
            <span className="text-xs text-muted-foreground">Nmap-style</span>
          </Button>

          <Button
            onClick={() => synFlood.mutate()}
            disabled={isRunning}
            variant="outline"
            className="h-20 flex flex-col gap-1 border-critical/30 hover:border-critical hover:bg-critical/10"
          >
            <Radio className="size-5" />
            <span className="text-xs font-medium">SYN Flood</span>
            <span className="text-xs text-muted-foreground">50 packets</span>
          </Button>

          <Button
            onClick={() => riskyProbe.mutate()}
            disabled={isRunning}
            variant="outline"
            className="h-20 flex flex-col gap-1 border-critical/30 hover:border-critical hover:bg-critical/10"
          >
            <AlertTriangle className="size-5" />
            <span className="text-xs font-medium">Risky Ports</span>
            <span className="text-xs text-muted-foreground">FTP, Telnet, RDP</span>
          </Button>

          <Button
            onClick={() => fullChain.mutate()}
            disabled={isRunning}
            variant="outline"
            className="h-20 flex flex-col gap-1 border-critical/30 hover:border-critical hover:bg-critical/10"
          >
            <Shield className="size-5" />
            <span className="text-xs font-medium">Full Chain</span>
            <span className="text-xs text-muted-foreground">All attacks</span>
          </Button>
        </div>
      </div>

      {/* WiFi Attacks */}
      <div className="mb-4">
        <p className="text-xs font-semibold text-muted-foreground mb-2">📡 WiFi Attacks</p>
        <div className="grid grid-cols-3 gap-2">
          <Button
            onClick={() => wifiDeauth.mutate()}
            disabled={isRunning}
            variant="outline"
            className="h-20 flex flex-col gap-1 border-amber-500/30 hover:border-amber-500 hover:bg-amber-500/10"
          >
            <WifiOff className="size-5" />
            <span className="text-xs font-medium">Deauth</span>
            <span className="text-xs text-muted-foreground">T1547.009</span>
          </Button>

          <Button
            onClick={() => wifiSniffing.mutate()}
            disabled={isRunning}
            variant="outline"
            className="h-20 flex flex-col gap-1 border-amber-500/30 hover:border-amber-500 hover:bg-amber-500/10"
          >
            <Antenna className="size-5" />
            <span className="text-xs font-medium">Sniffing</span>
            <span className="text-xs text-muted-foreground">T1040</span>
          </Button>

          <Button
            onClick={() => wifiEvilTwin.mutate()}
            disabled={isRunning}
            variant="outline"
            className="h-20 flex flex-col gap-1 border-amber-500/30 hover:border-amber-500 hover:bg-amber-500/10"
          >
            <Wifi className="size-5" />
            <span className="text-xs font-medium">Evil Twin</span>
            <span className="text-xs text-muted-foreground">T1563.002</span>
          </Button>
        </div>
      </div>

      {lastAttack && (
        <div className="rounded-lg border border-safe/30 bg-safe/10 p-3 text-sm flex items-start gap-2">
          <CheckCircle className="size-4 text-safe mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-medium text-safe">Last Attack</p>
            <p className="text-xs text-muted-foreground">{lastAttack}</p>
          </div>
        </div>
      )}

      {isRunning && (
        <div className="mt-3 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm flex items-center gap-2">
          <div className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-primary font-medium">Attack in progress...</p>
        </div>
      )}

      <p className="mt-4 text-xs text-muted-foreground">
        ⚠️ Attacks target 127.0.0.1 only. Blue Team will detect and generate alerts.
      </p>
    </div>
  );
}
