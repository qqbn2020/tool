/** 图片像素处理辅助函数，供数据驱动生成的滤镜工具复用 */

export const clamp = (x: number, lo = 0, hi = 255) => Math.max(lo, Math.min(hi, x))

/** 遍历画布像素，fn 返回新的 [r,g,b,a] 或原地修改 */
export function mapPixels(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fn: (r: number, g: number, b: number, a: number, x: number, y: number) => [number, number, number, number],
) {
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const out = fn(d[i], d[i + 1], d[i + 2], d[i + 3], x, y)
      d[i] = clamp(out[0]); d[i + 1] = clamp(out[1]); d[i + 2] = clamp(out[2]); d[i + 3] = clamp(out[3])
    }
  }
  ctx.putImageData(img, 0, 0)
}

export const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b

/** 指定 CSS filter 字符串并整图重绘（需传入原图画布引用场景） */
export function applyCssFilter(ctx: CanvasRenderingContext2D, filter: string) {
  ctx.filter = filter
}

export function hexToRgb(hex: string): [number, number, number] {
  const s = hex.replace('#', '')
  const n = parseInt(s.length === 3 ? s.split('').map((c) => c + c).join('') : s, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** 3x3 卷积，用于锐化/浮雕/边缘检测等 */
export function convolve(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  kernel: number[],
  divisor = 1,
  bias = 0,
) {
  const img = ctx.getImageData(0, 0, w, h)
  const src = new Uint8ClampedArray(img.data)
  const d = img.data
  const side = Math.round(Math.sqrt(kernel.length))
  const half = Math.floor(side / 2)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0
      for (let ky = 0; ky < side; ky++) {
        for (let kx = 0; kx < side; kx++) {
          const px = clamp(x + kx - half, 0, w - 1)
          const py = clamp(y + ky - half, 0, h - 1)
          const weight = kernel[ky * side + kx]
          const idx = (py * w + px) * 4
          r += src[idx] * weight; g += src[idx + 1] * weight; b += src[idx + 2] * weight
        }
      }
      const o = (y * w + x) * 4
      d[o] = clamp(r / divisor + bias); d[o + 1] = clamp(g / divisor + bias); d[o + 2] = clamp(b / divisor + bias)
    }
  }
  ctx.putImageData(img, 0, 0)
}

/** 直方图统计：返回 256 长度的 r/g/b 计数 */
export function histogram(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  const red = new Array(256).fill(0)
  const green = new Array(256).fill(0)
  const blue = new Array(256).fill(0)
  for (let i = 0; i < d.length; i += 4) {
    red[d[i]]++; green[d[i + 1]]++; blue[d[i + 2]]++
  }
  return { red, green, blue }
}
