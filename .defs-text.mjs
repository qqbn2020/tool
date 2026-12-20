// 第四批：文本处理 + 文本对比 + 编码字符 + 写作
const T = '#0ea5e9', E = '#8b5cf6'
export const tools = [
  // ===== 一 文本处理与文字编辑 =====
  { id: 'line-sort', name: '行排序器', category: '文本', icon: 'list', color: T, description: '对文本各行按字母、数字、长度或倒序排序。', keywords: ['行排序', '排序', '文本行'], kind: 'text',
    placeholder: '每行一条内容…',
    fields: [{ key: 'mode', label: '排序方式', def: 'asc', options: [{ value: 'asc', label: '升序' }, { value: 'desc', label: '降序' }, { value: 'len', label: '按长度' }, { value: 'random', label: '随机' }] }],
    transform: (text, v) => {
      let lines = text.split(/\r?\n/).filter((x) => x.length > 0)
      if (v.mode === 'len') lines.sort((a, b) => a.length - b.length)
      else if (v.mode === 'random') lines.sort(() => Math.random() - 0.5)
      else lines.sort((a, b) => a.localeCompare(b, 'zh-CN', { numeric: true }))
      if (v.mode === 'desc') lines.reverse()
      return lines.join('\n')
    } },
  { id: 'line-reverse', name: '行反转器', category: '文本', icon: 'arrowsUpDown', color: T, description: '把文本各行的顺序整体颠倒。', keywords: ['行反转', '倒序', '文本'], kind: 'text',
    transform: (text) => text.split(/\r?\n/).reverse().join('\n') },
  { id: 'blank-line-clean', name: '空行清理器', category: '文本', icon: 'list', color: T, description: '删除空行或合并连续空行。', keywords: ['空行', '清理', '文本'], kind: 'text',
    fields: [{ key: 'mode', label: '处理方式', def: 'remove', options: [{ value: 'remove', label: '删除所有空行' }, { value: 'merge', label: '合并连续空行为一个' }] }],
    transform: (text, v) => v.mode === 'merge' ? text.replace(/\n{2,}/g, '\n\n') : text.split(/\r?\n/).filter((x) => x.trim().length > 0).join('\n') },
  { id: 'line-trim', name: '行首尾空格清理器', category: '文本', icon: 'list', color: T, description: '去除每行首尾的空白字符。', keywords: ['空格', '清理', '行首', '行尾'], kind: 'text',
    transform: (text) => text.split(/\r?\n/).map((x) => x.trim()).join('\n') },
  { id: 'space-collapse', name: '连续空格压缩器', category: '文本', icon: 'font', color: T, description: '把连续多个空格压缩成一个。', keywords: ['空格', '压缩', '连续'], kind: 'text',
    transform: (text) => text.replace(/[ \t]{2,}/g, ' ') },
  { id: 'line-number', name: '行号添加器', category: '文本', icon: 'list', color: T, description: '给每行添加行号，可设置起始与分隔符。', keywords: ['行号', '编号', '文本行'], kind: 'text',
    fields: [{ key: 'start', label: '起始编号', def: '1' }, { key: 'sep', label: '分隔符', def: '. ' }],
    transform: (text, v) => text.split(/\r?\n/).map((line, i) => `${Number(v.start) + i}${v.sep}${line}`).join('\n') },
  { id: 'line-prefix-suffix', name: '行前后缀添加器', category: '文本', icon: 'list', color: T, description: '批量给每行添加前缀和后缀。', keywords: ['前缀', '后缀', '批量', '文本行'], kind: 'text',
    fields: [{ key: 'pre', label: '前缀', def: '' }, { key: 'suf', label: '后缀', def: '' }],
    transform: (text, v) => text.split(/\r?\n/).map((line) => `${v.pre}${line}${v.suf}`).join('\n') },
  { id: 'single-line-split', name: '单行拆分器', category: '文本', icon: 'list', color: T, description: '按指定分隔符把一行拆成多行。', keywords: ['拆分', '分隔', '文本'], kind: 'text',
    fields: [{ key: 'sep', label: '分隔符', def: ',' }],
    transform: (text, v) => text.split(v.sep).map((x) => x.trim()).filter((x) => x).join('\n') },
  { id: 'tab-space', name: '制表符空格互转器', category: '文本', icon: 'font', color: T, description: '在 Tab 与空格之间互转，可设空格数。', keywords: ['制表符', 'Tab', '空格', '缩进'], kind: 'text',
    fields: [{ key: 'n', label: '空格数', def: '4' }, { key: 'dir', label: '方向', def: 't2s', options: [{ value: 't2s', label: 'Tab→空格' }, { value: 's2t', label: '空格→Tab' }] }],
    transform: (text, v) => v.dir === 't2s' ? text.replace(/\t/g, ' '.repeat(Number(v.n) || 4)) : text.replace(new RegExp(' '.repeat(Number(v.n) || 4), 'g'), '\t') },
  { id: 'hard-wrap', name: '强制折行器', category: '文本', icon: 'font', color: T, description: '按指定字符数强制折行。', keywords: ['折行', '换行', '宽度'], kind: 'text',
    fields: [{ key: 'n', label: '每行字数', def: '40' }],
    transform: (text, v) => {
      const n = Number(v.n) || 40, out = []
      for (const line of text.split(/\r?\n/)) {
        for (let i = 0; i < line.length; i += n) out.push(line.slice(i, i + n))
      }
      return out.join('\n')
    } },
  { id: 'paragraph-reflow', name: '段落重排器', category: '文本', icon: 'font', color: T, description: '按目标宽度重排段落文字。', keywords: ['段落', '重排', '折行'], kind: 'text',
    fields: [{ key: 'n', label: '每行字数', def: '40' }],
    transform: (text, v) => {
      const n = Number(v.n) || 40
      const words = text.replace(/\s+/g, ' ').trim().split(' ')
      const out = []; let cur = ''
      for (const w of words) { if ((cur + ' ' + w).trim().length > n && cur) { out.push(cur); cur = w } else cur = (cur + ' ' + w).trim() }
      if (cur) out.push(cur)
      return out.join('\n')
    } },
  { id: 'keyword-extract', name: '关键词提取器', category: '文本', icon: 'search', color: T, description: '按词频提取文本中的高频词。', keywords: ['关键词', '词频', '提取'], kind: 'text',
    fields: [{ key: 'n', label: '提取个数', def: '20' }],
    transform: (text, v) => {
      const words = text.toLowerCase().match(/[a-z\u4e00-\u9fa5]{2,}/g) || []
      const stop = new Set(['的', '了', '是', '在', '和', 'the', 'and', 'for', 'with', 'this', 'that'])
      const freq = {}
      for (const w of words) if (!stop.has(w)) freq[w] = (freq[w] || 0) + 1
      return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, Number(v.n) || 20).map(([w, c]) => `${w}\t${c}`).join('\n')
    } },
  { id: 'text-fingerprint', name: '文本指纹生成器', category: '文本', icon: 'fingerprint', color: T, description: '用简单哈希算法生成文本指纹。', keywords: ['指纹', '哈希', '文本', '校验'], kind: 'text',
    transform: (text) => {
      let h1 = 5381, h2 = 52711
      for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); h1 = (h1 * 33 + c) >>> 0; h2 = (h2 * 33 + c) >>> 0 }
      return `DJB2:    ${h1.toString(16).padStart(8, '0')}\nDJB2-b:  ${h2.toString(16).padStart(8, '0')}\n长度:    ${text.length} 字符`
    } },
  { id: 'text-to-table', name: '文本转表格器', category: '文本', icon: 'table', color: T, description: '按分隔符把文本转成 Markdown 表格。', keywords: ['文本', '表格', 'Markdown', '转换'], kind: 'text',
    fields: [{ key: 'sep', label: '分隔符', def: ',' }],
    transform: (text, v) => {
      const rows = text.split(/\r?\n/).filter((x) => x.trim()).map((x) => x.split(v.sep).map((c) => c.trim()))
      if (!rows.length) return ''
      const cols = Math.max(...rows.map((r) => r.length))
      const pad = (r) => { const c = [...r]; while (c.length < cols) c.push(''); return '| ' + c.join(' | ') + ' |' }
      return [pad(rows[0]), '|' + Array(cols).fill('---').join('|') + '|', ...rows.slice(1).map(pad)].join('\n')
    } },
  { id: 'table-to-text', name: '表格转文本器', category: '文本', icon: 'table', color: T, description: '把 Markdown 或 CSV 表格转成纯文本行。', keywords: ['表格', '文本', '转换', 'CSV'], kind: 'text',
    transform: (text) => text.split(/\r?\n/).map((line) => line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()).join('\t')).filter((x) => !/^-{2,}/.test(x.replace(/\t/g, ''))).join('\n') },
  { id: 'dash-normalize', name: '破折号整理器', category: '文本', icon: 'font', color: T, description: '统一各种破折号与连字符。', keywords: ['破折号', '连字符', '标点', '规范'], kind: 'text',
    fields: [{ key: 'target', label: '统一为', def: '——', options: [{ value: '——', label: '中文破折号 ——' }, { value: '—', label: '短破折号 —' }, { value: '--', label: '双连字符 --' }] }],
    transform: (text, v) => text.replace(/——|—+|--+|–+/g, v.target) },
  { id: 'newline-normalize', name: '换行符转换器', category: '文本', icon: 'font', color: T, description: '统一 CRLF / LF / CR 换行符。', keywords: ['换行符', 'CRLF', 'LF', '转换'], kind: 'text',
    fields: [{ key: 'target', label: '目标换行符', def: 'lf', options: [{ value: 'lf', label: 'LF (Unix)' }, { value: 'crlf', label: 'CRLF (Windows)' }, { value: 'cr', label: 'CR (Mac)' }] }],
    transform: (text, v) => {
      const lf = text.replace(/\r\n|\r|\n/g, '\n')
      return v.target === 'crlf' ? lf.replace(/\n/g, '\r\n') : v.target === 'cr' ? lf.replace(/\n/g, '\r') : lf
    } },
  { id: 'text-pad', name: '文本补齐器', category: '文本', icon: 'font', color: T, description: '把文本补齐到指定长度，可左/右/居中。', keywords: ['补齐', '填充', '对齐', '长度'], kind: 'text',
    fields: [{ key: 'n', label: '目标长度', def: '20' }, { key: 'ch', label: '填充字符', def: ' ' }, { key: 'pos', label: '位置', def: 'right', options: [{ value: 'right', label: '右侧' }, { value: 'left', label: '左侧' }, { value: 'both', label: '居中' }] }],
    transform: (text, v) => {
      const n = Number(v.n), ch = v.ch[0] || ' ', need = Math.max(0, n - text.length)
      if (v.pos === 'left') return ch.repeat(need) + text
      if (v.pos === 'both') { const l = Math.floor(need / 2); return ch.repeat(l) + text + ch.repeat(need - l) }
      return text + ch.repeat(need)
    } },
  { id: 'line-shuffle', name: '行随机打乱器', category: '文本', icon: 'bolt', color: T, description: '随机打乱文本各行的顺序。', keywords: ['随机', '打乱', '文本行', '洗牌'], kind: 'text',
    transform: (text) => { const a = text.split(/\r?\n/); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a.join('\n') } },
  { id: 'duplicate-lines', name: '重复行查找器', category: '文本', icon: 'search', color: T, description: '找出文本中重复出现的行及次数。', keywords: ['重复行', '查找', '去重'], kind: 'text',
    transform: (text) => {
      const freq = {}
      for (const line of text.split(/\r?\n/)) if (line.trim()) freq[line] = (freq[line] || 0) + 1
      const dup = Object.entries(freq).filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1])
      return dup.length ? dup.map(([l, c]) => `${c} 次\t${l}`).join('\n') : '没有重复的行'
    } },
  { id: 'char-visualize', name: '字符统计可视化器', category: '文本', icon: 'chart', color: T, description: '用柱状图展示各字符出现频率。', keywords: ['字符', '统计', '可视化', '柱状图'], kind: 'text',
    fields: [{ key: 'n', label: '显示前 N 个', def: '30' }],
    transform: (text, v) => {
      const freq = {}
      for (const c of text.replace(/\s/g, '')) freq[c] = (freq[c] || 0) + 1
      const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, Number(v.n) || 30)
      const max = top.length ? top[0][1] : 1
      return top.map(([c, n]) => `${c} │${'█'.repeat(Math.max(1, Math.round(n / max * 30)))} ${n}`).join('\n')
    } },
  { id: 'center-align', name: '居中排版器', category: '文本', icon: 'font', color: T, description: '把每行文字按指定宽度居中。', keywords: ['居中', '排版', '对齐'], kind: 'text',
    fields: [{ key: 'w', label: '宽度', def: '40' }],
    transform: (text, v) => {
      const w = Number(v.w)
      return text.split(/\r?\n/).map((line) => {
        const pad = Math.max(0, Math.floor((w - line.length) / 2))
        return ' '.repeat(pad) + line
      }).join('\n')
    } },
  { id: 'char-chain-check', name: '字符接龙检查器', category: '文本', icon: 'check', color: T, description: '检查多行词语是否首尾字相接。', keywords: ['接龙', '首尾', '检查'], kind: 'text',
    transform: (text) => {
      const lines = text.split(/\r?\n/).filter((x) => x.trim())
      const bad = []
      for (let i = 1; i < lines.length; i++) if (lines[i].trim()[0] !== lines[i - 1].trim().slice(-1)) bad.push(`第${i + 1}行「${lines[i]}」未接上`)
      return bad.length ? bad.join('\n') : `共 ${lines.length} 行，全部首尾相接 ✓`
    } },
  { id: 'text-length-limit', name: '文本长度限制器', category: '文本', icon: 'font', color: T, description: '按平台字数限制检查并截断文本。', keywords: ['字数', '限制', '截断', '平台'], kind: 'text',
    fields: [{ key: 'max', label: '字数上限', def: '140' }, { key: 'mode', label: '超出处理', def: 'mark', options: [{ value: 'mark', label: '标记超出' }, { value: 'cut', label: '截断' }] }],
    transform: (text, v) => {
      const max = Number(v.max)
      if (v.mode === 'cut') return text.slice(0, max)
      return text.length > max ? `${text.slice(0, max)}【超出 ${text.length - max} 字】` : `${text}（${text.length}/${max} 字）`
    } },
  { id: 'zwspace-clean', name: '零宽字符清理器', category: '文本', icon: 'wand', color: T, description: '清除文本中的零宽字符与不可见字符。', keywords: ['零宽', '不可见字符', '清理'], kind: 'text',
    transform: (text) => {
      const before = text.length
      const cleaned = text.replace(/[\u200B-\u200F\u2060\uFEFF\u200B-\u200D]/g, '')
      return `${cleaned}\n\n[已清除 ${before - cleaned.length} 个不可见字符]`
    } },

  // ===== 二 文本对比 =====
  { id: 'char-diff', name: '字符级差异对比器', category: '文本', icon: 'diff', color: T, description: '逐字符对比两段文本的异同。', keywords: ['字符', '差异', '对比', 'diff'], kind: 'text',
    placeholder: '第一行是文本A，第二行是文本B…',
    transform: (text) => {
      const [a = '', b = ''] = text.split(/\r?\n/)
      const n = Math.max(a.length, b.length)
      let same = 0
      for (let i = 0; i < n; i++) if (a[i] === b[i]) same++
      return `文本A长度: ${a.length}\n文本B长度: ${b.length}\n相同字符: ${same}\n相似度: ${pct(n ? same / n : 1, 2)}\n\n差异位置:\n` +
        Array.from({ length: n }, (_, i) => i).filter((i) => a[i] !== b[i]).slice(0, 50).map((i) => `  位置${i}: A=${JSON.stringify(a[i] || '')} B=${JSON.stringify(b[i] || '')}`).join('\n')
    } },
  { id: 'csv-diff', name: 'CSV 差异对比器', category: '文本', icon: 'diff', color: T, description: '对比两份 CSV 找出增删的行。', keywords: ['CSV', '差异', '对比'], kind: 'text',
    placeholder: '前半为CSV-A，用 === 分隔，后半为CSV-B…',
    transform: (text) => {
      const [a = '', b = ''] = text.split(/^===$/m)
      const as = new Set(a.split(/\r?\n/).filter((x) => x.trim()))
      const bs = new Set(b.split(/\r?\n/).filter((x) => x.trim()))
      const removed = [...as].filter((x) => !bs.has(x)), added = [...bs].filter((x) => !as.has(x))
      return `A 独有(删除 ${removed.length}):\n${removed.join('\n')}\n\nB 独有(新增 ${added.length}):\n${added.join('\n')}`
    } },
  { id: 'loose-compare', name: '宽松对比器', category: '文本', icon: 'diff', color: T, description: '忽略大小写、空格与标点的文本对比。', keywords: ['宽松', '对比', '忽略', '相似'], kind: 'text',
    transform: (text) => {
      const [a = '', b = ''] = text.split(/\r?\n/)
      const norm = (s) => s.toLowerCase().replace(/[\s\p{P}]/gu, '')
      return `原文A: ${a}\n原文B: ${b}\n标准化后相同: ${norm(a) === norm(b) ? '是 ✓' : '否'}\n标准化A: ${norm(a)}\n标准化B: ${norm(b)}`
    } },
  { id: 'dup-paragraph', name: '重复段落查找器', category: '文本', icon: 'search', color: T, description: '找出文本中重复的段落。', keywords: ['重复', '段落', '查找'], kind: 'text',
    transform: (text) => {
      const paras = text.split(/\n\s*\n/).map((x) => x.trim()).filter((x) => x)
      const freq = {}
      for (const p of paras) freq[p] = (freq[p] || 0) + 1
      const dup = Object.entries(freq).filter(([, c]) => c > 1)
      return dup.length ? dup.map(([p, c]) => `[${c}次] ${p.slice(0, 60)}`).join('\n\n') : '没有重复段落'
    } },
  { id: 'sim-heatmap', name: '相似度热力图', category: '文本', icon: 'chart', color: T, description: '计算多段文本两两相似度矩阵。', keywords: ['相似度', '热力图', '矩阵'], kind: 'text',
    transform: (text) => {
      const lines = text.split(/\r?\n/).filter((x) => x.trim()).slice(0, 12)
      const gram = (s) => { const g = new Set(); for (let i = 0; i < s.length - 1; i++) g.add(s.slice(i, i + 2)); return g }
      const gs = lines.map(gram)
      const out = ['      ' + lines.map((_, i) => String(i + 1).padStart(5)).join('')]
      for (let i = 0; i < lines.length; i++) {
        let row = String(i + 1).padStart(5) + ' '
        for (let j = 0; j < lines.length; j++) {
          let hit = 0; for (const g of gs[i]) if (gs[j].has(g)) hit++
          const d = gs[i].size + gs[j].size ? 2 * hit / (gs[i].size + gs[j].size) : 1
          row += String(Math.round(d * 100)).padStart(5)
        }
        out.push(row)
      }
      return out.join('\n') + '\n\n(数值为相似度百分比，行号对应输入行)'
    } },

  // ===== 三 编码与字符工具 =====
  { id: 'alphabet-index', name: '字母表编号转换器', category: '编码', icon: 'font', color: E, description: '字母与序号互转(A=1, Z=26)。', keywords: ['字母', '编号', 'A1Z26', '转换'], kind: 'text',
    transform: (text) => {
      const s = text.trim().toUpperCase()
      if (/^[A-Z]+$/.test(s)) return [...s].map((c) => c.charCodeAt(0) - 64).join(' ')
      return s.split(/[\s,]+/).map((n) => { const x = Number(n); return x >= 1 && x <= 26 ? String.fromCharCode(64 + x) : '?' }).join('')
    } },
  { id: 'superscript', name: '上下标文字生成器', category: '编码', icon: 'font', color: E, description: '把文字转成上标或下标形式。', keywords: ['上标', '下标', '文字', 'Unicode'], kind: 'text',
    fields: [{ key: 'mode', label: '类型', def: 'super', options: [{ value: 'super', label: '上标' }, { value: 'sub', label: '下标' }] }],
    transform: (text, v) => {
      const sup = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', n: 'ⁿ' }
      const sub = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉', '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎' }
      const map = v.mode === 'super' ? sup : sub
      return [...text].map((c) => map[c] || c).join('')
    } },
  { id: 'small-caps', name: '小型大写字母生成器', category: '编码', icon: 'font', color: E, description: '把小写字母转成小型大写 Unicode 字符。', keywords: ['小型大写', '字母', 'Unicode', '字体'], kind: 'text',
    transform: (text) => [...text].map((c) => { const code = c.charCodeAt(0); return code >= 97 && code <= 122 ? String.fromCharCode(code - 32) : c }).join('') },
  { id: 'upside-down', name: '倒置文字生成器', category: '编码', icon: 'font', color: E, description: '把文字上下颠倒显示。', keywords: ['倒置', '翻转', '文字', '趣味'], kind: 'text',
    transform: (text) => {
      const map = { a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z' }
      return [...text].reverse().map((c) => map[c.toLowerCase()] || ({ '.': '˙', ',': "'", '?': '¿', '!': '¡', '"': '„' })[c] || c).join('')
    } },
  { id: 'zalgo', name: 'Zalgo 文字生成器', category: '编码', icon: 'wand', color: E, description: '给文字加上扭曲的变音符号。', keywords: ['Zalgo', '扭曲', '文字', '特效'], kind: 'text',
    fields: [{ key: 'level', label: '强度', def: '1', options: [{ value: '0', label: '轻微' }, { value: '1', label: '中等' }, { value: '2', label: '强烈' }] }],
    transform: (text, v) => {
      const n = Number(v.level) + 1
      const top = ['̷', '̸', '͜', '̡', '̢', '͟'], bot = ['̴', '̵', '̶', '͝', '͞']
      return [...text].map((c) => { let s = c; for (let i = 0; i < n; i++) { s += top[Math.floor(Math.random() * top.length)]; s += bot[Math.floor(Math.random() * bot.length)] } return s }).join('')
    } },
  { id: 'homoglyph-detect', name: '同形异义字符检测器', category: '安全', icon: 'search', color: '#10b981', description: '找出文本里易混淆的同形字符。', keywords: ['同形字', '混淆', '检测', '安全'], kind: 'text',
    transform: (text) => {
      const suspicious = { 'а': '拉丁 a', 'е': '拉丁 e', 'о': '拉丁 o', 'р': '拉丁 p', 'с': '拉丁 c', 'х': '拉丁 x', 'І': '拉丁 I', '0': '字母 O', '1': '字母 l', 'ｌ': '字母 l' }
      const found = [...text].map((c, i) => suspicious[c] ? `位置${i}: 「${c}」疑似${suspicious[c]}` : null).filter(Boolean)
      return found.length ? found.join('\n') : '未发现可疑同形字符'
    } },
  { id: 'special-symbols', name: '特殊符号复制面板', category: '文本', icon: 'font', color: T, description: '展示常用特殊符号供复制。', keywords: ['特殊符号', '复制', '表情', '符号'], kind: 'text',
    transform: () => `数学: ∑ ∏ √ ∞ ≈ ≠ ≤ ≥ ± × ÷ ° ′ ″\n箭头: ← → ↑ ↓ ↔ ⇒ ⇔ ⟶ ⟵\n货币: ¥ $ € £ ₩ ₽ ¢\n法律: © ® ™ § ¶ † ‡\n图形: ★ ☆ ● ○ ◆ ◇ ■ □ ▲ △ ♥ ♠ ♣ ♦\n希腊: α β γ δ θ λ μ π σ φ ω\n中文: 〇 々 〆 ues‵ ﹏ ︶` },
  { id: 'escape-handler', name: '转义字符处理器', category: '编码', icon: 'code', color: E, description: '在 \n \t 等转义字符与真实字符间互转。', keywords: ['转义', '换行符', '反斜杠', '处理'], kind: 'text',
    fields: [{ key: 'mode', label: '方向', def: 'decode', options: [{ value: 'decode', label: '转义→真实' }, { value: 'encode', label: '真实→转义' }] }],
    transform: (text, v) => v.mode === 'decode'
      ? text.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\r/g, '\r').replace(/\\\\/g, '\\')
      : text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(/\r/g, '\\r') },
  { id: 'endian-convert', name: '字节序转换器', category: '编码', icon: 'code', color: E, description: '查看数字的 big-endian 与 little-endian 字节。', keywords: ['字节序', '大小端', 'Endian', '十六进制'], kind: 'text',
    transform: (text) => {
      return text.split(/\r?\n/).filter((x) => x.trim()).map((line) => {
        const n = Number(line.trim())
        if (!Number.isFinite(n)) return `${line}: 非法数字`
        const bytes = []
        let v = n >>> 0
        for (let i = 0; i < 4; i++) { bytes.push(v & 0xff); v = Math.floor(v / 256) }
        const be = [...bytes].reverse().map((b) => b.toString(16).padStart(2, '0')).join(' ')
        const le = bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ')
        return `${line}: BE=${be}  LE=${le}`
      }).join('\n')
    }, notes: '按 32 位整数演示大小端字节排列。' },

  // ===== 十七 Markdown 与写作 =====
  { id: 'word-count-check', name: '写作字数打卡器', category: '文本', icon: 'font', color: T, description: '统计字数、字符数与段落数，辅助日更打卡。', keywords: ['字数', '写作', '打卡', '统计'], kind: 'text',
    transform: (text) => `总字符(含空格): ${text.length}\n不含空格: ${text.replace(/\s/g, '').length}\n中文字数: ${(text.match(/[\u4e00-\u9fa5]/g) || []).length}\n英文单词: ${(text.match(/[a-zA-Z]+/g) || []).length}\n行数: ${text.split(/\r?\n/).length}\n段落数: ${text.split(/\n\s*\n/).filter((x) => x.trim()).length}` },
  { id: 'punct-check', name: '标点与格式校对器', category: '文本', icon: 'check', color: T, description: '检查常见标点与格式问题。', keywords: ['标点', '校对', '格式', '检查'], kind: 'text',
    transform: (text) => {
      const issues = []
      if (/[，。！？][，。！？]/.test(text)) issues.push('存在连续重复标点')
      if (/[\u4e00-\u9fa5][a-zA-Z]/.test(text)) issues.push('中文与英文之间建议加空格')
      if (/ {2,}/.test(text)) issues.push('存在连续空格')
      if (/,,/.test(text)) issues.push('英文逗号重复')
      if (!/[。！？.!?]$/.test(text.trim())) issues.push('结尾缺少句号')
      return issues.length ? issues.map((x, i) => `${i + 1}. ${x}`).join('\n') : '未发现常见标点问题 ✓'
    } },
  { id: 'article-outline', name: '文章结构大纲器', category: '文本', icon: 'list', color: T, description: '从文章标题行提取大纲结构。', keywords: ['大纲', '结构', '文章', '标题'], kind: 'text',
    transform: (text) => text.split(/\r?\n/).map((line) => {
      const m = line.match(/^(#{1,6})\s+(.+)$/)
      if (m) return '  '.repeat(m[1].length - 1) + '- ' + m[2]
      return null
    }).filter(Boolean).join('\n') || '未发现 Markdown 标题（用 # 开头）' },
  { id: 'footnote-sort', name: '脚注编号整理器', category: '文本', icon: 'list', color: T, description: '重新编号文中的脚注引用。', keywords: ['脚注', '编号', '整理'], kind: 'text',
    transform: (text) => {
      const map = {}, out = text.replace(/\[(\d+)\]/g, (_, n) => { if (!map[n]) map[n] = Object.keys(map).length + 1; return `[${map[n]}]` })
      return out + '\n\n[重编号映射]\n' + Object.entries(map).map(([a, b]) => `${a} → ${b}`).join('\n')
    } },
  { id: 'long-text-split', name: '长文分章工具', category: '文本', icon: 'list', color: T, description: '按字数把长文切成多个章节。', keywords: ['长文', '分章', '切分', '章节'], kind: 'text',
    fields: [{ key: 'n', label: '每章字数', def: '2000' }],
    transform: (text, v) => {
      const n = Number(v.n) || 2000
      const parts = []; for (let i = 0; i < text.length; i += n) parts.push(text.slice(i, i + n))
      return parts.map((p, i) => `===== 第 ${i + 1} 章 =====\n${p}`).join('\n\n')
    } },
  { id: 'cjk-space', name: '中英混排优化器', category: '文本', icon: 'font', color: T, description: '在中英文之间自动加空格。', keywords: ['中英混排', '空格', '排版', '优化'], kind: 'text',
    transform: (text) => text.replace(/([\u4e00-\u9fa5])([a-zA-Z0-9])/g, '$1 $2').replace(/([a-zA-Z0-9])([\u4e00-\u9fa5])/g, '$1 $2') },
  { id: 'consistency-check', name: '前后文一致性检查', category: '文本', icon: 'check', color: T, description: '检查同一名称的多种写法是否一致。', keywords: ['一致性', '检查', '名称', '校对'], kind: 'text',
    transform: (text) => {
      const found = []
      if (/台湾(?!地区)/.test(text) && !/中国台湾/.test(text)) found.push('「台湾」建议统一为「中国台湾」')
      if (/香港(?!地区|特别行政区)/.test(text) && !/中国香港/.test(text)) found.push('「香港」建议根据语境使用「中国香港」')
      if (/\biPhone\b/i.test(text) && /\bIPHONE\b/.test(text)) found.push('iPhone 大小写不一致')
      return found.length ? found.join('\n') : '未发现明显不一致 ✓'
    } },
  { id: 'writing-cards', name: '写作素材卡片盒', category: '文本', icon: 'folder', color: T, description: '把素材按空行切成卡片并编号。', keywords: ['素材', '卡片', '写作', '整理'], kind: 'text',
    transform: (text) => text.split(/\n\s*\n/).map((x) => x.trim()).filter((x) => x).map((p, i) => `【卡片 ${String(i + 1).padStart(2, '0')}】\n${p}`).join('\n\n---\n\n') },
]
