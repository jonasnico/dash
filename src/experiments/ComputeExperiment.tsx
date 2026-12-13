import { AlertTriangle, CheckCircle2, Play } from "lucide-react";
import type React from "react";
import { useCallback, useState } from "react";
import Button from "@/components/Button";
import MetricCompare from "@/components/MetricCompare";
import { sha256ChainJS } from "@/lib/sha256";
import type { WasmLabRuntime } from "@/lib/wasm";

interface ComputeExperimentProps {
  runtime: WasmLabRuntime | null;
}

interface ComputeRun {
  jsMs: number;
  wasmMs: number;
  jsHash: string;
  wasmHash: string;
  rounds: number;
}

const ROUND_PRESETS = [5_000, 25_000, 100_000, 250_000];

const ComputeExperiment: React.FC<ComputeExperimentProps> = ({ runtime }) => {
  const [seed, setSeed] = useState("rust-wasm-lab");
  const [rounds, setRounds] = useState(25_000);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ComputeRun | null>(null);

  const runBenchmark = useCallback(() => {
    if (!runtime || running) return;
    setRunning(true);

    requestAnimationFrame(() => {
      setTimeout(() => {
        sha256ChainJS(seed, 50);
        runtime.exports.sha256_chain(seed, 50);

        const jsStart = performance.now();
        const jsHash = sha256ChainJS(seed, rounds);
        const jsMs = performance.now() - jsStart;

        const wasmStart = performance.now();
        const wasmHash = runtime.exports.sha256_chain(seed, rounds);
        const wasmMs = performance.now() - wasmStart;

        setResult({ jsMs, wasmMs, jsHash, wasmHash, rounds });
        setRunning(false);
      }, 16);
    });
  }, [runtime, running, seed, rounds]);

  const hashesMatch = result !== null && result.jsHash === result.wasmHash;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl sm:text-3xl uppercase tracking-tight">
          01 · Iterative SHA-256 Compute
        </h2>
        <p className="text-sm text-foreground/65 mt-1 max-w-2xl">
          Chains SHA-256 digests so each round depends on the previous output
          (no dead-code elimination). Pure CPU integer bit-ops where compiled
          Rust WASM excels over JS.
        </p>
      </div>

      <div className="border-2 border-border bg-secondary-background p-5 shadow-shadow space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-end">
          <div>
            <label
              htmlFor="sha-seed"
              className="font-mono text-[11px] uppercase tracking-widest text-foreground/50 block mb-2"
            >
              Input Seed
            </label>
            <input
              id="sha-seed"
              type="text"
              value={seed}
              onChange={(e) => setSeed(e.target.value)}
              className="w-full px-3.5 py-2.5 border-2 border-border bg-background font-mono text-sm outline-none focus:border-main"
              placeholder="Enter seed text..."
            />
          </div>

          <Button
            onClick={runBenchmark}
            disabled={!runtime || running}
            size="lg"
          >
            <Play size={15} />
            {running ? "Running..." : "Run Benchmark"}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-widest text-foreground/50 mr-2">
            Rounds
          </span>
          {ROUND_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setRounds(preset)}
              className={`px-3 py-1.5 border-2 border-border font-mono text-xs transition-colors ${
                rounds === preset
                  ? "bg-main text-main-foreground"
                  : "bg-background hover:bg-secondary-background"
              }`}
            >
              {(preset / 1000).toLocaleString()}k
            </button>
          ))}
        </div>
      </div>

      {result && (
        <>
          <MetricCompare
            entries={[
              {
                label: "JavaScript",
                tag: "Pure TS SHA-256",
                ms: result.jsMs,
                detail: `${Math.round(result.rounds / (result.jsMs / 1000)).toLocaleString()} hashes/sec`,
              },
              {
                label: "Rust WASM",
                tag: "sha2 crate",
                ms: result.wasmMs,
                detail: `${Math.round(result.rounds / (result.wasmMs / 1000)).toLocaleString()} hashes/sec`,
                accent: true,
              },
            ]}
            speedup={result.wasmMs > 0 ? result.jsMs / result.wasmMs : 1}
          />

          <div className="border-2 border-border bg-secondary-background p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-mono text-xs">
              {hashesMatch ? (
                <>
                  <CheckCircle2 size={15} className="text-status-ok shrink-0" />
                  <span className="uppercase tracking-wider">
                    Output verified identical
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle size={15} className="text-main shrink-0" />
                  <span className="uppercase tracking-wider text-main">
                    Digest mismatch
                  </span>
                </>
              )}
            </div>
            <code className="font-mono text-[11px] text-foreground/60 break-all">
              {result.wasmHash}
            </code>
          </div>
        </>
      )}
    </div>
  );
};

export default ComputeExperiment;
