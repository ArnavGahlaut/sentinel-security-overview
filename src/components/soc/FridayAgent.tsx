import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Mic,
  MicOff,
  Play,
  Pause,
  Zap,
  Shield,
  AlertTriangle,
  Activity,
  Radio,
  Cpu,
  Brain,
  Settings,
  ChevronRight,
  CheckCircle,
  XCircle,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { api } from "@/services/api";
import { intrusionQuery } from "@/services/queries";

interface AgentAction {
  id: string;
  type: "analyze" | "defend" | "investigate" | "recommend" | "execute";
  description: string;
  status: "pending" | "running" | "completed" | "failed";
  timestamp: Date;
  result?: string;
}

// Real AI Agent that actually DOES things
class FridayAgentEngine {
  private qc: any;
  private isRunning: boolean = false;
  private intervalId: any = null;
  private actions: AgentAction[] = [];

  constructor(queryClient: any) {
    this.qc = queryClient;
  }

  async analyzeThreats(): Promise<AgentAction> {
    const action: AgentAction = {
      id: `action-${Date.now()}`,
      type: "analyze",
      description: "Analyzing current threat landscape...",
      status: "running",
      timestamp: new Date(),
    };

    try {
      // Fetch latest intrusion data
      const response = await fetch("http://localhost:5001/detect-intrusion");
      const data = await response.json();

      if (data.threat_detected) {
        action.result = `⚠️ ${data.alert_count} threats detected! Severity: ${data.severity}`;
        action.description = `Found ${data.alert_count} active threats - severity level: ${data.severity}`;
      } else {
        action.result = "✅ All clear - no threats detected";
        action.description = "Network security nominal";
      }
      action.status = "completed";
    } catch (e) {
      action.status = "failed";
      action.result = "Failed to analyze - backend may be down";
    }

    this.actions.unshift(action);
    return action;
  }

  async activateDefenses(): Promise<AgentAction> {
    const action: AgentAction = {
      id: `action-${Date.now()}`,
      type: "defend",
      description: "Strengthening network defenses...",
      status: "running",
      timestamp: new Date(),
    };

    try {
      // Toggle high-risk ports OFF
      const highRiskPorts = ["21", "23", "3389"]; // FTP, Telnet, RDP

      for (const port of highRiskPorts) {
        await fetch(`http://localhost:5001/ports/${port}/toggle`, {
          method: "POST",
        });
      }

      action.result = `✅ Defenses activated - ${highRiskPorts.length} high-risk ports disabled`;
      action.description = "Blue Team defense protocols activated";
      action.status = "completed";

      // Refresh port data
      this.qc.invalidateQueries({ queryKey: ["ports"] });
      this.qc.invalidateQueries({ queryKey: ["port-stats"] });
    } catch (e) {
      action.status = "failed";
      action.result = "Failed to activate defenses";
    }

    this.actions.unshift(action);
    return action;
  }

  async investigateLatest(): Promise<AgentAction> {
    const action: AgentAction = {
      id: `action-${Date.now()}`,
      type: "investigate",
      description: "Investigating latest security event...",
      status: "running",
      timestamp: new Date(),
    };

    try {
      const response = await fetch("http://localhost:5001/detect-intrusion");
      const data = await response.json();

      if (data.alerts && data.alerts.length > 0) {
        const latest = data.alerts[data.alerts.length - 1];
        action.result = `Source: ${latest.source_ip} | Type: ${latest.type} | Severity: ${latest.severity}`;
        action.description = `Investigated: ${latest.type} from ${latest.source_ip}`;
      } else {
        action.result = "No alerts to investigate";
        action.description = "No security events found";
      }
      action.status = "completed";
    } catch (e) {
      action.status = "failed";
      action.result = "Investigation failed";
    }

    this.actions.unshift(action);
    return action;
  }

  async runSimulation(): Promise<AgentAction> {
    const action: AgentAction = {
      id: `action-${Date.now()}`,
      type: "execute",
      description: "Running Red Team attack simulation...",
      status: "running",
      timestamp: new Date(),
    };

    try {
      const response = await fetch("http://localhost:5001/simulate", {
        method: "POST",
      });
      const data = await response.json();

      action.result = `✅ Simulation complete - ${data.alert_count} alerts generated`;
      action.description = "Red Team simulation executed successfully";
      action.status = "completed";

      // Refresh intrusion data
      this.qc.invalidateQueries({ queryKey: ["intrusion"] });
    } catch (e) {
      action.status = "failed";
      action.result = "Simulation failed";
    }

    this.actions.unshift(action);
    return action;
  }

  async makeDecision(): Promise<string> {
    // Fetch current state
    try {
      const response = await fetch("http://localhost:5001/detect-intrusion");
      const data = await response.json();

      if (data.alert_count > 10) {
        return "HIGH THREAT DETECTED - Recommending immediate defense activation";
      } else if (data.alert_count > 5) {
        return "MODERATE THREAT - Recommend investigation";
      } else if (data.alert_count > 0) {
        return "LOW THREAT - Monitoring continues";
      } else {
        return "ALL CLEAR - Systems nominal";
      }
    } catch {
      return "Unable to assess - backend may be offline";
    }
  }

  getActions(): AgentAction[] {
    return this.actions.slice(0, 10);
  }
}

export function FridayAgent() {
  const qc = useQueryClient();
  const { data } = useQuery(intrusionQuery());
  const [isAgentRunning, setIsAgentRunning] = useState(false);
  const [agentStatus, setAgentStatus] = useState("Standby");
  const [lastDecision, setLastDecision] = useState("Initializing...");
  const [actions, setActions] = useState<AgentAction[]>([]);
  const [currentAction, setCurrentAction] = useState<AgentAction | null>(null);
  const agentRef = useRef<FridayAgentEngine | null>(null);
  const [isMicListening, setIsMicListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Initialize agent
  useEffect(() => {
    agentRef.current = new FridayAgentEngine(qc);

    // Initialize speech recognition
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = "en-US";

      recognitionRef.current.onstart = () => setIsMicListening(true);
      recognitionRef.current.onend = () => setIsMicListening(false);

      recognitionRef.current.onresult = (event: any) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            transcript += event.results[i][0].transcript;
          }
        }
        if (transcript) {
          handleVoiceCommand(transcript);
        }
      };
    }

    // Initial status
    setAgentStatus("Ready");
    makeDecision();
  }, []);

  // Auto-pilot loop
  useEffect(() => {
    if (isAgentRunning && agentRef.current) {
      setAgentStatus("Auto-pilot Active");

      // Run analysis every 10 seconds
      const interval = setInterval(async () => {
        if (agentRef.current) {
          const decision = await agentRef.current.makeDecision();
          setLastDecision(decision);

          // Auto-action based on decision
          if (decision.includes("HIGH THREAT")) {
            await agentRef.current.activateDefenses();
            const updatedActions = agentRef.current.getActions();
            setActions(updatedActions);
          } else if (decision.includes("MODERATE")) {
            await agentRef.current.investigateLatest();
            const updatedActions = agentRef.current.getActions();
            setActions(updatedActions);
          }
        }
      }, 10000);

      return () => clearInterval(interval);
    } else {
      setAgentStatus("Standby");
      return undefined;
    }
  }, [isAgentRunning]);

  // Voice command handler
  const handleVoiceCommand = (command: string) => {
    const cmd = command.toLowerCase();

    if (cmd.includes("start") || cmd.includes("activate")) {
      setIsAgentRunning(true);
    } else if (cmd.includes("stop") || cmd.includes("pause")) {
      setIsAgentRunning(false);
    } else if (cmd.includes("analyze") || cmd.includes("check")) {
      analyzeThreats();
    } else if (cmd.includes("defend") || cmd.includes("protect")) {
      activateDefenses();
    } else if (cmd.includes("simulate") || cmd.includes("attack")) {
      runSimulation();
    } else if (cmd.includes("investigate")) {
      investigateLatest();
    } else {
      makeDecision();
    }
  };

  // Action handlers
  const analyzeThreats = async () => {
    if (!agentRef.current) return;
    setAgentStatus("Analyzing threats...");
    const action = await agentRef.current.analyzeThreats();
    setActions([action, ...actions].slice(0, 10));
    setCurrentAction(action);
  };

  const activateDefenses = async () => {
    if (!agentRef.current) return;
    setAgentStatus("Activating defenses...");
    const action = await agentRef.current.activateDefenses();
    setActions([action, ...actions].slice(0, 10));
    setCurrentAction(action);
  };

  const investigateLatest = async () => {
    if (!agentRef.current) return;
    setAgentStatus("Investigating...");
    const action = await agentRef.current.investigateLatest();
    setActions([action, ...actions].slice(0, 10));
    setCurrentAction(action);
  };

  const runSimulation = async () => {
    if (!agentRef.current) return;
    setAgentStatus("Running simulation...");
    const action = await agentRef.current.runSimulation();
    setActions([action, ...actions].slice(0, 10));
    setCurrentAction(action);
  };

  const makeDecision = async () => {
    if (!agentRef.current) return;
    setAgentStatus("Making decision...");
    const decision = await agentRef.current.makeDecision();
    setLastDecision(decision);
    setAgentStatus(isAgentRunning ? "Auto-pilot Active" : "Ready");
  };

  // Get threat color for UI
  const getThreatColor = () => {
    if (!data) return "border-muted";
    if (data.alert_count > 10) return "border-critical";
    if (data.alert_count > 5) return "border-medium";
    if (data.alert_count > 0) return "border-high";
    return "border-safe";
  };

  return (
    <div className={cn("rounded-xl border-2 bg-card p-4", getThreatColor())}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center",
              isAgentRunning ? "bg-critical animate-pulse" : "bg-primary"
            )}>
              <Brain className="size-5 text-white" />
            </div>
            {isAgentRunning && (
              <div className="absolute inset-0 rounded-full border-2 border-critical animate-ping" />
            )}
          </div>
          <div>
            <h3 className="font-bold text-lg">FRIDAY AI Agent</h3>
            <p className="text-xs text-muted-foreground">
              {agentStatus} • {data?.alert_count || 0} active threats
            </p>
          </div>
        </div>

        <Button
          onClick={() => setIsAgentRunning(!isAgentRunning)}
          variant={isAgentRunning ? "destructive" : "default"}
          size="sm"
          className="gap-2"
        >
          {isAgentRunning ? (
            <>
              <Pause className="size-4" />
              Stop Auto-Pilot
            </>
          ) : (
            <>
              <Play className="size-4" />
              Start Auto-Pilot
            </>
          )}
        </Button>
      </div>

      {/* Status Display */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-background rounded-lg p-3 border">
          <p className="text-xs text-muted-foreground mb-1">Current Status</p>
          <p className="font-mono text-sm font-medium">{agentStatus}</p>
        </div>
        <div className="bg-background rounded-lg p-3 border">
          <p className="text-xs text-muted-foreground mb-1">AI Decision</p>
          <p className="font-mono text-sm font-medium">{lastDecision}</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        <Button
          variant="outline"
          size="sm"
          onClick={analyzeThreats}
          className="h-16 flex flex-col gap-1"
        >
          <Activity className="size-4" />
          <span className="text-xs">Analyze</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={activateDefenses}
          className="h-16 flex flex-col gap-1"
        >
          <Shield className="size-4" />
          <span className="text-xs">Defend</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={investigateLatest}
          className="h-16 flex flex-col gap-1"
        >
          <AlertTriangle className="size-4" />
          <span className="text-xs">Investigate</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={runSimulation}
          className="h-16 flex flex-col gap-1"
        >
          <Radio className="size-4" />
          <span className="text-xs">Simulate</span>
        </Button>
      </div>

      {/* Voice Control */}
      <div className="flex gap-2 mb-4">
        <Button
          onClick={() => recognitionRef.current?.start()}
          variant={isMicListening ? "default" : "outline"}
          size="sm"
          className="flex-1 gap-2"
        >
          {isMicListening ? (
            <>
              <Mic className="size-4 animate-pulse" />
              Listening...
            </>
          ) : (
            <>
              <MicOff className="size-4" />
              Voice Command
            </>
          )}
        </Button>
        <Button
          onClick={makeDecision}
          variant="outline"
          size="sm"
          className="gap-2"
        >
          <Cpu className="size-4" />
          Decide
        </Button>
      </div>

      {/* Action Log */}
      <div className="border rounded-lg p-3 max-h-48 overflow-y-auto">
        <p className="text-xs font-medium text-muted-foreground mb-2">Agent Actions Log</p>
        <div className="space-y-2">
          {actions.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-4">
              No actions yet. Start the agent or run a command.
            </p>
          ) : (
            actions.map((action) => (
              <div
                key={action.id}
                className={cn(
                  "flex items-start gap-2 text-xs p-2 rounded",
                  action.status === "running" && "bg-primary/10",
                  action.status === "completed" && "bg-safe/10",
                  action.status === "failed" && "bg-critical/10"
                )}
              >
                {action.status === "running" && (
                  <Loader2 className="size-3 mt-0.5 animate-spin text-primary" />
                )}
                {action.status === "completed" && (
                  <CheckCircle className="size-3 mt-0.5 text-safe" />
                )}
                {action.status === "failed" && (
                  <XCircle className="size-3 mt-0.5 text-critical" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{action.description}</p>
                  {action.result && (
                    <p className="text-muted-foreground truncate">{action.result}</p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}