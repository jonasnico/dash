import { loadWasmLab } from "@/lib/wasm";

export interface WorkerPowRequest {
  id: number;
  prefix: string;
  leadingZeros: number;
}

export interface WorkerPowResponse {
  id: number;
  nonce: string;
  hash: string;
  elapsedMs: number;
}

self.onmessage = async (event: MessageEvent<WorkerPowRequest>) => {
  const { id, prefix, leadingZeros } = event.data;
  const runtime = await loadWasmLab();
  const start = performance.now();
  const result = runtime.exports.mine_proof_of_work(prefix, leadingZeros);
  const elapsedMs = performance.now() - start;

  const response: WorkerPowResponse = {
    id,
    nonce: result.nonce.toString(),
    hash: result.hash,
    elapsedMs,
  };
  result.free();
  self.postMessage(response);
};
