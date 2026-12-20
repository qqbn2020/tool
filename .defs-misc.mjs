// 第六批：颜色 + 字体排版 + 地理天文 + 无障碍 + 隐私 + 杂项生成器
const C = '#f43f5e'
export const tools = [
  // ===== 三十三 颜色工具（计算/查询类） =====
  { id: 'color-mix', name: '颜色混合器', category: '开发', icon: 'palette', color: '#06b6d4', description: '按比例混合两种颜色并输出多种格式。', keywords: ['颜色', '混合', 'RGB', '调色'], kind: 'custom', source: `import { useMemo, useState } from 'react'
import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'

const hex2rgb = (h: string): [number, number, number] => {
  const s = h.replace('#', '')
  const v = s.length === 3 ? s.split('').map((c) => c + c).join('') : s
  return [parseInt(v.slice(0, 2), 16) || 0, parseInt(v.slice(2, 4), 16) || 0, parseInt(v.slice(4, 6), 16) || 0]
}
const compute: CalcToolProps['compute'] = (v, raw) => {
  const a = hex2rgb(raw.a), b = hex2rgb(raw.b), t = Math.max(0, Math.min(1, v.t / 100))
  const mix = [0, 1, 2].map((i) => Math.round(a[i] * (1 - t) + b[i] * t))
  const hex = '#' + mix.map((x) => x.toString(16).padStart(2, '0')).join('')
  return { rows: [['颜色 A', raw.a], ['颜色 B', raw.b], ['混合比例(B)', t * 100 + '%'], ['RGB', mix.join(', ')], ['HEX', hex]], chips: [hex] }
}
export default function Tool() {
  const fields: CalcToolProps['fields'] = [
    { key: 'a', label: '颜色 A (HEX)', def: '#FF0000' },
    { key: 'b', label: '颜色 B (HEX)', def: '#0000FF' },
    { key: 't', label: 'B 的比例 (%)', def: '50' },
  ]
  return <CalcTool description='按比例混合两种颜色并输出多种格式。' fields={fields} compute={compute} />
}` },
  { id: 'alpha-blend', name: '透明度混合器', category: '开发', icon: 'palette', color: '#06b6d4', description: '计算半透明前景叠加到背景上的实际颜色。', keywords: ['透明度', '混合', 'Alpha', '颜色'], kind: 'calc',
    fields: [{ key: 'fgR', label: '前景 R', def: '255' }, { key: 'fgG', label: '前景 G', def: '0' }, { key: 'fgB', label: '前景 B', def: '0' }, { key: 'alpha', label: '不透明度', def: '0.5' }, { key: 'bgR', label: '背景 R', def: '255' }, { key: 'bgG', label: '背景 G', def: '255' }, { key: 'bgB', label: '背景 B', def: '255' }],
    compute: (v) => {
      const a = Math.max(0, Math.min(1, v.alpha))
      const mix = [v.fgR, v.fgG, v.fgB].map((f, i) => Math.round(f * a + [v.bgR, v.bgG, v.bgB][i] * (1 - a)))
      const hex = '#' + mix.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')
      return { rows: [['前景色', `rgb(${v.fgR},${v.fgG},${v.fgB})`], ['背景色', `rgb(${v.bgR},${v.bgG},${v.bgB})`], ['不透明度', String(a)], ['结果 RGB', mix.join(', ')], ['结果 HEX', hex]], chips: [hex] }
    } },
  { id: 'color-name', name: '颜色名称查询器', category: '开发', icon: 'palette', color: '#06b6d4', description: '由 HEX 色值查最接近的中文颜色名。', keywords: ['颜色名', '查询', 'HEX', '色值'], kind: 'custom', source: `import { useState } from 'react'
import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
const COLORS: Record<string, string> = {
  '#FF0000': '红', '#00FF00': '绿', '#0000FF': '蓝', '#FFFF00': '黄', '#FF00FF': '品红', '#00FFFF': '青',
  '#000000': '黑', '#FFFFFF': '白', '#808080': '灰', '#FFA500': '橙', '#800080': '紫', '#A52A2A': '棕',
  '#FFC0CB': '粉红', '#008080': '青绿', '#000080': '藏青', '#7CFC00': '草绿', '#F5F5DC': '米色',
}
const compute: CalcToolProps['compute'] = (v, raw) => {
  const q = raw.hex.trim().toUpperCase()
  const direct = COLORS[q]
  if (direct) return { rows: [['输入', q], ['颜色名', direct]], chips: [direct] }
  const h = q.replace('#', '')
  const r = parseInt(h.slice(0,2),16) || 0, g = parseInt(h.slice(2,4),16) || 0, b = parseInt(h.slice(4,6),16) || 0
  const names = ['红','绿','蓝','黄','品红','青','黑','白','灰','橙','紫','棕','粉红']
  const refs = [[255,0,0],[0,255,0],[0,0,255],[255,255,0],[255,0,255],[0,255,255],[0,0,0],[255,255,255],[128,128,128],[255,165,0],[128,0,128],[165,42,42],[255,192,203]]
  let bi = 0, bd = Infinity
  refs.forEach((c, i) => { const d = (c[0]-r)**2 + (c[1]-g)**2 + (c[2]-b)**2; if (d < bd) { bd = d; bi = i } })
  return { rows: [['输入', q], ['RGB', r+','+g+','+b], ['最接近', names[bi]], ['色差', String(Math.round(Math.sqrt(bd)))]], chips: [names[bi]] }
}
export default function Tool() {
  const fields: CalcToolProps['fields'] = [{ key: 'hex', label: 'HEX 色值', def: '#FF4500' }]
  return <CalcTool description='由 HEX 色值查最接近的中文颜色名。' fields={fields} compute={compute} />
}` },
  { id: 'dark-mode-derive', name: '深色模式转换器', category: '开发', icon: 'moon', color: '#06b6d4', description: '由浅色配色推导对应的深色版本。', keywords: ['深色模式', '暗色', '配色', '转换'], kind: 'custom', source: `import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
const hex2rgb = (h: string): [number, number, number] => {
  const s = h.replace('#', ''); const v = s.length === 3 ? s.split('').map((c) => c + c).join('') : s
  return [parseInt(v.slice(0,2),16) || 0, parseInt(v.slice(2,4),16) || 0, parseInt(v.slice(4,6),16) || 0]
}
const compute: CalcToolProps['compute'] = (v, raw) => {
  const [r, g, b] = hex2rgb(raw.hex)
  const lum = 0.299 * r + 0.587 * g + 0.114 * b
  const inv = (x: number) => Math.round(255 - x * 0.85)
  const dark = lum > 128 ? [inv(r), inv(g), inv(b)] : [r, g, b]
  const hex = '#' + dark.map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')).join('')
  return { rows: [['原色', raw.hex], ['亮度', String(Math.round(lum))], ['推导深色', hex], ['建议', lum > 128 ? '原色偏亮，已反相' : '原色已较暗']], chips: [hex] }
}
export default function Tool() {
  const fields: CalcToolProps['fields'] = [{ key: 'hex', label: '浅色 HEX', def: '#FFFFFF' }]
  return <CalcTool description='由浅色配色推导对应的深色版本。' fields={fields} compute={compute} />
}` },
  { id: 'color-palette-export', name: '色卡导出器', category: '开发', icon: 'palette', color: '#06b6d4', description: '把一组颜色导出为 CSS 变量、JSON 等格式。', keywords: ['色卡', '导出', 'CSS变量', '配色'], kind: 'text',
    fields: [{ key: 'fmt', label: '格式', def: 'css', options: [{ value: 'css', label: 'CSS 变量' }, { value: 'json', label: 'JSON' }, { value: 'scss', label: 'SCSS' }] }],
    transform: (text, v) => {
      const colors = text.split(/\r?\n/).map((x) => x.trim()).filter((x) => x).map((x, i) => [i, x])
      if (v.fmt === 'json') return JSON.stringify(colors.map(([i, c]) => ({ name: 'color' + i, value: c })), null, 2)
      if (v.fmt === 'scss') return colors.map(([i, c]) => `$color-${i}: ${c};`).join('\n')
      return ':root {\n' + colors.map(([i, c]) => `  --color-${i}: ${c};`).join('\n') + '\n}'
    }, placeholder: '每行一个颜色，如 #FF0000' },
  { id: 'traditional-colors', name: '中国传统色查询', category: '开发', icon: 'palette', color: '#06b6d4', description: '查询常见中国传统色的色值。', keywords: ['中国传统色', '色值', '查询', '国风'], kind: 'text',
    transform: (text) => {
      const colors = { '朱红': '#FF4C00', '胭脂': '#9D2933', '绛紫': '#8C4356', '秋香': '#D9B611', '藤黄': '#FFB61E', '竹青': '#789262', '松花': '#BCE672', '天青': '#2E5C6E', '靛蓝': '#177CB0', '月白': '#D6ECF0', '象牙': '#FFFFF0', '玄色': '#622A1D' }
      const q = text.trim()
      if (!q) return Object.entries(colors).map(([n, c]) => `${n}\t${c}`).join('\n')
      return q.split(/[\s,]+/).map((n) => `${n}\t${colors[n] || '未收录'}`).join('\n')
    } },
  { id: 'material-colors', name: '材质色彩参考', category: '开发', icon: 'palette', color: '#06b6d4', description: '常见材质的参考配色表。', keywords: ['材质', '配色', '参考', '设计'], kind: 'text',
    transform: () => `木材: #C19A6B #8B5A2B #654321\n金属: #C0C0C0 #808080 #A9A9A9 #FFD700\n纸张: #FFFDD0 #F5F5DC #FAF0E6\n石材: #808080 #696969 #D3D3D3\n布料: #F0F8FF #FFB6C1 #98FB98\n皮革: #8B4513 #A0522D #D2691E\n陶瓷: #FFFFFF #F0F0F0 #E0FFFF\n塑料: #FF69B4 #00CED1 #FFD700` },

  // ===== 三十四 字体与排版（CSS 生成 / 演示） =====
  { id: 'line-height', name: '行高与字距调试器', category: '开发', icon: 'font', color: '#06b6d4', description: '生成 line-height 与 letter-spacing 的 CSS。', keywords: ['行高', '字距', 'CSS', '排版'], kind: 'text',
    fields: [{ key: 'lh', label: '行高', def: '1.6' }, { key: 'ls', label: '字距(px)', def: '0.5' }],
    transform: (text, v) => `.text {\n  line-height: ${v.lh};\n  letter-spacing: ${v.ls}px;\n}\n\n/* 预览文字 */\n${text || '示例文本 Example Text'}` },
  { id: 'text-shadow', name: '艺术字生成器', category: '开发', icon: 'font', color: '#06b6d4', description: '生成文字阴影与描边效果 CSS。', keywords: ['艺术字', '阴影', '描边', 'CSS'], kind: 'text',
    fields: [{ key: 'color', label: '阴影色', def: '#000000' }, { key: 'x', label: 'X 偏移', def: '2' }, { key: 'y', label: 'Y 偏移', def: '2' }],
    transform: (text, v) => `.art-text {\n  text-shadow: ${v.x}px ${v.y}px 4px ${v.color};\n  font-weight: bold;\n  font-size: 2em;\n}\n\n/* 描边效果 */\n.stroke {\n  -webkit-text-stroke: 1px ${v.color};\n  color: transparent;\n}\n\n预览: ${text || 'Art Text'}` },
  { id: 'first-letter', name: '首字下沉生成器', category: '开发', icon: 'font', color: '#06b6d4', description: '生成 CSS 首字下沉效果。', keywords: ['首字下沉', 'drop cap', 'CSS', '排版'], kind: 'text',
    fields: [{ key: 'size', label: '字号(em)', def: '3' }],
    transform: (text, v) => `p::first-letter {\n  float: left;\n  font-size: ${v.size}em;\n  line-height: 1;\n  margin-right: 0.1em;\n  font-weight: bold;\n}\n\n预览段落:\n${text || '这是一个首字下沉的排版示例段落。'}` },
  { id: 'text-art', name: '文字排版生成器', category: '开发', icon: 'font', color: '#06b6d4', description: '生成竖排、弧形等文字排版 CSS。', keywords: ['排版', '竖排', 'CSS', '文字'], kind: 'text',
    fields: [{ key: 'mode', label: '排版方式', def: 'vertical', options: [{ value: 'vertical', label: '竖排' }, { value: 'circle', label: '环形' }] }],
    transform: (text, v) => v.mode === 'vertical'
      ? `.vertical-text {\n  writing-mode: vertical-rl;\n  text-orientation: upright;\n  letter-spacing: 0.2em;\n}\n\n预览:\n${text || '中文竖排排版'}`
      : `.circle-text {\n  writing-mode: vertical-rl;\n  transform: rotate(180deg);\n  border-radius: 50%;\n}\n\n注: 复杂环形文字建议使用 SVG textPath。` },
  { id: 'adaptive-font', name: '字号阶梯生成器', category: '开发', icon: 'font', color: '#06b6d4', description: '生成响应式字号阶梯 CSS。', keywords: ['字号', '阶梯', '响应式', 'clamp'], kind: 'text',
    fields: [{ key: 'base', label: '基础字号(px)', def: '16' }, { key: 'scale', label: '缩放比例', def: '1.25' }],
    transform: (text, v) => {
      const b = Number(v.base), s = Number(v.scale)
      const sizes = [0.64, 0.8, 1, 1.25, 1.563, 1.953, 2.441].map((x) => (b * x).toFixed(1))
      return `/* 字号阶梯 (base=${b}px, scale=${s}) */\n--text-xs: ${sizes[0]}px;\n--text-sm: ${sizes[1]}px;\n--text-base: ${sizes[2]}px;\n--text-lg: ${sizes[3]}px;\n--text-xl: ${sizes[4]}px;\n--text-2xl: ${sizes[5]}px;\n--text-3xl: ${sizes[6]}px;\n\n/* 响应式 clamp */\n--fluid: clamp(${sizes[2]}px, 1rem + 0.5vw, ${sizes[5]}px);`
    } },
  { id: 'font-stack', name: '字体栈生成器', category: '开发', icon: 'font', color: '#06b6d4', description: '按用途生成跨平台字体栈 CSS。', keywords: ['字体栈', 'font-family', 'CSS', '跨平台'], kind: 'text',
    transform: () => `/* 系统 UI */\nfont-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif;\n\n/* 中文无衬线 */\nfont-family: -apple-system, 'PingFang SC', 'Microsoft YaHei', 'Source Han Sans SC', sans-serif;\n\n/* 中文衬线 */\nfont-family: 'Songti SC', 'SimSun', 'Source Han Serif SC', serif;\n\n/* 等宽代码 */\nfont-family: 'SF Mono', Consolas, 'Liberation Mono', Menlo, monospace;` },

  // ===== 三十九 地理天文（计算类） =====
  { id: 'latlon-convert', name: '经纬度换算器', category: '数学', icon: 'ruler', color: '#6366f1', description: '度分秒与十进制经纬度互转。', keywords: ['经纬度', '度分秒', '换算', '坐标'], kind: 'text',
    transform: (text) => {
      const dms2dec = (d, m, s) => d + m / 60 + s / 3600
      return text.split(/\r?\n/).filter((x) => x.trim()).map((line) => {
        const m = line.match(/(\d+)[°d]\s*(\d+)[′']?\s*([\d.]+)[″"]?\s*([NSEW])?/i)
        if (m) { const dec = dms2dec(Number(m[1]), Number(m[2]), Number(m[3])); return `${line} → ${dec.toFixed(6)}°${m[4] || ''}` }
        const dec = Number(line.trim())
        if (Number.isFinite(dec)) {
          const d = Math.floor(Math.abs(dec)), mi = Math.floor((Math.abs(dec) - d) * 60), s = ((Math.abs(dec) - d) * 60 - mi) * 60
          return `${dec} → ${d}°${mi}′${s.toFixed(2)}″`
        }
        return line + ' → 无法解析'
      }).join('\n')
    } },
  { id: 'haversine', name: '两点距离计算器', category: '数学', icon: 'ruler', color: '#6366f1', description: '按经纬度算两点球面距离(Haversine)。', keywords: ['距离', '经纬度', 'Haversine', '球面'], kind: 'calc',
    fields: [{ key: 'lat1', label: '点1 纬度', def: '39.9042' }, { key: 'lon1', label: '点1 经度', def: '116.4074' }, { key: 'lat2', label: '点2 纬度', def: '31.2304' }, { key: 'lon2', label: '点2 经度', def: '121.4737' }],
    compute: (v) => {
      const R = 6371, rad = (x) => x * Math.PI / 180
      const dLat = rad(v.lat2 - v.lat1), dLon = rad(v.lon2 - v.lon1)
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(v.lat1)) * Math.cos(rad(v.lat2)) * Math.sin(dLon / 2) ** 2
      const d = 2 * R * Math.asin(Math.sqrt(a))
      return { rows: [['球面距离', f2(d) + ' km'], ['约合', f2(d * 1000) + ' m'], ['英里', f2(d * 0.621371) + ' mi']], chips: [f2(d) + ' km'] }
    } },
  { id: 'coord-transform', name: '坐标系统转换', category: '开发', icon: 'code', color: '#06b6d4', description: 'WGS84、GCJ02、BD09 坐标互转。', keywords: ['坐标', 'WGS84', 'GCJ02', 'BD09', '纠偏'], kind: 'custom', source: `import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
const outOfChina = (lng: number, lat: number) => !(lng > 73.66 && lng < 135.05 && lat > 3.86 && lat < 53.55)
const transformLat = (x: number, y: number) => { let r = -100 + 2*x + 3*y + 0.2*y*y + 0.1*x*y + 0.2*Math.sqrt(Math.abs(x)); r += (20*Math.sin(6*x*Math.PI) + 20*Math.sin(2*x*Math.PI))*2/3; r += (20*Math.sin(y*Math.PI) + 40*Math.sin(y/3*Math.PI))*2/3; r += (160*Math.sin(y/12*Math.PI) + 320*Math.sin(y*Math.PI/30))*2/3; return r }
const transformLng = (x: number, y: number) => { let r = 300 + x + 2*y + 0.1*x*x + 0.1*x*y + 0.1*Math.sqrt(Math.abs(x)); r += (20*Math.sin(6*x*Math.PI) + 20*Math.sin(2*x*Math.PI))*2/3; r += (20*Math.sin(x*Math.PI) + 40*Math.sin(x/3*Math.PI))*2/3; r += (150*Math.sin(x/12*Math.PI) + 300*Math.sin(x/30*Math.PI))*2/3; return r }
const wgs2gcj = (lng: number, lat: number): [number, number] => {
  if (outOfChina(lng, lat)) return [lng, lat]
  const a = 6378245.0, ee = 0.00669342162296594323
  let dLat = transformLat(lng - 105.0, lat - 35.0), dLng = transformLng(lng - 105.0, lat - 35.0)
  const radLat = lat / 180.0 * Math.PI
  let magic = Math.sin(radLat); magic = 1 - ee * magic * magic
  const sqrtMagic = Math.sqrt(magic)
  dLat = (dLat * 180.0) / ((a * (1 - ee)) / (magic * sqrtMagic) * Math.PI)
  dLng = (dLng * 180.0) / (a / sqrtMagic * Math.cos(radLat) * Math.PI)
  return [lng + dLng, lat + dLat]
}
const compute: CalcToolProps['compute'] = (v, raw) => {
  const lng = v.lng, lat = v.lat
  let gcj: [number, number], bd: [number, number], wgs: [number, number]
  if (raw.from === 'wgs84') { gcj = wgs2gcj(lng, lat); wgs = [lng, lat] }
  else if (raw.from === 'gcj02') { gcj = [lng, lat]; wgs = [lng - (wgs2gcj(lng, lat)[0] - lng), lat - (wgs2gcj(lng, lat)[1] - lat)] }
  else { const x = lng - 0.0065, y = lat - 0.006; gcj = wgs2gcj(x, y); wgs = [x - (wgs2gcj(x,y)[0]-x), y - (wgs2gcj(x,y)[1]-y)] }
  bd = [gcj[0] + 0.0065 + 0.02*Math.sin(gcj[1]*Math.PI*3000/180)*Math.cos(gcj[0]*Math.PI*3000/180), gcj[1] + 0.006 + 0.02*Math.sin(gcj[0]*Math.PI*3000/180)*Math.cos(gcj[1]*Math.PI*3000/180)]
  return { rows: [['WGS84', wgs.map((x)=>x.toFixed(6)).join(', ')], ['GCJ02(高德/腾讯)', gcj.map((x)=>x.toFixed(6)).join(', ')], ['BD09(百度)', bd.map((x)=>x.toFixed(6)).join(', ')]], notes: 'GCJ02→WGS84 与 BD09→GCJ02 采用近似逆变换，仅供一般参考。' }
}
export default function Tool() {
  const fields: CalcToolProps['fields'] = [
    { key: 'lng', label: '经度', def: '116.3974' },
    { key: 'lat', label: '纬度', def: '39.9093' },
    { key: 'from', label: '输入坐标系', def: 'wgs84', options: [{ value: 'wgs84', label: 'WGS84(GPS)' }, { value: 'gcj02', label: 'GCJ02(高德/腾讯)' }, { value: 'bd09', label: 'BD09(百度)' }] },
  ]
  return <CalcTool description='WGS84、GCJ02、BD09 坐标互转。' fields={fields} compute={compute} />
}` },
  { id: 'altitude-pressure', name: '海拔与气压换算器', category: '数学', icon: 'chart', color: '#6366f1', description: '由气压估算海拔或反向换算。', keywords: ['海拔', '气压', '换算', '高度'], kind: 'calc',
    fields: [{ key: 'val', label: '数值', def: '1013.25' }, { key: 'mode', label: '输入', def: 'hpa', options: [{ value: 'hpa', label: '气压(hPa)' }, { value: 'alt', label: '海拔(m)' }] }],
    compute: (v, raw) => {
      if (raw.mode === 'alt') { const p = 1013.25 * Math.pow(1 - 2.25577e-5 * v.val, 5.25588); return { rows: [['海拔', v.val + ' m'], ['估算气压', f2(p) + ' hPa']], chips: [f2(p) + ' hPa'] } }
      const alt = 44330 * (1 - Math.pow(v.val / 1013.25, 1 / 5.25588))
      return { rows: [['气压', v.val + ' hPa'], ['估算海拔', f2(alt) + ' m']], chips: [f2(alt) + ' m'] }
    } },
  { id: 'telescope-fov', name: '天文望远镜视场计算器', category: '数学', icon: 'search', color: '#6366f1', description: '由焦距与目镜算放大倍率与真实视场。', keywords: ['望远镜', '视场', '焦距', '放大倍率'], kind: 'calc',
    fields: [{ key: 'f', label: '主镜焦距', def: '1000', unit: 'mm' }, { key: 'e', label: '目镜焦距', def: '10', unit: 'mm' }, { key: 'af', label: '目镜视场', def: '50', unit: '°' }],
    compute: (v) => {
      const mag = v.f / v.e, tf = v.af / mag
      return { rows: [['放大倍率', f2(mag) + '×'], ['真实视场', f2(tf) + '°'], ['月面占比', pct(tf / 0.5, 1)]], chips: [f2(mag) + '×'] }
    } },
  { id: 'country-info', name: '国家与地区信息表', category: '生活', icon: 'database', color: '#be185d', description: '查询常见国家与地区的首都、货币、时区。', keywords: ['国家', '地区', '首都', '货币', '时区'], kind: 'text',
    transform: (text) => {
      const db = { '中国': ['北京', 'CNY', 'UTC+8'], '日本': ['东京', 'JPY', 'UTC+9'], '美国': ['华盛顿', 'USD', 'UTC-5~8'], '英国': ['伦敦', 'GBP', 'UTC+0'], '法国': ['巴黎', 'EUR', 'UTC+1'], '德国': ['柏林', 'EUR', 'UTC+1'], '韩国': ['首尔', 'KRW', 'UTC+9'], '新加坡': ['新加坡', 'SGD', 'UTC+8'], '印度': ['新德里', 'INR', 'UTC+5:30'], '澳大利亚': ['堪培拉', 'AUD', 'UTC+10'] }
      const q = text.trim()
      if (!q) return '国家/地区\t首都\t货币\t时区\n' + Object.entries(db).map(([n, v]) => `${n}\t${v.join('\t')}`).join('\n')
      return q.split(/[\s,]+/).map((n) => db[n] ? `${n}\t${db[n].join('\t')}` : `${n}\t未收录`).join('\n')
    } },

  // ===== 四十三 无障碍与可用性 =====
  { id: 'contrast-audit', name: '字号与可读性检查', category: '开发', icon: 'check', color: '#06b6d4', description: '检查文字字号与行高是否达标。', keywords: ['可读性', '字号', '行高', '无障碍'], kind: 'calc',
    fields: [{ key: 'size', label: '字号(px)', def: '16' }, { key: 'lh', label: '行高倍数', def: '1.5' }],
    compute: (v) => {
      const sizeOk = v.size >= 16, lhOk = v.lh >= 1.5
      return { rows: [['字号', v.size + 'px'], ['字号达标(≥16px)', sizeOk ? '是' : '否'], ['行高', String(v.lh)], ['行高达标(≥1.5)', lhOk ? '是' : '否'], ['综合', sizeOk && lhOk ? '可读性良好' : '建议调整']], chips: [sizeOk && lhOk ? '达标' : '待改进'] }
    } },
  { id: 'alt-reminder', name: '替代文本提醒器', category: '开发', icon: 'image', color: '#06b6d4', description: '检查 HTML 中图片是否缺少 alt 属性。', keywords: ['alt', '图片', '无障碍', '检查'], kind: 'text',
    transform: (text) => {
      const imgs = text.match(/<img\b[^>]*>/gi) || []
      const missing = imgs.filter((tag) => !/\balt\s*=/.test(tag))
      return `检测到 ${imgs.length} 个 <img> 标签\n缺少 alt: ${missing.length} 个\n\n${missing.length ? missing.slice(0, 20).join('\n') : '全部图片都有 alt 属性 ✓'}\n\n提示: 装饰性图片用 alt="" ，信息性图片用简洁描述。`
    } },
  { id: 'focus-order-demo', name: '焦点顺序检查器', category: '开发', icon: 'check', color: '#06b6d4', description: '列出可用键盘聚焦的 HTML 元素。', keywords: ['焦点', '键盘', 'Tab', '无障碍'], kind: 'text',
    transform: (text) => {
      const focusable = text.match(/<(a|button|input|select|textarea)\b[^>]*>/gi) || []
      return focusable.map((tag, i) => `${i + 1}. ${tag.slice(0, 100)}`).join('\n') || '未发现可聚焦元素\n\n提示: <a href>、<button>、<input> 等可聚焦；避免用 tabindex>0 打乱自然顺序。'
    } },
  { id: 'screenreader-preview', name: '屏幕阅读器文本预览', category: '开发', icon: 'file', color: '#06b6d4', description: '粗略模拟页面被朗读时的文本流。', keywords: ['屏幕阅读器', '朗读', '文本流', '无障碍'], kind: 'text',
    transform: (text) => text
      .replace(/<h([1-6])[^>]*>(.*?)<\/h\1>/gi, (_, n, t) => `\n[标题${n}] ${t.replace(/<[^>]+>/g, '')}\n`)
      .replace(/<img[^>]*alt=["']([^"']*)["'][^>]*>/gi, (_, a) => `[图片: ${a}]`)
      .replace(/<a[^>]*>(.*?)<\/a>/gi, (_, t) => `${t.replace(/<[^>]+>/g, '')} [链接]`)
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ').trim() },
  { id: 'large-text-preview', name: '大字模式预览器', category: '开发', icon: 'search', color: '#06b6d4', description: '生成大字模式 CSS 供预览。', keywords: ['大字模式', '字号', '预览', '无障碍'], kind: 'text',
    fields: [{ key: 'scale', label: '放大倍数', def: '1.5' }],
    transform: (text, v) => `/* 大字模式 */\nhtml { font-size: ${16 * Number(v.scale)}px; }\nbody { line-height: 1.7; }\n\n预览文本:\n${text || '这是大字模式下的文本预览效果。'}` },

  // ===== 四十四 隐私与本地数据（计算/生成类） =====
  { id: 'hidden-format-clean', name: '隐藏格式清除器', category: '文本', icon: 'wand', color: '#0ea5e9', description: '清除文本中的隐藏格式与不可见字符。', keywords: ['隐藏格式', '清除', '不可见字符', '纯文本'], kind: 'text',
    transform: (text) => {
      const cleaned = text.replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
      return `${cleaned}\n\n[已清除 ${text.length - cleaned.length} 个隐藏字符]`
    } },
  { id: 'clipboard-safe', name: '剪贴板安全工具', category: '安全', icon: 'shield', color: '#10b981', description: '清除复制内容中的隐藏格式与追踪参数。', keywords: ['剪贴板', '安全', '追踪参数', '清理'], kind: 'text',
    transform: (text) => {
      const cleaned = text
        .replace(/(utm_source|utm_medium|utm_campaign|utm_term|utm_content|fbclid|gclid)=[^&\s]+&?/g, '')
        .replace(/[\u200B-\u200F\u2060\uFEFF]/g, '')
        .replace(/[?&]$/, '')
      return `${cleaned}\n\n[已移除 UTM/fbclid/gclid 等追踪参数与隐藏字符]`
    } },
  { id: 'release-checklist', name: '发布前自查清单', category: '安全', icon: 'shield', color: '#10b981', description: '发布图片/文档前的安全自查项。', keywords: ['发布', '自查', '清单', '安全'], kind: 'text',
    transform: () => `发布前自查清单:\n\n□ 元数据: 是否含 GPS、作者、设备信息？\n□ 背景: 是否暴露住址、办公环境？\n□ 文字: 是否含敏感信息、内部代号？\n□ 人物: 是否获得肖像使用授权？\n□ 文件: 是否误带隐藏图层或批注？\n□ 链接: 是否含追踪参数？\n□ 水印: 是否需要加水印留痕？\n\n逐项确认。` },
  { id: 'fingerprint-check', name: '指纹暴露检查器', category: '安全', icon: 'fingerprint', color: '#10b981', description: '列出网站可能读取的浏览器指纹项。', keywords: ['指纹', '浏览器', '隐私', '暴露'], kind: 'text',
    transform: () => `网站可读取的浏览器特征（指纹来源）:\n\n1. User-Agent\n2. 屏幕分辨率与色深\n3. 时区\n4. 语言\n5. 字体列表\n6. Canvas 渲染指纹\n7. WebGL 渲染器信息\n8. AudioContext 指纹\n9. 硬件并发数 / 内存\n10. 插件列表\n\n减少暴露: 使用隐私浏览器、禁用第三方 Cookie、统一字体环境。` },

  // ===== 四十五 杂项生成器（文本型） =====
  { id: 'cn-name-gen', name: '中文名字生成器', category: '生活', icon: 'font', color: '#be185d', description: '按姓氏与用字随机生成中文姓名。', keywords: ['姓名', '中文名', '生成', '取名'], kind: 'text',
    fields: [{ key: 'n', label: '生成数量', def: '20' }],
    transform: (text, v) => {
      const surnames = '王李张刘陈杨黄赵吴周徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾'.split('')
      const chars = '伟芳娜秀英敏静丽强磊军洋勇艳杰娟涛明超秀霞平刚桂英建华文辉力俊峰建华'.split('')
      const out = []
      for (let i = 0; i < Math.min(Number(v.n), 200); i++) {
        const s = surnames[Math.floor(Math.random() * surnames.length)]
        out.push(s + (Math.random() > 0.3 ? chars[Math.floor(Math.random() * chars.length)] : '') + chars[Math.floor(Math.random() * chars.length)])
      }
      return out.join('  ')
    } },
  { id: 'nickname-gen', name: '网名/昵称生成器', category: '生活', icon: 'font', color: '#be185d', description: '组合形容词与名词生成网名。', keywords: ['网名', '昵称', '生成', '趣味'], kind: 'text',
    fields: [{ key: 'n', label: '生成数量', def: '20' }],
    transform: (text, v) => {
      const a = ['温柔的', '沉默的', '快乐的', '孤独的', '闪耀的', '遥远的', 'quiet', '深夜的', '微笑的', '追风的']
      const b = ['旅人', '星星', '猫咪', '风', '月亮', '小鹿', '少年', '云端', '海洋', '诗人']
      const out = []
      for (let i = 0; i < Math.min(Number(v.n), 200); i++) out.push(a[Math.floor(Math.random() * a.length)] + b[Math.floor(Math.random() * b.length)])
      return out.join('\n')
    } },
  { id: 'slogan-gen', name: 'Slogan 生成器', category: '生活', icon: 'wand', color: '#be185d', description: '按模板生成广告语文案。', keywords: ['Slogan', '广告语', '文案', '生成'], kind: 'text',
    fields: [{ key: 'brand', label: '品牌/产品名', def: 'XX' }, { key: 'n', label: '生成数量', def: '10' }],
    transform: (text, v) => {
      const tpl = ['{b}，让生活更美好', '选择{b}，选择品质', '{b}——你的不二之选', '因为{b}，所以不同', '{b}，每一次超越', '专注{b}二十年', '{b}，为热爱而生', '一用{b}，便知不同', '{b}， redefine 可能', '好品质，认准{b}']
      return tpl.slice(0, Math.min(Number(v.n), tpl.length)).map((t, i) => `${i + 1}. ${t.replace(/{b}/g, v.brand)}`).join('\n')
    } },
  { id: 'random-sentence', name: '随机句子/段子生成', category: '生活', icon: 'wand', color: '#be185d', description: '用模板拼接生成趣味短句。', keywords: ['段子', '句子', '生成', '趣味'], kind: 'text',
    fields: [{ key: 'n', label: '生成数量', def: '10' }],
    transform: (text, v) => {
      const a = ['人生', '加班', '早饭', 'Monday', 'WiFi', '老板', '减肥', '钱包']
      const b = ['就像', '是', '永远', '不该', '最好的', '最怕']
      const c = ['一场说走就走的旅行', '薛定谔的存在', '遥不可及的梦', '已在加载中', '一个美丽的误会', '需要勇气的决定']
      const out = []
      for (let i = 0; i < Math.min(Number(v.n), 100); i++) out.push(`${a[Math.floor(Math.random()*a.length)]}${b[Math.floor(Math.random()*b.length)]}${c[Math.floor(Math.random()*c.length)]}。`)
      return out.join('\n')
    } },
  { id: 'blessing-gen', name: '节日祝福生成器', category: '生活', icon: 'wand', color: '#be185d', description: '按节日与对象生成祝福语。', keywords: ['祝福', '节日', '文案', '生成'], kind: 'text',
    fields: [{ key: 'festival', label: '节日', def: '新年', options: [{ value: '新年', label: '新年' }, { value: '春节', label: '春节' }, { value: '生日', label: '生日' }, { value: '中秋', label: '中秋' }] }, { key: 'who', label: '称呼', def: '朋友' }],
    transform: (text, v) => {
      const tpl = {
        '新年': [`亲爱的${v.who}，新年快乐！愿你所愿皆成真，所行皆坦途。`, `祝${v.who}新年大吉，身体健康，万事如意！`],
        '春节': [`新春佳节，祝${v.who}阖家幸福，万事顺遂，岁岁平安！`, `给${v.who}拜年啦！祝你新年好运连连，笑口常开。`],
        '生日': [`祝${v.who}生日快乐！愿你永远年轻，永远热泪盈眶。`, ` happy birthday to ${v.who}！新的一岁，愿所有美好如约而至。`],
        '中秋': [`中秋佳节，祝${v.who}月圆人圆事事圆，花好灯好大家好！`, `亲爱的${v.who}，中秋快乐，阖家团圆，幸福美满。`],
      }
      return (tpl[v.festival] || tpl['新年']).join('\n\n')
    } },
  { id: 'business-card-text', name: '名片数字化记录', category: '生活', icon: 'file', color: '#be185d', description: '按结构化格式整理名片信息并导出 vCard。', keywords: ['名片', 'vCard', '通讯录', '整理'], kind: 'text',
    transform: (text) => {
      const lines = text.split(/\r?\n/).filter((x) => x.includes(':'))
      const card = { name: '', org: '', title: '', tel: '', email: '' }
      for (const line of lines) { const [k, ...rest] = line.split(/[:：]/); const key = k.trim().toLowerCase(); const val = rest.join(':').trim(); if (/name|姓名/.test(key)) card.name = val; else if (/org|公司/.test(key)) card.org = val; else if (/title|职位/.test(key)) card.title = val; else if (/tel|电话|手机/.test(key)) card.tel = val; else if (/mail|邮箱/.test(key)) card.email = val }
      return `BEGIN:VCARD\nVERSION:3.0\nFN:${card.name}\nORG:${card.org}\nTITLE:${card.title}\nTEL:${card.tel}\nEMAIL:${card.email}\nEND:VCARD`
    }, placeholder: '姓名: 张三\n公司: XX科技\n职位: 工程师\n电话: 13800000000\n邮箱: a@b.com' },
]
