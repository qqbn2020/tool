/**
 * 纯前端背景分割：以图片四边（外框 2px）的颜色为背景参考，
 * 从边界开始做颜色连通域扩展得到背景掩码，再收缩、去碎块、羽化，输出 alpha 通道。
 * 适合纯色 / 渐变 / 浅色影棚背景，复杂纹理背景请配合手动涂抹类工具。
 */

export interface SegmentOptions {
  /** 颜色容差，0-140，越大越激进 */
  tolerance: number
  /** 羽化半径，像素 */
  feather: number
  /** 边缘收缩像素，去掉残留亮边 */
  shrink: number
  /** 是否清理孤立的小前景块 */
  cleanSpecks: boolean
}

export interface SegmentResult {
  alpha: Uint8ClampedArray
  mask: Uint8Array
  reference: [number, number, number]
  backgroundRatio: number
  borderSpread: number
}

const clamp255 = (value: number) => (value < 0 ? 0 : value > 255 ? 255 : value)

/** 带感知权重的 RGB 距离，绿色权重更高，更接近人眼判断 */
const colorDistance = (r1: number, g1: number, b1: number, r2: number, g2: number, b2: number) => {
  const dr = r1 - r2
  const dg = g1 - g2
  const db = b1 - b2
  return Math.sqrt(2 * dr * dr + 4 * dg * dg + 3 * db * db)
}

/** 取四边 2px 的加权平均色，同时给出离散程度用于提示背景是否过于复杂 */
const sampleBorder = (data: Uint8ClampedArray, width: number, height: number) => {
  let sumR = 0
  let sumG = 0
  let sumB = 0
  let count = 0
  const samples: Array<[number, number, number]> = []
  const step = Math.max(1, Math.floor(Math.max(width, height) / 400))

  const push = (x: number, y: number) => {
    const index = (y * width + x) * 4
    const r = data[index]
    const g = data[index + 1]
    const b = data[index + 2]
    sumR += r
    sumG += g
    sumB += b
    count += 1
    if (samples.length < 4000) samples.push([r, g, b])
  }

  for (let x = 0; x < width; x += step) {
    push(x, 0)
    if (height > 1) push(x, 1)
    push(x, height - 1)
    if (height > 2) push(x, height - 2)
  }
  for (let y = 0; y < height; y += step) {
    push(0, y)
    if (width > 1) push(1, y)
    push(width - 1, y)
    if (width > 2) push(width - 2, y)
  }

  const reference: [number, number, number] = [sumR / count, sumG / count, sumB / count]
  let spread = 0
  samples.forEach(([r, g, b]) => {
    spread += colorDistance(r, g, b, reference[0], reference[1], reference[2])
  })
  return { reference, spread: samples.length ? spread / samples.length : 0 }
}

/** 基于队列的 4 邻域洪水填充，只从边界向内扩散，避免把主体内部的同色区域挖掉 */
const floodBackground = (
  data: Uint8ClampedArray,
  width: number,
  height: number,
  reference: [number, number, number],
  threshold: number,
) => {
  const total = width * height
  const visited = new Uint8Array(total)
  const queue = new Int32Array(total)
  let head = 0
  let tail = 0

  const tryPush = (index: number) => {
    if (visited[index]) return
    const offset = index * 4
    const distance = colorDistance(
      data[offset],
      data[offset + 1],
      data[offset + 2],
      reference[0],
      reference[1],
      reference[2],
    )
    if (distance > threshold) return
    visited[index] = 1
    queue[tail++] = index
  }

  for (let x = 0; x < width; x++) {
    tryPush(x)
    tryPush((height - 1) * width + x)
  }
  for (let y = 0; y < height; y++) {
    tryPush(y * width)
    tryPush(y * width + width - 1)
  }

  while (head < tail) {
    const index = queue[head++]
    const x = index % width
    const y = (index - x) / width
    if (x > 0) tryPush(index - 1)
    if (x < width - 1) tryPush(index + 1)
    if (y > 0) tryPush(index - width)
    if (y < height - 1) tryPush(index + width)
  }

  return visited
}

/** 形态学：以方形结构元膨胀掩码 */
const dilate = (mask: Uint8Array, width: number, height: number, radius: number) => {
  if (radius <= 0) return mask.slice()
  const out = new Uint8Array(mask.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!mask[y * width + x]) continue
      const y0 = Math.max(0, y - radius)
      const y1 = Math.min(height - 1, y + radius)
      const x0 = Math.max(0, x - radius)
      const x1 = Math.min(width - 1, x + radius)
      for (let yy = y0; yy <= y1; yy++) {
        for (let xx = x0; xx <= x1; xx++) out[yy * width + xx] = 1
      }
    }
  }
  return out
}

/** 可分离盒式模糊，用于 alpha 羽化 */
const boxBlurAlpha = (alpha: Float32Array, width: number, height: number, radius: number) => {
  if (radius <= 0) return alpha
  const temp = new Float32Array(alpha.length)
  const out = new Float32Array(alpha.length)

  for (let y = 0; y < height; y++) {
    let sum = 0
    const row = y * width
    for (let x = -radius; x <= radius; x++) sum += alpha[row + Math.min(width - 1, Math.max(0, x))]
    for (let x = 0; x < width; x++) {
      temp[row + x] = sum / (radius * 2 + 1)
      const addX = Math.min(width - 1, x + radius + 1)
      const subX = Math.max(0, x - radius)
      sum += alpha[row + addX] - alpha[row + subX]
    }
  }

  for (let x = 0; x < width; x++) {
    let sum = 0
    for (let y = -radius; y <= radius; y++) sum += temp[Math.min(height - 1, Math.max(0, y)) * width + x]
    for (let y = 0; y < height; y++) {
      out[y * width + x] = sum / (radius * 2 + 1)
      const addY = Math.min(height - 1, y + radius + 1)
      const subY = Math.max(0, y - radius)
      sum += temp[addY * width + x] - temp[subY * width + x]
    }
  }
  return out
}

/** 清理面积过小的孤立前景块，避免噪点被当成主体保留 */
const cleanSmallForeground = (mask: Uint8Array, width: number, height: number, minArea: number) => {
  const total = width * height
  const visited = new Uint8Array(total)
  const queue = new Int32Array(total)
  const component = new Int32Array(total)
  const out = mask.slice()

  for (let start = 0; start < total; start++) {
    if (visited[start] || mask[start]) continue
    let head = 0
    let tail = 0
    queue[tail++] = start
    visited[start] = 1
    let size = 0
    while (head < tail) {
      const index = queue[head++]
      component[size++] = index
      const x = index % width
      const y = (index - x) / width
      if (x > 0 && !visited[index - 1] && !mask[index - 1]) {
        visited[index - 1] = 1
        queue[tail++] = index - 1
      }
      if (x < width - 1 && !visited[index + 1] && !mask[index + 1]) {
        visited[index + 1] = 1
        queue[tail++] = index + 1
      }
      if (y > 0 && !visited[index - width] && !mask[index - width]) {
        visited[index - width] = 1
        queue[tail++] = index - width
      }
      if (y < height - 1 && !visited[index + width] && !mask[index + width]) {
        visited[index + width] = 1
        queue[tail++] = index + width
      }
    }
    if (size < minArea) {
      for (let i = 0; i < size; i++) out[component[i]] = 1
    }
  }
  return out
}

export function autoSegment(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options: SegmentOptions,
): SegmentResult {
  const total = width * height
  if (total === 0 || data.length < total * 4) {
    return { alpha: new Uint8ClampedArray(total), mask: new Uint8Array(total), reference: [255, 255, 255], backgroundRatio: 0, borderSpread: 0 }
  }

  const { reference, spread } = sampleBorder(data, width, height)
  let mask = floodBackground(data, width, height, reference, Math.max(4, options.tolerance))

  // 边缘收缩：把背景掩码往外扩，等价于前景向内收
  if (options.shrink > 0) mask = dilate(mask, width, height, Math.min(6, Math.round(options.shrink)))

  if (options.cleanSpecks) {
    const minArea = Math.max(24, Math.round(total * 0.00025))
    mask = cleanSmallForeground(mask, width, height, minArea)
  }

  const alphaFloat = new Float32Array(total)
  let background = 0
  for (let i = 0; i < total; i++) {
    if (mask[i]) {
      alphaFloat[i] = 0
      background += 1
    } else {
      alphaFloat[i] = 255
    }
  }

  const feathered = boxBlurAlpha(alphaFloat, width, height, Math.min(14, Math.round(options.feather)))

  const alpha = new Uint8ClampedArray(total)
  for (let i = 0; i < total; i++) alpha[i] = clamp255(Math.round(feathered[i]))

  return {
    alpha,
    mask,
    reference,
    backgroundRatio: total ? background / total : 0,
    borderSpread: spread,
  }
}

/** 把 alpha 合成进 RGBA 数据，返回新的 ImageData 用的数据 */
export function applyAlpha(source: Uint8ClampedArray, alpha: Uint8ClampedArray) {
  const out = new Uint8ClampedArray(source.length)
  for (let i = 0, j = 0; i < alpha.length; i++, j += 4) {
    out[j] = source[j]
    out[j + 1] = source[j + 1]
    out[j + 2] = source[j + 2]
    out[j + 3] = Math.round((source[j + 3] * alpha[i]) / 255)
  }
  return out
}
