import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, FlaskConical, Lock, Search } from "lucide-react";

import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/soc/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { LocalRedTeamRunner } from "@/components/soc/LocalRedTeamRunner";
import { RedTeamAttackPanel } from "@/components/soc/RedTeamAttackPanel";
import { WiFiAttackPanel } from "@/components/soc/WiFiAttackPanel";
import { CONFIRMED_LAB_TARGET } from "@/lib/red-team-lab";
import {
  expectedBlueTeamSignal,
  fetchCatalog,
  fetchDescription,
  isPrivateLabAddress,
  type Technique,
} from "@/lib/atomic";

export const Route = createFileRoute("/red-team")({
  head: () => ({
    meta: [
      { title: "Red Team Lab & Catalog | Sentinel AI" },
      {
        name: "description",
        content:
          "Local authorized laptop runner and read-only Atomic Red Team technique catalog. Web execution is not connected.",
      },
      { property: "og:title", content: "Red Team Lab & Catalog | Sentinel AI" },
      {
        property: "og:description",
        content: "Download a scoped local laptop runner and browse MITRE ATT&CK techniques.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RedTeam,
});

const LAB_KEY = "sentinel.labTarget";
const PAGE = 60;

function Explain({ technique }: { technique: Technique }) {
  const desc = useQuery({
    queryKey: ["atomic-desc", technique.id],
    queryFn: () => fetchDescription(technique.id),
    staleTime: Infinity,
  });
  const signal = expectedBlueTeamSignal(technique.id);
  return (
    <div className="space-y-4 text-sm">
      <div>
        <p className="label-eyebrow">{technique.tactics.join(" · ")}</p>
        <h2 className="mt-1 text-lg font-semibold">
          {technique.id} — {technique.name}
        </h2>
      </div>
      <div>
        <h3 className="mb-1 font-medium">What it does</h3>
        {desc.isLoading ? (
          <Skeleton className="h-20 w-full" />
        ) : desc.isError ? (
          <p className="text-muted-foreground">Description could not be loaded.</p>
        ) : (
          <p className="whitespace-pre-line text-muted-foreground">{desc.data}</p>
        )}
      </div>
      <div>
        <h3 className="mb-1 font-medium">Blue Team signal it should trigger</h3>
        <p className="text-muted-foreground">
          {signal ??
            "No current Blue Team rule covers this technique (rules today: port_scan, syn_flood, risky_port)."}
        </p>
      </div>
      <div>
        <h3 className="mb-1 font-medium">Atomic tests ({technique.tests.length})</h3>
        <ul className="space-y-1 text-muted-foreground">
          {technique.tests.map((t) => (
            <li key={t.number}>
              #{t.number} {t.name} <span className="text-xs">({t.executor})</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function LabTarget() {
  const [saved, setSaved] = useState("");
  const [draft, setDraft] = useState("");
  useEffect(() => {
    try {
      const v = window.localStorage.getItem(LAB_KEY) ?? CONFIRMED_LAB_TARGET;
      setSaved(v);
      setDraft(v);
    } catch {
      /* storage unavailable */
    }
  }, []);
  const valid = isPrivateLabAddress(draft);

  function save() {
    if (!valid) return;
    window.localStorage.setItem(LAB_KEY, draft.trim());
    setSaved(draft.trim());
  }
  function clear() {
    window.localStorage.removeItem(LAB_KEY);
    setSaved("");
    setDraft("");
  }

  return (
    <section className="panel min-w-0 space-y-3 p-4 text-sm">
      <div className="flex items-center gap-2 font-medium">
        <FlaskConical className="size-4" aria-hidden /> Authorized laptop target
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1 space-y-1.5">
          <Label htmlFor="lab-ip">Owned lab laptop address (private IPv4)</Label>
          <Input
            id="lab-ip"
            placeholder="e.g. 192.168.56.101"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        </div>
        <Button onClick={save} disabled={!valid}>
          Save
        </Button>
        {saved && (
          <Button variant="outline" onClick={clear}>
            Clear
          </Button>
        )}
      </div>
      {draft && !valid && (
        <p className="text-xs text-destructive">
          Only private lab addresses (10.x, 172.16–31.x, 192.168.x) are accepted — never localhost
          or public IPs.
        </p>
      )}
      {!saved ? (
        <p className="text-xs text-muted-foreground">
          Lab not configured — Execute is unavailable. Explain mode only.
        </p>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Lab target: {saved}</p>
          <Button disabled variant="destructive" title="No Red Team executor is connected yet">
            <Lock className="size-4" aria-hidden /> Execute in lab (one technique)
          </Button>
          <p className="text-xs text-muted-foreground">
            Web execution is not connected: the existing Flask API has no Red Team executor
            endpoint. The local laptop runner below is separate from Atomic technique execution.
          </p>
        </div>
      )}
      <LocalRedTeamRunner target={saved} />
    </section>
  );
}

function RedTeam() {
  const [query, setQuery] = useState("");
  const [tactic, setTactic] = useState("all");
  const [limit, setLimit] = useState(PAGE);
  const [selected, setSelected] = useState<Technique | null>(null);

  const catalog = useQuery({
    queryKey: ["atomic-catalog"],
    queryFn: fetchCatalog,
    staleTime: Infinity,
  });

  const tactics = useMemo(
    () => [...new Set((catalog.data ?? []).flatMap((t) => t.tactics))].sort(),
    [catalog.data],
  );
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (catalog.data ?? []).filter(
      (t) =>
        (tactic === "all" || t.tactics.includes(tactic)) &&
        (!q || t.id.toLowerCase().includes(q) || t.name.toLowerCase().includes(q)),
    );
  }, [catalog.data, query, tactic]);

  return (
    <AppShell>
      <PageHeader
        title="Red Team"
        subtitle="Authorized laptop lab · Local GitHub runner · Atomic technique reference"
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section className="panel flex min-w-0 flex-col p-4">
          <div className="mb-3 flex flex-wrap gap-2">
            <div className="relative min-w-40 flex-1">
              <Search
                className="absolute left-3 top-2.5 size-4 text-muted-foreground"
                aria-hidden
              />
              <Input
                aria-label="Search techniques"
                className="pl-9"
                placeholder="Search ID or name"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(PAGE);
                }}
              />
            </div>
            <select
              aria-label="Filter by tactic"
              className="h-9 rounded-md border border-input bg-background px-2 text-sm"
              value={tactic}
              onChange={(e) => {
                setTactic(e.target.value);
                setLimit(PAGE);
              }}
            >
              <option value="all">All tactics</option>
              {tactics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          {catalog.isLoading ? (
            <Skeleton className="h-80 w-full" />
          ) : catalog.isError ? (
            <div className="space-y-3 py-8 text-center text-sm">
              <p className="text-muted-foreground">
                Could not load the Atomic Red Team index from GitHub.
              </p>
              <Button variant="outline" size="sm" onClick={() => void catalog.refetch()}>
                Retry
              </Button>
            </div>
          ) : (
            <>
              <p className="mb-2 text-xs text-muted-foreground">
                {filtered.length} of {catalog.data?.length ?? 0} techniques
              </p>
              <ul className="max-h-[32rem] space-y-1 overflow-y-auto">
                {filtered.slice(0, limit).map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(t)}
                      className={`w-full rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-surface-2/70 ${
                        selected?.id === t.id ? "bg-primary/12 ring-1 ring-primary/30" : ""
                      }`}
                    >
                      <span className="font-mono text-xs text-muted-foreground">{t.id}</span>
                      <span className="block truncate">{t.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {filtered.length > limit && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => setLimit((l) => l + PAGE)}
                >
                  Show more
                </Button>
              )}
            </>
          )}
        </section>

        <div className="min-w-0 space-y-4">
          {/* Red Team Attack Panel - Network Attacks */}
          <RedTeamAttackPanel />

          {/* WiFi Attack Panel - Wireless Attacks */}
          <WiFiAttackPanel />

          <section className="panel p-4">
            {selected ? (
              <Explain technique={selected} />
            ) : (
              <div className="grid place-items-center py-12 text-center text-sm text-muted-foreground">
                <div>
                  <BookOpen className="mx-auto mb-3 size-8" aria-hidden />
                  Select a technique to see what it does.
                </div>
              </div>
            )}
          </section>
          <LabTarget />
        </div>
      </div>
    </AppShell>
  );
}
