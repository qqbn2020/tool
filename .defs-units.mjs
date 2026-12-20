// 第三批：单位换算 + 时间日期 + 生活健康 计算类
export const tools = [
  // ===== 三十一 单位与度量换算 =====
  { id: 'density-calc', name: '密度与比重计算器', category: '数学', icon: 'ruler', color: '#6366f1', description: '质量、体积、密度三者互算并判断浮沉。', keywords: ['密度', '比重', '质量', '体积'], kind: 'calc',
    fields: [{ key: 'm', label: '质量 m', def: '1000', unit: 'g' }, { key: 'V', label: '体积 V', def: '500', unit: 'cm³' }],
    compute: (v) => ({ rows: [['密度 ρ=m/V', r(v.m / v.V, 6) + ' g/cm³'], ['换算', r(v.m / v.V * 1000, 2) + ' kg/m³'], ['相对水比重', r(v.m / v.V, 4)]], chips: [r(v.m / v.V, 3) + ' g/cm³'] }) },
  { id: 'fuel-consumption', name: '流量与油耗换算器', category: '生活', icon: 'ruler', color: '#be185d', description: 'L/100km 与 MPG 互转。', keywords: ['油耗', 'MPG', '百公里', '换算'], kind: 'calc',
    fields: [{ key: 'val', label: '数值', def: '8' }, { key: 'from', label: '单位', def: 'l100', options: [{ value: 'l100', label: 'L/100km' }, { value: 'mpg', label: 'MPG(美)' }, { value: 'mpguk', label: 'MPG(英)' }] }],
    compute: (v, raw) => {
      let l100
      if (raw.from === 'mpg') l100 = 235.214583 / v.val
      else if (raw.from === 'mpguk') l100 = 282.480936 / v.val
      else l100 = v.val
      return { rows: [['L/100km', f2(l100)], ['MPG(美)', f2(l100 > 0 ? 235.214583 / l100 : 0)], ['MPG(英)', f2(l100 > 0 ? 282.480936 / l100 : 0)], ['km/L', f2(l100 > 0 ? 100 / l100 : 0)]], chips: [f2(l100) + ' L/100km'] }
    } },
  { id: 'photo-exposure', name: '摄影曝光换算器', category: '生活', icon: 'image', color: '#be185d', description: '光圈、快门、ISO 之间的曝光当量换算。', keywords: ['曝光', '光圈', '快门', 'ISO', '摄影'], kind: 'calc',
    fields: [{ key: 'av', label: '光圈 f 值', def: '2.8' }, { key: 'tv', label: '快门(1/x 秒)', def: '125' }, { key: 'iso', label: 'ISO', def: '100' }],
    compute: (v) => {
      const ev = Math.log2(v.av * v.av / (1 / v.tv)) + Math.log2(v.iso / 100)
      return { rows: [['曝光值 EV(ISO100)', r(ev, 2)], ['等效 f/2.8 快门', `1/${Math.round(v.tv * v.iso / 100)}`], ['等效 ISO100 光圈', 'f/' + r(v.av / Math.sqrt(v.iso / 100), 2)], ['进光量档位', r(Math.log2(v.iso / 100), 2) + ' 档']], chips: [`EV ${r(ev, 1)}`] }
    } },
  { id: 'custom-unit', name: '单位自定义换算器', category: '数学', icon: 'ruler', color: '#6366f1', description: '自定义两个单位的系数做互转。', keywords: ['自定义单位', '换算', '系数'], kind: 'calc',
    fields: [{ key: 'val', label: '数值', def: '100' }, { key: 'factor', label: '1 A = ? B', def: '3.6' }, { key: 'dir', label: '方向', def: 'ab', options: [{ value: 'ab', label: 'A → B' }, { value: 'ba', label: 'B → A' }] }],
    compute: (v, raw) => {
      const out = raw.dir === 'ab' ? v.val * v.factor : v.val / v.factor
      return { rows: [[raw.dir === 'ab' ? 'A→B' : 'B→A', r(out, 6)]], chips: [r(out, 3)] }
    } },
  { id: 'length-convert', name: '长度换算器', category: '数学', icon: 'ruler', color: '#6366f1', description: '毫米、厘米、米、公里、英寸、英尺互转。', keywords: ['长度', '换算', '米', '英寸'], kind: 'calc',
    fields: [{ key: 'val', label: '数值', def: '1' }, { key: 'from', label: '从', def: 'm', options: [{ value: 'mm', label: '毫米' }, { value: 'cm', label: '厘米' }, { value: 'm', label: '米' }, { value: 'km', label: '公里' }, { value: 'in', label: '英寸' }, { value: 'ft', label: '英尺' }] }],
    compute: (v, raw) => {
      const toMm = { mm: 1, cm: 10, m: 1000, km: 1000000, in: 25.4, ft: 304.8 }
      const mm = v.val * toMm[raw.from]
      return { rows: [['毫米', r(mm, 4)], ['厘米', r(mm / 10, 4)], ['米', r(mm / 1000, 6)], ['公里', r(mm / 1e6, 8)], ['英寸', r(mm / 25.4, 4)], ['英尺', r(mm / 304.8, 4)]], chips: [r(mm / 1000, 4) + ' m'] }
    } },
  { id: 'weight-convert', name: '质量换算器', category: '数学', icon: 'ruler', color: '#6366f1', description: '克、千克、斤、磅、盎司互转。', keywords: ['质量', '重量', '斤', '磅', '换算'], kind: 'calc',
    fields: [{ key: 'val', label: '数值', def: '1' }, { key: 'from', label: '从', def: 'kg', options: [{ value: 'g', label: '克' }, { value: 'kg', label: '千克' }, { value: 'jin', label: '斤' }, { value: 'lb', label: '磅' }, { value: 'oz', label: '盎司' }] }],
    compute: (v, raw) => {
      const toG = { g: 1, kg: 1000, jin: 500, lb: 453.59237, oz: 28.3495231 }
      const g = v.val * toG[raw.from]
      return { rows: [['克', r(g, 4)], ['千克', r(g / 1000, 6)], ['斤', r(g / 500, 4)], ['磅', r(g / 453.59237, 4)], ['盎司', r(g / 28.3495231, 4)]], chips: [r(g / 1000, 4) + ' kg'] }
    } },
  { id: 'area-convert', name: '面积换算器', category: '数学', icon: 'ruler', color: '#6366f1', description: '平方米、平方公里、亩、平方英尺互转。', keywords: ['面积', '亩', '平方米', '换算'], kind: 'calc',
    fields: [{ key: 'val', label: '数值', def: '1' }, { key: 'from', label: '从', def: 'sqm', options: [{ value: 'sqm', label: '平方米' }, { value: 'sqkm', label: '平方公里' }, { value: 'mu', label: '亩' }, { value: 'sqft', label: '平方英尺' }] }],
    compute: (v, raw) => {
      const toSqm = { sqm: 1, sqkm: 1e6, mu: 666.6666667, sqft: 0.09290304 }
      const sqm = v.val * toSqm[raw.from]
      return { rows: [['平方米', r(sqm, 4)], ['平方公里', r(sqm / 1e6, 8)], ['亩', r(sqm / 666.6666667, 4)], ['平方英尺', r(sqm / 0.09290304, 2)]], chips: [r(sqm, 2) + ' ㎡'] }
    } },
  { id: 'volume-convert', name: '体积换算器', category: '数学', icon: 'ruler', color: '#6366f1', description: '毫升、升、立方厘米、加仑互转。', keywords: ['体积', '容量', '升', '加仑'], kind: 'calc',
    fields: [{ key: 'val', label: '数值', def: '1' }, { key: 'from', label: '从', def: 'l', options: [{ value: 'ml', label: '毫升' }, { value: 'l', label: '升' }, { value: 'cc', label: '立方厘米' }, { value: 'gal', label: '加仑(美)' }, { value: 'floz', label: '液体盎司' }] }],
    compute: (v, raw) => {
      const toMl = { ml: 1, l: 1000, cc: 1, gal: 3785.411784, floz: 29.5735296 }
      const ml = v.val * toMl[raw.from]
      return { rows: [['毫升', r(ml, 4)], ['升', r(ml / 1000, 6)], ['立方厘米', r(ml, 4)], ['美制加仑', r(ml / 3785.411784, 5)], ['液体盎司', r(ml / 29.5735296, 4)]], chips: [r(ml / 1000, 3) + ' L'] }
    } },
  { id: 'speed-convert', name: '速度换算器', category: '数学', icon: 'ruler', color: '#6366f1', description: 'm/s、km/h、mph、节互转。', keywords: ['速度', 'km/h', 'mph', '节', '换算'], kind: 'calc',
    fields: [{ key: 'val', label: '数值', def: '100' }, { key: 'from', label: '从', def: 'kmh', options: [{ value: 'ms', label: 'm/s' }, { value: 'kmh', label: 'km/h' }, { value: 'mph', label: 'mph' }, { value: 'knot', label: '节' }] }],
    compute: (v, raw) => {
      const toMs = { ms: 1, kmh: 1 / 3.6, mph: 0.44704, knot: 0.514444 }
      const ms = v.val * toMs[raw.from]
      return { rows: [['m/s', r(ms, 4)], ['km/h', r(ms * 3.6, 4)], ['mph', r(ms / 0.44704, 4)], ['节', r(ms / 0.514444, 4)]], chips: [r(ms * 3.6, 1) + ' km/h'] }
    } },
  { id: 'pressure-convert', name: '压力换算器', category: '数学', icon: 'ruler', color: '#6366f1', description: 'Pa、kPa、bar、atm、psi 互转。', keywords: ['压力', '压强', 'bar', 'psi', '换算'], kind: 'calc',
    fields: [{ key: 'val', label: '数值', def: '101325' }, { key: 'from', label: '从', def: 'pa', options: [{ value: 'pa', label: 'Pa' }, { value: 'kpa', label: 'kPa' }, { value: 'bar', label: 'bar' }, { value: 'atm', label: 'atm' }, { value: 'psi', label: 'psi' }] }],
    compute: (v, raw) => {
      const toPa = { pa: 1, kpa: 1000, bar: 100000, atm: 101325, psi: 6894.757 }
      const pa = v.val * toPa[raw.from]
      return { rows: [['Pa', r(pa, 2)], ['kPa', r(pa / 1000, 5)], ['bar', r(pa / 1e5, 6)], ['atm', r(pa / 101325, 6)], ['psi', r(pa / 6894.757, 4)]], chips: [r(pa / 1e5, 3) + ' bar'] }
    } },
  { id: 'temp-convert-extra', name: '温度换算器', category: '数学', icon: 'ruler', color: '#6366f1', description: '摄氏、华氏、开尔文互转。', keywords: ['温度', '摄氏', '华氏', '开尔文'], kind: 'calc',
    fields: [{ key: 'val', label: '数值', def: '25' }, { key: 'from', label: '从', def: 'c', options: [{ value: 'c', label: '摄氏度' }, { value: 'f', label: '华氏度' }, { value: 'k', label: '开尔文' }] }],
    compute: (v, raw) => {
      let c
      if (raw.from === 'f') c = (v.val - 32) * 5 / 9
      else if (raw.from === 'k') c = v.val - 273.15
      else c = v.val
      return { rows: [['摄氏度', r(c, 4)], ['华氏度', r(c * 9 / 5 + 32, 4)], ['开尔文', r(c + 273.15, 4)]], chips: [r(c, 1) + ' °C'] }
    } },
  { id: 'data-convert', name: '数据存储单位换算', category: '编码', icon: 'database', color: '#8b5cf6', description: 'bit、Byte、KB、MB、GB、TB 互转。', keywords: ['数据存储', 'GB', 'MB', '字节', '换算'], kind: 'calc',
    fields: [{ key: 'val', label: '数值', def: '1' }, { key: 'from', label: '从', def: 'gb', options: [{ value: 'bit', label: 'bit' }, { value: 'b', label: 'Byte' }, { value: 'kb', label: 'KB' }, { value: 'mb', label: 'MB' }, { value: 'gb', label: 'GB' }, { value: 'tb', label: 'TB' }] }],
    compute: (v, raw) => {
      const toBit = { bit: 1, b: 8, kb: 8e3, mb: 8e6, gb: 8e9, tb: 8e12 }
      const bits = v.val * toBit[raw.from]
      return { rows: [['bit', r(bits, 2)], ['Byte', r(bits / 8, 2)], ['KB', r(bits / 8e3, 4)], ['MB', r(bits / 8e6, 6)], ['GB', r(bits / 8e9, 8)], ['TB', r(bits / 8e12, 10)]], chips: [r(bits / 8e9, 3) + ' GB'] }
    } },
  { id: 'angle-convert-extra', name: '角度单位换算', category: '数学', icon: 'ruler', color: '#6366f1', description: '度、弧度、梯度、毫弧度互转。', keywords: ['角度', '弧度', '度', '换算'], kind: 'calc',
    fields: [{ key: 'val', label: '数值', def: '180' }, { key: 'from', label: '从', def: 'deg', options: [{ value: 'deg', label: '度' }, { value: 'rad', label: '弧度' }, { value: 'grad', label: '梯度' }] }],
    compute: (v, raw) => {
      let deg = v.val
      if (raw.from === 'rad') deg = v.val * 180 / Math.PI
      else if (raw.from === 'grad') deg = v.val * 0.9
      return { rows: [['度', r(deg, 6)], ['弧度', r(deg * Math.PI / 180, 8)], ['梯度', r(deg / 0.9, 6)], ['毫弧度', r(deg * Math.PI / 180 * 1000, 4)]], chips: [r(deg * Math.PI / 180, 4) + ' rad'] }
    } },
  { id: 'clothing-size', name: '服装尺码对照', category: '生活', icon: 'ruler', color: '#be185d', description: '国际 S/M/L 与中国、欧码、美码对照。', keywords: ['服装', '尺码', '国际码', '对照'], kind: 'calc',
    fields: [{ key: 'size', label: '选择尺码', def: 'M', options: [{ value: 'XS', label: 'XS' }, { value: 'S', label: 'S' }, { value: 'M', label: 'M' }, { value: 'L', label: 'L' }, { value: 'XL', label: 'XL' }] }],
    compute: (v, raw) => {
      const map = { XS: ['155/80A', '34', '0-2'], S: ['160/84A', '36', '4-6'], M: ['165/88A', '38', '8-10'], L: ['170/92A', '40', '12-14'], XL: ['175/96A', '42', '16-18'] }
      const x = map[raw.size] || map.M
      return { rows: [['国际码', raw.size], ['中国码', x[0]], ['欧码', x[1]], ['美码', x[2]]], chips: [raw.size + ' ≈ ' + x[0]] }
    } },
  { id: 'screen-size', name: '屏幕尺寸计算器', category: '生活', icon: 'image', color: '#be185d', description: '由对角线尺寸与比例算屏幕长宽与面积。', keywords: ['屏幕', '尺寸', '对角线', '长宽'], kind: 'calc',
    fields: [{ key: 'diag', label: '对角线', def: '27', unit: '英寸' }, { key: 'ratio', label: '宽高比', def: '16', options: [{ value: '16', label: '16:9' }, { value: '4', label: '4:3' }, { value: '21', label: '21:9' }] }],
    compute: (v, raw) => {
      const hRatio = raw.ratio === '16' ? 9 / 16 : raw.ratio === '4' ? 3 / 4 : 9 / 21
      const cm = v.diag * 2.54
      const w = cm / Math.sqrt(1 + hRatio * hRatio)
      const h = w * hRatio
      return { rows: [['宽度', f2(w) + ' cm'], ['高度', f2(h) + ' cm'], ['面积', f2(w * h / 100) + ' dm²'], ['像素密度(1920宽)', f2(1920 / (w / 2.54)) + ' PPI']], chips: [f2(w) + '×' + f2(h) + ' cm'] }
    } },

  // ===== 三十二 时间与日期 =====
  { id: 'time-span', name: '时长计算器', category: '时间', icon: 'clock', color: '#f59e0b', description: '把多段时长相加并换算为多种单位。', keywords: ['时长', '时间', '相加', '换算'], kind: 'calc',
    fields: [{ key: 'h', label: '小时', def: '2' }, { key: 'm', label: '分钟', def: '35' }, { key: 's', label: '秒', def: '0' }],
    compute: (v) => {
      const total = v.h * 3600 + v.m * 60 + v.s
      return { rows: [['总秒数', String(total)], ['总分钟', r(total / 60, 4)], ['总小时', r(total / 3600, 4)], ['天', r(total / 86400, 6)]], chips: [`${v.h}h${v.m}m${v.s}s`] }
    } },
  { id: 'workdays', name: '工作日计算器', category: '时间', icon: 'calendar', color: '#f59e0b', description: '计算两日期间的工作日天数。', keywords: ['工作日', '日期', '天数', '周末'], kind: 'calc',
    fields: [{ key: 'start', label: '开始日期', def: '2026-01-01' }, { key: 'end', label: '结束日期', def: '2026-12-31' }],
    compute: (v, raw) => {
      const a = new Date(raw.start), b = new Date(raw.end)
      if (isNaN(a.getTime()) || isNaN(b.getTime())) return { rows: [['错误', '日期格式不合法']], notes: '' }
      let days = 0, work = 0, cur = new Date(a)
      while (cur <= b && days < 100000) { const d = cur.getDay(); if (d !== 0 && d !== 6) work++; cur.setDate(cur.getDate() + 1); days++ }
      return { rows: [['总天数', String(days)], ['工作日', String(work)], ['周末天数', String(days - work)]], chips: [`${work} 个工作日`], notes: '未扣除法定节假日，仅排除周六周日。' }
    } },
  { id: 'age-exact', name: '年龄计算器', category: '时间', icon: 'calendar', color: '#f59e0b', description: '按生日算精确年龄与下次生日倒计时。', keywords: ['年龄', '生日', '周岁', '倒计时'], kind: 'calc',
    fields: [{ key: 'birth', label: '出生日期', def: '1995-06-15' }],
    compute: (v, raw) => {
      const b = new Date(raw.birth), now = new Date()
      if (isNaN(b.getTime())) return { rows: [['错误', '日期格式不合法']], notes: '' }
      let years = now.getFullYear() - b.getFullYear()
      let months = now.getMonth() - b.getMonth()
      let days = now.getDate() - b.getDate()
      if (days < 0) { months--; days += new Date(now.getFullYear(), now.getMonth(), 0).getDate() }
      if (months < 0) { years--; months += 12 }
      const totalDays = Math.floor((now.getTime() - b.getTime()) / 86400000)
      const next = new Date(now.getFullYear(), b.getMonth(), b.getDate())
      if (next < now) next.setFullYear(next.getFullYear() + 1)
      const until = Math.ceil((next.getTime() - now.getTime()) / 86400000)
      return { rows: [['周岁', `${years} 岁`], ['精确', `${years}岁${months}月${days}天`], ['已出生天数', String(totalDays)], ['距下次生日', `${until} 天`]], chips: [`${years} 岁`] }
    } },
  { id: 'week-number', name: '周数与周历生成器', category: '时间', icon: 'calendar', color: '#f59e0b', description: '查某日期是第几周并列出该周日期。', keywords: ['周数', 'ISO周', '周历', '日期'], kind: 'calc',
    fields: [{ key: 'date', label: '日期', def: '2026-12-20' }],
    compute: (v, raw) => {
      const d = new Date(raw.date)
      if (isNaN(d.getTime())) return { rows: [['错误', '日期格式不合法']], notes: '' }
      const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
      const dayNum = (t.getUTCDay() + 6) % 7
      t.setUTCDate(t.getUTCDate() - dayNum + 3)
      const firstThu = new Date(Date.UTC(t.getUTCFullYear(), 0, 4))
      const week = 1 + Math.round((t.getTime() - firstThu.getTime()) / 604800000 - ((firstThu.getUTCDay() + 6) % 7 - 3) / 7)
      const monday = new Date(d); monday.setDate(d.getDate() - (d.getDay() + 6) % 7)
      const weekDates = []
      for (let i = 0; i < 7; i++) { const x = new Date(monday); x.setDate(monday.getDate() + i); weekDates.push(`${x.getMonth() + 1}/${x.getDate()}`) }
      return { rows: [['ISO 周数', `第 ${week} 周`], ['所在年', String(t.getUTCFullYear())], ['本周日期', weekDates.join('  ')]], chips: [`第 ${week} 周`] }
    } },
  { id: 'anniversary', name: '纪念日计算器', category: '时间', icon: 'calendar', color: '#f59e0b', description: '计算在一起或某事件已过去多少天。', keywords: ['纪念日', '在一起', '天数', '倒计时'], kind: 'calc',
    fields: [{ key: 'date', label: '纪念日期', def: '2020-01-01' }],
    compute: (v, raw) => {
      const d = new Date(raw.date), now = new Date()
      if (isNaN(d.getTime())) return { rows: [['错误', '日期格式不合法']], notes: '' }
      const days = Math.floor((now.getTime() - d.getTime()) / 86400000)
      const years = Math.floor(days / 365.25)
      return { rows: [['已过去', `${days} 天`], ['约合', `${years} 年`], ['总小时', String(days * 24)], ['1000天纪念', days < 1000 ? `还有 ${1000 - days} 天` : `已过 ${days - 1000} 天`]], chips: [`${days} 天`] }
    } },
  { id: 'date-add', name: '日期加减计算器', category: '时间', icon: 'calendar', color: '#f59e0b', description: '在某日期上加减若干天/月/年。', keywords: ['日期', '加减', '推算', '天数'], kind: 'calc',
    fields: [{ key: 'date', label: '基准日期', def: '2026-01-01' }, { key: 'n', label: '数值', def: '100' }, { key: 'unit', label: '单位', def: 'day', options: [{ value: 'day', label: '天' }, { value: 'month', label: '月' }, { value: 'year', label: '年' }] }],
    compute: (v, raw) => {
      const d = new Date(raw.date)
      if (isNaN(d.getTime())) return { rows: [['错误', '日期格式不合法']], notes: '' }
      const r2 = new Date(d)
      if (raw.unit === 'day') r2.setDate(d.getDate() + v.n)
      else if (raw.unit === 'month') r2.setMonth(d.getMonth() + v.n)
      else r2.setFullYear(d.getFullYear() + v.n)
      return { rows: [['原日期', raw.date], ['结果日期', r2.toISOString().slice(0, 10)], ['星期', ['日', '一', '二', '三', '四', '五', '六'][r2.getDay()]]], chips: [r2.toISOString().slice(0, 10)] }
    } },
  { id: 'date-diff', name: '日期相差计算器', category: '时间', icon: 'calendar', color: '#f59e0b', description: '计算两个日期相差的天数/周/月。', keywords: ['日期', '相差', '间隔', '天数'], kind: 'calc',
    fields: [{ key: 'a', label: '日期 A', def: '2026-01-01' }, { key: 'b', label: '日期 B', def: '2026-06-01' }],
    compute: (v, raw) => {
      const a = new Date(raw.a), b = new Date(raw.b)
      if (isNaN(a.getTime()) || isNaN(b.getTime())) return { rows: [['错误', '日期格式不合法']], notes: '' }
      const days = Math.round((b.getTime() - a.getTime()) / 86400000)
      return { rows: [['相差天数', String(Math.abs(days))], ['相差周数', r(Math.abs(days) / 7, 2)], ['相差月数(约)', r(Math.abs(days) / 30.44, 2)], ['先后', days >= 0 ? 'B 晚于 A' : 'B 早于 A']], chips: [`${Math.abs(days)} 天`] }
    } },
  { id: 'stopwatch-lap', name: '秒表与分段计时', category: '时间', icon: 'clock', color: '#f59e0b', description: '说明:本工具为纯本地秒表逻辑演示。', keywords: ['秒表', '计时', '分段'], kind: 'calc',
    fields: [{ key: 'start', label: '开始时刻(秒)', def: '0' }, { key: 'end', label: '结束时刻(秒)', def: '125.5' }],
    compute: (v) => {
      const d = Math.max(0, v.end - v.start)
      const h = Math.floor(d / 3600), m = Math.floor(d % 3600 / 60), s = d % 60
      return { rows: [['经过时间', `${h}h ${m}m ${s.toFixed(2)}s`], ['总秒数', f2(d)], ['总毫秒', String(Math.round(d * 1000))]], chips: [`${m}m${s.toFixed(1)}s`] }
    } },
  { id: 'iso-week-date', name: 'ISO 周历查询', category: '时间', icon: 'calendar', color: '#f59e0b', description: '由 ISO 年与周数反查该周周一日期。', keywords: ['ISO', '周历', '周数', '日期'], kind: 'calc',
    fields: [{ key: 'year', label: 'ISO 年', def: '2026' }, { key: 'week', label: '周数', def: '1' }],
    compute: (v) => {
      const jan4 = new Date(Date.UTC(v.year, 0, 4))
      const day = (jan4.getUTCDay() + 6) % 7
      const monday = new Date(jan4); monday.setUTCDate(jan4.getUTCDate() - day + (Math.round(v.week) - 1) * 7)
      const sunday = new Date(monday); sunday.setUTCDate(monday.getUTCDate() + 6)
      return { rows: [['周一', monday.toISOString().slice(0, 10)], ['周日', sunday.toISOString().slice(0, 10)]], chips: [monday.toISOString().slice(0, 10)] }
    } },
  { id: 'work-hours', name: '加班工时计算器', category: '时间', icon: 'clock', color: '#f59e0b', description: '由上下班打卡时间算实际工时与加班。', keywords: ['工时', '加班', '打卡', '工作时间'], kind: 'calc',
    fields: [{ key: 'in', label: '上班时间(如 9:00)', def: '9:00' }, { key: 'out', label: '下班时间(如 18:30)', def: '18:30' }, { key: 'break', label: '午休分钟', def: '60' }, { key: 'standard', label: '标准工时', def: '8' }],
    compute: (v, raw) => {
      const parse = (s) => { const p = s.split(':'); return Number(p[0]) + Number(p[1]) / 60 }
      const worked = parse(raw.out) - parse(raw.in) - v.break / 60
      const overtime = Math.max(0, worked - v.standard)
      return { rows: [['实际工时', r(worked, 2) + ' 小时'], ['加班时长', r(overtime, 2) + ' 小时'], ['是否加班', overtime > 0 ? '是' : '否']], chips: [`${r(worked, 1)} 小时`] }
    } },

  // ===== 三十五 生活健康（计算类） =====
  { id: 'protein-intake', name: '蛋白质摄入计算器', category: '生活', icon: 'heart', color: '#ec4899', description: '按体重与训练目标算每日蛋白质需求。', keywords: ['蛋白质', '摄入', '健身', '营养'], kind: 'calc',
    fields: [{ key: 'weight', label: '体重', def: '70', unit: 'kg' }, { key: 'goal', label: '目标', def: '1.6', options: [{ value: '1.2', label: '普通 1.2g/kg' }, { value: '1.6', label: '增肌 1.6g/kg' }, { value: '2.0', label: '高强度 2.0g/kg' }] }],
    compute: (v) => ({ rows: [['每日蛋白质', f2(v.weight * v.goal) + ' g'], ['每餐参考(3餐)', f2(v.weight * v.goal / 3) + ' g'], ['约合鸡蛋', r(v.weight * v.goal / 6, 1) + ' 个']], chips: [f2(v.weight * v.goal) + ' g/天'] }) },
  { id: 'pace-time', name: '配速与完赛时间计算器', category: '生活', icon: 'heart', color: '#ec4899', description: '跑步配速、距离、时间三者互算。', keywords: ['配速', '跑步', '完赛', '马拉松'], kind: 'calc',
    fields: [{ key: 'dist', label: '距离', def: '42.195', unit: 'km' }, { key: 'pace', label: '配速(分/公里)', def: '5.5' }],
    compute: (v) => {
      const mins = v.dist * v.pace, h = Math.floor(mins / 60), m = Math.floor(mins % 60), s = Math.round((mins % 1) * 60)
      return { rows: [['预计用时', `${h}小时${m}分${s}秒`], ['总分钟', f2(mins)], ['每5公里', f2(v.pace * 5) + ' 分'], ['半程用时', f2(mins / 2) + ' 分']], chips: [`${h}h${m}m`] }
    } },
  { id: 'one-rm', name: '1RM 计算器', category: '生活', icon: 'heart', color: '#ec4899', description: '由训练重量与次数估算最大单次重量。', keywords: ['1RM', '力量', '卧推', '深蹲'], kind: 'calc',
    fields: [{ key: 'w', label: '重量', def: '100', unit: 'kg' }, { key: 'reps', label: '次数', def: '5' }],
    compute: (v) => {
      const epley = v.w * (1 + v.reps / 30), brzycki = v.w / (1.0278 - 0.0278 * v.reps)
      return { rows: [['Epley 公式', f2(epley) + ' kg'], ['Brzycki 公式', Number.isFinite(brzycki) ? f2(brzycki) + ' kg' : '—'], ['80% 训练重量', f2(epley * 0.8) + ' kg']], chips: [`1RM ≈ ${f2(epley)} kg`] }
    } },
  { id: 'bmi-cn', name: 'BMI 与体脂估算器', category: '生活', icon: 'heart', color: '#ec4899', description: '计算 BMI、健康体重区间与基础代谢。', keywords: ['BMI', '体脂', '体重', '基础代谢'], kind: 'calc',
    fields: [{ key: 'h', label: '身高', def: '175', unit: 'cm' }, { key: 'w', label: '体重', def: '70', unit: 'kg' }, { key: 'age', label: '年龄', def: '30' }, { key: 'sex', label: '性别', def: 'm', options: [{ value: 'm', label: '男' }, { value: 'f', label: '女' }] }],
    compute: (v, raw) => {
      const m = v.h / 100, bmi = v.w / (m * m)
      const bmr = raw.sex === 'm' ? 10 * v.w + 6.25 * v.h - 5 * v.age + 5 : 10 * v.w + 6.25 * v.h - 5 * v.age - 161
      const level = bmi < 18.5 ? '偏瘦' : bmi < 24 ? '正常' : bmi < 28 ? '超重' : '肥胖'
      return { rows: [['BMI', r(bmi, 2) + ' (' + level + ')'], ['健康体重区间', f2(18.5 * m * m) + '–' + f2(23.9 * m * m) + ' kg'], ['基础代谢', f2(bmr) + ' kcal'], ['每日消耗(轻活动)', f2(bmr * 1.375) + ' kcal']], chips: [`BMI ${r(bmi, 1)}`] }
    } },
  { id: 'water-intake', name: '饮水量计算器', category: '生活', icon: 'heart', color: '#ec4899', description: '按体重与活动量推荐每日饮水量。', keywords: ['饮水', '喝水', '水分', '健康'], kind: 'calc',
    fields: [{ key: 'w', label: '体重', def: '70', unit: 'kg' }, { key: 'act', label: '活动量', def: '1.3', options: [{ value: '1.2', label: '久坐' }, { value: '1.3', label: '轻度' }, { value: '1.5', label: '中度' }, { value: '1.7', label: '高强度' }] }],
    compute: (v) => ({ rows: [['基础饮水', f2(v.w * 35) + ' ml'], ['活动调整后', f2(v.w * 35 * v.act / 1.3) + ' ml'], ['约合杯数(250ml)', r(v.w * 35 * v.act / 1.3 / 250, 1) + ' 杯']], chips: [f2(v.w * 35 * v.act / 1.3) + ' ml'] }) },
  { id: 'sleep-cycle', name: '睡眠周期计算器', category: '生活', icon: 'heart', color: '#ec4899', description: '按90分钟周期推荐入睡或起床时间。', keywords: ['睡眠', '周期', '入睡', '起床'], kind: 'calc',
    fields: [{ key: 'wake', label: '计划起床时间', def: '7:00' }, { key: 'cycles', label: '睡眠周期数', def: '5' }],
    compute: (v, raw) => {
      const p = raw.wake.split(':'), wake = Number(p[0]) + Number(p[1]) / 60
      const back = v.cycles * 1.5
      let bed = wake - back; if (bed < 0) bed += 24
      const h = Math.floor(bed), m = Math.round((bed % 1) * 60)
      return { rows: [['建议入睡时间', `${h}:${String(m).padStart(2, '0')}`], ['睡眠时长', f2(back) + ' 小时'], ['周期数', String(v.cycles)]], chips: [`${h}:${String(m).padStart(2, '0')} 入睡`] }
    } },
  { id: 'heart-rate-zone', name: '心率区间计算器', category: '生活', icon: 'heart', color: '#ec4899', description: '按年龄估算最大心率与各训练区间。', keywords: ['心率', '最大心率', '有氧', '燃脂'], kind: 'calc',
    fields: [{ key: 'age', label: '年龄', def: '30' }],
    compute: (v) => {
      const max = 220 - v.age
      return { rows: [['估算最大心率', String(max)], ['燃脂区(60-70%)', `${Math.round(max * 0.6)}–${Math.round(max * 0.7)}`], ['有氧区(70-80%)', `${Math.round(max * 0.7)}–${Math.round(max * 0.8)}`], ['无氧区(80-90%)', `${Math.round(max * 0.8)}–${Math.round(max * 0.9)}`]], chips: [`最大 ${max}`] }
    } },
  { id: 'due-date', name: '预产期计算器', category: '生活', icon: 'heart', color: '#ec4899', description: '按末次月经推算预产期与当前孕周。', keywords: ['预产期', '孕周', '怀孕', '末次月经'], kind: 'calc',
    fields: [{ key: 'lmp', label: '末次月经第一天', def: '2026-06-01' }],
    compute: (v, raw) => {
      const d = new Date(raw.lmp), now = new Date()
      if (isNaN(d.getTime())) return { rows: [['错误', '日期格式不合法']], notes: '' }
      const due = new Date(d); due.setDate(d.getDate() + 280)
      const days = Math.floor((now.getTime() - d.getTime()) / 86400000)
      return { rows: [['预产期', due.toISOString().slice(0, 10)], ['当前孕周', days >= 0 ? r(days / 7, 1) + ' 周' : '—'], ['已孕天数', String(Math.max(0, days))], ['距预产期', String(Math.ceil((due.getTime() - now.getTime()) / 86400000)) + ' 天']], chips: [due.toISOString().slice(0, 10)] }
    } },
  { id: 'calorie-burn-extra', name: '运动消耗热量计算器', category: '生活', icon: 'heart', color: '#ec4899', description: '按体重、运动类型与时长估算消耗。', keywords: ['热量', '消耗', '运动', '卡路里'], kind: 'calc',
    fields: [{ key: 'w', label: '体重', def: '70', unit: 'kg' }, { key: 'met', label: '运动强度', def: '7', options: [{ value: '3.5', label: '散步' }, { value: '5', label: '快走' }, { value: '7', label: '慢跑' }, { value: '9', label: '跑步' }, { value: '6', label: '骑车' }] }, { key: 'min', label: '时长', def: '60', unit: '分钟' }],
    compute: (v) => ({ rows: [['消耗热量', f2(v.met * v.w * v.min / 60) + ' kcal'], ['约合米饭', r(v.met * v.w * v.min / 60 / 200, 1) + ' 碗'], ['MET 值', String(v.met)]], chips: [f2(v.met * v.w * v.min / 60) + ' kcal'] }) },
  { id: 'tdee', name: '基础代谢与每日消耗计算器', category: '生活', icon: 'heart', color: '#ec4899', description: '算 BMR 与不同活动水平下的 TDEE。', keywords: ['基础代谢', 'BMR', 'TDEE', '热量'], kind: 'calc',
    fields: [{ key: 'w', label: '体重', def: '70', unit: 'kg' }, { key: 'h', label: '身高', def: '175', unit: 'cm' }, { key: 'age', label: '年龄', def: '30' }, { key: 'sex', label: '性别', def: 'm', options: [{ value: 'm', label: '男' }, { value: 'f', label: '女' }] }],
    compute: (v, raw) => {
      const bmr = raw.sex === 'm' ? 10 * v.w + 6.25 * v.h - 5 * v.age + 5 : 10 * v.w + 6.25 * v.h - 5 * v.age - 161
      return { rows: [['基础代谢 BMR', f2(bmr) + ' kcal'], ['久坐 TDEE', f2(bmr * 1.2) + ' kcal'], ['中度 TDEE', f2(bmr * 1.55) + ' kcal'], ['高强度 TDEE', f2(bmr * 1.725) + ' kcal']], chips: [`BMR ${f2(bmr)}`] }
    } },
  { id: 'body-fat', name: '体脂率估算器', category: '生活', icon: 'heart', color: '#ec4899', description: '用腰围身高估算体脂率(美海军公式)。', keywords: ['体脂率', '腰围', '估算', '身材'], kind: 'calc',
    fields: [{ key: 'waist', label: '腰围', def: '80', unit: 'cm' }, { key: 'h', label: '身高', def: '175', unit: 'cm' }, { key: 'age', label: '年龄', def: '30' }, { key: 'sex', label: '性别', def: 'm', options: [{ value: 'm', label: '男' }, { value: 'f', label: '女' }] }],
    compute: (v, raw) => {
      const whr = v.waist / v.h
      const bf = raw.sex === 'm' ? (whr - 0.4) * 100 : (whr - 0.35) * 110
      return { rows: [['腰高比 WHtR', r(whr, 3)], ['估算体脂率(近似)', f2(bf) + '%'], ['健康腰高比', '< 0.5'], ['风险提示', whr >= 0.5 ? '腹部肥胖风险' : '正常']], chips: [f2(bf) + '%'], notes: '用腰高比粗略估算，精确体脂需体脂秤或专业测量。' }
    } },
  { id: 'pet-age', name: '猫狗年龄换算器', category: '生活', icon: 'heart', color: '#ec4899', description: '把宠物年龄换算成人类的等效年龄。', keywords: ['猫', '狗', '年龄', '宠物'], kind: 'calc',
    fields: [{ key: 'age', label: '宠物年龄', def: '3' }, { key: 'type', label: '宠物', def: 'dog', options: [{ value: 'dog', label: '狗' }, { value: 'cat', label: '猫' }] }],
    compute: (v, raw) => {
      let human
      if (raw.type === 'dog') human = v.age <= 2 ? v.age * 10.5 : 21 + (v.age - 2) * 4.3
      else human = v.age <= 2 ? (v.age === 1 ? 15 : 24) : 24 + (v.age - 2) * 4
      return { rows: [['宠物年龄', String(v.age)], ['等效人类年龄', r(human, 1) + ' 岁']], chips: [`≈ ${r(human, 0)} 岁`] }
    } },
  { id: 'currency-tip', name: '账单分摊计算器', category: '生活', icon: 'coins', color: '#be185d', description: '按人数与自定义比例分摊账单。', keywords: ['分摊', 'AA', '账单', '人均'], kind: 'calc',
    fields: [{ key: 'total', label: '总金额', def: '600' }, { key: 'people', label: '人数', def: '3' }],
    compute: (v) => ({ rows: [['总额', f2(v.total)], ['人数', String(v.people)], ['人均', f2(v.people > 0 ? v.total / v.people : 0)]], chips: [`人均 ${f2(v.people > 0 ? v.total / v.people : 0)}`] }) },
]
