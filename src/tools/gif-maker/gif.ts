/**
 * 极简 GIF89a 编码器（无第三方依赖）
 * - 中位切分量化 + 可选 Floyd–Steinberg 抖动
 * - 所有帧共用一张全局调色板，逐帧写 GCE + LZW 数据
 */

export interface GifFrame {
  /** RGBA 像素，长度 = width × height × 4 */
  data: Uint8ClampedArray
}

export interface GifOptions {
  delayMs: number
  /** 0 表示无限循环 */
  loop: number
  maxColors?: number
  dither?: boolean
}

type Box = { pixels: number[][] }

const channelRange = (pixels: number[][], channel: number) => {
  let min = 255
  let max = 0
  for (const pixel of pixels) {
    const value = pixel[channel]
    if (value < min) min = value
    if (value > max) max = value
  }
  return max - min
}

/** 中位切分：从样本里挑出最多 maxColors 个代表色 */
function buildPalette(samples: number[][], maxColors: number): number[][] {
  if (samples.length === 0) return [[0, 0, 0]]
  let boxes: Box[] = [{ pixels: samples }]
  while (boxes.length < maxColors) {
    let target = -1
    let targetScore = 0
    let targetChannel = 0
    boxes.forEach((box, index) => {
      if (box.pixels.length < 2) return
      let bestChannel = 0
      let bestRange = 0
      for (let channel = 0; channel < 3; channel++) {
        const range = channelRange(box.pixels, channel)
        if (range > bestRange) {
          bestRange = range
          bestChannel = channel
        }
      }
      const score = bestRange * Math.log2(box.pixels.length + 1)
      if (score > targetScore) {
        targetScore = score
        target = index
        targetChannel = bestChannel
      }
    })
    if (target < 0) break
    const box = boxes[target]
    const sorted = box.pixels.slice().sort((a, b) => a[targetChannel] - b[targetChannel])
    const mid = Math.floor(sorted.length / 2)
    boxes = boxes
      .filter((_, index) => index !== target)
      .concat([{ pixels: sorted.slice(0, mid) }, { pixels: sorted.slice(mid) }])
  }
  return boxes
    .filter((box) => box.pixels.length > 0)
    .map((box) => {
      const sum = [0, 0, 0]
      for (const pixel of box.pixels) {
        sum[0] += pixel[0]
        sum[1] += pixel[1]
        sum[2] += pixel[2]
      }
      return sum.map((value) => Math.round(value / box.pixels.length))
    })
}

const makeNearest = (palette: number[][]) => {
  const cache = new Map<number, number>()
  return (r: number, g: number, b: number) => {
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)
    const cached = cache.get(key)
    if (cached !== undefined) return cached
    let best = 0
    let bestDist = Infinity
    for (let i = 0; i < palette.length; i++) {
      const dr = r - palette[i][0]
      const dg = g - palette[i][1]
      const db = b - palette[i][2]
      const dist = dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    }
    cache.set(key, best)
    return best
  }
}

function quantizeFrame(
  frame: GifFrame,
  width: number,
  height: number,
  palette: number[][],
  nearest: (r: number, g: number, b: number) => number,
  dither: boolean,
) {
  const indices = new Uint8Array(width * height)
  const data = frame.data
  if (!dither) {
    for (let i = 0, p = 0; i < indices.length; i++, p += 4) {
      indices[i] = nearest(data[p], data[p + 1], data[p + 2])
    }
    return indices
  }
  // Floyd–Steinberg 误差扩散
  const buffer = new Float32Array(width * height * 3)
  for (let i = 0, p = 0; i < buffer.length; i += 3, p += 4) {
    buffer[i] = data[p]
    buffer[i + 1] = data[p + 1]
    buffer[i + 2] = data[p + 2]
  }
  const at = (x: number, y: number, c: number) => (y * width + x) * 3 + c
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const base = at(x, y, 0)
      const r = Math.max(0, Math.min(255, buffer[base]))
      const g = Math.max(0, Math.min(255, buffer[base + 1]))
      const b = Math.max(0, Math.min(255, buffer[base + 2]))
      const index = nearest(Math.round(r), Math.round(g), Math.round(b))
      indices[y * width + x] = index
      const pr = palette[index]
      const errR = r - pr[0]
      const errG = g - pr[1]
      const errB = b - pr[2]
      const spread: [number, number, number][] = [
        [x + 1, y, 7 / 16],
        [x - 1, y + 1, 3 / 16],
        [x, y + 1, 5 / 16],
        [x + 1, y + 1, 1 / 16],
      ]
      for (const [sx, sy, weight] of spread) {
        if (sx < 0 || sx >= width || sy >= height) continue
        const offset = at(sx, sy, 0)
        buffer[offset] += errR * weight
        buffer[offset + 1] += errG * weight
        buffer[offset + 2] += errB * weight
      }
    }
  }
  return indices
}

/** GIF 变长码 LZW 压缩 */
function lzwEncode(indices: Uint8Array, minCodeSize: number): number[] {
  const clearCode = 1 << minCodeSize
  const eoiCode = clearCode + 1
  let codeSize = minCodeSize + 1
  let next = eoiCode + 1
  let dict = new Map<number, number>()
  const out: number[] = []
  let bitBuffer = 0
  let bitCount = 0
  const emit = (code: number) => {
    bitBuffer |= code << bitCount
    bitCount += codeSize
    while (bitCount >= 8) {
      out.push(bitBuffer & 0xff)
      bitBuffer >>= 8
      bitCount -= 8
    }
  }

  emit(clearCode)
  let prefix = indices[0] || 0
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i]
    const key = (prefix << 8) | k
    const found = dict.get(key)
    if (found !== undefined) {
      prefix = found
      continue
    }
    emit(prefix)
    if (next < 4096) {
      // 下一个待分配的编码超出当前位宽时，先升位宽，再登记新编码
      if (next >= 1 << codeSize && codeSize < 12) codeSize += 1
      dict.set(key, next)
      next += 1
    } else {
      emit(clearCode)
      dict = new Map()
      next = eoiCode + 1
      codeSize = minCodeSize + 1
    }
    prefix = k
  }
  emit(prefix)
  emit(eoiCode)
  if (bitCount > 0) out.push(bitBuffer & 0xff)
  return out
}

class ByteWriter {
  private bytes: number[] = []
  byte(value: number) {
    this.bytes.push(value & 0xff)
  }
  short(value: number) {
    this.bytes.push(value & 0xff, (value >> 8) & 0xff)
  }
  raw(values: number[] | Uint8Array) {
    for (const value of values) this.bytes.push(value & 0xff)
  }
  ascii(text: string) {
    for (let i = 0; i < text.length; i++) this.bytes.push(text.charCodeAt(i) & 0xff)
  }
  toUint8Array() {
    return new Uint8Array(this.bytes)
  }
}

/** 编码为 GIF89a 字节流 */
export function encodeGif(width: number, height: number, frames: GifFrame[], options: GifOptions): Uint8Array {
  const maxColors = Math.max(2, Math.min(256, options.maxColors ?? 256))
  // 采样像素建立全局调色板
  const samples: number[][] = []
  const step = Math.max(1, Math.floor((width * height) / 24000))
  frames.forEach((frame, frameIndex) => {
    if (frameIndex > 3) return
    for (let i = 0; i < width * height; i += step) {
      const p = i * 4
      if (frame.data[p + 3] < 16) continue
      samples.push([frame.data[p], frame.data[p + 1], frame.data[p + 2]])
    }
  })
  const palette = buildPalette(samples, maxColors)
  const nearest = makeNearest(palette)

  // 调色板补齐到 2 的幂
  let tableBits = 1
  while (1 << tableBits < palette.length) tableBits += 1
  const tableSize = 1 << tableBits

  const writer = new ByteWriter()
  writer.ascii('GIF89a')
  writer.short(width)
  writer.short(height)
  writer.byte(0xf0 | (tableBits - 1)) // 全局色表 + 8 位色深
  writer.byte(0) // 背景色索引
  writer.byte(0) // 像素宽高比
  for (let i = 0; i < tableSize; i++) {
    const color = palette[i] ?? [0, 0, 0]
    writer.byte(color[0])
    writer.byte(color[1])
    writer.byte(color[2])
  }

  // 循环次数扩展块
  writer.byte(0x21)
  writer.byte(0xff)
  writer.byte(11)
  writer.ascii('NETSCAPE2.0')
  writer.byte(3)
  writer.byte(1)
  writer.short(Math.max(0, Math.min(65535, options.loop)))
  writer.byte(0)

  const delay = Math.max(1, Math.round(options.delayMs / 10))
  const minCodeSize = Math.max(2, tableBits)
  frames.forEach((frame) => {
    // 图形控制扩展
    writer.byte(0x21)
    writer.byte(0xf9)
    writer.byte(4)
    writer.byte(0x04) // 每帧恢复背景
    writer.short(delay)
    writer.byte(0) // 透明色索引
    writer.byte(0)
    // 图像描述块
    writer.byte(0x2c)
    writer.short(0)
    writer.short(0)
    writer.short(width)
    writer.short(height)
    writer.byte(0)
    // LZW 数据
    const indices = quantizeFrame(frame, width, height, palette, nearest, Boolean(options.dither))
    writer.byte(minCodeSize)
    const compressed = lzwEncode(indices, minCodeSize)
    for (let offset = 0; offset < compressed.length; offset += 255) {
      const chunk = compressed.slice(offset, offset + 255)
      writer.byte(chunk.length)
      writer.raw(chunk)
    }
    writer.byte(0)
  })

  writer.byte(0x3b)
  return writer.toUint8Array()
}

/** 把视频帧或图片按目标尺寸绘制到统一大小的 RGBA 缓冲 */
export function drawToFrame(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  width: number,
  height: number,
  fit: 'cover' | 'contain',
): GifFrame {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return { data: new Uint8ClampedArray(width * height * 4) }
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  const scale = fit === 'cover'
    ? Math.max(width / sourceWidth, height / sourceHeight)
    : Math.min(width / sourceWidth, height / sourceHeight)
  const dw = sourceWidth * scale
  const dh = sourceHeight * scale
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, (width - dw) / 2, (height - dh) / 2, dw, dh)
  return { data: ctx.getImageData(0, 0, width, height).data }
}
