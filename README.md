# WASM Lab — Rust & WebAssembly Playground

An interactive multi-experiment lab for exploring Rust + WebAssembly patterns in the browser and comparing them against JavaScript.

## Stack

- **React 19** + TypeScript + Vite
- **Tailwind CSS v4** (`@tailwindcss/vite`) — Swiss Poster Brutalism design system (`Archivo Black`, `DM Sans`, `IBM Plex Mono`)
- **Rust + wasm-pack** (`wasm-lab/`) — compiled to WebAssembly (`src/wasm/`)
- **pnpm** — package manager

## Experiments

1. **01 · Compute (`#compute`)** — Iterative SHA-256 hash chaining (`sha256_chain`) comparing pure TypeScript against Rust `sha2`, with bit-for-bit digest verification.
2. **02 · Memory (`#memory`)** — Interactive Mandelbrot fractal rendered into WASM linear memory and read via a zero-copy `Uint8ClampedArray` view over `WebAssembly.Memory`.
3. **03 · Boundary (`#boundary`)** — Measures JS↔WASM FFI overhead by comparing N individual calls against 1 batched call for both UTF-8 strings (`FNV-1a`) and scalar `u32` calls.
4. **04 · Worker (`#worker`)** — Runs SHA-256 proof-of-work mining (`mine_proof_of_work`) on the main thread vs. inside a Web Worker next to a live FPS and frame-stall monitor.

## Getting Started

```bash
pnpm install
pnpm dev
```

## Build WASM

The Rust crate lives in `wasm-lab/`. After editing `wasm-lab/src/lib.rs`, rebuild directly into `src/wasm/`:

```bash
PATH="$HOME/.cargo/bin:$PATH" pnpm build:wasm
```

## Production Build & Lint

```bash
pnpm build
pnpm lint
```

> Ensure `.wasm` files are served with `Content-Type: application/wasm`.
