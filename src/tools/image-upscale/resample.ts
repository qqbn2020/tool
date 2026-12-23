/**
 * 图像重采样与小尺寸增强：Lanczos3 / 双三次 / 最近邻三种缩放，
 * 加一路 USM 锐化和轻微降噪，全部用 Float32 中间缓冲避免多次量化。
 * 说明：这是插值放大，不会凭空生成细节；需要「AI 脑补细节」请用专用模型工具。
 */

export type ResampleMethod = 'lanczos3' | 'bicubic' | 'nearest'

const sinc = (x: number) => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x))

const lanczos = (x: number, lobes: number) => {
  const ax = Math.abs(x)
  if (ax >= lobes) return 0
  return sinc(x) * sinc(x / lobes)
}

const cubic = (x: number) => {
  const ax = Math.abs(x)
  if (ax <= 1) return 1.5 * ax ** 3 - 2.5 * ax ** 2 + 1
  if (ax < 2) return -0.5 * ax ** 3 + 2.5 * ax ** 2 - 4 * ax + 2
  return 0
}

interface Tap {
  start: number
  weights: Float32Array
}

const buildTaps = (srcSize: number, dstSize: number, method: ResampleMethod): Tap[] => {
  const scale = srcSize / dstSize
  const taps: Tap[] = []
  for (let i = 0; i < dstSize; i++) {
    const center = (i + 0.5) * scale - 0.5
    if (method === 'nearest') {
      const index = Math.min(srcSize - 1, Math.max(0, Math.round(center)))
      taps.push({ start: index, weights: new Float32Array([1]) })
      continue
    }
    const support = method === 'lanczos3' ? 3 : 2
    const radius = Math.max(1, support * Math.max(1, scale))
    const left = Math.max(0, Math.floor(center - radius))
    const right = Math.min(srcSize - 1, Math.ceil(center + radius))
    const count = Math.max(1, right - left + 1)
    const weights = new Float32Array(count)
    let sum = 0
    for (let k = 0; k < count; k++) {
      const distance = (left + k - center) / Math.max(1, scale)
      const weight = method === 'lanczos3' ? lanczos(distance, 3) : cubic(distance)
      weights[k] = weight
      sum += weight
    }
    if (Math.abs(sum) < 1e-6) {
      weights.fill(1 / count)
    } else {
      for (let k = 0; k < count; k++) weights[k] /= sum
    }
    taps.push({ start: left, weights })
  }
  return taps
}

const resamplePass = (
  src: Float32Array,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  method: ResampleMethod,
  horizontal: boolean,
) => {
  const out = new Float32Array(dstW * dstH * 4)
  if (horizontal) {
    const taps = buildTaps(srcW, dstW, method)
    for (let y = 0; y < srcH; y++) {
      const rowOffset = y * srcW * 4
      const dstRow = y * dstW * 4
      for (let x = 0; x < dstW; x++) {
        const tap = taps[x]
        let r = 0
        let g = 0
        let b = 0
        let a = 0
        for (let k = 0; k < tap.weights.length; k++) {
          const weight = tap.weights[k]
          const index = rowOffset + (tap.start + k) * 4
          r += src[index] * weight
          g += src[index + 1] * weight
          b += src[index + 2] * weight
          a += src[index + 3] * weight
        }
        const target = dstRow + x * 4
        out[target] = r
        out[target + 1] = g
        out[target + 2] = b
        out[target + 3] = a
      }
    }
    return out
  }

  const taps = buildTaps(srcH, dstH, method)
  for (let y = 0; y < dstH; y++) {
    const tap = taps[y]
    const dstRow = y * dstW * 4
    for (let x = 0; x < dstW; x++) {
      let r = 0
      let g = 0
      let b = 0
      let a = 0
      for (let k = 0; k < tap.weights.length; k++) {
        const weight = tap.weights[k]
        const index = ((tap.start + k) * srcW + x) * 4
        r += src[index] * weight
        g += src[index + 1] * weight
        b += src[index + 2] * weight
        a += src[index + 3] * weight
      }
      const target = dstRow + x * 4
      out[target] = r
      out[target + 1] = g
      out[target + 2] = b
      out[target + 3] = a
    }
  }
  return out
}

/** 把 RGBA8 缩放成目标尺寸，返回 RGBA8 */
export function resize(
  source: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  method: ResampleMethod,
) {
  const width = Math.max(1, Math.round(dstW))
  const height = Math.max(1, Math.round(dstH))
  const float = new Float32Array(srcW * srcH * 4)
  for (let i = 0; i < float.length; i++) float[i] = source[i]

  const horizontal = resamplePass(float, srcW, srcH, width, srcH, method, true)
  const vertical = resamplePass(horizontal, width, srcH, width, height, method, false)

  const out = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < vertical.length; i++) {
    const value = vertical[i]
    out[i] = value < 0 ? 0 : value > 255 ? 255 : Math.round(value)
  }
  return { data: out, width, height }
}

/** 可分离高斯模糊（仅用于锐化的遮罩） */
const gaussianBlur = (data: Float32Array, width: number, height: number, radius: number) => {
  const r = Math.max(1, Math.round(radius))
  const kernel = new Float32Array(r * 2 + 1)
  const sigma = r / 2
  let sum = 0
  for (let i = -r; i <= r; i++) {
    const weight = Math.exp(-(i * i) / (2 * sigma * sigma))
    kernel[i + r] = weight
    sum += weight
  }
  for (let i = 0; i < kernel.length; i++) kernel[i] /= sum

  const temp = new Float32Array(data.length)
  const out = new Float32Array(data.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r0 = 0
      let g0 = 0
      let b0 = 0
      for (let k = -r; k <= r; k++) {
        const sx = Math.min(width - 1, Math.max(0, x + k))
        const index = (y * width + sx) * 4
        const weight = kernel[k + r]
        r0 += data[index] * weight
        g0 += data[index + 1] * weight
        b0 += data[index + 2] * weight
      }
      const target = (y * width + x) * 4
      temp[target] = r0
      temp[target + 1] = g0
      temp[target + 2] = b0
      temp[target + 3] = data[target + 3]
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r0 = 0
      let g0 = 0
      let b0 = 0
      for (let k = -r; k <= r; k++) {
        const sy = Math.min(height - 1, Math.max(0, y + k))
        const index = (sy * width + x) * 4
        const weight = kernel[k + r]
        r0 += temp[index] * weight
        g0 += temp[index + 1] * weight
        b0 += temp[index + 2] * weight
      }
      const target = (y * width + x) * 4
      out[target] = r0
      out[target + 1] = g0
      out[target + 2] = b0
      out[target + 3] = temp[target + 3]
    }
  }
  return out
}

/** USM 锐化，amount 0-100，radius 像素 */
export function unsharpMask(data: Uint8ClampedArray, width: number, height: number, amount: number, radius = 1.2) {
  if (amount <= 0) return data
  const float = new Float32Array(data.length)
  for (let i = 0; i < data.length; i++) float[i] = data[i]
  const blurred = gaussianBlur(float, width, height, radius)
  const strength = amount / 100
  const out = new Uint8ClampedArray(data.length)
  for (let i = 0; i < data.length; i += 4) {
    for (let channel = 0; channel < 3; channel++) {
      const original = float[i + channel]
      const detail = original - blurred[i + channel]
      const value = original + detail * strength * 1.6
      out[i + channel] = value < 0 ? 0 : value > 255 ? 255 : Math.round(value)
    }
    out[i + 3] = data[i + 3]
  }
  return out
}

/** 3x3 中值滤波，轻度降噪（放大前先去掉 JPEG 噪点效果更好） */
export function medianDenoise(data: Uint8ClampedArray, width: number, height: number) {
  const out = new Uint8ClampedArray(data)
  const window = new Float32Array(9)

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      for (let channel = 0; channel < 3; channel++) {
        let index = 0
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            window[index++] = data[((y + dy) * width + (x + dx)) * 4 + channel]
          }
        }
        // 9 个元素做插入排序，取中位数，避免每个像素分配数组
        for (let i = 1; i < 9; i++) {
          const value = window[i]
          let j = i - 1
          while (j >= 0 && window[j] > value) {
            window[j + 1] = window[j]
            j -= 1
          }
          window[j + 1] = value
        }
        out[(y * width + x) * 4 + channel] = window[4]
      }
    }
  }
  return out
}
