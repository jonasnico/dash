import { AlertTriangle, CheckCircle2, Play } from "lucide-react";
import type React from "react";
import { useCallback, useState } from "react";
import Button from "@/components/Button";
import MetricCompare from "@/components/MetricCompare";
import { fnv1a32JS } from "@/lib/sha256";
import type { WasmLabRuntime } from "@/lib/wasm";

interface BoundaryExperimentProps {
  runtime: WasmLabRuntime | null;
}

type BoundaryMode = "strings" | "numbers";

interface BoundaryRun {
  mode: BoundaryMode;
  count: number;
  jsMs: number;
  wasmPerCallMs: number;
  wasmBatchedMs: number;
  jsChecksum: number;
  wasmPerCallChecksum: number;
  wasmBatchedChecksum: number;
}

const STRING_COUNTS = [5_000, 25_000, 75_000];
const NUMBER_COUNTS = [50_000, 250_000, 1_000_000];

const BoundaryExperiment: React.FC<BoundaryExperimentProps> = ({ runtime }) => {
  const [mode, setMode] = useState<BoundaryMode>("strings");
  const [count, setCount] = useState<number>(25_000);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<BoundaryRun | null>(null);

  const switchMode = (nextMode: BoundaryMode) => {
    setMode(nextMode);
    setCount(nextMode === "strings" ? 25_000 : 250_000);
    setResult(null);
  };

  const runBenchmark = useCallback(() => {
    if (!runtime || running) return;
    setRunning(true);

    requestAnimationFrame(() => {
      setTimeout(() => {
        if (mode === "strings") {
          const items = Array.from(
            { length: count },
            (_, i) => `item-${i}-payload-data`,
          );
          const joined = items.join("\n");

          const jsStart = performance.now();
          let jsAcc = 0;
          for (let i = 0; i < items.length; i++) {
            jsAcc = (jsAcc ^ fnv1a32JS(items[i])) >>> 0;
          }
          const jsMs = performance.now() - jsStart;

          const perCallStart = performance.now();
          let perCallAcc = 0;
          for (let i = 0; i < items.length; i++) {
            perCallAcc =
              (perCallAcc ^ runtime.exports.boundary_fnv1a_single(items[i])) >>>
              0;
          }
          const wasmPerCallMs = performance.now() - perCallStart;

          const batchStart = performance.now();
          const wasmBatchedChecksum =
            runtime.exports.boundary_fnv1a_batch(joined) >>> 0;
          const wasmBatchedMs = performance.now() - batchStart;

          setResult({
            mode,
            count,
            jsMs,
            wasmPerCallMs,
            wasmBatchedMs,
            jsChecksum: jsAcc >>> 0,
            wasmPerCallChecksum: perCallAcc >>> 0,
            wasmBatchedChecksum,
          });
        } else {
          const jsStart = performance.now();
          let jsAcc = 0;
          for (let i = 0; i < count; i++) {
            jsAcc = (jsAcc + ((i + 1) >>> 0)) >>> 0;
          }
          const jsMs = performance.now() - jsStart;

          const perCallStart = performance.now();
          let perCallAcc = 0;
          for (let i = 0; i < count; i++) {
            perCallAcc =
              (perCallAcc + runtime.exports.boundary_add_one(i)) >>> 0;
          }
          const wasmPerCallMs = performance.now() - perCallStart;

          const batchStart = performance.now();
          const wasmBatchedChecksum =
            runtime.exports.boundary_sum_range(count) >>> 0;
          const wasmBatchedMs = performance.now() - batchStart;

          setResult({
            mode,
            count,
            jsMs,
            wasmPerCallMs,
            wasmBatchedMs,
            jsChecksum: jsAcc >>> 0,
            wasmPerCallChecksum: perCallAcc >>> 0,
            wasmBatchedChecksum,
          });
        }
        setRunning(false);
      }, 16);
    });
  }, [runtime, running, mode, count]);

  const counts = mode === "strings" ? STRING_COUNTS : NUMBER_COUNTS;
  const checksumsMatch =
    result !== null &&
    result.jsChecksum === result.wasmPerCallChecksum &&
    result.jsChecksum === result.wasmBatchedChecksum;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl sm:text-3xl uppercase tracking-tight">
          03 · FFI Boundary Overhead
        </h2>
        <p className="text-sm text-foreground/65 mt-1 max-w-2xl">
          Compares calling WASM once per item (paying JS↔WASM marshaling on
          every call) against batching the exact same work into a single
          boundary crossing.
        </p>
      </div>

      <div className="border-2 border-border bg-secondary-background p-5 shadow-shadow space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "strings", label: "String Hashing (UTF-8 Copy)" },
                { id: "numbers", label: "Scalar Calls (u32)" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => switchMode(opt.id)}
                className={`px-3.5 py-2 border-2 border-border font-mono text-xs uppercase transition-colors ${
                  mode === opt.id
                    ? "bg-main text-main-foreground"
                    : "bg-background hover:bg-secondary-background"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <Button
            onClick={runBenchmark}
            disabled={!runtime || running}
            size="lg"
          >
            <Play size={15} />
            {running ? "Running..." : "Run Boundary Test"}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-widest text-foreground/50 mr-2">
            Items
          </span>
          {counts.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCount(c)}
              className={`px-3 py-1.5 border-2 border-border font-mono text-xs ${
                count === c ? "bg-foreground text-background" : "bg-background"
              }`}
            >
              {(c / 1000).toLocaleString()}k
            </button>
          ))}
        </div>
      </div>

      {result && (
        <>
          <MetricCompare
            entries={[
              {
                label: "Pure JS",
                tag: "No FFI crossing",
                ms: result.jsMs,
                detail: `${result.count.toLocaleString()} items in V8`,
              },
              {
                label: "WASM Per-Call",
                tag: `${result.count.toLocaleString()} crossings`,
                ms: result.wasmPerCallMs,
                detail:
                  result.mode === "strings"
                    ? "UTF-8 encode + malloc per call"
                    : "JS→WASM trampoline per call",
              },
              {
                label: "WASM Batched",
                tag: "1 crossing",
                ms: result.wasmBatchedMs,
                detail: `${(result.wasmPerCallMs / Math.max(result.wasmBatchedMs, 0.01)).toFixed(1)}× faster than per-call`,
                accent: true,
              },
            ]}
          />

          <div className="border-2 border-border bg-secondary-background p-4 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
            <div className="flex items-center gap-2">
              {checksumsMatch ? (
                <>
                  <CheckCircle2 size={15} className="text-status-ok shrink-0" />
                  <span className="uppercase tracking-wider">
                    All 3 checksums match
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle size={15} className="text-main shrink-0" />
                  <span className="uppercase tracking-wider text-main">
                    Checksum mismatch
                  </span>
                </>
              )}
            </div>
            <span className="text-foreground/50">
              0x{result.wasmBatchedChecksum.toString(16).padStart(8, "0")}
            </span>
          </div>
        </>
      )}
    </div>
  );
};

export default BoundaryExperiment;
