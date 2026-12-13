import { Cpu, Layers } from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/Button";
import type { WasmLabRuntime } from "@/lib/wasm";
import type {
  WorkerPowRequest,
  WorkerPowResponse,
} from "@/workers/wasm.worker";

interface WorkerExperimentProps {
  runtime: WasmLabRuntime | null;
}

interface PowRun {
  id: number;
  mode: "main" | "worker";
  nonce: string;
  hash: string;
  elapsedMs: number;
  maxFrameGapMs: number;
}

const DIFFICULTIES = [
  { zeros: 3, label: "3 zeros (~5ms)" },
  { zeros: 4, label: "4 zeros (~80ms)" },
  { zeros: 5, label: "5 zeros (~1.2s)" },
];

const WorkerExperiment: React.FC<WorkerExperimentProps> = ({ runtime }) => {
  const [prefix, setPrefix] = useState("wasm-block");
  const [leadingZeros, setLeadingZeros] = useState(5);
  const [runningMode, setRunningMode] = useState<"main" | "worker" | null>(
    null,
  );
  const [runs, setRuns] = useState<PowRun[]>([]);
  const [fps, setFps] = useState(60);

  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const barRef = useRef<HTMLDivElement | null>(null);
  const maxGapRef = useRef(0);
  const trackingGapRef = useRef(false);

  useEffect(() => {
    const worker = new Worker(
      new URL("../workers/wasm.worker.ts", import.meta.url),
      {
        type: "module",
      },
    );
    workerRef.current = worker;
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let frameCount = 0;
    let fpsAccumulator = 0;
    let phase = 0;

    const tick = (now: number) => {
      const delta = now - lastTime;
      lastTime = now;

      if (trackingGapRef.current && delta > maxGapRef.current) {
        maxGapRef.current = delta;
      }

      frameCount++;
      fpsAccumulator += delta;
      if (fpsAccumulator >= 250) {
        setFps(Math.min(120, Math.round((frameCount * 1000) / fpsAccumulator)));
        frameCount = 0;
        fpsAccumulator = 0;
      }

      phase = (phase + delta * 0.003) % (Math.PI * 2);
      if (barRef.current) {
        const pct = (Math.sin(phase) * 0.5 + 0.5) * 84;
        barRef.current.style.transform = `translateX(${pct * 5}%)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const runOnMainThread = () => {
    if (!runtime || runningMode) return;
    setRunningMode("main");
    maxGapRef.current = 0;
    trackingGapRef.current = true;

    requestAnimationFrame(() => {
      const start = performance.now();
      const res = runtime.exports.mine_proof_of_work(prefix, leadingZeros);
      const elapsedMs = performance.now() - start;
      const nonce = res.nonce.toString();
      const hash = res.hash;
      res.free();

      requestAnimationFrame(() => {
        trackingGapRef.current = false;
        setRuns((prev) => [
          {
            id: ++requestIdRef.current,
            mode: "main",
            nonce,
            hash,
            elapsedMs,
            maxFrameGapMs: Math.max(maxGapRef.current, elapsedMs),
          },
          ...prev.slice(0, 5),
        ]);
        setRunningMode(null);
      });
    });
  };

  const runInWorker = () => {
    if (!workerRef.current || runningMode) return;
    setRunningMode("worker");
    maxGapRef.current = 0;
    trackingGapRef.current = true;

    const id = ++requestIdRef.current;
    const worker = workerRef.current;

    const handleMessage = (event: MessageEvent<WorkerPowResponse>) => {
      if (event.data.id !== id) return;
      worker.removeEventListener("message", handleMessage);
      trackingGapRef.current = false;
      setRuns((prev) => [
        {
          id,
          mode: "worker",
          nonce: event.data.nonce,
          hash: event.data.hash,
          elapsedMs: event.data.elapsedMs,
          maxFrameGapMs: maxGapRef.current,
        },
        ...prev.slice(0, 5),
      ]);
      setRunningMode(null);
    };

    worker.addEventListener("message", handleMessage);
    const payload: WorkerPowRequest = { id, prefix, leadingZeros };
    worker.postMessage(payload);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl sm:text-3xl uppercase tracking-tight">
          04 · Main Thread vs. Web Worker
        </h2>
        <p className="text-sm text-foreground/65 mt-1 max-w-2xl">
          Mines a SHA-256 proof-of-work nonce in Rust WASM. Watch the live
          motion bar freeze when executed on the main thread, versus staying
          smooth at 60fps inside a Web Worker.
        </p>
      </div>

      <div className="border-2 border-border bg-secondary-background p-5 shadow-shadow space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="uppercase tracking-widest text-foreground/50">
              Main-Thread Responsiveness Monitor
            </span>
            <span className="tabular-nums font-bold">{fps} FPS</span>
          </div>
          <div className="h-8 border-2 border-border bg-background relative overflow-hidden">
            <div
              ref={barRef}
              className="h-full w-1/6 bg-main will-change-transform"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-end">
          <div>
            <label
              htmlFor="pow-prefix"
              className="font-mono text-[11px] uppercase tracking-widest text-foreground/50 block mb-2"
            >
              Block Prefix
            </label>
            <input
              id="pow-prefix"
              type="text"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              className="w-full px-3.5 py-2.5 border-2 border-border bg-background font-mono text-sm outline-none focus:border-main"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="neutral"
              onClick={runOnMainThread}
              disabled={!runtime || runningMode !== null}
            >
              <Cpu size={15} />
              {runningMode === "main" ? "Blocking..." : "Run on Main Thread"}
            </Button>
            <Button
              onClick={runInWorker}
              disabled={!runtime || runningMode !== null}
            >
              <Layers size={15} />
              {runningMode === "worker"
                ? "Mining in Worker..."
                : "Run in Web Worker"}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-widest text-foreground/50 mr-2">
            Difficulty
          </span>
          {DIFFICULTIES.map((diff) => (
            <button
              key={diff.zeros}
              type="button"
              onClick={() => setLeadingZeros(diff.zeros)}
              className={`px-3 py-1.5 border-2 border-border font-mono text-xs ${
                leadingZeros === diff.zeros
                  ? "bg-foreground text-background"
                  : "bg-background"
              }`}
            >
              {diff.label}
            </button>
          ))}
        </div>
      </div>

      {runs.length > 0 && (
        <div className="border-2 border-border bg-secondary-background shadow-shadow overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="border-b-2 border-border bg-background">
              <tr>
                <th className="p-3 uppercase tracking-wider">Thread</th>
                <th className="p-3 uppercase tracking-wider">Compute</th>
                <th className="p-3 uppercase tracking-wider">
                  Max Frame Stall
                </th>
                <th className="p-3 uppercase tracking-wider">Nonce</th>
                <th className="p-3 uppercase tracking-wider">Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/20">
              {runs.map((run) => (
                <tr key={run.id}>
                  <td className="p-3 font-bold uppercase">
                    <span
                      className={
                        run.mode === "worker" ? "text-status-ok" : "text-main"
                      }
                    >
                      {run.mode === "worker" ? "Web Worker" : "Main Thread"}
                    </span>
                  </td>
                  <td className="p-3 tabular-nums">
                    {run.elapsedMs.toFixed(1)}ms
                  </td>
                  <td className="p-3 tabular-nums font-bold">
                    {run.maxFrameGapMs.toFixed(1)}ms
                  </td>
                  <td className="p-3 tabular-nums">
                    {Number(run.nonce).toLocaleString()}
                  </td>
                  <td className="p-3 text-foreground/60">
                    {run.hash.slice(0, 20)}…
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default WorkerExperiment;
