"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import GraphView from "./components/GraphView";
import { EntityDot, ErrorState, Legend, RiskMeter, Spinner } from "./components/ui";
import { GraphData, GraphNode, Ring, VendorRow } from "@/lib/types";
import { PRESETS, IMPORT_TEMPLATE, type Preset } from "@/lib/presets";

const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

type Load<T> = { state: "loading" } | { state: "error"; error: string; hint?: string; detail?: string } | { state: "ok"; data: T };

async function getJSON<T>(url: string): Promise<Load<T>> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    const body = await res.json();
    if (!res.ok) return { state: "error", error: body.error ?? "Request failed", hint: body.hint, detail: body.detail };
    return { state: "ok", data: body };
  } catch (err) {
    return { state: "error", error: "Network error", detail: err instanceof Error ? err.message : String(err) };
  }
}

async function postImport(data: object): Promise<{ employees: number; vendors: number; invoices: number }> {
  const res = await fetch("/api/upload", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  const json = await res.json();
  if (!res.ok) throw new Error(json.hint ?? json.error ?? "Import failed");
  return json.imported ?? { employees: 0, vendors: 0, invoices: 0 };
}

export default function Console() {
  const [dbOk, setDbOk] = useState<boolean | null>(null);
  const [rings, setRings] = useState<Load<{ rings: Ring[] }>>({ state: "loading" });
  const [vendors, setVendors] = useState<Load<{ vendors: VendorRow[] }>>({ state: "loading" });
  const [overview, setOverview] = useState<Load<{ graph: GraphData }>>({ state: "loading" });

  const [selectedRing, setSelectedRing] = useState<Ring | null>(null);
  const [vendorGraph, setVendorGraph] = useState<GraphData | null>(null);
  const [focusVendor, setFocusVendor] = useState<VendorRow | GraphNode | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null); // preset id or "file"
  const [importResult, setImportResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const loadAll = useCallback(async () => {
    setRings({ state: "loading" });
    setVendors({ state: "loading" });
    setOverview({ state: "loading" });
    const [r, v, g] = await Promise.all([
      getJSON<{ rings: Ring[] }>("/api/rings"),
      getJSON<{ vendors: VendorRow[] }>("/api/vendors"),
      getJSON<{ graph: GraphData }>("/api/graph"),
    ]);
    setRings(r);
    setVendors(v);
    setOverview(g);
  }, []);

  const finishImport = useCallback((employees: number, vendors: number, invoices: number) => {
    setImportResult({ ok: true, msg: `Imported ${employees} emp, ${vendors} ven, ${invoices} inv` });
    setImportingId(null);
    setShowImportPanel(false);
    loadAll();
  }, [loadAll]);

  const handlePresetImport = useCallback(async (preset: Preset) => {
    setImportingId(preset.id);
    setImportResult(null);
    try {
      const counts = await postImport(preset.data);
      finishImport(counts.employees, counts.vendors, counts.invoices);
    } catch (err) {
      setImportResult({ ok: false, msg: err instanceof Error ? err.message : "Import failed" });
      setImportingId(null);
    }
  }, [finishImport]);

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setImportingId("file");
    setImportResult(null);
    try {
      const body = JSON.parse(await file.text());
      const counts = await postImport(body);
      finishImport(counts.employees, counts.vendors, counts.invoices);
    } catch (err) {
      setImportResult({ ok: false, msg: err instanceof Error ? err.message : "Import failed" });
      setImportingId(null);
    }
  }, [finishImport]);

  const downloadTemplate = () => {
    const blob = new Blob([JSON.stringify(IMPORT_TEMPLATE, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ledgerline-import-template.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    loadAll();
    const ping = async () => {
      const res = await getJSON<{ ok: boolean }>("/api/health");
      setDbOk(res.state === "ok" ? res.data.ok : false);
    };
    ping();
    const t = setInterval(ping, 20_000);
    return () => clearInterval(t);
  }, [loadAll]);

  const selectRing = (ring: Ring) => {
    setSelectedRing(ring);
    setVendorGraph(null);
    setFocusVendor(null);
  };

  const drillVendor = useCallback(async (v: VendorRow | GraphNode) => {
    setSelectedRing(null);
    setFocusVendor(v);
    const res = await getJSON<{ graph: GraphData }>(`/api/vendor/${encodeURIComponent(v.id)}`);
    setVendorGraph(res.state === "ok" ? res.data.graph : { nodes: [], links: [] });
  }, []);

  const backToOverview = () => {
    setSelectedRing(null);
    setVendorGraph(null);
    setFocusVendor(null);
  };

  const onNodeClick = (n: GraphNode) => {
    if (n.type === "Vendor") drillVendor(n);
  };

  const activeGraph: GraphData | null = vendorGraph
    ? vendorGraph
    : overview.state === "ok"
      ? overview.data.graph
      : null;
  const highlightIds = useMemo(
    () => (selectedRing ? new Set(selectedRing.nodeIds) : undefined),
    [selectedRing]
  );

  return (
    <div className="flex h-screen flex-col md:flex-row">
      {/* ------------------------------- sidebar ------------------------------ */}
      <aside className="flex max-h-[46vh] w-full shrink-0 flex-col border-b border-line bg-panel/60 md:max-h-none md:h-screen md:w-[380px] md:border-b-0 md:border-r">
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h1 className="font-display text-lg font-semibold tracking-tight">Ledgerline</h1>
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted">GST collusion detection</p>
          </div>
          <span className="flex items-center gap-1.5 text-[11px] text-muted" title="CognoDB connection">
            <span className={`h-2 w-2 rounded-full ${dbOk === null ? "bg-muted" : dbOk ? "bg-employee" : "bg-danger"}`} />
            {dbOk === null ? "…" : dbOk ? "Live" : "Offline"}
          </span>
        </header>

        {/* -- scrollable body: either normal content or import panel -- */}
        <div className="flex-1 overflow-y-auto">
          {showImportPanel ? (
            <div className="flex flex-col">
              {/* import panel header */}
              <div className="flex items-center justify-between border-b border-line px-5 py-3">
                <SectionTitle>Import data</SectionTitle>
                <button
                  onClick={() => setShowImportPanel(false)}
                  className="text-lg leading-none text-muted transition hover:text-fg"
                  aria-label="Close"
                >
                  ×
                </button>
              </div>

              {/* preset cards */}
              <div className="px-5 py-4 space-y-2">
                <p className="text-[10px] uppercase tracking-[0.14em] text-muted font-semibold mb-3">Pre-built datasets</p>
                {PRESETS.map((preset) => {
                  const busy = importingId === preset.id;
                  return (
                    <div key={preset.id} className="rounded-lg border border-line bg-panel2/50 px-3 py-3">
                      <div className="mb-1 flex items-start justify-between gap-2">
                        <span className="text-[13px] font-medium text-fg leading-snug">{preset.name}</span>
                        <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                          preset.alertKind === "danger" ? "bg-danger/20 text-danger" : "bg-employee/20 text-employee"
                        }`}>
                          {preset.badge}
                        </span>
                      </div>
                      <p className="text-[12px] text-muted leading-snug mb-2">{preset.description}</p>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] text-muted">
                          {preset.data.employees.length} emp · {preset.data.vendors.length} ven · {preset.data.invoices.length} inv
                        </span>
                        <button
                          onClick={() => handlePresetImport(preset)}
                          disabled={importingId !== null}
                          className="rounded border border-line bg-panel/60 px-2.5 py-1 text-[11px] text-fg transition hover:bg-panel2 disabled:opacity-50"
                        >
                          {busy ? "Importing…" : "Import"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* custom data section */}
              <div className="border-t border-line mx-5 pt-4 pb-6 space-y-2">
                <p className="text-[10px] uppercase tracking-[0.14em] text-muted font-semibold mb-3">Custom data</p>
                <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleFileUpload} />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={importingId !== null}
                  className="flex w-full items-center justify-center gap-2 rounded border border-line bg-panel2/60 px-3 py-2 text-[12px] text-fg transition hover:bg-panel2 disabled:opacity-50"
                >
                  <span>↑</span>
                  {importingId === "file" ? "Uploading…" : "Upload JSON file"}
                </button>
                <button
                  onClick={downloadTemplate}
                  className="flex w-full items-center justify-center gap-2 rounded border border-line bg-panel2/60 px-3 py-2 text-[12px] text-fg transition hover:bg-panel2"
                >
                  <span>↓</span> Download template
                </button>
                <p className="text-[11px] text-muted leading-snug pt-1">
                  Fill in the template and upload it. All fields use the same IDs you define — share an{" "}
                  <span className="text-fg">accountId</span> between an employee and vendor to trigger a collusion alert.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* alerts */}
              <section className="px-5 pt-4">
                <SectionTitle>Detected alerts</SectionTitle>
                {rings.state === "loading" && <div className="py-8"><Spinner label="Running detection…" /></div>}
                {rings.state === "error" && (
                  <div className="py-6">
                    <ErrorState title={rings.error} hint={rings.hint} detail={rings.detail} onRetry={loadAll} />
                  </div>
                )}
                {rings.state === "ok" && rings.data.rings.length === 0 && (
                  <p className="py-6 text-sm text-muted">No collusion patterns found. The ledger looks clean.</p>
                )}
                {rings.state === "ok" && (
                  <ul className="space-y-2 py-2">
                    {rings.data.rings.map((ring) => {
                      const on = selectedRing?.id === ring.id;
                      return (
                        <li key={ring.id}>
                          <button
                            onClick={() => selectRing(ring)}
                            className={`w-full rounded-lg border px-3 py-3 text-left transition ${
                              on ? "border-danger/60 bg-danger/10" : "border-line bg-panel2/50 hover:border-muted/40"
                            }`}
                          >
                            <div className="mb-1.5 flex items-center justify-between">
                              <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                                ring.severity === "high" ? "bg-danger/20 text-danger" : "bg-risk/20 text-risk"
                              }`}>
                                {ring.kind === "SHARED_IDENTITY" ? "Collusion ring" : "Shell cluster"}
                              </span>
                              <span className="font-mono text-[11px] tabular-nums text-fg">{inr(ring.exposure)}</span>
                            </div>
                            <p className="text-[13px] leading-snug text-fg/90">{ring.summary}</p>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* watchlist */}
              <section className="px-5 pb-6 pt-4">
                <SectionTitle>Vendor watchlist</SectionTitle>
                {vendors.state === "loading" && <div className="py-6"><Spinner /></div>}
                {vendors.state === "error" && (
                  <div className="py-4">
                    <ErrorState title={vendors.error} hint={vendors.hint} onRetry={loadAll} />
                  </div>
                )}
                {vendors.state === "ok" && (
                  <ul className="divide-y divide-line/70">
                    {vendors.data.vendors.slice(0, 12).map((v) => {
                      const on = focusVendor?.id === v.id;
                      return (
                        <li key={v.id}>
                          <button
                            onClick={() => drillVendor(v)}
                            className={`flex w-full items-center justify-between gap-3 py-2.5 text-left transition ${
                              on ? "text-fg" : "text-fg/80 hover:text-fg"
                            }`}
                          >
                            <span className="min-w-0">
                              <span className="flex items-center gap-2">
                                <EntityDot type="Vendor" />
                                <span className="truncate text-[13px]">{v.name}</span>
                              </span>
                              <span className="ml-4 block truncate font-mono text-[10px] text-muted">{v.gstin}</span>
                            </span>
                            <RiskMeter score={v.riskScore} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>

        <footer className="border-t border-line px-5 py-3 text-[11px] text-muted">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate">
              {importResult ? (
                importResult.ok
                  ? <span className="text-employee">✓ {importResult.msg}</span>
                  : <span className="text-danger" title={importResult.msg}>✗ Import failed</span>
              ) : (
                <>Backed by <span className="text-fg">CognoDB</span> · openCypher over Bolt</>
              )}
            </span>
            <button
              onClick={() => { setImportResult(null); setShowImportPanel((v) => !v); }}
              className={`shrink-0 rounded border px-2 py-1 text-[11px] transition ${
                showImportPanel
                  ? "border-muted/60 bg-panel2 text-fg"
                  : "border-line bg-panel2/60 text-fg hover:bg-panel2"
              }`}
            >
              {showImportPanel ? "← Back" : "Import"}
            </button>
          </div>
        </footer>
      </aside>

      {/* -------------------------------- canvas ------------------------------ */}
      <main className="relative flex-1 overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-start justify-between gap-3 p-4">
          <div className="pointer-events-auto max-w-md">
            {selectedRing ? (
              <div className="rounded-lg border border-danger/40 bg-panel/90 px-4 py-3 backdrop-blur">
                <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-danger">
                  {selectedRing.kind === "SHARED_IDENTITY" ? "Collusion ring" : "Shell cluster"} · {inr(selectedRing.exposure)} exposure
                </p>
                <p className="text-[13px] leading-snug text-fg/90">{selectedRing.summary}</p>
              </div>
            ) : focusVendor ? (
              <div className="rounded-lg border border-line bg-panel/90 px-4 py-3 backdrop-blur">
                <p className="text-[13px] text-fg">
                  Neighbourhood of <span className="font-medium">{"name" in focusVendor ? focusVendor.name : focusVendor.label}</span>
                </p>
                <p className="text-[11px] text-muted">Everything within two hops.</p>
              </div>
            ) : (
              <div className="rounded-lg border border-line bg-panel/70 px-4 py-3 backdrop-blur">
                <p className="text-[13px] text-fg">Map of suspicious activity</p>
                <p className="text-[11px] text-muted">
                  Select an alert to trace a ring, or a vendor to expand its connections.
                </p>
              </div>
            )}
          </div>
          {(selectedRing || vendorGraph) && (
            <button
              onClick={backToOverview}
              className="pointer-events-auto rounded-md border border-line bg-panel/90 px-3 py-1.5 text-xs text-fg backdrop-blur transition hover:bg-panel2"
            >
              ← Back to overview
            </button>
          )}
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-4">
          <div className="pointer-events-auto inline-block rounded-lg border border-line bg-panel/80 px-4 py-2.5 backdrop-blur">
            <Legend />
          </div>
        </div>

        <div className="h-full w-full">
          {overview.state === "loading" && <Spinner label="Loading network…" />}
          {overview.state === "error" && (
            <ErrorState
              title="CognoDB is unreachable"
              hint={overview.hint ?? "Check your connection details and that the instance is running."}
              detail={overview.detail}
              onRetry={loadAll}
            />
          )}
          {activeGraph && activeGraph.nodes.length > 0 && (
            <GraphView
              data={activeGraph}
              highlightIds={highlightIds}
              onNodeClick={onNodeClick}
              selectedId={focusVendor?.id ?? null}
            />
          )}
          {overview.state === "ok" && activeGraph && activeGraph.nodes.length === 0 && (
            <div className="flex h-full items-center justify-center px-6 text-center text-sm text-muted">
              Nothing to display yet — seed the database with <span className="mx-1 font-mono text-fg">npm run seed</span>.
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{children}</h2>
  );
}
