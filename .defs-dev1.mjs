// 第五批：数据格式 + 数据处理 + 代码处理 + 网络查询 + 假数据
const D = '#06b6d4', E = '#8b5cf6', S = '#10b981'
export const tools = [
  // ===== 十八 数据格式与结构转换 =====
  { id: 'csv-delim', name: 'CSV 分隔符转换器', category: '开发', icon: 'table', color: D, description: '在逗号、制表符、分号等分隔符之间转换 CSV。', keywords: ['CSV', '分隔符', 'TSV', '转换'], kind: 'text',
    fields: [{ key: 'from', label: '原分隔符', def: ',', options: [{ value: ',', label: '逗号' }, { value: '\t', label: 'Tab' }, { value: ';', label: '分号' }, { value: '|', label: '竖线' }] }, { key: 'to', label: '目标分隔符', def: '\t', options: [{ value: ',', label: '逗号' }, { value: '\t', label: 'Tab' }, { value: ';', label: '分号' }, { value: '|', label: '竖线' }] }],
    transform: (text, v) => text.split(/\r?\n/).map((line) => line.split(v.from).join(v.to)).join('\n') },
  { id: 'csv-bom', name: 'CSV 追加 BOM 工具', category: '开发', icon: 'file', color: D, description: '为 CSV 内容添加 UTF-8 BOM，避免 Excel 打开乱码。', keywords: ['CSV', 'BOM', 'UTF-8', 'Excel'], kind: 'text',
    transform: (text) => '\uFEFF' + text + '\n\n[已在开头添加 UTF-8 BOM (U+FEFF)]' },
  { id: 'table-transpose', name: '表格行列转置器', category: '开发', icon: 'table', color: D, description: '把表格的行列互换。', keywords: ['表格', '转置', '行列', 'CSV'], kind: 'text',
    fields: [{ key: 'sep', label: '分隔符', def: ',' }],
    transform: (text, v) => {
      const rows = text.split(/\r?\n/).filter((x) => x.trim()).map((x) => x.split(v.sep))
      if (!rows.length) return ''
      const cols = Math.max(...rows.map((r) => r.length))
      const out = []
      for (let c = 0; c < cols; c++) out.push(rows.map((r) => (r[c] || '').trim()).join(v.sep))
      return out.join('\n')
    } },
  { id: 'table-split-col', name: '表格列拆分器', category: '开发', icon: 'table', color: D, description: '按分隔符把某列拆成多列。', keywords: ['表格', '列', '拆分', 'CSV'], kind: 'text',
    fields: [{ key: 'col', label: '列序号(从1)', def: '2' }, { key: 'sep', label: '列分隔符', def: ',' }, { key: 'split', label: '拆分符', def: ' ' }],
    transform: (text, v) => {
      const idx = Number(v.col) - 1
      return text.split(/\r?\n/).map((line) => {
        const cells = line.split(v.sep)
        if (cells[idx] !== undefined) cells.splice(idx, 1, ...cells[idx].split(v.split).map((x) => x.trim()))
        return cells.join(v.sep)
      }).join('\n')
    } },
  { id: 'table-dedup', name: '表格去重器', category: '开发', icon: 'table', color: D, description: '删除表格中重复的行。', keywords: ['表格', '去重', '重复行', 'CSV'], kind: 'text',
    transform: (text) => {
      const seen = new Set(), out = []
      for (const line of text.split(/\r?\n/)) { if (!seen.has(line)) { seen.add(line); out.push(line) } }
      return out.join('\n') + `\n\n[删除 ${text.split(/\r?\n/).length - out.length} 行重复]`
    } },
  { id: 'json-flatten', name: '数据扁平化器', category: '开发', icon: 'sitemap', color: D, description: '把嵌套 JSON 压平成点号路径的键值。', keywords: ['JSON', '扁平化', '路径', '数据'], kind: 'text',
    transform: (text) => {
      try {
        const obj = JSON.parse(text), out = {}
        const walk = (o, pre) => {
          if (o && typeof o === 'object' && !Array.isArray(o)) for (const [k, val] of Object.entries(o)) walk(val, pre ? pre + '.' + k : k)
          else out[pre] = o
        }
        walk(obj, '')
        return Object.entries(out).map(([k, val]) => `${k} = ${JSON.stringify(val)}`).join('\n')
      } catch { return 'JSON 解析失败，请检查格式' }
    } },
  { id: 'data-dict', name: '数据字典生成器', category: '开发', icon: 'table', color: D, description: '从 JSON 推断字段类型生成数据字典。', keywords: ['数据字典', 'JSON', '字段', '类型'], kind: 'text',
    transform: (text) => {
      try {
        const obj = JSON.parse(text)
        if (!Array.isArray(obj)) return '请输入 JSON 数组'
        const fields = {}
        for (const item of obj.slice(0, 100)) if (item && typeof item === 'object') for (const [k, v] of Object.entries(item)) (fields[k] ||= new Set()).add(Array.isArray(v) ? 'array' : typeof v)
        return '| 字段 | 类型 |\n|------|------|\n' + Object.entries(fields).map(([k, types]) => `| ${k} | ${[...types].join('/')} |`).join('\n')
      } catch { return 'JSON 解析失败' }
    } },
  { id: 'log-parse', name: '日志解析器', category: '开发', icon: 'file', color: D, description: '从日志中提取 IP、时间、状态码等信息。', keywords: ['日志', '解析', 'IP', '状态码'], kind: 'text',
    transform: (text) => {
      const ips = text.match(/\b\d{1,3}(\.\d{1,3}){3}\b/g) || []
      const codes = text.match(/\b[1-5]\d{2}\b/g) || []
      const times = text.match(/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/g) || []
      return `IP 地址 (${ips.length}):\n${[...new Set(ips)].slice(0, 30).join('\n')}\n\n状态码 (${codes.length}):\n${Object.entries(codes.reduce((a, c) => (a[c] = (a[c] || 0) + 1, a), {})).map(([c, n]) => `${c}: ${n}`).join('\n')}\n\n时间戳: ${times.length} 个`
    } },

  // ===== 十九 数据处理与表格 =====
  { id: 'data-clean', name: '数据清洗器', category: '开发', icon: 'filter', color: D, description: '去除空行、首尾空格与不可见字符。', keywords: ['数据清洗', '空行', '空格', '文本'], kind: 'text',
    transform: (text) => text.split(/\r?\n/).map((x) => x.replace(/^[\s\uFEFF]+|[\s\uFEFF]+$/g, '')).filter((x) => x).join('\n') },
  { id: 'data-sample', name: '数据抽样器', category: '开发', icon: 'shuffle', color: D, description: '从多行数据中随机抽样。', keywords: ['抽样', '随机', '采样', '数据'], kind: 'text',
    fields: [{ key: 'n', label: '抽样数量', def: '10' }],
    transform: (text, v) => {
      const lines = text.split(/\r?\n/).filter((x) => x.trim())
      const copy = [...lines]
      for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]] }
      return copy.slice(0, Number(v.n)).join('\n') + `\n\n[从 ${lines.length} 行中抽取 ${Math.min(Number(v.n), lines.length)} 行]`
    } },
  { id: 'train-test-split', name: '训练/测试集切分器', category: '开发', icon: 'layers', color: D, description: '按比例把数据集切分为训练集与测试集。', keywords: ['训练集', '测试集', '切分', '数据集'], kind: 'text',
    fields: [{ key: 'ratio', label: '训练集比例(%)', def: '80' }, { key: 'seed', label: '随机种子', def: '42' }],
    transform: (text, v) => {
      let seed = Number(v.seed) || 42
      const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
      const lines = text.split(/\r?\n/).filter((x) => x.trim())
      const shuffled = [...lines].sort(() => rnd() - 0.5)
      const n = Math.floor(shuffled.length * (Number(v.ratio) || 80) / 100)
      return `===== 训练集 (${n}) =====\n${shuffled.slice(0, n).join('\n')}\n\n===== 测试集 (${shuffled.length - n}) =====\n${shuffled.slice(n).join('\n')}`
    } },
  { id: 'column-select', name: '列选择与重排器', category: '开发', icon: 'table', color: D, description: '按指定列序号选择并重新排列表格列。', keywords: ['列选择', '重排', '表格', 'CSV'], kind: 'text',
    fields: [{ key: 'cols', label: '列序号(如 3,1,2)', def: '1,2' }, { key: 'sep', label: '分隔符', def: ',' }],
    transform: (text, v) => {
      const idxs = v.cols.split(',').map((x) => Number(x.trim()) - 1).filter((x) => x >= 0)
      return text.split(/\r?\n/).map((line) => idxs.map((i) => (line.split(v.sep)[i] || '').trim()).join(v.sep)).join('\n')
    } },
  { id: 'group-stats', name: '分组统计器', category: '数学', icon: 'chart', color: '#6366f1', description: '按某列分组并统计数量。', keywords: ['分组', '统计', '计数', '数据'], kind: 'text',
    fields: [{ key: 'col', label: '分组列序号(从1)', def: '1' }, { key: 'sep', label: '分隔符', def: ',' }],
    transform: (text, v) => {
      const idx = Number(v.col) - 1, freq = {}
      for (const line of text.split(/\r?\n/).filter((x) => x.trim())) { const key = (line.split(v.sep)[idx] || '').trim(); freq[key] = (freq[key] || 0) + 1 }
      return Object.entries(freq).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}\t${n}`).join('\n')
    } },
  { id: 'unique-values', name: '唯一值统计器', category: '开发', icon: 'filter', color: D, description: '列出数据中的唯一值及出现次数。', keywords: ['唯一值', '去重', '统计', '数据'], kind: 'text',
    transform: (text) => {
      const freq = {}
      for (const line of text.split(/\r?\n/).filter((x) => x.trim())) freq[line] = (freq[line] || 0) + 1
      return Object.entries(freq).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n}\t${k}`).join('\n') + `\n\n[唯一值 ${Object.keys(freq).length} 个]`
    } },
  { id: 'data-mask', name: '数据脱敏器', category: '安全', icon: 'shield', color: S, description: '把手机号、邮箱、身份证等敏感信息打码。', keywords: ['脱敏', '掩码', '手机号', '隐私'], kind: 'text',
    transform: (text) => text
      .replace(/(\d{3})\d{4}(\d{4})/g, '$1****$2')
      .replace(/([\w.+-]+)@([\w-]+)\./g, (_, a) => a.slice(0, 2) + '***@') 
      .replace(/(\d{6})\d{8}(\d{4})/g, '$1********$2') },
  { id: 'date-column', name: '日期列拆分器', category: '开发', icon: 'calendar', color: D, description: '把日期拆成年、月、日、季度等列。', keywords: ['日期', '拆分', '列', '年', '月'], kind: 'text',
    fields: [{ key: 'sep', label: '列分隔符', def: ',' }],
    transform: (text, v) => {
      const lines = text.split(/\r?\n/).filter((x) => x.trim())
      const header = lines[0] ? lines[0].split(v.sep) : []
      return [header.concat(['年', '月', '日', '季度', '星期']).join(v.sep), ...lines.slice(1).map((line) => {
        const cells = line.split(v.sep)
        const m = line.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/)
        if (!m) return line + v.sep + ',,,,'
        const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3])
        const wd = ['日', '一', '二', '三', '四', '五', '六'][new Date(y, mo - 1, d).getDay()]
        return cells.join(v.sep) + v.sep + [y, mo, d, 'Q' + Math.ceil(mo / 3), wd].join(v.sep)
      })].join('\n')
    } },
  { id: 'text-column-split', name: '文本列分列器', category: '开发', icon: 'table', color: D, description: '按关键词或位置把文本列切开。', keywords: ['文本列', '分列', '拆分', '数据'], kind: 'text',
    fields: [{ key: 'sep', label: '分隔符', def: ' ' }],
    transform: (text, v) => text.split(/\r?\n/).map((line) => line.split(v.sep).map((x) => x.trim()).join('\t')).join('\n') },

  // ===== 二十 开发者工具·代码处理 =====
  { id: 'code-line-count', name: '代码行数统计器', category: '开发', icon: 'code', color: D, description: '统计代码的总行数、空行与注释行。', keywords: ['代码', '行数', '统计', '注释'], kind: 'text',
    transform: (text) => {
      const lines = text.split(/\r?\n/)
      const blank = lines.filter((x) => !x.trim()).length
      const comment = lines.filter((x) => /^\s*(\/\/|\/\*|\*|#)/.test(x)).length
      return `总行数: ${lines.length}\n代码行: ${lines.length - blank - comment}\n空行: ${blank}\n注释行: ${comment}\n字符数: ${text.length}`
    } },
  { id: 'todo-extract', name: 'TODO 提取器', category: '开发', icon: 'list', color: D, description: '从代码中提取 TODO、FIXME、HACK 标记。', keywords: ['TODO', 'FIXME', '提取', '代码'], kind: 'text',
    transform: (text) => {
      const lines = text.split(/\r?\n/)
      const found = []
      lines.forEach((line, i) => { const m = line.match(/(TODO|FIXME|HACK|NOTE|XXX)[:\s]*(.*)/i); if (m) found.push(`第${i + 1}行 [${m[1].toUpperCase()}] ${m[2]}`) })
      return found.length ? found.join('\n') : '未发现 TODO/FIXME 标记'
    } },
  { id: 'indent-convert', name: '缩进转换器', category: '开发', icon: 'code', color: D, description: '在空格缩进与 Tab 缩进之间转换。', keywords: ['缩进', 'Tab', '空格', '代码'], kind: 'text',
    fields: [{ key: 'n', label: '每级空格数', def: '2' }, { key: 'dir', label: '方向', def: 's2t', options: [{ value: 's2t', label: '空格→Tab' }, { value: 't2s', label: 'Tab→空格' }] }],
    transform: (text, v) => v.dir === 's2t'
      ? text.replace(new RegExp('^ {' + (Number(v.n) || 2) + '}', 'gm'), '\t')
      : text.replace(/^\t/gm, ' '.repeat(Number(v.n) || 2)) },
  { id: 'eol-clean', name: '行尾清理器', category: '开发', icon: 'code', color: D, description: '清除行尾多余空格与统一换行符。', keywords: ['行尾', '空格', '换行符', '清理'], kind: 'text',
    transform: (text) => text.replace(/[ \t]+$/gm, '').replace(/\r\n|\r/g, '\n') },
  { id: 'code-minify-compare', name: '代码最小化对比器', category: '开发', icon: 'compress', color: D, description: '对比代码压缩前后的体积。', keywords: ['代码', '最小化', '压缩', '对比'], kind: 'text',
    transform: (text) => {
      const min = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/\s+/g, ' ').trim()
      return `压缩前: ${text.length} 字符 ${text.split(/\r?\n/).length} 行\n压缩后: ${min.length} 字符\n节省: ${pct(text.length ? 1 - min.length / text.length : 0, 2)}\n\n[压缩后代码]\n${min}`
    } },
  { id: 'naming-check', name: '命名规范检查器', category: '开发', icon: 'check', color: D, description: '检查变量名是否符合常见命名规范。', keywords: ['命名', '规范', '变量', '检查'], kind: 'text',
    transform: (text) => {
      const names = text.split(/[\s,;=()]+/).filter((x) => /^[a-zA-Z_$][\w$]*$/.test(x))
      const issues = names.filter((n) => /^[A-Z]/.test(n) && !/^[A-Z_]+$/.test(n) && n.length > 1 && n === n.toUpperCase())
      const styles = { camelCase: names.filter((n) => /^[a-z][a-zA-Z0-9]*$/.test(n)).length, snake_case: names.filter((n) => /^[a-z][a-z0-9_]*$/.test(n) && n.includes('_')).length, PascalCase: names.filter((n) => /^[A-Z][a-zA-Z0-9]*$/.test(n)).length }
      return `识别标识符: ${names.length}\ncamelCase: ${styles.camelCase}\nsnake_case: ${styles.snake_case}\nPascalCase: ${styles.PascalCase}\n\n可疑全大写变量: ${issues.slice(0, 20).join(', ') || '无'}`
    } },
  { id: 'regex-visual', name: '正则可视化器', category: '开发', icon: 'code', color: D, description: '把正则表达式拆解成可读的说明。', keywords: ['正则', '可视化', '解释', 'regex'], kind: 'text',
    transform: (text) => {
      const re = text.trim()
      const tokens = []
      const map = { '\\d': '数字', '\\w': '单词字符', '\\s': '空白', '.': '任意字符', '^': '开头', '$': '结尾', '*': '0次或多次', '+': '1次或多次', '?': '0或1次', '|': '或' }
      let buf = ''
      for (let i = 0; i < re.length; i++) {
        const c = re[i]
        if (c === '\\' && i + 1 < re.length) { tokens.push(`\\${re[i + 1]} → ${map['\\' + re[i + 1]] || '转义 ' + re[i + 1]}`); i++; continue }
        if (map[c]) { if (buf) { tokens.push(`「${buf}」字面量`); buf = '' } tokens.push(`${c} → ${map[c]}`) }
        else if (c === '[') { const end = re.indexOf(']', i); tokens.push(`[${re.slice(i + 1, end)}] → 字符集合`); i = end }
        else if (c === '(') { tokens.push('( → 分组开始') }
        else if (c === ')') { tokens.push(') → 分组结束') }
        else buf += c
      }
      if (buf) tokens.push(`「${buf}」字面量`)
      return tokens.map((t, i) => `${i + 1}. ${t}`).join('\n')
    } },
  { id: 'unit-test-skeleton', name: '单元测试骨架生成器', category: '开发', icon: 'code', color: D, description: '根据函数名生成测试代码骨架。', keywords: ['单元测试', '测试', '骨架', '代码生成'], kind: 'text',
    fields: [{ key: 'framework', label: '框架', def: 'jest', options: [{ value: 'jest', label: 'Jest' }, { value: 'vitest', label: 'Vitest' }, { value: 'mocha', label: 'Mocha' }] }],
    transform: (text, v) => {
      const fns = text.split(/\r?\n/).map((x) => x.trim()).filter((x) => x)
      const imp = v.framework === 'jest' ? "const { test, expect } = require('@jest/globals')" : v.framework === 'vitest' ? "import { test, expect } from 'vitest'" : "const { describe, it } = require('mocha')"
      return imp + '\n\n' + fns.map((fn) => `test('${fn} 应正确工作', () => {\n  // TODO: 准备输入与期望值\n  // const result = ${fn}(/* args */)\n  // expect(result).toBe(/* expected */)\n})`).join('\n\n')
    } },
  { id: 'route-table', name: '路由表生成器', category: '开发', icon: 'sitemap', color: D, description: '由路径列表生成路由定义代码。', keywords: ['路由', '路径', '代码生成', '表'], kind: 'text',
    fields: [{ key: 'prefix', label: '路径前缀', def: '/api' }],
    transform: (text, v) => text.split(/\r?\n/).filter((x) => x.trim()).map((line) => {
      const [path, method = 'GET'] = line.split(/\s+/)
      return `  { method: '${method.toUpperCase()}', path: '${v.prefix}${path}', handler: ${path.replace(/[^a-zA-Z0-9]/g, '') || 'handler'} }`
    }).join(',\n') },

  // ===== 二十一 开发者工具·调试与查询 =====
  { id: 'url-analyzer', name: 'URL 结构分析器', category: '开发', icon: 'link', color: D, description: '拆解 URL 的协议、域名、路径、参数等。', keywords: ['URL', '分析', '解析', '参数'], kind: 'text',
    transform: (text) => {
      try {
        const u = new URL(text.trim())
        const params = [...u.searchParams.entries()].map(([k, v]) => `  ${k} = ${v}`).join('\n') || '  (无)'
        return `协议: ${u.protocol}\n主机: ${u.host}\n域名: ${u.hostname}\n端口: ${u.port || '(默认)'}\n路径: ${u.pathname}\n查询参数:\n${params}\n锚点: ${u.hash || '(无)'}`
      } catch { return 'URL 格式不合法' }
    } },
  { id: 'port-service', name: '端口与服务对照表', category: '开发', icon: 'database', color: D, description: '查询常见端口号对应的服务。', keywords: ['端口', '服务', '对照', '网络'], kind: 'text',
    transform: (text) => {
      const map = { 20: 'FTP-DATA', 21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 53: 'DNS', 80: 'HTTP', 110: 'POP3', 143: 'IMAP', 443: 'HTTPS', 3306: 'MySQL', 3389: 'RDP', 5432: 'PostgreSQL', 6379: 'Redis', 8080: 'HTTP-Alt', 27017: 'MongoDB' }
      const q = text.trim()
      if (!q) return Object.entries(map).map(([p, s]) => `${p}\t${s}`).join('\n')
      return q.split(/[\s,]+/).map((n) => `${n}\t${map[n] || '未知服务'}`).join('\n')
    } },
  { id: 'log-level', name: '日志级别说明器', category: '开发', icon: 'file', color: D, description: '说明常见日志级别的含义与使用场景。', keywords: ['日志级别', 'DEBUG', 'INFO', 'ERROR'], kind: 'text',
    transform: () => `DEBUG  — 调试信息，开发期详细输出\nINFO   — 常规信息，程序正常运行记录\nWARN   — 警告，可能出现问题但不影响运行\nERROR  — 错误，某功能失败需关注\nFATAL  — 致命错误，程序可能崩溃\nTRACE  — 最细粒度追踪，比 DEBUG 更详细\n\n级别从低到高: TRACE < DEBUG < INFO < WARN < ERROR < FATAL\n生产环境通常设为 INFO 或 WARN。` },
  { id: 'stack-beautify', name: '堆栈信息美化器', category: '开发', icon: 'file', color: D, description: '把压缩的错误堆栈整理成可读格式。', keywords: ['堆栈', '错误', 'stack trace', '美化'], kind: 'text',
    transform: (text) => text.replace(/at\s+/g, '\n  at ').split(/\r?\n/).map((x) => x.trim()).filter(Boolean).join('\n') },
  { id: 'duration-parse', name: '时间长度解析器', category: '开发', icon: 'clock', color: D, description: '解析 "1h30m" 之类时长为秒数。', keywords: ['时长', '解析', '时间', '秒数'], kind: 'text',
    transform: (text) => {
      return text.split(/\r?\n/).filter((x) => x.trim()).map((line) => {
        let total = 0, m
        const re = /(\d+(?:\.\d+)?)\s*(d|h|m|s|天|小时|分|秒)/g
        while ((m = re.exec(line))) {
          const n = Number(m[1]), u = m[2]
          total += u.startsWith('d') || u === '天' ? n * 86400 : u.startsWith('h') || u === '小时' ? n * 3600 : u.startsWith('m') || u === '分' ? n * 60 : n
        }
        return `${line.trim()} → ${total} 秒 (${(total / 60).toFixed(2)} 分)`
      }).join('\n')
    } },

  // ===== 二十二 CSS 与前端样式（查询/生成类） =====
  { id: 'glassmorphism', name: '玻璃拟态生成器', category: '开发', icon: 'palette', color: D, description: '生成玻璃拟态(毛玻璃)效果的 CSS。', keywords: ['玻璃拟态', 'Glassmorphism', 'CSS', '毛玻璃'], kind: 'text',
    fields: [{ key: 'blur', label: '模糊度(px)', def: '10' }, { key: 'alpha', label: '透明度', def: '0.15' }],
    transform: (text, v) => `.glass {\n  background: rgba(255, 255, 255, ${v.alpha});\n  backdrop-filter: blur(${v.blur}px);\n  -webkit-backdrop-filter: blur(${v.blur}px);\n  border: 1px solid rgba(255, 255, 255, 0.3);\n  border-radius: 16px;\n  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);\n}` },
  { id: 'neumorphism', name: '拟物/新拟态生成器', category: '开发', icon: 'palette', color: D, description: '生成新拟态(Neumorphism)阴影 CSS。', keywords: ['新拟态', 'Neumorphism', 'CSS', '阴影'], kind: 'text',
    fields: [{ key: 'bg', label: '背景色', def: '#e0e5ec' }, { key: 'dist', label: '距离(px)', def: '9' }],
    transform: (text, v) => `.neu {\n  background: ${v.bg};\n  border-radius: 20px;\n  box-shadow: ${v.dist}px ${v.dist}px 16px #a3b1c6, ${v.dist}px ${v.dist}px 16px #ffffff;\n}\n.neu-pressed {\n  box-shadow: inset ${v.dist}px ${v.dist}px 16px #a3b1c6, inset -${v.dist}px -${v.dist}px 16px #ffffff;\n}` },
  { id: 'selector-test', name: 'CSS 选择器测试器', category: '开发', icon: 'code', color: D, description: '检验选择器语法并说明含义。', keywords: ['CSS', '选择器', '测试', '语法'], kind: 'text',
    transform: (text) => {
      const sels = text.split(/\r?\n/).filter((x) => x.trim())
      return sels.map((s) => {
        const notes = []
        if (s.startsWith('#')) notes.push('ID 选择器')
        else if (s.startsWith('.')) notes.push('类选择器')
        else notes.push('元素选择器')
        if (s.includes(':')) notes.push('含伪类/伪元素: ' + (s.match(/::?[\w-]+/g) || []).join(','))
        if (s.includes('>')) notes.push('子元素选择器')
        if (s.includes(' ')) notes.push('后代选择器')
        const valid = /^[^{}]+$/.test(s)
        return `${s.trim()} → ${notes.join('；')} | ${valid ? '语法基本有效' : '含非法字符'}`
      }).join('\n')
    } },
  { id: 'focus-style', name: '焦点样式生成器', category: '开发', icon: 'palette', color: D, description: '生成可访问的键盘焦点样式 CSS。', keywords: ['焦点', 'focus', '无障碍', 'CSS'], kind: 'text',
    fields: [{ key: 'color', label: '焦点色', def: '#2563eb' }],
    transform: (text, v) => `/* 键盘焦点（无障碍）*/\n:focus-visible {\n  outline: 3px solid ${v.color};\n  outline-offset: 2px;\n  border-radius: 4px;\n}\n\n/* 移除鼠标点击的默认轮廓，保留键盘焦点 */\n:focus:not(:focus-visible) {\n  outline: none;\n}` },

  // ===== 二十三 网络与协议（本地分析/生成类） =====
  { id: 'webhook-payload', name: 'Webhook 负载生成器', category: '开发', icon: 'code', color: D, description: '生成常见平台的 Webhook 请求体示例。', keywords: ['Webhook', '负载', 'payload', 'JSON'], kind: 'text',
    fields: [{ key: 'platform', label: '平台', def: 'slack', options: [{ value: 'slack', label: 'Slack' }, { value: 'dingtalk', label: '钉钉' }, { value: 'wecom', label: '企业微信' }, { value: 'github', label: 'GitHub' }] }],
    transform: (text, v) => {
      const msg = text.trim() || '测试消息'
      const payloads = {
        slack: { text: msg, blocks: [{ type: 'section', text: { type: 'mrkdwn', text: msg } }] },
        dingtalk: { msgtype: 'text', text: { content: msg } },
        wecom: { msgtype: 'text', text: { content: msg } },
        github: { text: msg, username: 'webhook-bot' },
      }
      return JSON.stringify(payloads[v.platform] || payloads.slack, null, 2)
    } },
  { id: 'signature-demo', name: '签名算法演示器', category: '安全', icon: 'key', color: S, description: '演示常见 API 签名的拼接规则。', keywords: ['签名', 'API', 'HMAC', '算法'], kind: 'text',
    transform: (text) => {
      const params = text.trim() || 'a=1&b=2&ts=1234567890'
      const sorted = params.split('&').sort().join('&')
      return `原始参数: ${params}\n\n1. 按 key 字典序排序:\n   ${sorted}\n\n2. 拼接密钥(假设 secret=abc):\n   ${sorted}&key=abc\n\n3. 计算 HMAC-SHA256 后转十六进制即为签名\n\n注意: 不同平台规则不同，请以官方文档为准。`
    } },
  { id: 'hsts-checklist', name: 'HSTS/安全头检查清单', category: '安全', icon: 'shield', color: S, description: '列出网站应配置的安全响应头。', keywords: ['HSTS', '安全头', '检查', 'HTTPS'], kind: 'text',
    transform: () => `应配置的安全响应头:\n\nStrict-Transport-Security: max-age=31536000; includeSubDomains; preload\nX-Content-Type-Options: nosniff\nX-Frame-Options: DENY (或 SAMEORIGIN)\nReferrer-Policy: strict-origin-when-cross-origin\nContent-Security-Policy: default-src 'self'\nPermissions-Policy: geolocation=(), microphone=()\nX-XSS-Protection: 0 (现代浏览器已废弃)\n\nHSTS 要求全站 HTTPS，preload 需提交浏览器预加载列表。` },
  { id: 'web-vitals', name: 'Web 性能指标解释器', category: '开发', icon: 'chart', color: D, description: '解释 Core Web Vitals 指标含义。', keywords: ['Web Vitals', 'LCP', 'CLS', 'INP', '性能'], kind: 'text',
    transform: () => `Core Web Vitals:\n\nLCP (最大内容绘制) — 加载性能\n  良好 ≤ 2.5s，需改进 2.5-4s，差 > 4s\n\nINP (交互到下次绘制) — 交互响应\n  良好 ≤ 200ms，需改进 200-500ms，差 > 500ms\n\nCLS (累积布局偏移) — 视觉稳定性\n  良好 ≤ 0.1，需改进 0.1-0.25，差 > 0.25\n\n其他: TTFB ≤ 800ms, FCP ≤ 1.8s 为佳。` },

  // ===== 二十四 数据生成与假数据 =====
  { id: 'fake-users', name: '假用户数据生成器', category: '开发', icon: 'database', color: D, description: '批量生成测试用的假用户数据。', keywords: ['假数据', '用户', '测试', '生成器'], kind: 'text',
    fields: [{ key: 'n', label: '生成条数', def: '10' }],
    transform: (text, v) => {
      const surnames = ['张', '李', '王', '刘', '陈', '杨', '赵', '黄']
      const names = ['伟', '芳', '娜', '敏', '静', '强', '磊', '洋']
      const domains = ['example.com', 'test.com', 'mail.com']
      let seed = 12345
      const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
      const pick = (a) => a[Math.floor(rnd() * a.length)]
      const out = ['id,name,email,phone,age']
      for (let i = 1; i <= Math.min(Number(v.n), 500); i++) {
        const name = pick(surnames) + pick(names)
        out.push(`${i},${name},user${i}@${pick(domains)},138${String(Math.floor(rnd() * 1e8)).padStart(8, '0')},${18 + Math.floor(rnd() * 45)}`)
      }
      return out.join('\n')
    } },
  { id: 'fake-log', name: '假日志生成器', category: '开发', icon: 'file', color: D, description: '生成测试用的访问日志。', keywords: ['假日志', '日志', '测试', '生成'], kind: 'text',
    fields: [{ key: 'n', label: '生成条数', def: '20' }],
    transform: (text, v) => {
      const methods = ['GET', 'POST', 'PUT', 'DELETE']
      const paths = ['/api/users', '/api/orders', '/home', '/login', '/product/1']
      const codes = [200, 200, 200, 404, 500, 301]
      let seed = 999
      const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
      const pick = (a) => a[Math.floor(rnd() * a.length)]
      const out = []
      for (let i = 0; i < Math.min(Number(v.n), 500); i++) {
        const ip = `192.168.${Math.floor(rnd() * 255)}.${Math.floor(rnd() * 255)}`
        const time = new Date(Date.now() - i * 60000).toISOString().slice(0, 19)
        out.push(`${ip} - - [${time}] "${pick(methods)} ${pick(paths)} HTTP/1.1" ${pick(codes)} ${Math.floor(rnd() * 5000)}`)
      }
      return out.join('\n')
    } },
  { id: 'serial-generator', name: '序列号/订单号生成器', category: '开发', icon: 'hashtag', color: D, description: '按规则批量生成序列号或订单号。', keywords: ['序列号', '订单号', '批量', '生成'], kind: 'text',
    fields: [{ key: 'prefix', label: '前缀', def: 'ORD' }, { key: 'n', label: '数量', def: '20' }, { key: 'len', label: '数字位数', def: '6' }],
    transform: (text, v) => {
      const out = []
      for (let i = 1; i <= Math.min(Number(v.n), 1000); i++) out.push(`${v.prefix}${String(i).padStart(Number(v.len) || 6, '0')}`)
      return out.join('\n')
    } },
  { id: 'fake-csv', name: '假 CSV 生成器', category: '开发', icon: 'table', color: D, description: '按指定列生成假数据 CSV。', keywords: ['假数据', 'CSV', '测试', '生成'], kind: 'text',
    fields: [{ key: 'cols', label: '列名(逗号分隔)', def: 'name,age,city' }, { key: 'n', label: '行数', def: '10' }],
    transform: (text, v) => {
      const cols = v.cols.split(',').map((x) => x.trim()).filter(Boolean)
      const pool = ['北京', '上海', '广州', '深圳', '杭州', '成都']
      let seed = 777
      const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
      const out = [cols.join(',')]
      for (let i = 0; i < Math.min(Number(v.n), 500); i++) out.push(cols.map((c) => /age|年龄/.test(c) ? String(18 + Math.floor(rnd() * 45)) : /city|城市/.test(c) ? pool[Math.floor(rnd() * pool.length)] : `${c}_${i + 1}`).join(','))
      return out.join('\n')
    } },

  // ===== 二十五 加密、哈希与安全（本地算法） =====
  { id: 'hash-compare', name: '多算法哈希对照器', category: '安全', icon: 'hashtag', color: S, description: '对照同一文本在不同哈希算法下的结果。', keywords: ['哈希', '对照', '算法', '校验'], kind: 'text',
    transform: (text) => {
      // 简单的 FNV 系列作为演示（浏览器无内置 MD5/SHA）
      const fnv1a = (s, seed, prime) => { let h = seed; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, prime) >>> 0 } return h >>> 0 }
      return `输入: ${text}\n\nFNV-1a 32: ${fnv1a(text, 2166136261, 16777619).toString(16)}\nFNV-1a 32(alt): ${fnv1a(text, 2166136261, 16777619).toString(16).toUpperCase()}\nDJB2: ${(() => { let h = 5381; for (let i = 0; i < text.length; i++) h = (h * 33 + text.charCodeAt(i)) >>> 0; return h.toString(16) })()}\n长度: ${text.length}\n\n注: SHA/MD5 请使用站内的「哈希计算」工具。`
    } },
  { id: 'password-policy', name: '密码规则校验器', category: '安全', icon: 'key', color: S, description: '按自定义规则检查密码强度。', keywords: ['密码', '规则', '校验', '强度'], kind: 'text',
    fields: [{ key: 'min', label: '最小长度', def: '8' }],
    transform: (text, v) => {
      const p = text, min = Number(v.min)
      const rules = [
        [`长度 ≥ ${min}`, p.length >= min],
        ['含小写字母', /[a-z]/.test(p)],
        ['含大写字母', /[A-Z]/.test(p)],
        ['含数字', /\d/.test(p)],
        ['含特殊字符', /[^a-zA-Z0-9]/.test(p)],
        ['无连续重复', !/(.)\1{2,}/.test(p)],
      ]
      const passed = rules.filter(([, ok]) => ok).length
      return rules.map(([name, ok]) => `${ok ? '✓' : '✗'} ${name}`).join('\n') + `\n\n通过 ${passed}/${rules.length} 项，强度: ${passed >= 6 ? '强' : passed >= 4 ? '中' : '弱'}`
    } },
  { id: 'phone-mask', name: '手机号/邮箱掩码器', category: '安全', icon: 'shield', color: S, description: '把手机号与邮箱转成可公开显示的掩码。', keywords: ['掩码', '手机号', '邮箱', '隐私'], kind: 'text',
    transform: (text) => text.split(/\r?\n/).filter((x) => x.trim()).map((line) => {
      if (/^1\d{10}$/.test(line.trim())) return `${line.slice(0, 3)}****${line.slice(7)} (手机号)`
      if (/@/.test(line)) { const [a, b] = line.split('@'); return `${a.slice(0, 2)}***@${b} (邮箱)` }
      if (/^\d{15,18}$/.test(line.trim())) return `${line.slice(0, 6)}********${line.slice(-4)} (证件号)`
      return line + ' (未识别)'
    }).join('\n') },
  { id: 'privacy-checklist', name: '隐私自查清单', category: '安全', icon: 'shield', color: S, description: '发布内容前的隐私风险自查项。', keywords: ['隐私', '自查', '清单', '发布'], kind: 'text',
    transform: () => `发布前隐私自查:\n\n□ 图片中是否含门牌号、快递单、车牌？\n□ 背景是否暴露住址、公司位置？\n□ 截图是否含手机号、邮箱、订单号？\n□ 是否泄露他人肖像未获授权？\n□ 文档元数据是否含作者、位置信息？\n□ 聊天记录是否含第三方隐私？\n□ 是否有可反推身份的独特信息组合？\n□ 定位信息是否已关闭？\n\n逐项确认后再发布。` },
  { id: 'device-info', name: '设备信息查看器', category: '开发', icon: 'info', color: D, description: '查看浏览器上报的 UA、语言、时区等信息。', keywords: ['设备信息', 'UA', '浏览器', '时区'], kind: 'text',
    transform: () => `浏览器上报信息（本工具需浏览器环境）：\n\n请在页面运行时查看。若你在编辑器中预览，UA 信息不可用。\n\n可获取项:\n- navigator.userAgent\n- navigator.language\n- screen 分辨率\n- Intl 时区\n- 设备像素比\n- 是否支持触摸\n\n注: 本工具为静态说明，实际检测请在浏览器打开。`, notes: '此为离线说明版，静态构建下无法读取真实浏览器信息。' },
]
