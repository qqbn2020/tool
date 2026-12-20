/** 供数据驱动计算器复用的通用数学/格式化函数 */
export const r = (x: number, d = 4) => (Number.isFinite(x) ? String(Number(x.toFixed(d))) : '—')
export const f2 = (x: number) => (Number.isFinite(x) ? x.toFixed(2) : '—')
export const pct = (x: number, d = 2) => `${(x * 100).toFixed(d)}%`
export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

/** 线性单位换算：value × factor(from→base) ÷ factor(to→base) */
export const convert = (value: number, fromFactor: number, toFactor: number) => value * fromFactor / toFactor

/** 等额本息月供 */
export const pmt = (principal: number, monthlyRate: number, months: number) => {
  if (months <= 0) return 0
  if (monthlyRate === 0) return principal / months
  const pow = Math.pow(1 + monthlyRate, months)
  return principal * monthlyRate * pow / (pow - 1)
}

/** 四舍五入到指定精度 */
export const roundTo = (x: number, d = 0) => {
  const m = Math.pow(10, d)
  return Math.round(x * m) / m
}

/** 大数加法（字符串数字逐位），用于超大整数相加 */
export const bigAdd = (a: string, b: string): string => {
  let i = a.length - 1, j = b.length - 1, carry = 0, out = ''
  while (i >= 0 || j >= 0 || carry) {
    const x = i >= 0 ? Number(a[i--]) : 0
    const y = j >= 0 ? Number(b[j--]) : 0
    const s = x + y + carry
    out = (s % 10) + out
    carry = Math.floor(s / 10)
  }
  return out.replace(/^0+(?=\d)/, '')
}

/** 最大公约数 / 最小公倍数 */
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
export const lcm = (a: number, b: number) => Math.abs(a * b) / gcd(a, b)

/** 阶乘（返回字符串，超大用 BigInt） */
export const factorial = (n: number): string => {
  if (n < 0 || !Number.isInteger(n)) return '—'
  let r = 1n
  for (let i = 2n; i <= BigInt(n); i++) r *= i
  return r.toString()
}

/** 组合数 C(n,k) */
export const comb = (n: number, k: number): string => {
  if (k < 0 || k > n) return '0'
  let r = 1n
  k = Math.min(k, n - k)
  for (let i = 1; i <= k; i++) r = r * BigInt(n - k + i) / BigInt(i)
  return r.toString()
}

/** 排列数 P(n,k) */
export const perm = (n: number, k: number): string => {
  if (k < 0 || k > n) return '0'
  let r = 1n
  for (let i = 0; i < k; i++) r *= BigInt(n - i)
  return r.toString()
}

/** 求解二次方程 ax²+bx+c=0，返回实根描述 */
export const quadratic = (a: number, b: number, c: number): string => {
  if (a === 0) {
    if (b === 0) return c === 0 ? '无穷多解' : '无解'
    return `x = ${r(-c / b)}`
  }
  const d = b * b - 4 * a * c
  if (d < 0) return '无实数根'
  if (d === 0) return `x₁ = x₂ = ${r(-b / (2 * a))}`
  const sq = Math.sqrt(d)
  return `x₁ = ${r((-b + sq) / (2 * a))}, x₂ = ${r((-b - sq) / (2 * a))}`
}

/** 标准正态 CDF（Abramowitz-Stegun 近似） */
export const normalCDF = (x: number): number => {
  const t = 1 / (1 + 0.2316419 * Math.abs(x))
  const d = 0.3989423 * Math.exp(-x * x / 2)
  let p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
  return x > 0 ? 1 - p : p
}

/** 简单线性回归：返回斜率、截距、R² */
export const linreg = (xs: number[], ys: number[]) => {
  const n = Math.min(xs.length, ys.length)
  if (n < 2) return { slope: 0, intercept: 0, r2: 0 }
  const mx = xs.slice(0, n).reduce((a, b) => a + b, 0) / n
  const my = ys.slice(0, n).reduce((a, b) => a + b, 0) / n
  let sxy = 0, sxx = 0, syy = 0
  for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2 }
  const slope = sxx ? sxy / sxx : 0
  const intercept = my - slope * mx
  const r2 = sxx && syy ? (sxy * sxy) / (sxx * syy) : 0
  return { slope, intercept, r2 }
}

/** 解析 "1,2,3 / 4 5\n6" 之类的数字列表 */
export const parseNums = (s: string): number[] =>
  s.split(/[\s,，、;；\n\r]+/).map(Number).filter((x) => Number.isFinite(x))
