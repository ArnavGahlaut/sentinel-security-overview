import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Zap, Activity, Cpu, Radio, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { api } from "@/services/api";

type AttackType = "port-scan" | "syn-flood" | "risky-ports" | "full-chain" | null;

interface AttackStatus {
  type: AttackType;
  isRunning: boolean;
  progress: number;
  message: string;
}

export function RedTeamAttackPanel() {
  const qc = useQueryClient();
  const [status, setStatus] = useState<AttackStatus>({
    type: null,
    isRunning: false,
    progress: 0,
    message: "Ready to attack",
  });

  const runAttack = useMutation({
    mutationFn: async (attackType: AttackType) => {
      if (!attackType) return;

      setStatus({
        type: attackType,
        isRunning: true,
        progress: 0,
        message: `🔴 RED TEAM: Initializing ${attackType.replace("-", " ")} attack...`,
      });

      // Simulate attack progression
      const delays = [300, 600, 900, 1200];
      const messages: Record<string, string[]> = {
        "port-scan": [
          "🔴 RED TEAM: Scanning port 21 (FTP)...",
          "🔴 RED TEAM: Scanning port 22 (SSH)...",
          "🔴 RED TEAM: Scanning port 80 (HTTP)...",
          "✅ Port scan complete — 81 ports detected",
        ],
        "syn-flood": [
          "🔴 RED TEAM: Sending SYN packets (10/sec)...",
          "🔴 RED TEAM: Escalating to 25 packets/sec...",
          "🔴 RED TEAM: Peak load — 50 packets/sec...",
          "✅ SYN flood simulation complete",
        ],
        "risky-ports": [
          "🔴 RED TEAM: Probing port 3389 (RDP)...",
          "🔴 RED TEAM: Probing port 445 (SMB)...",
          "🔴 RED TEAM: Attempting risky service access...",
          "✅ Risky port probing complete",
        ],
        "full-chain": [
          "🔴 RED TEAM: Starting full attack chain...",
          "🔴 RED TEAM: Phase 1 — Port reconnaissance...",
          "🔴 RED TEAM: Phase 2 — Vulnerability scanning...",
          "✅ Full attack chain complete — 15+ alerts raised",
        ],
      };

      const attackMessages = messages[attackType] || [];

      for (let i = 0; i < delays.length; i++) {
        await new Promise((resolve) => setTimeout(resolve, delays[i]));
        setStatus((prev) => ({
          ...prev,
          progress: ((i + 1) / delays.length) * 100,
          message: attackMessages[i] || "Attack in progress...",
        }));
      }

      // Trigger actual simulation on backend
      await api.simulate();

      // Refresh intrusion data
      qc.invalidateQueries({ queryKey: ["intrusion"] });

      return attackType;
    },
    onSuccess: (attackType) => {
      setStatus((prev) => ({
        ...prev,
        isRunning: false,
        progress: 100,
        message: "🎯 Attack complete — Blue Team should have detected threats",
      }));

      toast.success(`${status.type} attack simulation completed`);

      // Reset after 3 seconds
      setTimeout(() => {
        setStatus({
          type: null,
          isRunning: false,
          progress: 0,
          message: "Ready to attack",
        });
      }, 3000);
    },
    onError: (e: Error) => {
      toast.error(`Attack failed: ${e.message}`);
      setStatus({
        type: null,
        isRunning: false,
        progress: 0,
        message: "Attack failed",
      });
    },
  });

  const attackOptions = [
    {
      id: "port-scan" as AttackType,
      label: "Port Scan",
      icon: Radio,
      desc: "Network reconnaissance",
      color: "text-medium",
    },
    {
      id: "syn-flood" as AttackType,
      label: "SYN Flood",
      icon: Activity,
      desc: "DDoS simulation",
      color: "text-critical",
    },
    {
      id: "risky-ports" as AttackType,
      label: "Risky Ports",
      icon: AlertTriangle,
      desc: "High-risk service probing",
      color: "text-critical",
    },
    {
      id: "full-chain" as AttackType,
      label: "Full Attack",
      icon: Zap,
      desc: "Complete attack scenario",
      color: "text-critical",
    },
  ];

  return (
    <section className="panel p-5 border-critical/30 bg-critical/5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold">Red Team Attack Simulator</h2>
          <span className="text-xs font-medium px-2 py-1 rounded-full bg-critical/20 text-critical">
            SIMULATION MODE
          </span>
        </div>
        <div className="flex items-center gap-1">
          <div
            className={cn(
              "size-2 rounded-full",
              status.isRunning ? "bg-critical pulse-dot" : "bg-safe"
            )}
          />
          <span className="text-xs text-muted-foreground">
            {status.isRunning ? "Attack active" : "Idle"}
          </span>
        </div>
      </div>

      <p className="mb-4 text-xs text-muted-foreground">
        Simulate attacks from external machines and watch the Blue Team detect and respond to threats in real-time.
      </p>

      {/* Status Message */}
      <div className="mb-4 rounded-lg border border-border/50 bg-surface-2/30 p-3">
        <div className="flex items-start gap-2">
          <div className="mt-0.5">
            {status.isRunning ? (
              <Activity className="size-4 text-critical animate-pulse" />
            ) : status.progress === 100 ? (
              <CheckCircle2 className="size-4 text-safe" />
            ) : (
              <Cpu className="size-4 text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-mono">{status.message}</p>
            {status.isRunning && (
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border/50">
                <div
                  className="h-full bg-critical transition-all duration-300"
                  style={{ width: `${status.progress}%` }}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Attack Buttons */}
      <div className="grid grid-cols-2 gap-2">
        {attackOptions.map(({ id, label, icon: Icon, desc, color }) => (
          <Button
            key={id}
            variant={status.isRunning ? "outline" : "default"}
            size="sm"
            onClick={() => runAttack.mutate(id)}
            disabled={status.isRunning || runAttack.isPending}
            className={cn(
              "justify-start text-left h-auto py-2 px-3",
              status.type === id && status.isRunning && "ring-2 ring-critical"
            )}
          >
            <Icon className={cn("size-4 mr-2 flex-shrink-0", color)} aria-hidden />
            <div className="min-w-0">
              <div className="text-xs font-semibold">{label}</div>
              <div className="text-xs text-muted-foreground truncate">{desc}</div>
            </div>
          </Button>
        ))}
      </div>

      {/* Info Banner */}
      <div className="mt-4 rounded-lg border border-border/50 bg-surface-2/20 p-3">
        <p className="text-xs text-muted-foreground">
          💡 <span className="font-medium">Tip:</span> Watch the alerts section above to see Blue Team detections in real-time. Check the packet flow monitor to see network traffic changes during attacks.
        </p>
      </div>
    </section>
  );
}
