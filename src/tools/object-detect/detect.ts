/**
 * 纯前端「检测」能力，不含神经网络权重：
 * 1) 人脸：优先调用浏览器原生 FaceDetector（部分 Chromium 内核可用），否则回退到肤色 + 连通域 + 长宽比筛选。
 * 2) 目标：用颜色显著性 + 边缘密度的分块聚合找候选区域，属于「疑似主体框」，不是语义识别。
 * 所有入口都有兜底与上限保护，检测不到就返回空数组而不是抛错。
 */

export interface Box {
  x: number
  y: number
  w: number
  h: number
  label: string
  score: number
}

export interface DetectResult {
  boxes: Box[]
  method: string
  note?: string
}

const MAX_SIDE = 900

/** 缩小到工作尺寸，既提速又减少误检；返回 RGBA 与缩放比 */
export const prepare = (data: Uint8ClampedArray, width: number, height: number) => {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height))
  if (scale >= 1) return { data, width, height, scale: 1 }
  const w = Math.max(1, Math.round(width * scale))
  const h = Math.max(1, Math.round(height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return { data, width, height, scale: 1 }
  const src = new ImageData(new Uint8ClampedArray(data), width, height)
  const tmp = document.createElement('canvas')
  tmp.width = width
  tmp.height = height
  tmp.getContext('2d')?.putImageData(src, 0, 0)
  ctx.drawImage(tmp, 0, 0, w, h)
  return { data: ctx.getImageData(0, 0, w, h).data, width: w, height: h, scale }
}

const skinMask = (data: Uint8ClampedArray, width: number, height: number) => {
  const mask = new Uint8Array(width * height)
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
    const r = data[p]
    const g = data[p + 1]
    const b = data[p + 2]
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const y = 0.299 * r + 0.587 * g + 0.114 * b
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b
    const rgbRule = r > 70 && g > 35 && b > 20 && max - min > 12 && r > g && r >= b - 2
    const ycbcrRule = y > 45 && cr >= 132 && cr <= 178 && cb >= 72 && cb <= 133
    if (rgbRule && ycbcrRule) mask[i] = 1
  }
  return mask
}

const morph = (mask: Uint8Array, width: number, height: number, radius: number, grow: boolean) => {
  if (radius <= 0) return mask.slice()
  const out = new Uint8Array(mask.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let hit = false
      for (let dy = -radius; dy <= radius && !hit; dy++) {
        const yy = Math.min(height - 1, Math.max(0, y + dy))
        for (let dx = -radius; dx <= radius; dx++) {
          const xx = Math.min(width - 1, Math.max(0, x + dx))
          if (Boolean(mask[yy * width + xx]) === grow) {
            hit = true
            break
          }
        }
      }
      out[y * width + x] = hit ? 1 : 0
    }
  }
  return out
}

interface Component {
  minX: number
  minY: number
  maxX: number
  maxY: number
  area: number
}

const components = (mask: Uint8Array, width: number, height: number, limit = 4000): Component[] => {
  const visited = new Uint8Array(mask.length)
  const queue = new Int32Array(mask.length)
  const list: Component[] = []
  for (let start = 0; start < mask.length; start++) {
    if (visited[start] || !mask[start]) continue
    let head = 0
    let tail = 0
    queue[tail++] = start
    visited[start] = 1
    let minX = width
    let minY = height
    let maxX = 0
    let maxY = 0
    let area = 0
    while (head < tail) {
      const index = queue[head++]
      const x = index % width
      const y = (index - x) / width
      area += 1
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
      const push = (next: number) => {
        if (next >= 0 && next < mask.length && !visited[next] && mask[next]) {
          visited[next] = 1
          queue[tail++] = next
        }
      }
      if (x > 0) push(index - 1)
      if (x < width - 1) push(index + 1)
      if (y > 0) push(index - width)
      if (y < height - 1) push(index + width)
    }
    list.push({ minX, minY, maxX, maxY, area })
    if (list.length >= limit) break
  }
  return list
}

const iou = (a: Box, b: Box) => {
  const x1 = Math.max(a.x, b.x)
  const y1 = Math.max(a.y, b.y)
  const x2 = Math.min(a.x + a.w, b.x + b.w)
  const y2 = Math.min(a.y + a.h, b.y + b.h)
  if (x2 <= x1 || y2 <= y1) return 0
  const inter = (x2 - x1) * (y2 - y1)
  return inter / (a.w * a.h + b.w * b.h - inter)
}

/** 合并高度重叠的框，保留得分更高的 */
const suppress = (boxes: Box[], threshold: number) => {
  const sorted = boxes.slice().sort((a, b) => b.score - a.score)
  const kept: Box[] = []
  sorted.forEach((box) => {
    if (kept.every((item) => iou(item, box) < threshold)) kept.push(box)
  })
  return kept
}

const faceBySkin = (data: Uint8ClampedArray, width: number, height: number, sensitivity: number) => {
  const raw = skinMask(data, width, height)
  const closed = morph(morph(raw, width, height, 2, true), width, height, 2, false)
  const comps = components(closed, width, height)
  const total = width * height
  const minArea = total * (sensitivity >= 2 ? 0.0035 : 0.006)
  const boxes: Box[] = []

  comps.forEach((comp) => {
    const w = comp.maxX - comp.minX + 1
    const h = comp.maxY - comp.minY + 1
    const areaRatio = comp.area / total
    const ratio = w / h
    const fill = comp.area / (w * h)
    if (areaRatio < minArea / total || areaRatio > 0.45) return
    if (ratio < 0.6 || ratio > 1.75) return
    if (fill < (sensitivity >= 2 ? 0.35 : 0.48)) return
    if (w < 18 || h < 18) return
    const growX = w * 0.08
    const growY = h * 0.1
    boxes.push({
      x: Math.max(0, comp.minX - growX),
      y: Math.max(0, comp.minY - growY - h * 0.12),
      w: Math.min(width, w + growX * 2),
      h: Math.min(height, h + growY * 2 + h * 0.12),
      label: '人脸（肤色候选）',
      score: Math.min(1, 0.45 + areaRatio * 6 + fill * 0.3),
    })
  })

  return suppress(boxes, 0.25).slice(0, 24)
}

export async function detectFaces(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  sensitivity: number,
): Promise<DetectResult> {
  const prepared = prepare(data, width, height)

  const nativeCtor = (window as unknown as { FaceDetector?: new (options?: unknown) => { detect: (source: unknown) => Promise<Array<{ boundingBox: { x: number; y: number; width: number; height: number } }>> } }).FaceDetector
  if (typeof nativeCtor === 'function') {
    try {
      const canvas = document.createElement('canvas')
      canvas.width = prepared.width
      canvas.height = prepared.height
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.putImageData(new ImageData(new Uint8ClampedArray(prepared.data), prepared.width, prepared.height), 0, 0)
        const detector = new nativeCtor({ fastMode: false, maxDetectedFaces: 24 })
        const found = await detector.detect(canvas)
        if (Array.isArray(found)) {
          const back = prepared.scale || 1
          const boxes = found
            .map((item) => ({
              x: item.boundingBox.x / back,
              y: item.boundingBox.y / back,
              w: item.boundingBox.width / back,
              h: item.boundingBox.height / back,
              label: '人脸（系统检测）',
              score: 0.95,
            }))
            .filter((box) => box.w > 4 && box.h > 4)
          if (boxes.length > 0) return { boxes, method: 'native', note: '使用了系统原生 FaceDetector' }
          return { boxes: [], method: 'native', note: '系统检测器没有找到人脸，可以试试肤色候选模式' }
        }
      }
    } catch {
      // 原生检测不可用（权限、实验特性未开启等），继续走肤色回退
    }
  }

  const boxes = faceBySkin(prepared.data, prepared.width, prepared.height, sensitivity)
  const back = prepared.scale || 1
  return {
    boxes: boxes.map((box) => ({ ...box, x: box.x / back, y: box.y / back, w: box.w / back, h: box.h / back })),
    method: 'skin',
    note: boxes.length ? '肤色连通域候选，请人工确认' : '未找到人脸候选，可换一张正面清晰的图',
  }
}

export function detectObjects(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  sensitivity: number,
): DetectResult {
  const prepared = prepare(data, width, height)
  const w = prepared.width
  const h = prepared.height
  const block = 12
  const cols = Math.max(1, Math.floor(w / block))
  const rows = Math.max(1, Math.floor(h / block))

  const meanR = new Float32Array(cols * rows)
  const meanG = new Float32Array(cols * rows)
  const meanB = new Float32Array(cols * rows)
  let globalR = 0
  let globalG = 0
  let globalB = 0

  for (let by = 0; by < rows; by++) {
    for (let bx = 0; bx < cols; bx++) {
      let r = 0
      let g = 0
      let b = 0
      let count = 0
      for (let y = by * block; y < Math.min(h, (by + 1) * block); y++) {
        for (let x = bx * block; x < Math.min(w, (bx + 1) * block); x++) {
          const p = (y * w + x) * 4
          r += prepared.data[p]
          g += prepared.data[p + 1]
          b += prepared.data[p + 2]
          count += 1
        }
      }
      const index = by * cols + bx
      meanR[index] = r / count
      meanG[index] = g / count
      meanB[index] = b / count
      globalR += meanR[index]
      globalG += meanG[index]
      globalB += meanB[index]
    }
  }
  globalR /= cols * rows
  globalG /= cols * rows
  globalB /= cols * rows

  // 显著性：块色偏离全局均值的程度 + 与邻块的差异（近似边缘密度）
  const salience = new Float32Array(cols * rows)
  for (let by = 0; by < rows; by++) {
    for (let bx = 0; bx < cols; bx++) {
      const index = by * cols + bx
      const dr = meanR[index] - globalR
      const dg = meanG[index] - globalG
      const db = meanB[index] - globalB
      const globalDistance = Math.sqrt(dr * dr + dg * dg + db * db)
      let local = 0
      if (bx > 0) local += Math.abs(meanR[index] - meanR[index - 1]) + Math.abs(meanG[index] - meanG[index - 1])
      if (bx < cols - 1) local += Math.abs(meanR[index] - meanR[index + 1]) + Math.abs(meanG[index] - meanG[index + 1])
      if (by > 0) local += Math.abs(meanR[index] - meanR[index - cols]) + Math.abs(meanG[index] - meanG[index - cols])
      if (by < rows - 1) local += Math.abs(meanR[index] - meanR[index + cols]) + Math.abs(meanG[index] - meanG[index + cols])
      salience[index] = globalDistance * 0.75 + local * 0.22
    }
  }

  let mean = 0
  for (let i = 0; i < salience.length; i++) mean += salience[i]
  mean /= salience.length
  let variance = 0
  for (let i = 0; i < salience.length; i++) variance += (salience[i] - mean) ** 2
  const std = Math.sqrt(variance / salience.length)
  const factor = sensitivity >= 2 ? 0.55 : sensitivity >= 1 ? 1.0 : 1.4
  const threshold = mean + std * factor

  const mask = new Uint8Array(cols * rows)
  for (let i = 0; i < salience.length; i++) mask[i] = salience[i] >= threshold ? 1 : 0

  const comps = components(mask, cols, rows)
  const minArea = cols * rows * 0.01
  const boxes = comps
    .filter((comp) => comp.area >= minArea && comp.area <= cols * rows * 0.85)
    .map((comp, index) => {
      const bw = comp.maxX - comp.minX + 1
      const bh = comp.maxY - comp.minY + 1
      const ratio = bw / bh
      const pixelW = Math.min(w, bw * block)
      const pixelH = Math.min(h, bh * block)
      const box: Box = {
        x: comp.minX * block,
        y: comp.minY * block,
        w: pixelW,
        h: pixelH,
        label: `候选区域 ${index + 1}`,
        score: Math.min(1, 0.4 + (comp.area / (cols * rows)) * 1.6),
      }
      return { box, ratio }
    })
    .filter((item) => item.box.w > 16 && item.box.h > 16 && item.ratio > 0.18 && item.ratio < 5.5)
    .map((item) => item.box)

  const finalBoxes = suppress(boxes, 0.3)
    .slice(0, 12)
    .map((box) => ({
      ...box,
      x: box.x / (prepared.scale || 1),
      y: box.y / (prepared.scale || 1),
      w: box.w / (prepared.scale || 1),
      h: box.h / (prepared.scale || 1),
    }))

  return {
    boxes: finalBoxes,
    method: 'saliency',
    note: finalBoxes.length
      ? '颜色与边缘显著性候选框，不是语义识别的物体类别'
      : '没找到明显的显著区域，可以调高灵敏度再试',
  }
}
