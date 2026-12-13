import type { InitOutput } from "@/wasm/wasm_lab";
import init, * as wasmExports from "@/wasm/wasm_lab";

export interface WasmLabRuntime {
  exports: typeof wasmExports;
  memory: WebAssembly.Memory;
}

let runtimePromise: Promise<WasmLabRuntime> | null = null;

export function loadWasmLab(): Promise<WasmLabRuntime> {
  if (!runtimePromise) {
    runtimePromise = (async () => {
      const instance: InitOutput = await init({
        module_or_path: new URL("../wasm/wasm_lab_bg.wasm", import.meta.url),
      });
      return {
        exports: wasmExports,
        memory: instance.memory,
      };
    })();
  }
  return runtimePromise;
}
