/**
 * 图片「语义化描述」生成器（纯规则，不调用任何模型）：
 * 通过尺寸、主色、明暗、饱和度、冷暖、肤色占比、边缘密度和显著性重心，
 * 拼出一段可读的中文描述、alt 文本、文件名建议和标签。
 * 它描述的是「画面观感」，而不是认出了具体物体，UI 里会明确说明这一点。
 */

export interface Swatch {
  hex: string
  ratio: number
  name: string
}

export interface ImageAnalysis {
  width: number
  height: number
  orientation: string
  aspect: number
  brightness: number
  contrast: number
  saturation: number
  temperature: number
  skinRatio: number
  edgeDensity: number
  subject: { cx: number; cy: number }
  swatches: Swatch[]
  toneLabel: string
  tempLabel: string
  composition: string
  colorfulness: number
}

const COLOR_NAMES: Array<{ name: string; rgb: [number, number, number] }> = [
  { name: '黑', rgb: [16, 16, 16] },
  { name: '深灰', rgb: [72, 76, 84] },
  { name: '灰', rgb: [136, 140, 148] },
  { name: '浅灰', rgb: [200, 204, 210] },
  { name: '白', rgb: [250, 250, 250] },
  { name: '红', rgb: [214, 48, 48] },
  { name: '橙', rgb: [240, 138, 36] },
  { name: '黄', rgb: [242, 201, 60] },
  { name: '绿', rgb: [58, 158, 88] },
  { name: '青', rgb: [52, 168, 176] },
  { name: '蓝', rgb: [48, 104, 208] },
  { name: '紫', rgb: [136, 88, 190] },
  { name: '粉', rgb: [232, 148, 172] },
  { name: '棕', rgb: [138, 96, 62] },
  { name: '米', rgb: [226, 212, 186] },
]

const nearestName = (r: number, g: number, b: number) => {
  let best = COLOR_NAMES[0]
  let bestDistance = Infinity
  COLOR_NAMES.forEach((item) => {
    const [rr, gg, bb] = item.rgb
    const distance = (r - rr) ** 2 * 0.3 + (g - gg) ** 2 * 0.59 + (b - bb) ** 2 * 0.11
    if (distance < bestDistance) {
      bestDistance = distance
      best = item
    }
  })
  return best.name
}

const hexOf = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0')).join('')}`

export function analyzeImage(data: Uint8ClampedArray, width: number, height: number): ImageAnalysis {
  const total = Math.max(1, width * height)
  const step = Math.max(1, Math.floor(Math.sqrt(total / 240_000)))

  let sumL = 0
  let sumL2 = 0
  let sumSat = 0
  let warm = 0
  let cool = 0
  let skin = 0
  let counted = 0

  const buckets = new Map<number, { count: number; r: number; g: number; b: number }>()
  const lumGrid = new Float32Array(width * height)
  const weightX = { sum: 0, weighted: 0 }
  const weightY = { sum: 0, weighted: 0 }

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const p = (y * width + x) * 4
      const r = data[p]
      const g = data[p + 1]
      const b = data[p + 2]
      const lum = 0.299 * r + 0.587 * g + 0.114 * b
      lumGrid[y * width + x] = lum
      sumL += lum
      sumL2 += lum * lum
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      const sat = max === 0 ? 0 : (max - min) / max
      sumSat += sat
      if (r > b + 12) warm += 1
      if (b > r + 12) cool += 1

      // 肤色（粗略）
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b
      if (r > 80 && g > 40 && r > g && r > b && cr > 133 && cr < 178 && cb > 72 && cb < 133) skin += 1

      // 显著性权重：偏离中灰越远越「有东西」
      const weight = Math.abs(lum - 128) / 128 + sat * 0.6
      weightX.weighted += x * weight
      weightY.weighted += y * weight
      weightX.sum += weight
      weightY.sum += weight

      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)
      const bucket = buckets.get(key)
      if (bucket) {
        bucket.count += 1
        bucket.r += r
        bucket.g += g
        bucket.b += b
      } else {
        buckets.set(key, { count: 1, r, g, b })
      }
      counted += 1
    }
  }

  const brightness = sumL / Math.max(1, counted)
  const variance = sumL2 / Math.max(1, counted) - brightness ** 2
  const contrast = Math.sqrt(Math.max(0, variance))
  const saturation = sumSat / Math.max(1, counted)
  const temperature = (warm - cool) / Math.max(1, counted)
  const skinRatio = skin / Math.max(1, counted)

  const swatches: Swatch[] = Array.from(buckets.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((bucket) => {
      const r = bucket.r / bucket.count
      const g = bucket.g / bucket.count
      const b = bucket.b / bucket.count
      return { hex: hexOf(r, g, b), ratio: bucket.count / Math.max(1, counted), name: nearestName(r, g, b) }
    })

  // 边缘密度（抽样 Sobel）
  let edges = 0
  let edgeSamples = 0
  for (let y = 2; y < height - 2; y += step * 2) {
    for (let x = 2; x < width - 2; x += step * 2) {
      const gx = lumGrid[y * width + x + 1] - lumGrid[y * width + x - 1]
      const gy = lumGrid[(y + 1) * width + x] - lumGrid[(y - 1) * width + x]
      edges += Math.hypot(gx, gy)
      edgeSamples += 1
    }
  }
  const edgeDensity = edgeSamples ? edges / edgeSamples : 0

  const cx = weightX.sum > 0 ? weightX.weighted / weightX.sum / width : 0.5
  const cy = weightY.sum > 0 ? weightY.weighted / weightY.sum / height : 0.5

  const aspect = width / height
  const orientation = aspect > 1.12 ? '横版' : aspect < 0.89 ? '竖版' : '方形'

  const toneLabel = brightness < 70 ? '偏暗（低亮度）' : brightness < 140 ? '中等明度' : brightness < 200 ? '明亮' : '高亮/过曝倾向'
  const tempLabel = temperature > 0.08 ? '暖调' : temperature < -0.08 ? '冷调' : '色温中性'

  // 构图：看显著性重心落在哪个区域
  const thirdX = cx < 0.4 ? '偏左' : cx > 0.6 ? '偏右' : '居中'
  const thirdY = cy < 0.4 ? '偏上' : cy > 0.6 ? '偏下' : '居中'
  const composition = `主体重心${thirdX}${thirdY}${Math.abs(cx - 0.5) < 0.12 && Math.abs(cy - 0.5) < 0.12 ? '，接近中心构图' : '，接近三分法位置'}`

  return {
    width,
    height,
    orientation,
    aspect,
    brightness,
    contrast,
    saturation,
    temperature,
    skinRatio,
    edgeDensity,
    subject: { cx, cy },
    swatches,
    toneLabel,
    tempLabel,
    composition,
    colorfulness: saturation * 100 + contrast * 0.3,
  }
}

export interface GeneratedText {
  alt: string
  short: string
  long: string
  slug: string
  tags: string[]
}

export function describe(analysis: ImageAnalysis, filename: string): GeneratedText {
  const {
    width,
    height,
    orientation,
    brightness,
    contrast,
    saturation,
    skinRatio,
    edgeDensity,
    toneLabel,
    tempLabel,
    composition,
    swatches,
  } = analysis

  const mainColors = swatches.slice(0, 3).map((item) => item.name).join('、')
  const detail = edgeDensity > 26 ? '细节密集、元素较多' : edgeDensity > 14 ? '细节适中' : '画面干净、留白较多'
  const people = skinRatio > 0.14 ? '画面中应有较明显的人物出镜' : skinRatio > 0.05 ? '画面中可能出现人物' : '画面以静物或场景为主'
  const vivid = saturation > 0.42 ? '色彩饱和度高' : saturation > 0.22 ? '色彩自然' : '低饱和、偏素雅'
  const contrastText = contrast > 62 ? '明暗对比强烈' : contrast > 34 ? '明暗层次清楚' : '整体较为柔和'

  const alt = `${orientation}图片：${mainColors}为主的${tempLabel}画面，${detail}，${people.replace('画面', '')}`

  const short = `这是一张 ${width}×${height} 的${orientation}图片，主色为${mainColors}，${tempLabel}，${toneLabel}；${vivid}，${contrastText}，${composition}。`

  const long = [
    `【基本信息】${width}×${height} 像素，${orientation}（宽高比 ${analysis.aspect.toFixed(2)}）。`,
    `【色彩】主色依次为 ${swatches.map((item) => `${item.name} ${(item.ratio * 100).toFixed(1)}%（${item.hex}）`).join('、')}。整体${tempLabel}，${vivid}。`,
    `【明暗】平均亮度 ${brightness.toFixed(0)}/255（${toneLabel}），对比度 ${contrast.toFixed(0)}（${contrastText}）。`,
    `【主体与构图】${people}；${composition}；边缘密度 ${edgeDensity.toFixed(1)}，${detail}。`,
    `【使用建议】${orientation === '竖版' ? '适合公众号首图、小红书、短视频封面' : '适合网页横幅、OG 分享图、PPT 配图'}；${brightness > 190 ? '整体偏亮，注意白色背景上的文字可读性' : brightness < 70 ? '整体偏暗，建议加深色遮罩再压文字' : '明度适中，可直接叠加标题文字'}。`,
  ].join('\n')

  const base = filename.replace(/\.[^.]+$/, '')
  const slugSource = `${base}-${mainColors}-${orientation === '竖版' ? 'portrait' : orientation === '方形' ? 'square' : 'landscape'}`
  const slug = slugSource
    .replace(/[\s_]+/g, '-')
    .replace(/[^\w\u4e00-\u9fa5-]/g, '')
    .replace(/-+/g, '-')
    .toLowerCase() || 'image'

  const tags = Array.from(
    new Set([
      orientation,
      tempLabel,
      vivid.includes('高') ? '高饱和' : vivid.includes('低') ? '低饱和' : '自然色',
      contrastText,
      people.includes('人物') ? '含人物' : '无人物',
      detail.includes('密集') ? '信息密集' : detail.includes('干净') ? '简洁留白' : '中等信息量',
      ...swatches.slice(0, 3).map((item) => item.name),
    ]),
  )

  return { alt, short, long, slug, tags }
}
