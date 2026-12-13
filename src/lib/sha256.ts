function firstPrimes(count: number): number[] {
  const primes: number[] = [];
  let candidate = 2;
  while (primes.length < count) {
    let isPrime = true;
    for (
      let i = 0;
      i < primes.length && primes[i] * primes[i] <= candidate;
      i++
    ) {
      if (candidate % primes[i] === 0) {
        isPrime = false;
        break;
      }
    }
    if (isPrime) primes.push(candidate);
    candidate++;
  }
  return primes;
}

const PRIMES_64 = firstPrimes(64);
const INITIAL_HASH = Uint32Array.from(
  PRIMES_64.slice(0, 8),
  (p) => Math.floor((Math.sqrt(p) % 1) * 0x100000000) >>> 0,
);
const ROUND_CONSTANTS = Uint32Array.from(
  PRIMES_64,
  (p) => Math.floor((Math.cbrt(p) % 1) * 0x100000000) >>> 0,
);

const W = new Uint32Array(64);
const BLOCK = new Uint8Array(64);
const ENCODER = new TextEncoder();

function rotr(x: number, n: number): number {
  return (x >>> n) | (x << (32 - n));
}

function sha256Bytes(data: Uint8Array, out: Uint8Array): void {
  const len = data.length;
  const totalLen = Math.ceil((len + 9) / 64) * 64;
  const padded = totalLen === 64 ? BLOCK : new Uint8Array(totalLen);
  if (totalLen === 64) padded.fill(0);
  padded.set(data, 0);
  padded[len] = 0x80;

  const bitLen = len * 8;
  const view = new DataView(padded.buffer, padded.byteOffset, totalLen);
  view.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(totalLen - 4, bitLen >>> 0, false);

  let h0 = INITIAL_HASH[0];
  let h1 = INITIAL_HASH[1];
  let h2 = INITIAL_HASH[2];
  let h3 = INITIAL_HASH[3];
  let h4 = INITIAL_HASH[4];
  let h5 = INITIAL_HASH[5];
  let h6 = INITIAL_HASH[6];
  let h7 = INITIAL_HASH[7];

  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      W[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + ROUND_CONSTANTS[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const outView = new DataView(out.buffer, out.byteOffset, 32);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  outView.setUint32(20, h5, false);
  outView.setUint32(24, h6, false);
  outView.setUint32(28, h7, false);
}

function bytesToHex(bytes: Uint8Array): string {
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

export function sha256ChainJS(input: string, rounds: number): string {
  const digest = new Uint8Array(32);
  sha256Bytes(ENCODER.encode(input), digest);
  const count = Math.max(1, rounds);
  for (let i = 1; i < count; i++) {
    sha256Bytes(digest, digest);
  }
  return bytesToHex(digest);
}

export function fnv1a32JS(text: string): number {
  const bytes = ENCODER.encode(text);
  let hash = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}
