// 第九批：图片编辑与分析（分类4-7）第二批
const C = '#f43f5e'

export const tools = [
  { id: 'img-round-corners', name: '图片圆角生成器', category: '图片', icon: 'image', color: C,
    description: '给图片四角添加圆角，可调节圆角半径。', keywords: ['圆角', '图片', '边框'], kind: 'image',
    controls: [
      { key: 'r', label: '圆角半径（像素）', type: 'range', def: '24', min: 0, max: 200 },
      { key: 'bg', label: '圆角外背景色', type: 'color', def: '#ffffff' },
    ],
    process: (ctx, w, h, v) => {
      const r = Number(v.r) || 0
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h
      tmp.getContext('2d').drawImage(ctx.canvas, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = v.bg
      ctx.fillRect(0, 0, w, h)
      ctx.beginPath()
      ctx.moveTo(r, 0); ctx.lineTo(w - r, 0); ctx.quadraticCurveTo(w, 0, w, r)
      ctx.lineTo(w, h - r); ctx.quadraticCurveTo(w, h, w - r, h)
      ctx.lineTo(r, h); ctx.quadraticCurveTo(0, h, 0, h - r)
      ctx.lineTo(0, r); ctx.quadraticCurveTo(0, 0, r, 0)
      ctx.closePath(); ctx.clip()
      ctx.drawImage(tmp, 0, 0)
    } },

  { id: 'img-border', name: '图片加边框', category: '图片', icon: 'image', color: C,
    description: '给图片添加自定义颜色和宽度的边框。', keywords: ['边框', '图片', '描边'], kind: 'image',
    controls: [
      { key: 'w', label: '边框宽度（像素）', type: 'range', def: '20', min: 1, max: 100 },
      { key: 'color', label: '边框颜色', type: 'color', def: '#ffffff' },
    ],
    process: (ctx, w, h, v) => {
      const b = Number(v.w) || 20
      ctx.save()
      ctx.strokeStyle = v.color
      ctx.lineWidth = b * 2
      ctx.strokeRect(b, b, w - b * 2, h - b * 2)
      ctx.restore()
    } },

  { id: 'img-add-text', name: '图片加文字', category: '图片', icon: 'font', color: C,
    description: '在图片上叠加自定义文字，可设置位置、大小与颜色。', keywords: ['加文字', '水印文字', '图片'], kind: 'image',
    controls: [
      { key: 'text', label: '文字内容', type: 'text', def: 'ToolHub' },
      { key: 'size', label: '字号', type: 'range', def: '48', min: 10, max: 200 },
      { key: 'color', label: '文字颜色', type: 'color', def: '#ffffff' },
      { key: 'pos', label: '位置', type: 'select', def: 'br', options: [{ value: 'tl', label: '左上' }, { value: 'tc', label: '中上' }, { value: 'tr', label: '右上' }, { value: 'bl', label: '左下' }, { value: 'bc', label: '中下' }, { value: 'br', label: '右下' }, { value: 'c', label: '居中' }] },
    ],
    process: (ctx, w, h, v) => {
      const size = Number(v.size) || 48
      ctx.font = 'bold ' + size + 'px sans-serif'
      ctx.fillStyle = v.color
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'
      ctx.lineWidth = 3
      ctx.textBaseline = 'middle'
      const text = v.text
      const tw = ctx.measureText(text).width
      let x = w / 2 - tw / 2, y = h / 2
      const pad = 20
      if (v.pos === 'tl') { x = pad; y = pad + size / 2 }
      else if (v.pos === 'tc') { x = w / 2 - tw / 2; y = pad + size / 2 }
      else if (v.pos === 'tr') { x = w - tw - pad; y = pad + size / 2 }
      else if (v.pos === 'bl') { x = pad; y = h - pad - size / 2 }
      else if (v.pos === 'bc') { x = w / 2 - tw / 2; y = h - pad - size / 2 }
      else if (v.pos === 'br') { x = w - tw - pad; y = h - pad - size / 2 }
      ctx.strokeText(text, x, y); ctx.fillText(text, x, y)
    } },

  { id: 'img-blank-space', name: '图片留白生成器', category: '图片', icon: 'image', color: C,
    description: '给图片四周添加留白，方便排版分享。', keywords: ['留白', '图片', '排版'], kind: 'image',
    controls: [
      { key: 'p', label: '留白比例（%）', type: 'range', def: '10', min: 0, max: 50 },
      { key: 'bg', label: '留白颜色', type: 'color', def: '#ffffff' },
    ],
    process: (ctx, w, h, v) => {
      const p = (Number(v.p) || 0) / 100
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h
      tmp.getContext('2d').drawImage(ctx.canvas, 0, 0)
      ctx.fillStyle = v.bg; ctx.fillRect(0, 0, w, h)
      const dw = w * (1 - 2 * p), dh = h * (1 - 2 * p)
      ctx.drawImage(tmp, w * p, h * p, dw, dh)
    } },

  { id: 'img-outline', name: '图片描边器', category: '图片', icon: 'image', color: C,
    description: '沿图片主体轮廓添加描边效果。', keywords: ['描边', '轮廓', '图片'], kind: 'image',
    controls: [
      { key: 'th', label: '阈值（0 ~ 255）', type: 'range', def: '128', min: 0, max: 255 },
      { key: 'color', label: '描边颜色', type: 'color', def: '#ffffff' },
    ],
    process: (ctx, w, h, v) => {
      const t = Number(v.th) || 128
      const [cr, cg, cb] = hexToRgb(v.color)
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      const edge = new Uint8Array(w * h)
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4
        const L = luma(d[i], d[i + 1], d[i + 2])
        const rx = luma(d[i + 4], d[i + 5], d[i + 6]) - L
        const ry = luma(d[i + w * 4], d[i + w * 4 + 1], d[i + w * 4 + 2]) - L
        if (Math.abs(rx) + Math.abs(ry) > t / 4) edge[y * w + x] = 1
      }
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        if (!edge[y * w + x]) continue
        const i = (y * w + x) * 4
        d[i] = cr; d[i + 1] = cg; d[i + 2] = cb
      }
      ctx.putImageData(img, 0, 0)
    } },

  { id: 'img-average-color', name: '图片平均色计算器', category: '图片', icon: 'palette', color: C,
    description: '计算整张图片的平均颜色，用色块与十六进制值显示。', keywords: ['平均色', '主色', '图片'], kind: 'image',
    process: (ctx, w, h) => {
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      let r = 0, g = 0, b = 0
      const n = w * h
      for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2] }
      r = n ? Math.round(r / n) : 0; g = n ? Math.round(g / n) : 0; b = n ? Math.round(b / n) : 0
      const hex = '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, h - 70, w, 70)
      ctx.fillStyle = hex; ctx.fillRect(10, h - 60, 50, 40)
      ctx.fillStyle = '#fff'; ctx.font = '18px sans-serif'
      ctx.fillText('平均色：rgb(' + r + ',' + g + ',' + b + ')  ' + hex, 72, h - 32)
    } },

  { id: 'img-histogram', name: '图片直方图', category: '图片', icon: 'chart', color: C,
    description: '在图片下方叠加深色面板，展示 RGB 三通道直方图分布。', keywords: ['直方图', '图片', '分析'], kind: 'image',
    process: (ctx, w, h) => {
      const hist = histogram(ctx, w, h)
      const ph = Math.min(160, Math.floor(h * 0.3))
      const panel = document.createElement('canvas'); panel.width = w; panel.height = h
      const pc = panel.getContext('2d')
      pc.drawImage(ctx.canvas, 0, 0)
      const top = h - ph
      pc.fillStyle = 'rgba(0,0,0,0.75)'; pc.fillRect(0, top, w, ph)
      const colors = ['#ef4444', '#22c55e', '#3b82f6']
      const channels = [hist.red, hist.green, hist.blue]
      const max = Math.max(1, ...channels.flat())
      channels.forEach((arr, ci) => {
        pc.fillStyle = colors[ci]; pc.globalAlpha = 0.6
        const bw = w / 256
        for (let i = 0; i < 256; i++) {
          const bh = (arr[i] / max) * (ph - 10)
          pc.fillRect(i * bw, h - bh, Math.ceil(bw), bh)
        }
      })
      pc.globalAlpha = 1
      ctx.clearRect(0, 0, w, h); ctx.drawImage(panel, 0, 0)
    } },

  { id: 'img-exposure-check', name: '图片曝光检查器', category: '图片', icon: 'sun', color: C,
    description: '分析图片过曝与欠曝像素比例，辅助判断曝光是否合理。', keywords: ['曝光', '过曝', '欠曝', '图片'], kind: 'image',
    process: (ctx, w, h) => {
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      let dark = 0, bright = 0
      const n = w * h
      for (let i = 0; i < d.length; i += 4) {
        const L = luma(d[i], d[i + 1], d[i + 2])
        if (L < 16) dark++
        if (L > 240) bright++
      }
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, h - 70, w, 70)
      ctx.fillStyle = '#fff'; ctx.font = '18px sans-serif'
      ctx.fillText('欠曝像素：' + (dark / n * 100).toFixed(1) + '%    过曝像素：' + (bright / n * 100).toFixed(1) + '%', 12, h - 38)
      ctx.fillText('提示：过曝 > 5% 或欠曝 > 10% 需留意', 12, h - 14)
    } },

  { id: 'img-blur-detect', name: '图片模糊度检测器', category: '图片', icon: 'search', color: C,
    description: '用拉普拉斯方差估算图片清晰度，判断是否失焦模糊。', keywords: ['模糊度', '清晰度', '图片'], kind: 'image',
    process: (ctx, w, h) => {
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      let sum = 0, sq = 0, count = 0
      const lum = (x, y) => {
        const i = (y * w + x) * 4
        return luma(d[i], d[i + 1], d[i + 2])
      }
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const v = -4 * lum(x, y) + lum(x - 1, y) + lum(x + 1, y) + lum(x, y - 1) + lum(x, y + 1)
        sum += v; sq += v * v; count++
      }
      const variance = count ? sq / count - (sum / count) ** 2 : 0
      const verdict = variance < 100 ? '偏模糊' : variance < 500 ? '一般' : '较清晰'
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, h - 60, w, 60)
      ctx.fillStyle = '#fff'; ctx.font = '18px sans-serif'
      ctx.fillText('清晰度评分（拉普拉斯方差）：' + variance.toFixed(0) + ' → ' + verdict, 12, h - 22)
    } },

  { id: 'img-color-count', name: '图片颜色数量统计', category: '图片', icon: 'palette', color: C,
    description: '统计图片中不同颜色的数量，并估算主要颜色。', keywords: ['颜色数量', '主色', '图片'], kind: 'image',
    process: (ctx, w, h) => {
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      const seen = {}
      const step = 4
      let count = 0
      for (let i = 0; i < d.length; i += 4 * step) {
        const q = (d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)
        if (!seen[q]) { seen[q] = 1; count++ }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, h - 50, w, 50)
      ctx.fillStyle = '#fff'; ctx.font = '18px sans-serif'
      ctx.fillText('估算颜色数（量化后）：约 ' + count + ' 种', 12, h - 18)
    } },

  { id: 'img-transparency-check', name: '透明通道检查器', category: '图片', icon: 'image', color: C,
    description: '用在棋盘格背景上叠加图片的方式，检查透明通道。', keywords: ['透明', 'Alpha', '棋盘格', '图片'], kind: 'image',
    process: (ctx, w, h) => {
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h
      tmp.getContext('2d').drawImage(ctx.canvas, 0, 0)
      const cell = 16
      ctx.clearRect(0, 0, w, h)
      for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) {
        ctx.fillStyle = ((x / cell + y / cell) % 2 === 0) ? '#ddd' : '#fff'
        ctx.fillRect(x, y, cell, cell)
      }
      ctx.drawImage(tmp, 0, 0)
    } },

  { id: 'img-screenshot-beautify', name: '截图美化器', category: '图片', icon: 'wand', color: C,
    description: '给截图添加圆角、阴影和背景，适合分享展示。', keywords: ['截图', '美化', '阴影', '图片'], kind: 'image',
    controls: [
      { key: 'pad', label: '内边距', type: 'range', def: '40', min: 0, max: 120 },
      { key: 'bg', label: '背景色', type: 'color', def: '#1e293b' },
      { key: 'r', label: '圆角', type: 'range', def: '16', min: 0, max: 60 },
    ],
    process: (ctx, w, h, v) => {
      const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h
      tmp.getContext('2d').drawImage(ctx.canvas, 0, 0)
      ctx.fillStyle = v.bg; ctx.fillRect(0, 0, w, h)
      ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 30
      ctx.fillStyle = '#fff'
      const roundRect = (x, y, ww, hh, r) => {
        ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + ww, y, x + ww, y + hh, r)
        ctx.arcTo(x + ww, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r)
        ctx.arcTo(x, y, x + ww, y, r); ctx.closePath()
      }
      roundRect(0, 0, w, h, Number(v.r) || 16); ctx.fill(); ctx.shadowBlur = 0
      ctx.drawImage(tmp, 0, 0)
    } },

  { id: 'img-parallax-jitter', name: '视差抖动动画', category: '图片', icon: 'bolt', color: C,
    description: '预览图层的红蓝通道错位抖动（故障风）效果。', keywords: ['视差', '抖动', '故障', '图片'], kind: 'image',
    controls: [{ key: 'offset', label: '错位像素', type: 'range', def: '8', min: 0, max: 40 }],
    process: (ctx, w, h, v) => {
      const off = Number(v.offset) || 8
      const img = ctx.getImageData(0, 0, w, h)
      const d = img.data
      const src = new Uint8ClampedArray(d)
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4
        const xr = Math.max(0, x - off), xb = Math.min(w - 1, x + off)
        d[i] = src[(y * w + xr) * 4]
        d[i + 2] = src[(y * w + xb) * 4 + 2]
      }
      ctx.putImageData(img, 0, 0)
    } },
]
