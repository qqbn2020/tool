// 第十四批：图形生成类（分类9-10），基于 SvgGenTool
const C = '#f43f5e'

export const tools = [
  { id: 'gfx-identicon', name: 'Identicon 生成器', category: '图片', icon: 'grip', color: C,
    description: '根据任意字符串生成对称的几何头像图案（Identicon）。', keywords: ['Identicon', '头像', '图案', '生成'], kind: 'svgg',
    controls: [
      { key: 'seed', label: '种子字符串', type: 'text', def: 'ToolHub' },
      { key: 'n', label: '网格数', type: 'range', def: '5', min: 3, max: 9 },
      { key: 'color', label: '主色', type: 'color', def: '#6366f1' },
    ],
    build: (v) => {
      let h = 0
      const seed = v.seed || 'a'
      for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
      const n = Number(v.n) || 5
      const cell = 400 / n
      let rects = ''
      for (let y = 0; y < n; y++) for (let x = 0; x <= Math.floor(n / 2); x++) {
        h = (h * 1103515245 + 12345) >>> 0
        if (h % 2 === 0) {
          rects += '<rect x="' + (x * cell) + '" y="' + (y * cell) + '" width="' + cell + '" height="' + cell + '" fill="' + v.color + '"/>'
          if (x !== Math.floor(n / 2) || n % 2 === 1) rects += '<rect x="' + ((n - 1 - x) * cell) + '" y="' + (y * cell) + '" width="' + cell + '" height="' + cell + '" fill="' + v.color + '"/>'
        }
      }
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="100%" style="max-width:400px"><rect width="400" height="400" fill="#f1f5f9"/>' + rects + '</svg>'
    } },

  { id: 'gfx-gradient', name: 'SVG 渐变背景生成器', category: '图片', icon: 'palette', color: C,
    description: '生成双色线性渐变背景 SVG。', keywords: ['渐变', '背景', 'SVG'], kind: 'svgg',
    controls: [
      { key: 'c1', label: '起始色', type: 'color', def: '#6366f1' },
      { key: 'c2', label: '结束色', type: 'color', def: '#ec4899' },
      { key: 'angle', label: '角度', type: 'range', def: '135', min: 0, max: 360 },
    ],
    build: (v) => {
      const a = (Number(v.angle) - 90) * Math.PI / 180
      const x1 = (50 - Math.cos(a) * 50).toFixed(1), y1 = (50 - Math.sin(a) * 50).toFixed(1)
      const x2 = (50 + Math.cos(a) * 50).toFixed(1), y2 = (50 + Math.sin(a) * 50).toFixed(1)
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="100%"><defs><linearGradient id="g" x1="' + x1 + '%" y1="' + y1 + '%" x2="' + x2 + '%" y2="' + y2 + '%"><stop offset="0%" stop-color="' + v.c1 + '"/><stop offset="100%" stop-color="' + v.c2 + '"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/></svg>'
    } },

  { id: 'gfx-grid-bg', name: '网格背景生成器', category: '图片', icon: 'grip', color: C,
    description: '生成可定制的网格背景 SVG。', keywords: ['网格', '背景', 'SVG'], kind: 'svgg',
    controls: [
      { key: 'size', label: '网格大小', type: 'range', def: '40', min: 10, max: 100 },
      { key: 'bg', label: '背景色', type: 'color', def: '#ffffff' },
      { key: 'line', label: '线条色', type: 'color', def: '#cbd5e1' },
    ],
    build: (v) => {
      const s = Number(v.size) || 40
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="100%"><defs><pattern id="p" width="' + s + '" height="' + s + '" patternUnits="userSpaceOnUse"><path d="M ' + s + ' 0 L 0 0 0 ' + s + '" fill="none" stroke="' + v.line + '" stroke-width="1"/></pattern></defs><rect width="400" height="300" fill="' + v.bg + '"/><rect width="400" height="300" fill="url(#p)"/></svg>'
    } },

  { id: 'gfx-dots', name: '波点/圆点背景生成器', category: '图片', icon: 'grip', color: C,
    description: '生成规则圆点图案背景 SVG。', keywords: ['波点', '圆点', '背景', 'SVG'], kind: 'svgg',
    controls: [
      { key: 'size', label: '间距', type: 'range', def: '30', min: 10, max: 80 },
      { key: 'r', label: '圆点半径', type: 'range', def: '3', min: 1, max: 15 },
      { key: 'color', label: '圆点色', type: 'color', def: '#94a3b8' },
    ],
    build: (v) => {
      const s = Number(v.size) || 30
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="100%"><defs><pattern id="p" width="' + s + '" height="' + s + '" patternUnits="userSpaceOnUse"><circle cx="' + (s / 2) + '" cy="' + (s / 2) + '" r="' + (Number(v.r) || 3) + '" fill="' + v.color + '"/></pattern></defs><rect width="400" height="300" fill="#fff"/><rect width="400" height="300" fill="url(#p)"/></svg>'
    } },

  { id: 'gfx-avatar-initials', name: '文字头像生成器', category: '图片', icon: 'font', color: C,
    description: '根据文字生成圆形首字母头像 SVG。', keywords: ['头像', '首字母', 'SVG'], kind: 'svgg',
    controls: [
      { key: 'text', label: '文字', type: 'text', def: 'TH' },
      { key: 'bg', label: '背景色', type: 'color', def: '#6366f1' },
      { key: 'fg', label: '文字色', type: 'color', def: '#ffffff' },
    ],
    build: (v) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="100%" style="max-width:200px"><circle cx="100" cy="100" r="100" fill="' + v.bg + '"/><text x="100" y="100" text-anchor="middle" dominant-baseline="central" font-family="sans-serif" font-size="80" font-weight="bold" fill="' + v.fg + '">' + (v.text || '?').slice(0, 2) + '</text></svg>' },

  { id: 'gfx-wave-divider', name: '波浪分隔线生成器', category: '图片', icon: 'image', color: C,
    description: '生成 SVG 波浪形分隔线。', keywords: ['波浪', '分隔线', 'SVG'], kind: 'svgg',
    controls: [
      { key: 'color', label: '波浪色', type: 'color', def: '#6366f1' },
      { key: 'h', label: '波高', type: 'range', def: '20', min: 5, max: 60 },
    ],
    build: (v) => {
      const h = Number(v.h) || 20
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 80" width="100%" preserveAspectRatio="none"><path d="M0 40 Q 50 ' + (40 - h) + ' 100 40 T 200 40 T 300 40 T 400 40 L400 80 L0 80 Z" fill="' + v.color + '"/></svg>'
    } },

  { id: 'gfx-badge', name: '徽章/标签生成器', category: '图片', icon: 'star', color: C,
    description: '生成带文字的 SVG 徽章标签。', keywords: ['徽章', '标签', 'Badge', 'SVG'], kind: 'svgg',
    controls: [
      { key: 'left', label: '左侧文字', type: 'text', def: 'status' },
      { key: 'right', label: '右侧文字', type: 'text', def: 'passing' },
      { key: 'color', label: '右侧底色', type: 'color', def: '#4ade80' },
    ],
    build: (v) => {
      const l = v.left || 'label', r = v.right || 'value'
      const lw = l.length * 8 + 20, rw = r.length * 8 + 20
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (lw + rw) + ' 28" width="100%" style="max-width:' + (lw + rw) + 'px"><rect width="' + lw + '" height="28" fill="#555"/><rect x="' + lw + '" width="' + rw + '" height="28" fill="' + v.color + '"/><text x="' + (lw / 2) + '" y="19" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#fff">' + l + '</text><text x="' + (lw + rw / 2) + '" y="19" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#fff">' + r + '</text></svg>'
    } },

  { id: 'gfx-qr-art', name: '二维码艺术版式', category: '图片', icon: 'grip', color: C,
    description: '提示：彩色二维码生成请使用「二维码生成器」；本工具生成装饰边框 SVG。', keywords: ['二维码', '艺术', '边框', 'SVG'], kind: 'svgg',
    controls: [
      { key: 'text', label: '装饰文字', type: 'text', def: 'SCAN ME' },
      { key: 'color', label: '边框色', type: 'color', def: '#6366f1' },
    ],
    build: (v) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 460" width="100%" style="max-width:400px"><rect width="400" height="460" rx="24" fill="#fff" stroke="' + v.color + '" stroke-width="6"/><rect x="40" y="40" width="320" height="320" fill="#f1f5f9" stroke="' + v.color + '" stroke-width="3"/><text x="200" y="410" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="bold" fill="' + v.color + '">' + (v.text || '') + '</text></svg>' },
]
