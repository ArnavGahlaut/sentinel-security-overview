import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Wifi, WifiOff, Antenna, Bluetooth, Radio, Satellite, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface AttackResult {
  status: string;
  attack_type: string;
  mitre_id: string;
  result: any;
}

export function WiFiAttackPanel() {
  const qc = useQueryClient();
  const [lastAttack, setLastAttack] = useState<string | null>(null);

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
      setLastAttack(`WiFi Sniffing: ${data.result.packets_captured} packets captured`);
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
      setLastAttack(`Evil Twin: Rogue AP "${data.result.fake_ssid}" active`);
      qc.invalidateQueries({ queryKey: ["intrusion"] });
    },
    onError: () => {
      toast.error("Evil twin failed - Red Team API not running?");
    },
  });

  const wifiProbeFlood = useMutation({
    mutationFn: async () => {
      const response = await fetch("http://localhost:5002/wifi-probe-flood", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packet_count: 50,
        }),
      });
      if (!response.ok) throw new Error("Probe flood failed");
      return response.json() as Promise<AttackResult>;
    },
    onSuccess: (data) => {
      toast.success(`Probe Flood executed - T1592.002 attack`);
      setLastAttack(`Probe Flood: ${data.result.packets_sent} probe requests`);
      qc.invalidateQueries({ queryKey: ["intrusion"] });
    },
    onError: () => {
      toast.error("Probe flood failed - Red Team API not running?");
    },
  });

  const wifiBeaconFlood = useMutation({
    mutationFn: async () => {
      const response = await fetch("http://localhost:5002/wifi-beacon-flood", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ap_count: 20,
        }),
      });
      if (!response.ok) throw new Error("Beacon flood failed");
      return response.json() as Promise<AttackResult>;
    },
    onSuccess: (data) => {
      toast.success(`Beacon Flood executed - T1592 attack`);
      setLastAttack(`Beacon Flood: ${data.result.fake_aps} fake APs`);
      qc.invalidateQueries({ queryKey: ["intrusion"] });
    },
    onError: () => {
      toast.error("Beacon flood failed - Red Team API not running?");
    },
  });

  const wifiAuthDos = useMutation({
    mutationFn: async () => {
      const response = await fetch("http://localhost:5002/wifi-auth-dos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packet_count: 50,
        }),
      });
      if (!response.ok) throw new Error("Auth DoS failed");
      return response.json() as Promise<AttackResult>;
    },
    onSuccess: (data) => {
      toast.success(`Auth DoS executed - T1498 attack`);
      setLastAttack(`Auth DoS: ${data.result.auth_frames_sent} auth frames`);
      qc.invalidateQueries({ queryKey: ["intrusion"] });
    },
    onError: () => {
      toast.error("Auth DoS failed - Red Team API not running?");
    },
  });

  const isRunning = wifiDeauth.isPending || wifiSniffing.isPending || wifiEvilTwin.isPending || wifiProbeFlood.isPending || wifiBeaconFlood.isPending || wifiAuthDos.isPending;

  return (
    <div className="rounded-xl border-2 border-amber-500/30 bg-gradient-to-br from-amber-50 to-yellow-50 p-4 shadow-lg">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-full bg-gradient-to-r from-amber-400 to-orange-500">
            <Wifi className="size-5 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-lg bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
              📡 WiFi Attack Simulator
            </h3>
            <p className="text-xs text-amber-700/70">
              Simulate wireless network attacks for testing
            </p>
          </div>
        </div>
      </div>

      <div className="mb-6">
        <div className="grid grid-cols-3 gap-2">
          <Button
            onClick={() => wifiDeauth.mutate()}
            disabled={isRunning}
            variant="outline"
            className="h-20 flex flex-col gap-1 border-amber-500/30 hover:border-amber-500 hover:bg-gradient-to-br hover:from-amber-50 hover:to-orange-50"
          >
            <WifiOff className="size-5 text-amber-600" />
            <span className="text-xs font-medium">Deauth</span>
            <span className="text-xs text-amber-600">T1547.009</span>
          </Button>

          <Button
            onClick={() => wifiSniffing.mutate()}
            disabled={isRunning}
            variant="outline"
            className="h-20 flex flex-col gap-1 border-blue-500/30 hover:border-blue-500 hover:bg-gradient-to-br hover:from-blue-50 hover:to-indigo-50"
          >
            <Antenna className="size-5 text-blue-600" />
            <span className="text-xs font-medium">Sniffing</span>
            <span className="text-xs text-blue-600">T1040</span>
          </Button>

          <Button
            onClick={() => wifiEvilTwin.mutate()}
            disabled={isRunning}
            variant="outline"
            className="h-20 flex flex-col gap-1 border-red-500/30 hover:border-red-500 hover:bg-gradient-to-br hover:from-red-50 hover:to-pink-50"
          >
            <Satellite className="size-5 text-red-600" />
            <span className="text-xs font-medium">Evil Twin</span>
            <span className="text-xs text-red-600">T1563.002</span>
          </Button>

          <Button
            onClick={() => wifiProbeFlood.mutate()}
            disabled={isRunning}
            variant="outline"
            className="h-20 flex flex-col gap-1 border-purple-500/30 hover:border-purple-500 hover:bg-gradient-to-br hover:from-purple-50 hover:to-violet-50"
          >
            <Bluetooth className="size-5 text-purple-600" />
            <span className="text-xs font-medium">Probe Flood</span>
            <span className="text-xs text-purple-600">T1592.002</span>
          </Button>

          <Button
            onClick={() => wifiBeaconFlood.mutate()}
            disabled={isRunning}
            variant="outline"
            className="h-20 flex flex-col gap-1 border-green-500/30 hover:border-green-500 hover:bg-gradient-to-br hover:from-green-50 hover:to-emerald-50"
          >
            <Radio className="size-5 text-green-600" />
            <span className="text-xs font-medium">Beacon Flood</span>
            <span className="text-xs text-green-600">T1592</span>
          </Button>

          <Button
            onClick={() => wifiAuthDos.mutate()}
            disabled={isRunning}
            variant="outline"
            className="h-20 flex flex-col gap-1 border-rose-500/30 hover:border-rose-500 hover:bg-gradient-to-br hover:from-rose-50 hover:to-pink-50"
          >
            <Zap className="size-5 text-rose-600" />
            <span className="text-xs font-medium">Auth DoS</span>
            <span className="text-xs text-rose-600">T1498</span>
          </Button>
        </div>
      </div>

      {lastAttack && (
        <div className="rounded-lg border border-emerald-500/30 bg-gradient-to-r from-emerald-50 to-green-50 p-3 text-sm flex items-start gap-2">
          <div className="size-4 rounded-full bg-emerald-400 flex items-center justify-center">
            <Wifi className="size-2.5 text-white" />
          </div>
          <div>
            <p className="font-medium text-emerald-700">Last Attack</p>
            <p className="text-xs text-emerald-600">{lastAttack}</p>
          </div>
        </div>
      )}

      {isRunning && (
        <div className="mt-3 rounded-lg border border-amber-500/30 bg-gradient-to-r from-amber-50 to-orange-50 p-3 text-sm flex items-center gap-2">
          <div className="size-4 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
          <p className="text-amber-700 font-medium">WiFi attack in progress...</p>
        </div>
      )}

      <div className="mt-4 text-xs text-amber-700/70">
        <p>⚠️ Simulated WiFi attacks for educational purposes only</p>
        <p>🎯 Blue Team will detect: T1040, T1547.009, T1563.002</p>
      </div>
    </div>
  );
}