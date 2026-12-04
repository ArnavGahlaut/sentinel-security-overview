import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Minimize2,
  Maximize2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { intrusionQuery } from "@/services/queries";
import type { Alert } from "@/services/api";

interface Message {
  id: string;
  type: "user" | "friday";
  text: string;
  timestamp: Date;
  action?: string | undefined;
}

const FRIDAY_RESPONSES = {
  greeting: [
    "Good day, sir. I am ready to assist you.",
    "Hello sir. Systems nominal. How may I be of service?",
    "At your service, sir.",
    "Good morning, sir. All systems operational.",
  ],
  threat_detected: [
    "Sir, I've detected suspicious network activity. Shall I activate the Blue Team defenses?",
    "Alert, sir. Network intrusion detected. Would you like me to initiate countermeasures?",
    "Sir, I'm detecting a potential security threat. Permission to engage defensive protocols?",
    "Attention sir. Threat identified. Recommend immediate action.",
  ],
  attack_warning: [
    "Sir, the Red Team attack is escalating. Recommend we strengthen our defenses.",
    "Sir, I detect multiple attack vectors. Shall I boost security protocols?",
    "Warning sir. Attack intensity increasing. Recommend protective measures.",
    "Sir, threat level rising. May I suggest enhanced security configuration?",
  ],
  all_clear: [
    "Systems nominal, sir. All clear.",
    "Green across the board, sir. No threats detected.",
    "Everything is secure, sir. You may relax.",
    "All systems operating within normal parameters, sir.",
  ],
  analyzing: [
    "Running diagnostics, sir...",
    "Analyzing threat patterns, sir...",
    "Processing data, sir...",
    "Computing threat assessment, sir...",
  ],
  recommendation: [
    "Might I suggest, sir, that we review the attack logs?",
    "I would recommend investigating the source IP, sir.",
    "Perhaps we should strengthen port security, sir?",
    "May I suggest toggling high-risk ports offline, sir?",
  ],
};

export function FridayAI() {
  const qc = useQueryClient();
  const { data } = useQuery(intrusionQuery());
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      type: "friday",
      text: "Good day, sir. I am FRIDAY, your AI security assistant. How may I be of service?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMicListening, setIsMicListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const recognitionRef = useRef<any>(null);

  // Initialize Web Speech API
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = "en-US";

      recognitionRef.current.onstart = () => {
        setIsMicListening(true);
      };

      recognitionRef.current.onend = () => {
        setIsMicListening(false);
      };

      recognitionRef.current.onresult = (event: any) => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            transcript += event.results[i][0].transcript;
          }
        }
        if (transcript) {
          setInput(transcript);
          handleSubmit(transcript);
        }
      };
    }
  }, []);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Speak function (Text-to-Speech)
  const speak = (text: string) => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    }
  };

  // Get appropriate Friday response
  const getFridayResponse = (userInput: string): { text: string; action?: string | undefined } => {
    const input = userInput.toLowerCase();
    const alerts = data?.alerts || [];
    const threatDetected = data?.threat_detected;
    const alertCount = data?.alert_count || 0;

    // Analyze user intent
    if (input.includes("status") || input.includes("report") || input.includes("how are we")) {
      if (threatDetected && alertCount > 0) {
        const response = (FRIDAY_RESPONSES.threat_detected[
          Math.floor(Math.random() * FRIDAY_RESPONSES.threat_detected.length)
        ] ?? "");
        return { text: response, action: "show_alerts" };
      } else {
        const response = (FRIDAY_RESPONSES.all_clear[
          Math.floor(Math.random() * FRIDAY_RESPONSES.all_clear.length)
        ] ?? "");
        return { text: response };
      }
    }

    if (input.includes("attack") || input.includes("red team")) {
      if (threatDetected && alertCount > 10) {
        const response = (FRIDAY_RESPONSES.attack_warning[
          Math.floor(Math.random() * FRIDAY_RESPONSES.attack_warning.length)
        ] ?? "");
        return { text: response, action: "show_threats" };
      }
      return {
        text: "Sir, would you like me to launch a Red Team simulation or analyze current threat levels?",
        action: "options",
      };
    }

    if (input.includes("defend") || input.includes("defense") || input.includes("protect")) {
      return {
        text: "Activating enhanced defense protocols, sir. Toggling high-risk ports to maximum security.",
        action: "strengthen_defense",
      };
    }

    if (input.includes("investigate") || input.includes("analyze")) {
      if (alerts && alerts.length > 0) {
        const latestAlert = alerts[alerts.length - 1]!;
        return {
          text: `Analyzing latest threat, sir. Source IP: ${latestAlert.source_ip}. Type: ${latestAlert.type}. Severity: ${latestAlert.severity}. Shall I display detailed forensics?`,
          action: "show_details",
        };
      }
      return { text: "No active threats to investigate at the moment, sir." };
    }

    if (input.includes("port") || input.includes("monitor")) {
      return {
        text: "Displaying port management dashboard, sir. Would you like to toggle any high-risk ports?",
        action: "show_ports",
      };
    }

    if (input.includes("help") || input.includes("what can")) {
      return {
        text: "Sir, I can assist with: threat analysis, attack simulation, port management, alert investigation, and security recommendations. Simply tell me what you need.",
        action: "help",
      };
    }

    // Default responses
    if (threatDetected && alertCount > 0) {
      const response = (FRIDAY_RESPONSES.threat_detected[
        Math.floor(Math.random() * FRIDAY_RESPONSES.threat_detected.length)
      ] ?? "");
      return { text: response, action: "show_alerts" };
    }

    return {
      text: "Understood, sir. How else may I assist you? You may ask about threats, ports, or initiate security operations.",
      action: "options",
    };
  };

  // Handle message submission
  const handleSubmit = (text?: string) => {
    const messageText = text || input;
    if (!messageText.trim()) return;

    // Add user message
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      type: "user",
      text: messageText,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    // Simulate Friday thinking
    setTimeout(() => {
      const analysisMessage: Message = {
        id: `analysis-${Date.now()}`,
        type: "friday",
        text: (FRIDAY_RESPONSES.analyzing[
          Math.floor(Math.random() * FRIDAY_RESPONSES.analyzing.length)
        ] ?? ""),
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, analysisMessage]);

      // Get actual Friday response
      setTimeout(() => {
        const { text: fridayResponse, action } = getFridayResponse(messageText);
        const fridayMessage: Message = {
          id: `friday-${Date.now()}`,
          type: "friday",
          text: fridayResponse,
          timestamp: new Date(),
          action,
        };
        setMessages((prev) => [...prev, fridayMessage]);

        // Speak response
        speak(fridayResponse);

        // Execute action if any
        if (action === "show_alerts") {
          qc.invalidateQueries({ queryKey: ["intrusion"] });
        }
      }, 1500);
    }, 800);
  };

  // Start microphone listening
  const handleMicClick = () => {
    if (recognitionRef.current) {
      if (isMicListening) {
        recognitionRef.current.stop();
      } else {
        recognitionRef.current.start();
      }
    }
  };

  // Get dashboard color based on threat level
  const getThreatColor = () => {
    if (!data) return "border-muted";
    if (data.alert_count > 10) return "border-critical";
    if (data.alert_count > 5) return "border-medium";
    if (data.alert_count > 0) return "border-high";
    return "border-safe";
  };

  if (isMinimized) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button
          onClick={() => setIsMinimized(false)}
          className="h-14 w-14 rounded-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary shadow-lg"
          title="Open FRIDAY"
        >
          <Maximize2 className="size-5" />
        </Button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "fixed bottom-4 right-4 z-50 w-96 h-[600px] rounded-2xl border-2 bg-gradient-to-b from-background to-background/80 shadow-2xl flex flex-col overflow-hidden",
        getThreatColor(),
        "backdrop-blur-sm"
      )}
    >
      {/* Header - Iron Man Style */}
      <div className="bg-gradient-to-r from-primary/20 to-primary/10 border-b border-primary/30 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-primary animate-pulse" />
            <div className="absolute inset-0 rounded-full border border-primary animate-ping opacity-75" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">FRIDAY</h3>
            <p className="text-xs text-muted-foreground">
              {isSpeaking ? "Speaking..." : isMicListening ? "Listening..." : "Ready"}
            </p>
          </div>
        </div>
        <div className="flex gap-1">
          {isSpeaking && <Volume2 className="size-4 text-primary animate-pulse" />}
          <button
            onClick={() => setIsMinimized(true)}
            className="p-1 hover:bg-primary/10 rounded"
            title="Minimize"
          >
            <Minimize2 className="size-4" />
          </button>
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              "flex gap-2 animate-in fade-in slide-in-from-bottom-2",
              msg.type === "user" ? "justify-end" : "justify-start"
            )}
          >
            {msg.type === "friday" && (
              <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-1">
                <div className="w-2 h-2 bg-primary rounded-full" />
              </div>
            )}
            <div
              className={cn(
                "max-w-[70%] rounded-lg p-3 text-sm",
                msg.type === "user"
                  ? "bg-primary text-primary-foreground rounded-br-none"
                  : "bg-primary/10 border border-primary/20 text-foreground rounded-bl-none"
              )}
            >
              <p>{msg.text}</p>
              {msg.action && (
                <p className="text-xs mt-2 opacity-70">
                  💡 {msg.action === "show_alerts" && "Threat alerts available"}
                  {msg.action === "show_threats" && "Critical threat data ready"}
                  {msg.action === "options" && "Options: Status • Attack • Defend • Investigate"}
                  {msg.action === "strengthen_defense" && "Activating defense protocols..."}
                  {msg.action === "show_ports" && "Port management panel ready"}
                </p>
              )}
              <p className="text-xs opacity-50 mt-1">
                {msg.timestamp.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
            {msg.type === "user" && <div className="w-7 h-7 flex-shrink-0" />}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t border-primary/20 p-3 space-y-2 bg-primary/5">
        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSubmit("What is the status?")}
            className="text-xs h-7"
          >
            Status Report
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSubmit("Defend the network")}
            className="text-xs h-7"
          >
            Activate Defense
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSubmit("Show me threats")}
            className="text-xs h-7"
          >
            Investigate
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSubmit("Manage ports")}
            className="text-xs h-7"
          >
            Port Manager
          </Button>
        </div>

        {/* Input Field */}
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Ask FRIDAY..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSubmit()}
            className="flex-1 bg-background border border-primary/20 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
          <Button
            onClick={handleMicClick}
            size="sm"
            variant={isMicListening ? "default" : "outline"}
            className="px-2"
            title="Voice control"
          >
            {isMicListening ? (
              <Mic className="size-4 animate-pulse" />
            ) : (
              <MicOff className="size-4" />
            )}
          </Button>
          <Button
            onClick={() => handleSubmit()}
            size="sm"
            disabled={!input.trim()}
            className="px-2"
          >
            <Send className="size-4" />
          </Button>
        </div>

        {/* Voice Indicator */}
        {isMicListening && (
          <div className="flex items-center gap-2 text-xs text-primary">
            <div className="flex gap-1">
              <div className="w-1 h-2 bg-primary animate-bounce" />
              <div className="w-1 h-2 bg-primary animate-bounce delay-100" />
              <div className="w-1 h-2 bg-primary animate-bounce delay-200" />
            </div>
            Listening...
          </div>
        )}
      </div>
    </div>
  );
}
