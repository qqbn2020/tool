// 第一批：科学工程 + 数学 + 单位 + 部分财务计算工具
const C = { 科学: '#6366f1', 数学: '#6366f1', 生活: '#ec4899', 时间: '#f59e0b', 编码: '#8b5cf6' }
export const tools = [
  // ===== 四十 科学与工程计算 =====
  {
    id: 'series-parallel', name: '电路串联并联计算器', category: '数学', icon: 'bolt', color: C.数学,
    description: '计算多个电阻或电容串联、并联后的等效值。',
    keywords: ['电阻', '电容', '串联', '并联', '等效'],
    kind: 'calc',
    fields: [
      { key: 'vals', label: '元件值（空格分隔）', def: '100 200 300' },
      { key: 'type', label: '元件类型', def: 'R', options: [{ value: 'R', label: '电阻（Ω）' }, { value: 'C', label: '电容（μF）' }] },
      { key: 'mode', label: '连接方式', def: 'series', options: [{ value: 'series', label: '串联' }, { value: 'parallel', label: '并联' }] },
    ],
    compute: (v, raw) => {
      const xs = parseNums(raw.vals)
      if (!xs.length) return { rows: [['错误', '请输入至少一个数值']], notes: '' }
      const unit = v.type === 1 || raw.type === 'C' ? 'μF' : 'Ω'
      const isC = raw.type === 'C'
      const series = raw.mode === 'series'
      let eq
      if (series) {
        if (isC) eq = 1 / xs.reduce((a, x) => a + 1 / x, 0)
        else eq = xs.reduce((a, x) => a + x, 0)
      } else {
        if (isC) eq = xs.reduce((a, x) => a + x, 0)
        else eq = 1 / xs.reduce((a, x) => a + 1 / x, 0)
      }
      return {
        rows: [
          ['元件个数', String(xs.length)],
          [series ? '串联等效' : '并联等效', `${r(eq, 6)} ${unit}`],
          ['元件类型', isC ? '电容' : '电阻'],
        ],
        chips: [`等效 ${r(eq, 4)} ${unit}`],
        notes: isC ? '注意：电容串并联规律与电阻相反（串联倒数求和、并联直接相加）。' : '电阻串联直接相加、并联取倒数求和。',
      }
    },
  },
  {
    id: 'beam-load', name: '梁的受力估算器', category: '数学', icon: 'ruler', color: C.数学,
    description: '简支梁中央集中载荷的弯矩与挠度估算。',
    keywords: ['梁', '弯矩', '挠度', '简支梁', '受力'],
    kind: 'calc',
    fields: [
      { key: 'F', label: '集中力 F', def: '1000', unit: 'N' },
      { key: 'L', label: '梁长 L', def: '4', unit: 'm' },
      { key: 'E', label: '弹性模量 E', def: '200000000000', unit: 'Pa' },
      { key: 'I', label: '截面惯性矩 I', def: '0.0001', unit: 'm⁴' },
    ],
    compute: (v) => {
      const { F, L, E, I } = v
      const M = F * L / 4
      const defl = E > 0 && I > 0 ? F * Math.pow(L, 3) / (48 * E * I) : 0
      return {
        rows: [
          ['最大弯矩 M = FL/4', `${r(M, 2)} N·m`],
          ['跨中最大挠度 δ = FL³/(48EI)', `${r(defl, 6)} m`],
          ['挠度（毫米）', `${r(defl * 1000, 3)} mm`],
          ['支反力（每端）', `${r(F / 2, 2)} N`],
        ],
        chips: [`弯矩 ${r(M, 1)} N·m`],
        notes: '假设简支梁、载荷作用于跨中、材料线弹性。钢 E 约 2.0×10¹¹ Pa，矩形截面 I=bh³/12。',
      }
    },
  },
  {
    id: 'pressure-buoyancy', name: '压强与浮力计算器', category: '数学', icon: 'calculator', color: C.数学,
    description: '计算液体压强、浮力并判断物体浮沉。',
    keywords: ['压强', '浮力', '密度', '浮沉', '阿基米德'],
    kind: 'calc',
    fields: [
      { key: 'rho', label: '液体密度 ρ', def: '1000', unit: 'kg/m³' },
      { key: 'g', label: '重力加速度 g', def: '9.8', unit: 'm/s²' },
      { key: 'h', label: '深度 h', def: '2', unit: 'm' },
      { key: 'V', label: '排开体积 V', def: '0.01', unit: 'm³' },
      { key: 'm', label: '物体质量 m', def: '5', unit: 'kg' },
    ],
    compute: (v) => {
      const P = v.rho * v.g * v.h
      const Fb = v.rho * v.g * v.V
      const G = v.m * v.g
      const state = Fb > G ? '上浮' : Fb < G ? '下沉' : '悬浮'
      return {
        rows: [
          ['液体压强 P=ρgh', `${r(P, 1)} Pa`],
          ['浮力 F=ρgV', `${r(Fb, 2)} N`],
          ['物体重力 G=mg', `${r(G, 2)} N`],
          ['浮沉判断', state],
        ],
        chips: [state],
      }
    },
  },
  {
    id: 'snr-noise', name: '信噪比与噪声系数', category: '数学', icon: 'chart', color: C.数学,
    description: 'dB 与线性比互算，级联噪声系数与 SNR 估算。',
    keywords: ['信噪比', 'SNR', '噪声系数', 'dB', '分贝'],
    kind: 'calc',
    fields: [
      { key: 'sig', label: '信号功率', def: '100', unit: 'mW' },
      { key: 'noise', label: '噪声功率', def: '1', unit: 'mW' },
      { key: 'nf', label: '噪声系数 NF', def: '2', unit: 'dB' },
    ],
    compute: (v) => {
      const snrLin = v.noise > 0 ? v.sig / v.noise : 0
      const snrDb = snrLin > 0 ? 10 * Math.log10(snrLin) : 0
      const nfLin = Math.pow(10, v.nf / 10)
      return {
        rows: [
          ['信噪比（线性）', r(snrLin, 4)],
          ['信噪比（dB）', `${r(snrDb, 2)} dB`],
          ['噪声系数（线性）', r(nfLin, 4)],
          ['输出 SNR 估算', `${r(snrDb - v.nf, 2)} dB`],
        ],
        chips: [`SNR ${r(snrDb, 1)} dB`],
        notes: 'dB = 10·log₁₀(比值)，噪声系数每增加 1 dB，输出信噪比降低 1 dB。',
      }
    },
  },
  {
    id: 'sensor-calib', name: '传感器标定换算器', category: '数学', icon: 'ruler', color: C.数学,
    description: '两点标定：把 ADC 原始值线性映射到物理量。',
    keywords: ['传感器', '标定', 'ADC', '线性映射', '换算'],
    kind: 'calc',
    fields: [
      { key: 'raw', label: '当前 ADC 值', def: '512' },
      { key: 'a0', label: '标定点0 原始值', def: '0' },
      { key: 'b0', label: '标定点0 物理量', def: '0' },
      { key: 'a1', label: '标定点1 原始值', def: '1023' },
      { key: 'b1', label: '标定点1 物理量', def: '100' },
    ],
    compute: (v) => {
      const k = v.a1 !== v.a0 ? (v.b1 - v.b0) / (v.a1 - v.a0) : 0
      const out = v.b0 + k * (v.raw - v.a0)
      return {
        rows: [
          ['斜率 k', r(k, 6)],
          ['物理量 = b0 + k·(raw−a0)', r(out, 4)],
          ['标定公式', `y = ${r(k, 6)}·x + ${r(v.b0 - k * v.a0, 4)}`],
        ],
        chips: [`结果 ${r(out, 2)}`],
        notes: '采用两点线性插值标定，两点原始值不能相同。',
      }
    },
  },
  {
    id: 'ph-concentration', name: 'pH 与浓度换算器', category: '数学', icon: 'calculator', color: C.数学,
    description: 'pH 与氢离子浓度互算，支持强酸强碱。',
    keywords: ['pH', '氢离子', '浓度', '酸碱性'],
    kind: 'calc',
    fields: [
      { key: 'mode', label: '输入类型', def: 'ph', options: [{ value: 'ph', label: 'pH 值' }, { value: 'conc', label: '氢离子浓度 mol/L' }] },
      { key: 'val', label: '数值', def: '7' },
    ],
    compute: (v, raw) => {
      if (raw.mode === 'conc') {
        const c = v.val
        const ph = c > 0 ? -Math.log10(c) : 0
        return { rows: [['氢离子浓度', `${c} mol/L`], ['pH', r(ph, 3)], ['性质', ph < 7 ? '酸性' : ph > 7 ? '碱性' : '中性']], chips: [`pH ${r(ph, 2)}`] }
      }
      const ph = v.val
      const c = Math.pow(10, -ph)
      return { rows: [['pH', String(ph)], ['氢离子浓度', `${c.toExponential(4)} mol/L`], ['性质', ph < 7 ? '酸性' : ph > 7 ? '碱性' : '中性']], chips: [`[H⁺] ${c.toExponential(2)}`] }
    },
  },
  {
    id: 'buffer-solution', name: '缓冲溶液配制计算器', category: '数学', icon: 'calculator', color: C.数学,
    description: '按 Henderson-Hasselbalch 方程算缓冲液配比。',
    keywords: ['缓冲溶液', 'Henderson', 'pH', '配制', '弱酸'],
    kind: 'calc',
    fields: [
      { key: 'pka', label: 'pKa', def: '4.76' },
      { key: 'ph', label: '目标 pH', def: '5.0' },
      { key: 'c', label: '总浓度', def: '0.1', unit: 'mol/L' },
      { key: 'vol', label: '配制体积', def: '1', unit: 'L' },
    ],
    compute: (v) => {
      const ratio = Math.pow(10, v.ph - v.pka)
      const base = v.c * v.vol * ratio / (1 + ratio)
      const acid = v.c * v.vol - base
      return {
        rows: [
          ['[A⁻]/[HA] 比值', r(ratio, 4)],
          ['弱酸用量', `${r(acid, 4)} mol`],
          ['共轭碱用量', `${r(base, 4)} mol`],
          ['有效缓冲范围', `${r(v.pka - 1, 2)} ~ ${r(v.pka + 1, 2)}`],
        ],
        chips: [`比值 ${r(ratio, 2)}`],
        notes: 'pH = pKa + log([A⁻]/[HA])，缓冲能力在 pH≈pKa 时最强。',
      }
    },
  },
  {
    id: 'error-analysis', name: '实验数据误差分析器', category: '数学', icon: 'chart', color: C.数学,
    description: '计算平均值、标准差、相对误差与不确定度。',
    keywords: ['误差', '标准差', '平均值', '不确定度', '实验'],
    kind: 'calc',
    fields: [
      { key: 'data', label: '测量值（空格分隔）', def: '10.02 10.01 9.99 10.03 10.00' },
      { key: 'true', label: '真值（可选，0 表示未知）', def: '10' },
    ],
    compute: (v, raw) => {
      const xs = parseNums(raw.data)
      const n = xs.length
      if (!n) return { rows: [['错误', '请输入测量值']], notes: '' }
      const mean = xs.reduce((a, b) => a + b, 0) / n
      const varc = n > 1 ? xs.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1) : 0
      const sd = Math.sqrt(varc)
      const sem = n > 0 ? sd / Math.sqrt(n) : 0
      const err = v.true !== 0 ? Math.abs(mean - v.true) : 0
      const rel = v.true !== 0 ? err / Math.abs(v.true) : 0
      return {
        rows: [
          ['样本数 n', String(n)],
          ['平均值', r(mean, 6)],
          ['样本标准差 s', r(sd, 6)],
          ['标准误 SEM', r(sem, 6)],
          ['绝对误差', r(err, 6)],
          ['相对误差', v.true !== 0 ? pct(rel, 3) : '真值未知'],
          ['结果表示', `${r(mean, 4)} ± ${r(sem, 4)}`],
        ],
        chips: [`均值 ${r(mean, 3)}`],
      }
    },
  },
  {
    id: 'radio-link', name: '无线电链路预算', category: '数学', icon: 'bolt', color: C.数学,
    description: '用自由空间损耗估算接收功率与通信余量。',
    keywords: ['链路预算', '自由空间损耗', '接收功率', '无线电'],
    kind: 'calc',
    fields: [
      { key: 'pt', label: '发射功率', def: '20', unit: 'dBm' },
      { key: 'gt', label: '发射增益', def: '2', unit: 'dBi' },
      { key: 'gr', label: '接收增益', def: '2', unit: 'dBi' },
      { key: 'f', label: '频率', def: '2400', unit: 'MHz' },
      { key: 'd', label: '距离', def: '100', unit: 'm' },
      { key: 'sens', label: '接收灵敏度', def: '-80', unit: 'dBm' },
    ],
    compute: (v) => {
      const fspl = 32.44 + 20 * Math.log10(v.f) + 20 * Math.log10(v.d / 1000)
      const pr = v.pt + v.gt + v.gr - fspl
      const margin = pr - v.sens
      return {
        rows: [
          ['自由空间损耗', `${r(fspl, 2)} dB`],
          ['接收功率', `${r(pr, 2)} dBm`],
          ['链路余量', `${r(margin, 2)} dB`],
          ['链路状态', margin > 0 ? '可用' : '不足'],
        ],
        chips: [margin > 0 ? '链路可用' : '余量不足'],
        notes: 'FSPL = 32.44 + 20log₁₀f(MHz) + 20log₁₀d(km)，未计入遮挡与多径。',
      }
    },
  },
  // ===== 二十八 数学计算 =====
  {
    id: 'factor-finder', name: '因数与约数查找器', category: '数学', icon: 'hashtag', color: C.数学,
    description: '列出一个正整数的所有因数并判断是否为质数。',
    keywords: ['因数', '约数', '整除', '质数'],
    kind: 'calc',
    fields: [{ key: 'n', label: '正整数 n', def: '360' }],
    compute: (v) => {
      const n = Math.floor(v.n)
      if (n < 1) return { rows: [['错误', '请输入正整数']], notes: '' }
      const ds = []
      for (let i = 1; i * i <= n; i++) if (n % i === 0) { ds.push(i); if (i !== n / i) ds.push(n / i) }
      ds.sort((a, b) => a - b)
      return {
        rows: [['因数个数', String(ds.length)], ['所有因数', ds.join(', ')], ['是否为质数', ds.length === 2 ? '是' : '否']],
        chips: [`共 ${ds.length} 个因数`],
        notes: ds.length > 40 ? '因数较多，仅展示前若干：' + ds.slice(0, 40).join(', ') + ' …' : '',
      }
    },
  },
  {
    id: 'rounding', name: '取整与舍入工具', category: '数学', icon: 'calculator', color: C.数学,
    description: '对比向下、向上、四舍五入与截断的结果。',
    keywords: ['取整', '舍入', '四舍五入', 'floor', 'ceil'],
    kind: 'calc',
    fields: [
      { key: 'x', label: '数值', def: '3.7' },
      { key: 'd', label: '保留小数位', def: '0' },
    ],
    compute: (v) => {
      const m = Math.pow(10, v.d)
      return {
        rows: [
          ['原值', String(v.x)],
          ['向下取整 floor', String(Math.floor(v.x))],
          ['向上取整 ceil', String(Math.ceil(v.x))],
          ['截断 trunc', String(Math.trunc(v.x))],
          ['四舍五入', String(Math.round(v.x * m) / m)],
          ['保留 ' + v.d + ' 位（toFixed）', v.x.toFixed(v.d)],
        ],
      }
    },
  },
  {
    id: 'func-table', name: '函数值表格生成器', category: '数学', icon: 'table', color: C.数学,
    description: '按步长生成常见函数在区间内的取值表。',
    keywords: ['函数表', '取值', '步长', 'sin', 'log'],
    kind: 'calc',
    fields: [
      { key: 'fn', label: '函数', def: 'sin', options: ['sin', 'cos', 'tan', 'x²', '√x', 'ln x', 'e^x'].map((x) => ({ value: x, label: x })) },
      { key: 'from', label: '起点 x', def: '0' },
      { key: 'to', label: '终点 x', def: '10' },
      { key: 'step', label: '步长', def: '1' },
    ],
    compute: (v, raw) => {
      if (v.step <= 0) return { rows: [['错误', '步长必须大于 0']], notes: '' }
      const kind = raw.fn
      const lines = ['x\t' + kind]
      let i = 0
      for (let x = v.from; x <= v.to + 1e-9 && i < 200; x += v.step, i++) {
        let y = Math.sin(x)
        if (kind === 'cos') y = Math.cos(x)
        else if (kind === 'tan') y = Math.tan(x)
        else if (kind === 'x²') y = x * x
        else if (kind === '√x') y = Math.sqrt(x)
        else if (kind === 'ln x') y = Math.log(x)
        else if (kind === 'e^x') y = Math.exp(x)
        lines.push(`${r(x, 4)}\t${r(y, 6)}`)
      }
      return {
        rows: [['区间', `${v.from} ~ ${v.to}，步长 ${v.step}`], [kind + ' 取值', lines.length > 2 ? lines.slice(1, 13).join('  ') : '无']],
        text: lines.join('\n'),
        notes: '表格文本可复制，最多生成 200 行。',
      }
    },
  },
  {
    id: 'quadratic-solver', name: '一元二次方程求解', category: '数学', icon: 'calculator', color: C.数学,
    description: '求 ax²+bx+c=0 的实数根并显示判别式。',
    keywords: ['二次方程', '判别式', '求根', '一元二次'],
    kind: 'calc',
    fields: [
      { key: 'a', label: 'a', def: '1' },
      { key: 'b', label: 'b', def: '-3' },
      { key: 'c', label: 'c', def: '2' },
    ],
    compute: (v) => {
      const d = v.b * v.b - 4 * v.a * v.c
      return {
        rows: [['判别式 Δ', r(d, 4)], ['解', quadratic(v.a, v.b, v.c)], ['根的性质', d > 0 ? '两个不等实根' : d === 0 ? '两个相等实根' : '无实根']],
        chips: [d >= 0 ? '有实根' : '无实根'],
      }
    },
  },
  {
    id: 'comb-perm', name: '排列组合计算器', category: '数学', icon: 'calculator', color: C.数学,
    description: '精确计算组合数 C(n,k) 与排列数 P(n,k)。',
    keywords: ['排列', '组合', '阶乘', '二项式系数'],
    kind: 'calc',
    fields: [
      { key: 'n', label: '总数 n', def: '10' },
      { key: 'k', label: '选取数 k', def: '3' },
    ],
    compute: (v) => {
      const n = Math.floor(v.n), k = Math.floor(v.k)
      return {
        rows: [
          ['组合数 C(n,k)', comb(n, k)],
          ['排列数 P(n,k)', perm(n, k)],
          ['n!', factorial(n)],
          ['有效性', k >= 0 && k <= n ? '有效' : 'k 需在 0~n 之间'],
        ],
        chips: [`C = ${comb(n, k)}`],
      }
    },
  },
  {
    id: 'bigint-calc', name: '大整数精确计算', category: '数学', icon: 'calculator', color: C.数学,
    description: '用 BigInt 做大整数加减乘幂运算，无精度损失。',
    keywords: ['大整数', 'BigInt', '精确计算', '阶乘'],
    kind: 'calc',
    fields: [
      { key: 'a', label: '整数 a', def: '12345678901234567890' },
      { key: 'b', label: '整数 b', def: '9876543210' },
    ],
    compute: (v, raw) => {
      try {
        const A = BigInt(raw.a.trim()), B = BigInt(raw.b.trim())
        return {
          rows: [['a + b', (A + B).toString()], ['a − b', (A - B).toString()], ['a × b', (A * B).toString()], ['a ÷ b', B !== 0n ? (A / B).toString() : '除零错误'], ['a mod b', B !== 0n ? (A % B).toString() : '—']],
          notes: '基于 BigInt 精确运算，无浮点误差。',
        }
      } catch { return { rows: [['错误', '请输入合法整数']], notes: '' } }
    },
  },
  {
    id: 'gauss-elim', name: '二元一次方程组求解', category: '数学', icon: 'calculator', color: C.数学,
    description: '用克拉默法则解二元一次方程组。',
    keywords: ['方程组', '二元一次', '克拉默法则', '线性方程'],
    kind: 'calc',
    fields: [
      { key: 'a1', label: 'a₁x+b₁y=c₁ 中的 a₁', def: '2' },
      { key: 'b1', label: 'b₁', def: '1' },
      { key: 'c1', label: 'c₁', def: '5' },
      { key: 'a2', label: 'a₂x+b₂y=c₂ 中的 a₂', def: '1' },
      { key: 'b2', label: 'b₂', def: '-1' },
      { key: 'c2', label: 'c₂', def: '1' },
    ],
    compute: (v) => {
      const D = v.a1 * v.b2 - v.a2 * v.b1
      if (D === 0) return { rows: [['判别式 D', '0'], ['解', '无唯一解（平行或重合）']], chips: ['无唯一解'] }
      const Dx = v.c1 * v.b2 - v.c2 * v.b1
      const Dy = v.a1 * v.c2 - v.a2 * v.c1
      return {
        rows: [['判别式 D', r(D, 4)], ['x = Dx/D', r(Dx / D, 6)], ['y = Dy/D', r(Dy / D, 6)], ['验算1', r(v.a1 * Dx / D + v.b1 * Dy / D, 4)], ['验算2', r(v.a2 * Dx / D + v.b2 * Dy / D, 4)]],
        chips: [`x=${r(Dx / D, 2)}, y=${r(Dy / D, 2)}`],
      }
    },
  },
  {
    id: 'circle-calc', name: '圆的周长与面积计算', category: '数学', icon: 'calculator', color: C.数学,
    description: '由半径或直径算圆的周长、面积、扇形相关量。',
    keywords: ['圆', '周长', '面积', '扇形', '半径'],
    kind: 'calc',
    fields: [
      { key: 'r', label: '半径 r', def: '5' },
      { key: 'deg', label: '扇形圆心角（度）', def: '60' },
    ],
    compute: (v) => {
      const { r: R, deg } = v
      return {
        rows: [
          ['直径', r(2 * R, 4)],
          ['周长 C=2πr', r(2 * Math.PI * R, 4)],
          ['面积 S=πr²', r(Math.PI * R * R, 4)],
          [`${deg}° 扇形弧长`, r(2 * Math.PI * R * deg / 360, 4)],
          [`${deg}° 扇形面积`, r(Math.PI * R * R * deg / 360, 4)],
        ],
        chips: [`面积 ${r(Math.PI * R * R, 2)}`],
      }
    },
  },
  {
    id: 'nth-root', name: '任意次方根计算器', category: '数学', icon: 'calculator', color: C.数学,
    description: '计算任意正数或负数的 n 次方根。',
    keywords: ['方根', '开方', 'n次根', '立方根'],
    kind: 'calc',
    fields: [
      { key: 'x', label: '被开方数 x', def: '27' },
      { key: 'n', label: '根指数 n', def: '3' },
    ],
    compute: (v) => {
      const n = Math.floor(v.n)
      if (n <= 0) return { rows: [['错误', '根指数须为正整数']], notes: '' }
      let res
      if (v.x < 0 && n % 2 === 0) res = NaN
      else if (v.x < 0) res = -Math.pow(-v.x, 1 / n)
      else res = Math.pow(v.x, 1 / n)
      return {
        rows: [['结果', Number.isFinite(res) ? r(res, 8) : '无实数根'], ['验算', Number.isFinite(res) ? r(Math.pow(res, n), 6) : '—']],
        chips: [Number.isFinite(res) ? `${r(res, 4)}` : '无实数根'],
      }
    },
  },
]
