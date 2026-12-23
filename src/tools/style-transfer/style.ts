/**
 * 纯前端的「风格化 / 风格迁移」：
 * - 参考图模式：把风格图在 Lab 空间的均值与标准差迁移到原图（Reinhard 色彩迁移），
 *   再按强度叠加风格图的纹理（overlay 混合），这是经典非神经网络做法。
 * - 预设模式：油画、水彩、素描、浮世绘、赛博、复古胶片，全部由色彩映射 + 模糊 + 网点 + 噪点组合而成。
 * 所有函数都对边界与数值做 clamp，尺寸上限由调用方控制。
 */

export type Preset = 'oil' | 'watercolor' | 'sketch' | 'ukiyoe' | 'cyber' | 'film'

const clamp = (value: number, min = 0, max = 255) => (value < min ? min : value > max ? max : value)

/** sRGB -> 线性 */
const toLinear = (value: number) => {
  const v = value / 255
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
}

/** 线性 -> sRGB */
const toSrgb = (value: number) => {
  const v = value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055
  return clamp(v * 255)
}

interface Lab {
  L: number
  a: number
  b: number
}

const rgbToLab = (r: number, g: number, b: number): Lab => {
  const rl = toLinear(r)
  const gl = toLinear(g)
  const bl = toLinear(b)
  const x = (rl * 0.4124 + gl * 0.3576 + bl * 0.1805) / 0.95047
  const y = rl * 0.2126 + gl * 0.7152 + bl * 0.0722
  const z = (rl * 0.0193 + gl * 0.1192 + bl * 0.9505) / 1.08883
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
  const fx = f(x)
  const fy = f(y)
  const fz = f(z)
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) }
}

const labToRgb = (L: number, a: number, b: number): [number, number, number] => {
  const fy = (L + 16) / 116
  const fx = fy + a / 500
  const fz = fy - b / 200
  const finv = (t: number) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787)
  const x = finv(fx) * 0.95047
  const y = finv(fy)
  const z = finv(fz) * 1.08883
  const rl = x * 3.2406 + y * -1.5372 + z * -0.4986
  const gl = x * -0.9689 + y * 1.8758 + z * 0.0415
  const bl = x * 0.0557 + y * -0.204 + z * 1.057
  return [toSrgb(rl), toSrgb(gl), toSrgb(bl)]
}

const labStats = (data: Uint8ClampedArray) => {
  let sumL = 0
  let sumA = 0
  let sumB = 0
  let sumL2 = 0
  let sumA2 = 0
  let sumB2 = 0
  const count = Math.max(1, Math.floor(data.length / 4))
  for (let p = 0; p < data.length; p += 4) {
    const lab = rgbToLab(data[p], data[p + 1], data[p + 2])
    sumL += lab.L
    sumA += lab.a
    sumB += lab.b
    sumL2 += lab.L * lab.L
    sumA2 += lab.a * lab.a
    sumB2 += lab.b * lab.b
  }
  const mean = { L: sumL / count, a: sumA / count, b: sumB / count }
  const std = {
    L: Math.sqrt(Math.max(1e-6, sumL2 / count - mean.L ** 2)),
    a: Math.sqrt(Math.max(1e-6, sumA2 / count - mean.a ** 2)),
    b: Math.sqrt(Math.max(1e-6, sumB2 / count - mean.b ** 2)),
  }
  return { mean, std }
}

const luminance = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b

/** 可分离盒式模糊（RGBA，保留 alpha） */
export const boxBlur = (data: Uint8ClampedArray, width: number, height: number, radius: number) => {
  const r = Math.max(0, Math.round(radius))
  if (r === 0) return new Uint8ClampedArray(data)
  const temp = new Float32Array(data.length)
  const out = new Uint8ClampedArray(data.length)
  const size = r * 2 + 1

  for (let y = 0; y < height; y++) {
    const row = y * width * 4
    for (let channel = 0; channel < 4; channel++) {
      let sum = 0
      for (let k = -r; k <= r; k++) {
        const x = Math.min(width - 1, Math.max(0, k))
        sum += data[row + x * 4 + channel]
      }
      for (let x = 0; x < width; x++) {
        temp[row + x * 4 + channel] = sum / size
        const addX = Math.min(width - 1, x + r + 1)
        const subX = Math.max(0, x - r)
        sum += data[row + addX * 4 + channel] - data[row + subX * 4 + channel]
      }
    }
  }

  for (let x = 0; x < width; x++) {
    for (let channel = 0; channel < 4; channel++) {
      let sum = 0
      for (let k = -r; k <= r; k++) {
        const y = Math.min(height - 1, Math.max(0, k))
        sum += temp[(y * width + x) * 4 + channel]
      }
      for (let y = 0; y < height; y++) {
        out[(y * width + x) * 4 + channel] = sum / size
        const addY = Math.min(height - 1, y + r + 1)
        const subY = Math.max(0, y - r)
        sum += temp[(addY * width + x) * 4 + channel] - temp[(subY * width + x) * 4 + channel]
      }
    }
  }
  return out
}

/** 参考图色彩迁移 */
export function colorTransfer(
  source: Uint8ClampedArray,
  style: Uint8ClampedArray,
  width: number,
  height: number,
  strength: number,
  texture: number,
  styleWidth: number,
  styleHeight: number,
) {
  const amount = Math.max(0, Math.min(1, strength / 100))
  const sourceStats = labStats(source)
  const styleStats = labStats(style)
  const out = new Uint8ClampedArray(source.length)

  for (let p = 0; p < source.length; p += 4) {
    const lab = rgbToLab(source[p], source[p + 1], source[p + 2])
    const targetL = ((lab.L - sourceStats.mean.L) / sourceStats.std.L) * styleStats.std.L + styleStats.mean.L
    const targetA = ((lab.a - sourceStats.mean.a) / sourceStats.std.a) * styleStats.std.a + styleStats.mean.a
    const targetB = ((lab.b - sourceStats.mean.b) / sourceStats.std.b) * styleStats.std.b + styleStats.mean.b

    const mixL = lab.L + (targetL - lab.L) * amount
    const mixA = lab.a + (targetA - lab.a) * amount
    const mixB = lab.b + (targetB - lab.b) * amount
    const [r, g, b] = labToRgb(mixL, mixA, mixB)
    out[p] = r
    out[p + 1] = g
    out[p + 2] = b
    out[p + 3] = source[p + 3]
  }

  const texAmount = Math.max(0, Math.min(1, texture / 100))
  if (texAmount > 0) {
    // 把风格图按原图尺寸等比铺满，取亮度做 overlay，增加纹理感（不改变构图）
    const sw = Math.max(1, styleWidth)
    const sh = Math.max(1, styleHeight)
    for (let y = 0; y < height; y++) {
      const sy = Math.min(sh - 1, Math.floor((y / height) * sh))
      for (let x = 0; x < width; x++) {
        const p = (y * width + x) * 4
        const sx = Math.min(sw - 1, Math.floor((x / width) * sw))
        const sp = (sy * sw + sx) * 4
        const tex = luminance(style[sp], style[sp + 1], style[sp + 2])
        const base = luminance(out[p], out[p + 1], out[p + 2])
        const overlay = base < 128 ? (2 * base * tex) / 255 : 255 - (2 * (255 - base) * (255 - tex)) / 255
        for (let channel = 0; channel < 3; channel++) {
          out[p + channel] = clamp(out[p + channel] + (overlay - base) * texAmount)
        }
      }
    }
  }

  return out
}

const posterize = (value: number, levels: number) => {
  const step = 255 / Math.max(2, levels - 1)
  return Math.round(Math.round(value / step) * step)
}

const edgeMap = (data: Uint8ClampedArray, width: number, height: number) => {
  const lum = new Float32Array(width * height)
  for (let i = 0, p = 0; i < lum.length; i++, p += 4) {
    lum[i] = luminance(data[p], data[p + 1], data[p + 2])
  }
  const edges = new Float32Array(width * height)
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x
      const gx =
        -lum[i - width - 1] - 2 * lum[i - 1] - lum[i + width - 1] + lum[i - width + 1] + 2 * lum[i + 1] + lum[i + width + 1]
      const gy =
        -lum[i - width - 1] - 2 * lum[i - width] - lum[i - width + 1] + lum[i + width - 1] + 2 * lum[i + width] + lum[i + width + 1]
      edges[i] = Math.min(255, Math.sqrt(gx * gx + gy * gy))
    }
  }
  return edges
}

/** 预设滤镜 */
export function presetFilter(
  source: Uint8ClampedArray,
  width: number,
  height: number,
  preset: Preset,
  strength: number,
) {
  const amount = Math.max(0, Math.min(1, strength / 100))
  const out = new Uint8ClampedArray(source.length)
  const blended = boxBlur(source, width, height, 2)
  const soft = preset === 'cyber' || preset === 'watercolor' ? boxBlur(source, width, height, 4) : blended
  const needsEdges = preset === 'oil' || preset === 'watercolor' || preset === 'ukiyoe'
  const edges = needsEdges ? edgeMap(source, width, height) : new Float32Array(width * height)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = (y * width + x) * 4
      const i = y * width + x
      const r = source[p]
      const g = source[p + 1]
      const b = source[p + 2]
      const lum = luminance(r, g, b)
      let nr = r
      let ng = g
      let nb = b

      switch (preset) {
        case 'oil': {
          const smooth = blended[p]
          const smoothG = blended[p + 1]
          const smoothB = blended[p + 2]
          nr = posterize(smooth, 7)
          ng = posterize(smoothG, 7)
          nb = posterize(smoothB, 7)
          // 提高饱和并加深边缘，形成笔触感
          const grey = luminance(nr, ng, nb)
          nr = clamp(grey + (nr - grey) * 1.35)
          ng = clamp(grey + (ng - grey) * 1.35)
          nb = clamp(grey + (nb - grey) * 1.35)
          const edge = edges[i] * 0.35
          nr = clamp(nr - edge)
          ng = clamp(ng - edge)
          nb = clamp(nb - edge)
          break
        }
        case 'watercolor': {
          const softR = soft[p]
          const softG = soft[p + 1]
          const softB = soft[p + 2]
          nr = clamp(posterize(softR, 11) * 0.92 + 18)
          ng = clamp(posterize(softG, 11) * 0.92 + 18)
          nb = clamp(posterize(softB, 11) * 0.92 + 18)
          const edge = edges[i] * 0.5
          nr = clamp(nr - edge)
          ng = clamp(ng - edge)
          nb = clamp(nb - edge)
          break
        }
        case 'sketch': {
          const blur = blended[p] * 0.299 + blended[p + 1] * 0.587 + blended[p + 2] * 0.114
          const dodge = Math.min(255, (lum * 255) / Math.max(1, 255 - blur + 1))
          nr = dodge
          ng = dodge
          nb = dodge
          break
        }
        case 'ukiyoe': {
          const flat = blended[p] * 0.5 + r * 0.5
          const flatG = blended[p + 1] * 0.5 + g * 0.5
          const flatB = blended[p + 2] * 0.5 + b * 0.5
          nr = clamp(posterize(flat, 5) * 1.02 + 8)
          ng = clamp(posterize(flatG, 5) * 0.99 + 6)
          nb = clamp(posterize(flatB, 5) * 0.92 + 10)
          const edge = edges[i] * 0.6
          nr = clamp(nr - edge)
          ng = clamp(ng - edge)
          nb = clamp(nb - edge)
          break
        }
        case 'cyber': {
          const glow = soft[p + 2] * 0.45
          nr = clamp(r * 0.55 + glow * 0.5 + 24)
          ng = clamp(g * 0.6 + soft[p + 1] * 0.2)
          nb = clamp(b * 1.25 + glow + 34)
          const lifted = 1.22
          nr = clamp((nr - 128) * lifted + 128)
          ng = clamp((ng - 128) * lifted + 118)
          nb = clamp((nb - 128) * lifted + 136)
          break
        }
        case 'film':
        default: {
          const desat = 0.72
          const grey = lum
          nr = grey + (r - grey) * desat
          ng = grey + (g - grey) * desat
          nb = grey + (b - grey) * desat
          nr = clamp(nr * 0.98 + 16)
          ng = clamp(ng * 0.96 + 12)
          nb = clamp(nb * 0.9 + 10)
          const vignette = 1 - Math.min(0.55, Math.hypot((x - width / 2) / width, (y - height / 2) / height) * 1.05)
          nr *= vignette
          ng *= vignette
          nb *= vignette
          const grain = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1
          const noise = (grain - 0.5) * 16
          nr = clamp(nr + noise)
          ng = clamp(ng + noise)
          nb = clamp(nb + noise)
          break
        }
      }

      out[p] = clamp(r + (nr - r) * amount)
      out[p + 1] = clamp(g + (ng - g) * amount)
      out[p + 2] = clamp(b + (nb - b) * amount)
      out[p + 3] = source[p + 3]
    }
  }

  return out
}
