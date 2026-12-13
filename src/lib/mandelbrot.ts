export function renderMandelbrotJS(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  centerX: number,
  centerY: number,
  zoom: number,
  maxIter: number,
): void {
  const scale = 3.2 / (zoom * Math.min(width, height));
  const halfW = width * 0.5;
  const halfH = height * 0.5;

  for (let py = 0; py < height; py++) {
    const cy = centerY + (py - halfH) * scale;
    const rowOffset = py * width * 4;
    for (let px = 0; px < width; px++) {
      const cx = centerX + (px - halfW) * scale;
      let zx = 0;
      let zy = 0;
      let iter = 0;

      while (iter < maxIter) {
        const zx2 = zx * zx;
        const zy2 = zy * zy;
        if (zx2 + zy2 > 4.0) break;
        zy = 2.0 * zx * zy + cy;
        zx = zx2 - zy2 + cx;
        iter++;
      }

      const idx = rowOffset + px * 4;
      if (iter === maxIter) {
        pixels[idx] = 13;
        pixels[idx + 1] = 13;
        pixels[idx + 2] = 13;
        pixels[idx + 3] = 255;
      } else {
        const t = iter / maxIter;
        const band = (iter % 16) / 15;
        pixels[idx] = Math.min(255, Math.floor(230 * Math.sqrt(t) + 25 * band));
        pixels[idx + 1] = Math.min(255, Math.floor(244 * (1 - t) * band));
        pixels[idx + 2] = Math.min(255, Math.floor(240 * (1 - t) * (1 - t)));
        pixels[idx + 3] = 255;
      }
    }
  }
}
