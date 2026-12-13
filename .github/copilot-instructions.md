<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# WASM Lab — Rust & WebAssembly Playground

A React/TypeScript lab for exploring Rust + WebAssembly patterns in the browser and comparing them against JavaScript. Uses a Swiss Poster Brutalism design system built with Tailwind CSS v4.

## Package Manager

**Use pnpm exclusively.** Never suggest `npm install` or `yarn`. Always use `pnpm install`, `pnpm dev`, `pnpm build`, etc.

## Key Technologies

- **React 19** with TypeScript
- **Vite** + `@tailwindcss/vite` (Tailwind CSS v4)
- **Lucide React** for icons
- **Rust + wasm-pack** compiled to WebAssembly (`wasm-lab/src/lib.rs` → `src/wasm/`)

## Design System — Swiss Poster Brutalism

All tokens are in `src/index.css` via `@theme inline`:

- `--border-radius: 0px` — sharp corners everywhere
- `--main: #e61919` (light) / `#ff2d2d` (dark) — red accent
- `--shadow-shadow: 4px 4px 0px 0px var(--border)` — hard drop shadow
- Typography: Archivo Black (`font-heading`), DM Sans (`font-base`), IBM Plex Mono (`font-mono`)

## Architecture

- `src/App.tsx` — lab shell with URL-hash tab navigation (`#compute`, `#memory`, `#boundary`, `#worker`)
- `src/experiments/` — 4 independent experiments:
  - `ComputeExperiment.tsx` — iterative SHA-256 chain (`sha256_chain`)
  - `MandelbrotExperiment.tsx` — shared `WebAssembly.Memory` pixel buffer (`MandelbrotCanvas`)
  - `BoundaryExperiment.tsx` — JS↔WASM FFI overhead (per-call vs. batched)
  - `WorkerExperiment.tsx` — main thread vs. Web Worker proof-of-work (`mine_proof_of_work`)
- `src/lib/wasm.ts` — singleton WASM loader returning `{ exports, memory }`
- `src/lib/sha256.ts` & `src/lib/mandelbrot.ts` — pure TypeScript baselines
- `src/workers/wasm.worker.ts` — Web Worker running `wasm-lab` off the main thread
- `src/wasm/` — compiled `wasm-pack` output (do not edit directly)

### WASM source
- `wasm-lab/src/lib.rs` — Rust crate (`opt-level = 3`, `lto = true`)
- Build: `PATH="$HOME/.cargo/bin:$PATH" pnpm build:wasm`
- Test: `PATH="$HOME/.cargo/bin:$PATH" pnpm test:wasm`

## Coding Style Guidelines

- **NEVER add comments unless absolutely critical** — code must be self-documenting
- **Descriptive names are mandatory** — names should eliminate the need for comments
- **Functions must have single, obvious purposes**
- **TypeScript types are documentation** — use precise types to communicate intent
- **Readable code over clever code**
- **Zero tolerance for unnecessary comments**

