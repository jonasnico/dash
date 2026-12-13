import { Play, RotateCcw } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import Button from "@/components/Button";
import MetricCompare from "@/components/MetricCompare";
import { renderMandelbrotJS } from "@/lib/mandelbrot";
import type { WasmLabRuntime } from "@/lib/wasm";
import type { MandelbrotCanvas } from "@/wasm/wasm_lab";

interface MandelbrotExperimentProps {
  runtime: WasmLabRuntime | null;
}

interface Viewport {
  centerX: number;
  centerY: number;
  zoom: number;
}

interface CompareRun {
  jsMs: number;
  wasmMs: number;
}

const WIDTH = 640;
const HEIGHT = 380;

const PRESETS: { name: string; view: Viewport }[] = [
  { name: "Full Set", view: { centerX: -0.5, centerY: 0.0, zoom: 1 } },
  {
    name: "Seahorse",
    view: { centerX: -0.743643, centerY: 0.131825, zoom: 120 },
  },
  { name: "Elephant", view: { centerX: 0.285, centerY: 0.01, zoom: 28 } },
  {
    name: "Spiral",
    view: { centerX: -0.761574, centerY: -0.0847596, zoom: 350 },
  },
];

const ITER_PRESETS = [100, 250, 500, 1000];

const MandelbrotExperiment: React.FC<MandelbrotExperimentProps> = ({
  runtime,
}) => {
  const [engine, setEngine] = useState<"wasm" | "js">("wasm");
  const [maxIter, setMaxIter] = useState(250);
  const [viewport, setViewport] = useState<Viewport>(PRESETS[0].view);
  const [lastFrameMs, setLastFrameMs] = useState<number | null>(null);
  const [compare, setCompare] = useState<CompareRun | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wasmCanvasRef = useRef<MandelbrotCanvas | null>(null);
  const jsBufferRef = useRef<Uint8ClampedArray | null>(null);

  useEffect(() => {
    if (!runtime) return;
    const instance = new runtime.exports.MandelbrotCanvas(WIDTH, HEIGHT);
    wasmCanvasRef.current = instance;
    return () => {
      instance.free();
      wasmCanvasRef.current = null;
    };
  }, [runtime]);

  const drawFrame = useCallback(
    (
      targetEngine: "wasm" | "js",
      view: Viewport,
      iterations: number,
    ): number => {
      const el = canvasRef.current;
      if (!el) return 0;
      const ctx = el.getContext("2d");
      if (!ctx) return 0;

      if (targetEngine === "wasm" && runtime && wasmCanvasRef.current) {
        const wasmCanvas = wasmCanvasRef.current;
        const start = performance.now();
        wasmCanvas.render(view.centerX, view.centerY, view.zoom, iterations);
        const viewBytes = new Uint8ClampedArray(
          runtime.memory.buffer,
          wasmCanvas.ptr(),
          wasmCanvas.len(),
        );
        ctx.putImageData(new ImageData(viewBytes, WIDTH, HEIGHT), 0, 0);
        return performance.now() - start;
      }

      if (!jsBufferRef.current) {
        jsBufferRef.current = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
      }
      const start = performance.now();
      renderMandelbrotJS(
        jsBufferRef.current,
        WIDTH,
        HEIGHT,
        view.centerX,
        view.centerY,
        view.zoom,
        iterations,
      );
      ctx.putImageData(
        new ImageData(
          jsBufferRef.current as Uint8ClampedArray<ArrayBuffer>,
          WIDTH,
          HEIGHT,
        ),
        0,
        0,
      );
      return performance.now() - start;
    },
    [runtime],
  );

  useEffect(() => {
    if (engine === "wasm" && !runtime) return;
    const rafId = requestAnimationFrame(() => {
      const elapsed = drawFrame(engine, viewport, maxIter);
      setLastFrameMs(elapsed);
    });
    return () => cancelAnimationFrame(rafId);
  }, [engine, viewport, maxIter, runtime, drawFrame]);

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const clickX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    const clickY = ((event.clientY - rect.top) / rect.height) * HEIGHT;
    const scale = 3.2 / (viewport.zoom * Math.min(WIDTH, HEIGHT));
    const nextX = viewport.centerX + (clickX - WIDTH * 0.5) * scale;
    const nextY = viewport.centerY + (clickY - HEIGHT * 0.5) * scale;
    setViewport({
      centerX: nextX,
      centerY: nextY,
      zoom: event.shiftKey
        ? Math.max(1, viewport.zoom / 2.5)
        : viewport.zoom * 2.5,
    });
  };

  const runComparison = () => {
    if (!runtime) return;
    const jsMs = drawFrame("js", viewport, maxIter);
    const wasmMs = drawFrame("wasm", viewport, maxIter);
    setCompare({ jsMs, wasmMs });
    setLastFrameMs(engine === "wasm" ? wasmMs : jsMs);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl sm:text-3xl uppercase tracking-tight">
          02 · Shared Memory Pixel Buffer
        </h2>
        <p className="text-sm text-foreground/65 mt-1 max-w-2xl">
          Rust writes RGBA pixels directly into WASM linear memory; JS reads the
          buffer via a zero-copy{" "}
          <code className="font-mono text-xs">Uint8ClampedArray</code> view into{" "}
          <code className="font-mono text-xs">WebAssembly.Memory</code>. Click
          the fractal to zoom in (Shift+click to zoom out).
        </p>
      </div>

      <div className="border-2 border-border bg-secondary-background p-5 shadow-shadow space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(["wasm", "js"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setEngine(mode)}
                className={`px-3.5 py-1.5 border-2 border-border font-mono text-xs uppercase transition-colors ${
                  engine === mode
                    ? "bg-main text-main-foreground"
                    : "bg-background hover:bg-secondary-background"
                }`}
              >
                {mode === "wasm" ? "Rust WASM Memory" : "JavaScript"}
              </button>
            ))}

            <div className="flex items-center gap-1.5 ml-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-foreground/50">
                Iter
              </span>
              {ITER_PRESETS.map((it) => (
                <button
                  key={it}
                  type="button"
                  onClick={() => setMaxIter(it)}
                  className={`px-2.5 py-1.5 border-2 border-border font-mono text-xs ${
                    maxIter === it
                      ? "bg-foreground text-background"
                      : "bg-background"
                  }`}
                >
                  {it}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="neutral"
              size="sm"
              onClick={() => setViewport(PRESETS[0].view)}
            >
              <RotateCcw size={14} />
              Reset
            </Button>
            <Button size="sm" onClick={runComparison} disabled={!runtime}>
              <Play size={14} />
              Compare Both
            </Button>
          </div>
        </div>

        <div className="border-2 border-border bg-black overflow-hidden">
          <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            onClick={handleCanvasClick}
            className="w-full h-auto block cursor-crosshair"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => setViewport(preset.view)}
                className="px-2.5 py-1 border border-border/60 bg-background hover:border-main font-mono text-[11px] uppercase"
              >
                {preset.name}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs text-foreground/60 tabular-nums">
            {WIDTH}×{HEIGHT} · zoom {viewport.zoom.toFixed(1)}× ·{" "}
            {lastFrameMs !== null ? `${lastFrameMs.toFixed(2)}ms` : "—"}
          </span>
        </div>
      </div>

      {compare && (
        <MetricCompare
          entries={[
            {
              label: "JavaScript",
              tag: "TypedArray loop",
              ms: compare.jsMs,
              detail: `${Math.round(1000 / Math.max(compare.jsMs, 0.1))} theoretical FPS`,
            },
            {
              label: "Rust WASM",
              tag: "Zero-copy memory",
              ms: compare.wasmMs,
              detail: `${Math.round(1000 / Math.max(compare.wasmMs, 0.1))} theoretical FPS`,
              accent: true,
            },
          ]}
          speedup={compare.wasmMs > 0 ? compare.jsMs / compare.wasmMs : 1}
        />
      )}
    </div>
  );
};

export default MandelbrotExperiment;
