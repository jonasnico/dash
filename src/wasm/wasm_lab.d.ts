/* tslint:disable */
/* eslint-disable */

export class MandelbrotCanvas {
    free(): void;
    [Symbol.dispose](): void;
    len(): number;
    constructor(width: number, height: number);
    ptr(): number;
    render(center_x: number, center_y: number, zoom: number, max_iter: number): void;
}

export class PowResult {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    readonly hash: string;
    readonly nonce: bigint;
}

export function boundary_add_one(x: number): number;

export function boundary_fnv1a_batch(joined: string): number;

export function boundary_fnv1a_single(text: string): number;

export function boundary_sum_range(n: number): number;

export function mine_proof_of_work(prefix: string, leading_zeros: number): PowResult;

export function sha256_chain(input: string, rounds: number): string;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_mandelbrotcanvas_free: (a: number, b: number) => void;
    readonly __wbg_powresult_free: (a: number, b: number) => void;
    readonly boundary_add_one: (a: number) => number;
    readonly boundary_fnv1a_batch: (a: number, b: number) => number;
    readonly boundary_fnv1a_single: (a: number, b: number) => number;
    readonly boundary_sum_range: (a: number) => number;
    readonly mandelbrotcanvas_len: (a: number) => number;
    readonly mandelbrotcanvas_new: (a: number, b: number) => number;
    readonly mandelbrotcanvas_ptr: (a: number) => number;
    readonly mandelbrotcanvas_render: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly mine_proof_of_work: (a: number, b: number, c: number) => number;
    readonly powresult_hash: (a: number) => [number, number];
    readonly powresult_nonce: (a: number) => bigint;
    readonly sha256_chain: (a: number, b: number, c: number) => [number, number];
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
