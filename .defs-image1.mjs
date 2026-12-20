// 第八批：图片处理与滤镜（分类4-6）第一批，基于 ImageFxTool
const C = '#f43f5e'

export const tools = [
  // ===== 基础调整 =====
  { id: 'img-brightness', name: '图片亮度调节', category: '图片', icon: 'sun', color: C,
    description: '调整图片亮度，正值变亮、负值变暗。', keywords: ['亮度', '图片', '调整'], kind: 'image',
    controls: [{ key: 'amount', label: '亮度（-255 ~ 255）', type: 'range', def: '30', min: -255, max: 255 }],
    process: (ctx, w, h, v) => {
      const a = Number(v.amount) || 0
      mapPixels(ctx, w, h, (r, g, b, al) => [r + a, g + a, b + a, al])
    } },

  { id: 'img-contrast', name: '图片对比度调节', category: '图片', icon: 'image', color: C,
    description: '调整图片对比度，让明暗层次更分明。', keywords: ['对比度', '图片', '调整'], kind: 'image',
    controls: [{ key: 'f', label: '对比度系数（1 为原图）', type: 'range', def: '1.5', min: 0, max: 3, step: 0.05 }],
    process: (ctx, w, h, v) => {
      const f = Number(v.f) || 1
      mapPixels(ctx, w, h, (r, g, b, al) => [(r - 128) * f + 128, (g - 128) * f + 128, (b - 128) * f + 128, al])
    } },

  { id: 'img-saturation', name: '图片饱和度调节', category: '图片', icon: 'palette', color: C,
    description: '调整图片饱和度，0 为灰度，大于 1 更鲜艳。', keywords: ['饱和度', '图片', '色彩'], kind: 'image',
    controls: [{ key: 's', label: '饱和度（0 ~ 3）', type: 'range', def: '1.5', min: 0, max: 3, step: 0.05 }],
    process: (ctx, w, h, v) => {
      const s = Number(v.s) || 1
      mapPixels(ctx, w, h, (r, g, b, al) => {
        const L = luma(r, g, b)
        return [L + (r - L) * s, L + (g - L) * s, L + (b - L) * s, al]
      })
    } },

  { id: 'img-grayscale', name: '图片黑白/灰度', category: '图片', icon: 'image', color: C,
    description: '把彩色图片转换为灰度黑白效果。', keywords: ['灰度', '黑白', '图片'], kind: 'image',
    process: (ctx, w, h) => {
      mapPixels(ctx, w, h, (r, g, b, al) => { const L = luma(r, g, b); return [L, L, L, al] })
    } },

  { id: 'img-invert', name: '图片反色/负片', category: '图片', icon: 'image', color: C,
    description: '生成图片的负片反色效果。', keywords: ['反色', '负片', '图片'], kind: 'image',
    process: (ctx, w, h) => {
      mapPixels(ctx, w, h, (r, g, b, al) => [255 - r, 255 - g, 255 - b, al])
    } },

  { id: 'img-sepia', name: '图片怀旧/复古色', category: '图片', icon: 'palette', color: C,
    description: '给图片添加经典怀旧棕褐色调。', keywords: ['怀旧', '复古', '棕褐色', '图片'], kind: 'image',
    controls: [{ key: 'amt', label: '强度（0 ~ 1）', type: 'range', def: '1', min: 0, max: 1, step: 0.05 }],
    process: (ctx, w, h, v) => {
      const k = Number(v.amt) || 1
      mapPixels(ctx, w, h, (r, g, b, al) => {
        const nr = clamp(r * 0.393 + g * 0.769 + b * 0.189)
        const ng = clamp(r * 0.349 + g * 0.686 + b * 0.168)
        const nb = clamp(r * 0.272 + g * 0.534 + b * 0.131)
        return [r + (nr - r) * k, g + (ng - g) * k, b + (nb - b) * k, al]
      })
    } },

  { id: 'img-gamma', name: '图片 Gamma 校正', category: '图片', icon: 'image', color: C,
    description: '通过 Gamma 值调整图片中间调明暗。', keywords: ['Gamma', '校正', '图片'], kind: 'image',
    controls: [{ key: 'g', label: 'Gamma（0.2 ~ 3）', type: 'range', def: '1', min: 0.2, max: 3, step: 0.05 }],
    process: (ctx, w, h, v) => {
      const gamma = Number(v.g) || 1
      const lut = new Array(256)
      for (let i = 0; i < 256; i++) lut[i] = 255 * Math.pow(i / 255, 1 / gamma)
      mapPixels(ctx, w, h, (r, g, b, al) => [lut[r], lut[g], lut[b], al])
    } },

  { id: 'img-posterize', name: '海报化/色调分离', category: '图片', icon: 'palette', color: C,
    description: '减少每个颜色通道的色阶数量，产生海报化效果。', keywords: ['海报化', '色调分离', '图片'], kind: 'image',
    controls: [{ key: 'levels', label: '色阶数（2 ~ 16）', type: 'range', def: '4', min: 2, max: 16 }],
    process: (ctx, w, h, v) => {
      const n = Number(v.levels) || 4
      const step = 255 / (n - 1)
      mapPixels(ctx, w, h, (r, g, b, al) => [Math.round(r / step) * step, Math.round(g / step) * step, Math.round(b / step) * step, al])
    } },

  { id: 'img-threshold', name: '二值化/黑白阈值', category: '图片', icon: 'image', color: C,
    description: '按阈值把图片转成纯黑白二值图。', keywords: ['二值化', '阈值', '黑白', '图片'], kind: 'image',
    controls: [{ key: 't', label: '阈值（0 ~ 255）', type: 'range', def: '128', min: 0, max: 255 }],
    process: (ctx, w, h, v) => {
      const t = Number(v.t) || 128
      mapPixels(ctx, w, h, (r, g, b, al) => { const x = luma(r, g, b) >= t ? 255 : 0; return [x, x, x, al] })
    } },

  { id: 'img-tint', name: '图片单色着色', category: '图片', icon: 'palette', color: C,
    description: '用指定颜色给图片着色，保留明暗层次。', keywords: ['着色', '单色', '色调', '图片'], kind: 'image',
    controls: [
      { key: 'color', label: '着色颜色', type: 'color', def: '#3b82f6' },
      { key: 'amt', label: '强度（0 ~ 1）', type: 'range', def: '0.7', min: 0, max: 1, step: 0.05 },
    ],
    process: (ctx, w, h, v) => {
      const [tr, tg, tb] = hexToRgb(v.color)
      const k = Number(v.amt) || 0
      mapPixels(ctx, w, h, (r, g, b, al) => {
        const L = luma(r, g, b)
        return [L + (tr - L) * k * (L / 255 + 0.3), L + (tg - L) * k * (L / 255 + 0.3), L + (tb - L) * k * (L / 255 + 0.3), al]
      })
    } },

  // ===== 卷积滤镜 =====
  { id: 'img-sharpen', name: '图片锐化', category: '图片', icon: 'wand', color: C,
    description: '用卷积核锐化图片，增强边缘细节。', keywords: ['锐化', '清晰', '图片'], kind: 'image',
    controls: [{ key: 'amt', label: '锐化强度（0 ~ 3）', type: 'range', def: '1', min: 0, max: 3, step: 0.1 }],
    process: (ctx, w, h, v) => {
      const a = Number(v.amt) || 1
      convolve(ctx, w, h, [0, -a, 0, -a, 1 + 4 * a, -a, 0, -a, 0])
    } },

  { id: 'img-edge', name: '边缘检测', category: '图片', icon: 'image', color: C,
    description: '用 Sobel 算子检测图片边缘。', keywords: ['边缘检测', 'Sobel', '图片'], kind: 'image',
    process: (ctx, w, h) => {
      convolve(ctx, w, h, [-1, 0, 1, -2, 0, 2, -1, 0, 1])
    } },

  { id: 'img-emboss', name: '浮雕效果', category: '图片', icon: 'image', color: C,
    description: '生成浮雕雕刻风格图片。', keywords: ['浮雕', '雕刻', '图片'], kind: 'image',
    process: (ctx, w, h) => {
      convolve(ctx, w, h, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 1, 128)
    } },

  { id: 'img-blur', name: '图片模糊', category: '图片', icon: 'image', color: C,
    description: '用方框模糊让图片变柔和。', keywords: ['模糊', '柔化', '图片'], kind: 'image',
    controls: [{ key: 'r', label: '模糊半径（1 ~ 20）', type: 'range', def: '3', min: 1, max: 20 }],
    process: (ctx, w, h, v) => {
      ctx.filter = 'blur(' + (Number(v.r) || 3) + 'px)'
      const tmp = document.createElement('canvas')
      tmp.width = w; tmp.height = h
      const tc = tmp.getContext('2d')
      tc.drawImage(ctx.canvas, 0, 0)
      ctx.filter = 'none'
      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(tmp, 0, 0)
    } },

  // ===== 特效 =====
  { id: 'img-noise', name: '图片噪点/颗粒', category: '图片', icon: 'image', color: C,
    description: '给图片添加随机噪点颗粒效果。', keywords: ['噪点', '颗粒', '图片'], kind: 'image',
    controls: [{ key: 'amt', label: '噪点强度（0 ~ 100）', type: 'range', def: '30', min: 0, max: 100 }],
    process: (ctx, w, h, v) => {
      const a = Number(v.amt) || 0
      mapPixels(ctx, w, h, (r, g, b, al) => {
        const n = (Math.random() - 0.5) * a * 2
        return [r + n, g + n, b + n, al]
      })
    } },

  { id: 'img-pixelate', name: '像素化/马赛克', category: '图片', icon: 'grip', color: C,
    description: '把图片处理成像素化马赛克效果。', keywords: ['像素化', '马赛克', '图片'], kind: 'image',
    controls: [{ key: 'block', label: '像素块大小（2 ~ 40）', type: 'range', def: '10', min: 2, max: 40 }],
    process: (ctx, w, h, v) => {
      const bs = Number(v.block) || 10
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      for (let y = 0; y < h; y += bs) {
        for (let x = 0; x < w; x += bs) {
          const i = (y * w + x) * 4
          const r = d[i], g = d[i + 1], b = d[i + 2]
          for (let dy = 0; dy < bs && y + dy < h; dy++) {
            for (let dx = 0; dx < bs && x + dx < w; dx++) {
              const j = ((y + dy) * w + x + dx) * 4
              d[j] = r; d[j + 1] = g; d[j + 2] = b
            }
          }
        }
      }
      ctx.putImageData(img, 0, 0)
    } },

  { id: 'img-vignette', name: '暗角效果', category: '图片', icon: 'moon', color: C,
    description: '给图片四周添加暗角，突出中心主体。', keywords: ['暗角', '晕影', '图片'], kind: 'image',
    controls: [{ key: 'amt', label: '暗角强度（0 ~ 1）', type: 'range', def: '0.6', min: 0, max: 1, step: 0.05 }],
    process: (ctx, w, h, v) => {
      const k = Number(v.amt) || 0.6
      const cx = w / 2, cy = h / 2
      const maxD = Math.sqrt(cx * cx + cy * cy)
      mapPixels(ctx, w, h, (r, g, b, al, x, y) => {
        const d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2) / maxD
        const f = 1 - k * Math.pow(d, 2)
        return [r * f, g * f, b * f, al]
      })
    } },

  { id: 'img-color-balance', name: '图片色彩平衡', category: '图片', icon: 'palette', color: C,
    description: '分别调整红、绿、蓝三通道的明暗偏移。', keywords: ['色彩平衡', 'RGB', '图片'], kind: 'image',
    controls: [
      { key: 'rr', label: '红色偏移', type: 'range', def: '0', min: -100, max: 100 },
      { key: 'gg', label: '绿色偏移', type: 'range', def: '0', min: -100, max: 100 },
      { key: 'bb', label: '蓝色偏移', type: 'range', def: '0', min: -100, max: 100 },
    ],
    process: (ctx, w, h, v) => {
      const dr = Number(v.rr) || 0, dg = Number(v.gg) || 0, db = Number(v.bb) || 0
      mapPixels(ctx, w, h, (r, g, b, al) => [r + dr, g + dg, b + db, al])
    } },

  { id: 'img-hue-rotate', name: '图片色相旋转', category: '图片', icon: 'palette', color: C,
    description: '按角度旋转图片的整体色相。', keywords: ['色相', '旋转', '图片'], kind: 'image',
    controls: [{ key: 'deg', label: '旋转角度（0 ~ 360）', type: 'range', def: '60', min: 0, max: 360 }],
    process: (ctx, w, h, v) => {
      const deg = Number(v.deg) || 0
      ctx.filter = 'hue-rotate(' + deg + 'deg)'
      const tmp = document.createElement('canvas')
      tmp.width = w; tmp.height = h
      tmp.getContext('2d').drawImage(ctx.canvas, 0, 0)
      ctx.filter = 'none'
      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(tmp, 0, 0)
    } },

  { id: 'img-mirror', name: '图片镜像翻转', category: '图片', icon: 'exchange', color: C,
    description: '水平或垂直镜像翻转图片。', keywords: ['镜像', '翻转', '图片'], kind: 'image',
    controls: [{ key: 'dir', label: '翻转方向', type: 'select', def: 'h', options: [{ value: 'h', label: '水平镜像' }, { value: 'v', label: '垂直镜像' }] }],
    process: (ctx, w, h, v) => {
      const tmp = document.createElement('canvas')
      tmp.width = w; tmp.height = h
      tmp.getContext('2d').drawImage(ctx.canvas, 0, 0)
      ctx.save()
      ctx.clearRect(0, 0, w, h)
      if (v.dir === 'h') { ctx.translate(w, 0); ctx.scale(-1, 1) }
      else { ctx.translate(0, h); ctx.scale(1, -1) }
      ctx.drawImage(tmp, 0, 0)
      ctx.restore()
    } },

  { id: 'img-rotate', name: '图片旋转', category: '图片', icon: 'rotate', color: C,
    description: '按 90 度整数倍旋转图片。', keywords: ['旋转', '图片', '90度'], kind: 'image',
    controls: [{ key: 'deg', label: '旋转角度', type: 'select', def: '90', options: [{ value: '90', label: '90°' }, { value: '180', label: '180°' }, { value: '270', label: '270°' }] }],
    process: (ctx, w, h, v) => {
      const deg = Number(v.deg) || 90
      const tmp = document.createElement('canvas')
      tmp.width = w; tmp.height = h
      tmp.getContext('2d').drawImage(ctx.canvas, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.save()
      ctx.translate(w / 2, h / 2)
      ctx.rotate(deg * Math.PI / 180)
      if (deg === 90 || deg === 270) { ctx.drawImage(tmp, -h / 2, -w / 2, h, w) }
      else ctx.drawImage(tmp, -w / 2, -h / 2)
      ctx.restore()
    } },
]
