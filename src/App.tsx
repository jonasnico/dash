import { ArrowLeftRight, Cpu, Grid2x2, Layers } from "lucide-react";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/ThemeToggle";
import BoundaryExperiment from "@/experiments/BoundaryExperiment";
import ComputeExperiment from "@/experiments/ComputeExperiment";
import MandelbrotExperiment from "@/experiments/MandelbrotExperiment";
import WorkerExperiment from "@/experiments/WorkerExperiment";
import { loadWasmLab, type WasmLabRuntime } from "@/lib/wasm";

type TabId = "compute" | "memory" | "boundary" | "worker";

const TABS: { id: TabId; code: string; label: string; icon: typeof Cpu }[] = [
  { id: "compute", code: "01", label: "Compute", icon: Cpu },
  { id: "memory", code: "02", label: "Memory", icon: Grid2x2 },
  { id: "boundary", code: "03", label: "Boundary", icon: ArrowLeftRight },
  { id: "worker", code: "04", label: "Worker", icon: Layers },
];

function tabFromHash(): TabId {
  const hash = window.location.hash.replace(/^#\/?/, "");
  return TABS.some((t) => t.id === hash) ? (hash as TabId) : "compute";
}

function App() {
  const [activeTab, setActiveTab] = useState<TabId>(tabFromHash);
  const [runtime, setRuntime] = useState<WasmLabRuntime | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const onHashChange = () => setActiveTab(tabFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    let active = true;
    loadWasmLab()
      .then((rt) => {
        if (active) setRuntime(rt);
      })
      .catch((err) => {
        if (active)
          setLoadError(
            err instanceof Error ? err.message : "Failed to load WASM",
          );
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b-4 border-border bg-secondary-background">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <h1 className="font-heading text-2xl sm:text-3xl tracking-tight uppercase">
              WASM LAB
            </h1>
            <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-widest text-foreground/45">
              Rust · WebAssembly
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-2.5 py-1 border-2 border-border bg-background font-mono text-[11px] uppercase tracking-wider">
              <span
                className={`w-2 h-2 ${
                  loadError
                    ? "bg-main"
                    : runtime
                      ? "bg-status-ok"
                      : "bg-foreground/30 animate-pulse"
                }`}
              />
              <span>
                {loadError ? "WASM Error" : runtime ? "WASM Ready" : "Loading"}
              </span>
            </div>
            <ThemeToggle />
          </div>
        </div>

        <nav className="border-t-2 border-border bg-background">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 grid grid-cols-2 sm:grid-cols-4">
            {TABS.map(({ id, code, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <a
                  key={id}
                  href={`#${id}`}
                  onClick={() => setActiveTab(id)}
                  className={`flex items-center gap-2 px-3 py-3 font-mono text-xs uppercase tracking-wider border-b-4 transition-colors ${
                    isActive
                      ? "border-main bg-main text-main-foreground"
                      : "border-transparent hover:bg-secondary-background text-foreground/75"
                  }`}
                >
                  <Icon size={14} />
                  <span className="opacity-60">{code}</span>
                  <span>{label}</span>
                </a>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 flex-1">
        {loadError && (
          <div className="mb-6 border-2 border-main bg-secondary-background p-4 font-mono text-xs text-main">
            Failed to initialize Rust WebAssembly module: {loadError}
          </div>
        )}

        {activeTab === "compute" && <ComputeExperiment runtime={runtime} />}
        {activeTab === "memory" && <MandelbrotExperiment runtime={runtime} />}
        {activeTab === "boundary" && <BoundaryExperiment runtime={runtime} />}
        {activeTab === "worker" && <WorkerExperiment runtime={runtime} />}
      </main>

      <footer className="border-t-2 border-border mt-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-foreground/45">
          <span>Rust + wasm-pack</span>
          <span>4 experiments · Compute · Memory · Boundary · Worker</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
