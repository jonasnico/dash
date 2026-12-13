use sha2::{Digest, Sha256};
use std::hint::black_box;
use wasm_bindgen::prelude::*;

fn bytes_to_hex(bytes: &[u8]) -> String {
    const HEX: &[u8; 16] = b"0123456789abcdef";
    let mut out = String::with_capacity(bytes.len() * 2);
    for &b in bytes {
        out.push(HEX[(b >> 4) as usize] as char);
        out.push(HEX[(b & 0x0f) as usize] as char);
    }
    out
}

#[wasm_bindgen]
pub fn sha256_chain(input: &str, rounds: u32) -> String {
    console_error_panic_hook::set_once();
    let mut digest: [u8; 32] = Sha256::digest(input.as_bytes()).into();
    for _ in 1..rounds.max(1) {
        digest = black_box(Sha256::digest(digest).into());
    }
    bytes_to_hex(&digest)
}

#[wasm_bindgen]
pub struct MandelbrotCanvas {
    width: u32,
    height: u32,
    pixels: Vec<u8>,
}

#[wasm_bindgen]
impl MandelbrotCanvas {
    #[wasm_bindgen(constructor)]
    pub fn new(width: u32, height: u32) -> MandelbrotCanvas {
        console_error_panic_hook::set_once();
        MandelbrotCanvas {
            width,
            height,
            pixels: vec![0; (width * height * 4) as usize],
        }
    }

    pub fn ptr(&self) -> *const u8 {
        self.pixels.as_ptr()
    }

    pub fn len(&self) -> usize {
        self.pixels.len()
    }

    pub fn render(&mut self, center_x: f64, center_y: f64, zoom: f64, max_iter: u32) {
        let w = self.width as f64;
        let h = self.height as f64;
        let scale = 3.2 / (zoom * w.min(h));
        let half_w = w * 0.5;
        let half_h = h * 0.5;

        for py in 0..self.height {
            let cy = center_y + (py as f64 - half_h) * scale;
            let row_offset = (py * self.width * 4) as usize;
            for px in 0..self.width {
                let cx = center_x + (px as f64 - half_w) * scale;
                let mut zx = 0.0_f64;
                let mut zy = 0.0_f64;
                let mut iter = 0u32;

                while iter < max_iter {
                    let zx2 = zx * zx;
                    let zy2 = zy * zy;
                    if zx2 + zy2 > 4.0 {
                        break;
                    }
                    zy = 2.0 * zx * zy + cy;
                    zx = zx2 - zy2 + cx;
                    iter += 1;
                }

                let idx = row_offset + (px * 4) as usize;
                if iter == max_iter {
                    self.pixels[idx] = 13;
                    self.pixels[idx + 1] = 13;
                    self.pixels[idx + 2] = 13;
                    self.pixels[idx + 3] = 255;
                } else {
                    let t = (iter as f64) / (max_iter as f64);
                    let band = ((iter % 16) as f64) / 15.0;
                    let r = (230.0 * t.sqrt() + 25.0 * band).min(255.0) as u8;
                    let g = (244.0 * (1.0 - t) * band).min(255.0) as u8;
                    let b = (240.0 * (1.0 - t) * (1.0 - t)).min(255.0) as u8;
                    self.pixels[idx] = r;
                    self.pixels[idx + 1] = g;
                    self.pixels[idx + 2] = b;
                    self.pixels[idx + 3] = 255;
                }
            }
        }
    }
}

fn fnv1a_32(bytes: &[u8]) -> u32 {
    let mut hash: u32 = 0x811c9dc5;
    for &b in bytes {
        hash ^= b as u32;
        hash = hash.wrapping_mul(0x01000193);
    }
    hash
}

#[wasm_bindgen]
pub fn boundary_add_one(x: u32) -> u32 {
    x.wrapping_add(1)
}

#[wasm_bindgen]
pub fn boundary_sum_range(n: u32) -> u32 {
    let mut acc: u32 = 0;
    for i in 0..n {
        acc = acc.wrapping_add(black_box(i).wrapping_add(1));
    }
    acc
}

#[wasm_bindgen]
pub fn boundary_fnv1a_single(text: &str) -> u32 {
    fnv1a_32(text.as_bytes())
}

#[wasm_bindgen]
pub fn boundary_fnv1a_batch(joined: &str) -> u32 {
    let mut acc: u32 = 0;
    for line in joined.split('\n') {
        acc ^= black_box(fnv1a_32(line.as_bytes()));
    }
    acc
}

#[wasm_bindgen]
pub struct PowResult {
    nonce: u64,
    hash: String,
}

#[wasm_bindgen]
impl PowResult {
    #[wasm_bindgen(getter)]
    pub fn nonce(&self) -> u64 {
        self.nonce
    }

    #[wasm_bindgen(getter)]
    pub fn hash(&self) -> String {
        self.hash.clone()
    }
}

fn has_leading_hex_zeros(digest: &[u8; 32], zeros: u32) -> bool {
    let full_bytes = (zeros / 2) as usize;
    for &b in &digest[..full_bytes] {
        if b != 0 {
            return false;
        }
    }
    if zeros % 2 == 1 {
        (digest[full_bytes] & 0xf0) == 0
    } else {
        true
    }
}

#[wasm_bindgen]
pub fn mine_proof_of_work(prefix: &str, leading_zeros: u32) -> PowResult {
    console_error_panic_hook::set_once();
    let target = leading_zeros.clamp(1, 6);
    let mut nonce: u64 = 0;
    let mut buf = String::with_capacity(prefix.len() + 24);
    loop {
        buf.clear();
        buf.push_str(prefix);
        buf.push(':');
        buf.push_str(&nonce.to_string());
        let digest: [u8; 32] = Sha256::digest(buf.as_bytes()).into();
        if has_leading_hex_zeros(&digest, target) {
            return PowResult {
                nonce,
                hash: bytes_to_hex(&digest),
            };
        }
        nonce += 1;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sha256_known_vector() {
        assert_eq!(
            sha256_chain("abc", 1),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
    }

    #[test]
    fn pow_finds_valid_prefix() {
        let res = mine_proof_of_work("wasm-lab", 3);
        assert!(res.hash().starts_with("000"));
    }

    #[test]
    fn fnv1a_batch_matches_single() {
        let items = ["alpha", "beta", "gamma"];
        let expected = items.iter().fold(0u32, |acc, s| acc ^ boundary_fnv1a_single(s));
        assert_eq!(boundary_fnv1a_batch(&items.join("\n")), expected);
    }
}
