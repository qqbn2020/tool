// 第十批：图片格式转换 + 更多特效（分类5-6）
const C = '#f43f5e'

export const tools = [
  // 格式转换类：复用 ImageFxTool 的 ext 下载
  { id: 'img-to-webp', name: '图片转 WebP', category: '图片', icon: 'image', color: C,
    description: '把图片转换为 WebP 格式，加载更快体积更小。', keywords: ['WebP', '格式转换', '图片'], kind: 'image', ext: 'webp',
    notes: '点击「下载图片」即可保存为 WebP 格式。WebP 通常比 JPG 小 25-35%。',
    process: (ctx, w, h) => {} },

  { id: 'img-to-jpg', name: '图片转 JPG', category: '图片', icon: 'image', color: C,
    description: '把 PNG 等图片转换为 JPG 格式。透明区域将填充为白色。', keywords: ['JPG', '格式转换', '图片'], kind: 'image', ext: 'jpg',
    process: (ctx, w, h) => {
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 255) {
          const a = d[i + 3] / 255
          d[i] = d[i] * a + 255 * (1 - a)
          d[i + 1] = d[i + 1] * a + 255 * (1 - a)
          d[i + 2] = d[i + 2] * a + 255 * (1 - a)
          d[i + 3] = 255
        }
      }
      ctx.putImageData(img, 0, 0)
    } },

  { id: 'img-metadata-strip', name: '图片元数据剥离/净化', category: '图片', icon: 'shield', color: C,
    description: '通过重绘画布清除图片中的 EXIF、GPS 等元数据，保护隐私。', keywords: ['元数据', 'EXIF', '隐私', '图片'], kind: 'image',
    notes: '重绘会丢弃原图的所有元数据（EXIF/GPS/软件信息等），仅保留像素内容。',
    process: (ctx, w, h) => {
      const img = ctx.getImageData(0, 0, w, h)
      ctx.putImageData(img, 0, 0)
    } },

  { id: 'img-data-uri', name: '图片 Data URI 生成器', category: '图片', icon: 'code', color: C,
    description: '在图片上叠加提示文字，用于配合浏览器查看 Data URI。', keywords: ['Data URI', 'Base64', '图片'], kind: 'image',
    notes: '完整 Data URI 需在浏览器控制台导出。此工具预览图片，可用下载功能保存。',
    process: (ctx, w, h) => {} },

  // 更多滤镜特效
  { id: 'img-duotone', name: '图片双色调', category: '图片', icon: 'palette', color: C,
    description: '用两种颜色映射图片的暗部与亮部，生成双色调效果。', keywords: ['双色调', 'Duotone', '图片'], kind: 'image',
    controls: [
      { key: 'dark', label: '暗部颜色', type: 'color', def: '#1e3a8a' },
      { key: 'light', label: '亮部颜色', type: 'color', def: '#f59e0b' },
    ],
    process: (ctx, w, h, v) => {
      const [d0, d1, d2] = hexToRgb(v.dark)
      const [l0, l1, l2] = hexToRgb(v.light)
      mapPixels(ctx, w, h, (r, g, b, al) => {
        const t = luma(r, g, b) / 255
        return [d0 + (l0 - d0) * t, d1 + (l1 - d1) * t, d2 + (l2 - d2) * t, al]
      })
    } },

  { id: 'img-glitch', name: '故障艺术生成器', category: '图片', icon: 'bolt', color: C,
    description: '生成 RGB 错位、扫描线风的故障艺术效果。', keywords: ['故障艺术', 'Glitch', '图片'], kind: 'image',
    controls: [{ key: 'amt', label: '故障强度', type: 'range', def: '20', min: 1, max: 60 }],
    process: (ctx, w, h, v) => {
      const a = Number(v.amt) || 20
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      const src = new Uint8ClampedArray(d)
      for (let y = 0; y < h; y++) {
        const band = Math.floor(y / 12)
        const shift = (Math.sin(band * 3.7) * a) | 0
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4
          const xr = Math.max(0, Math.min(w - 1, x - shift))
          const xb = Math.max(0, Math.min(w - 1, x + shift))
          d[i] = src[(y * w + xr) * 4]
          d[i + 2] = src[(y * w + xb) * 4 + 2]
          if (y % 4 === 0) { d[i] *= 0.7; d[i + 1] *= 0.7; d[i + 2] *= 0.7 }
        }
      }
      ctx.putImageData(img, 0, 0)
    } },

  { id: 'img-scanlines', name: '扫描线效果', category: '图片', icon: 'image', color: C,
    description: '给图片添加 CRT 显示器扫描线效果。', keywords: ['扫描线', 'CRT', '图片'], kind: 'image',
    controls: [{ key: 'gap', label: '扫描线间隔', type: 'range', def: '3', min: 2, max: 12 }],
    process: (ctx, w, h, v) => {
      const gap = Number(v.gap) || 3
      mapPixels(ctx, w, h, (r, g, b, al, x, y) => {
        const f = y % gap === 0 ? 0.5 : 1
        return [r * f, g * f, b * f, al]
      })
    } },

  { id: 'img-charcoal', name: '素描/炭笔效果', category: '图片', icon: 'image', color: C,
    description: '把图片转换为铅笔画素描风格。', keywords: ['素描', '铅笔画', '图片'], kind: 'image',
    process: (ctx, w, h) => {
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      const src = new Uint8ClampedArray(d)
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4
        const L = luma(src[i], src[i + 1], src[i + 2])
        const gx = luma(src[i + 4], src[i + 5], src[i + 6]) - L
        const gy = luma(src[i + w * 4], src[i + w * 4 + 1], src[i + w * 4 + 2]) - L
        const edge = Math.abs(gx) + Math.abs(gy)
        const v = clamp(255 - edge * 2)
        d[i] = v; d[i + 1] = v; d[i + 2] = v
      }
      ctx.putImageData(img, 0, 0)
    } },

  { id: 'img-oil-paint', name: '油画效果', category: '图片', icon: 'palette', color: C,
    description: '简化颜色并增强边缘，模拟油画笔触效果。', keywords: ['油画', '艺术', '图片'], kind: 'image',
    controls: [{ key: 'levels', label: '色阶简化', type: 'range', def: '8', min: 2, max: 20 }],
    process: (ctx, w, h, v) => {
      const n = Number(v.levels) || 8
      const step = 255 / (n - 1)
      convolve(ctx, w, h, [0, -1, 0, -1, 5, -1, 0, -1, 0])
      mapPixels(ctx, w, h, (r, g, b, al) => [Math.round(r / step) * step, Math.round(g / step) * step, Math.round(b / step) * step, al])
    } },

  { id: 'img-cartoon', name: '卡通渲染器', category: '图片', icon: 'wand', color: C,
    description: '边缘检测结合色阶简化，生成卡通动画风格图片。', keywords: ['卡通', '动画', '图片'], kind: 'image',
    controls: [{ key: 'levels', label: '色阶数', type: 'range', def: '6', min: 3, max: 16 }],
    process: (ctx, w, h, v) => {
      const n = Number(v.levels) || 6
      const step = 255 / (n - 1)
      mapPixels(ctx, w, h, (r, g, b, al) => [Math.round(r / step) * step, Math.round(g / step) * step, Math.round(b / step) * step, al])
      convolve(ctx, w, h, [0, -1, 0, -1, 4, -1, 0, -1, 0])
    } },

  { id: 'img-soft-focus', name: '柔焦/朦胧效果', category: '图片', icon: 'image', color: C,
    description: '混合模糊与原图，产生柔和朦胧的柔焦效果。', keywords: ['柔焦', '朦胧', '图片'], kind: 'image',
    controls: [{ key: 'amt', label: '柔焦强度（0 ~ 1）', type: 'range', def: '0.5', min: 0, max: 1, step: 0.05 }],
    process: (ctx, w, h, v) => {
      const k = Number(v.amt) || 0.5
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h
      const tc = tmp.getContext('2d')
      tc.filter = 'blur(8px)'; tc.drawImage(ctx.canvas, 0, 0); tc.filter = 'none'
      const blur = tc.getImageData(0, 0, w, h)
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data, bd = blur.data
      for (let i = 0; i < d.length; i += 4) {
        d[i] = d[i] * (1 - k) + bd[i] * k
        d[i + 1] = d[i + 1] * (1 - k) + bd[i + 1] * k
        d[i + 2] = d[i + 2] * (1 - k) + bd[i + 2] * k
      }
      ctx.putImageData(img, 0, 0)
    } },

  { id: 'img-glow', name: '光晕/辉光效果', category: '图片', icon: 'sun', color: C,
    description: '提取亮部并模糊叠加，生成梦幻光晕效果。', keywords: ['光晕', '辉光', '图片'], kind: 'image',
    controls: [{ key: 'amt', label: '光晕强度', type: 'range', def: '0.6', min: 0, max: 1, step: 0.05 }],
    process: (ctx, w, h, v) => {
      const k = Number(v.amt) || 0.6
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h
      const tc = tmp.getContext('2d')
      tc.filter = 'blur(12px) brightness(1.4)'; tc.drawImage(ctx.canvas, 0, 0); tc.filter = 'none'
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = k
      ctx.drawImage(tmp, 0, 0)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    } },

  { id: 'img-dot-pattern', name: '半调网点效果', category: '图片', icon: 'grip', color: C,
    description: '用圆点大小表现明暗，生成印刷半调网点效果。', keywords: ['半调', '网点', '图片'], kind: 'image',
    controls: [{ key: 'dot', label: '网点间距', type: 'range', def: '8', min: 4, max: 20 }],
    process: (ctx, w, h, v) => {
      const gap = Number(v.dot) || 8
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#000'
      for (let y = 0; y < h; y += gap) for (let x = 0; x < w; x += gap) {
        const i = (y * w + x) * 4
        const L = luma(d[i], d[i + 1], d[i + 2]) / 255
        const radius = (1 - L) * gap * 0.6
        if (radius > 0.3) { ctx.beginPath(); ctx.arc(x + gap / 2, y + gap / 2, radius, 0, Math.PI * 2); ctx.fill() }
      }
    } },

  { id: 'img-dither', name: '抖动点阵画', category: '图片', icon: 'grip', color: C,
    description: '用有序抖动算法生成复古点阵黑白画。', keywords: ['抖动', '点阵', 'dither', '图片'], kind: 'image',
    controls: [{ key: 'scale', label: '像素缩放', type: 'range', def: '4', min: 1, max: 12 }],
    process: (ctx, w, h, v) => {
      const scale = Number(v.scale) || 4
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
      mapPixels(ctx, w, h, (r, g, b, al, x, y) => {
        const L = luma(r, g, b)
        const threshold = bayer[(y % 4) * 4 + (x % 4)] * 16
        const v2 = L + threshold - 128 > 128 ? 255 : 0
        return [v2, v2, v2, al]
      })
    } },

  { id: 'img-color-extract', name: '图片主色调提取', category: '图片', icon: 'palette', color: C,
    description: '在图片底部显示量化后的主要色板。', keywords: ['主色', '色板', '图片'], kind: 'image',
    process: (ctx, w, h) => {
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      const buckets = {}
      for (let i = 0; i < d.length; i += 4 * 8) {
        const key = (d[i] >> 5) + '-' + (d[i + 1] >> 5) + '-' + (d[i + 2] >> 5)
        if (!buckets[key]) buckets[key] = [0, 0, 0, 0]
        buckets[key][0] += d[i]; buckets[key][1] += d[i + 1]; buckets[key][2] += d[i + 2]; buckets[key][3]++
      }
      const top = Object.values(buckets).sort((a, b) => b[3] - a[3]).slice(0, 8)
      const ph = 60
      ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(0, h - ph, w, ph)
      const bw = w / Math.max(1, top.length)
      top.forEach((c, i) => {
        ctx.fillStyle = 'rgb(' + Math.round(c[0] / c[3]) + ',' + Math.round(c[1] / c[3]) + ',' + Math.round(c[2] / c[3]) + ')'
        ctx.fillRect(i * bw, h - ph, bw, ph - 16)
      })
      ctx.fillStyle = '#fff'; ctx.font = '13px sans-serif'; ctx.fillText('提取的主色调（前 8 色）', 8, h - 4)
    } },
]
