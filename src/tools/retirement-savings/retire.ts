/**
 * 退休储蓄测算：
 *  1) 累积期（现在 → 退休）：现有储蓄复利 + 每月定投年金终值
 *  2) 需求端：退休后每月支出按通胀膨胀，用「实际收益率」折现成退休时点的一笔钱
 *  3) 缺口 = 需要 − 已积累；缺口 > 0 时反推所需月存，并模拟资产耗尽的年龄
 */

export interface RetirementOptions {
  currentAge: number
  retireAge: number
  /** 当前已有储蓄（元） */
  currentSavings: number
  /** 每月存入（元） */
  monthlySaving: number
  /** 退休前年化收益率（%） */
  preReturnPercent: number
  /** 退休后年化收益率（%） */
  postReturnPercent: number
  /** 通胀率（%） */
  inflationPercent: number
  /** 退休后每月支出（今天的购买力，元） */
  monthlyExpense: number
  /** 预期寿命 */
  lifeExpectancy: number
}

export interface RetirementResult {
  yearsToRetire: number
  yearsInRetirement: number
  projectedAssets: number
  savingsGrowth: number
  contributionsGrowth: number
  monthlyExpenseAtRetire: number
  requiredAssets: number
  gap: number
  requiredMonthlySaving: number
  depletionAge: number | null
  fundedRatio: number
  yearly: { age: number; assets: number }[]
  verdict: string
  warnings: string[]
}

const round = (value: number, digits = 0): number => {
  const factor = Math.pow(10, digits)
  return Math.round(value * factor) / factor
}

/** 每月定投的终值（期初定投，收益按月复利） */
const futureValueOfAnnuity = (monthly: number, monthlyRate: number, months: number): number => {
  if (months <= 0) return 0
  if (Math.abs(monthlyRate) < 1e-9) return monthly * months
  return monthly * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate)
}

/** 退休后需要的一次性总额：每月支出递增，按实际收益率折现 */
const requiredNest = (monthlyExpenseAtRetire: number, months: number, monthlyRealRate: number): number => {
  if (months <= 0) return 0
  if (Math.abs(monthlyRealRate) < 1e-9) return monthlyExpenseAtRetire * months
  return (monthlyExpenseAtRetire * (1 - Math.pow(1 + monthlyRealRate, -months))) / monthlyRealRate
}

export function planRetirement(options: RetirementOptions): RetirementResult {
  const { currentAge, retireAge, currentSavings, monthlySaving, preReturnPercent, postReturnPercent, inflationPercent, monthlyExpense, lifeExpectancy } = options

  if (!Number.isFinite(currentAge) || currentAge < 16 || currentAge > 90) throw new Error('当前年龄应在 16–90 之间')
  if (!Number.isFinite(retireAge) || retireAge <= currentAge) throw new Error('退休年龄必须大于当前年龄')
  if (retireAge > 90) throw new Error('退休年龄不太合理（>90）')
  if (!Number.isFinite(currentSavings) || currentSavings < 0) throw new Error('当前储蓄不能为负')
  if (!Number.isFinite(monthlySaving) || monthlySaving < 0) throw new Error('每月存入不能为负')
  if (!Number.isFinite(monthlyExpense) || monthlyExpense <= 0) throw new Error('退休后月支出必须大于 0')
  if (!Number.isFinite(lifeExpectancy) || lifeExpectancy <= retireAge) throw new Error('预期寿命必须大于退休年龄')
  if (!Number.isFinite(preReturnPercent) || preReturnPercent <= -50 || preReturnPercent > 40) throw new Error('退休前收益率应在 -50%–40% 之间')
  if (!Number.isFinite(postReturnPercent) || postReturnPercent <= -50 || postReturnPercent > 30) throw new Error('退休后收益率应在 -50%–30% 之间')
  if (!Number.isFinite(inflationPercent) || inflationPercent < -10 || inflationPercent > 20) throw new Error('通胀率应在 -10%–20% 之间')

  const yearsToRetire = retireAge - currentAge
  const monthsToRetire = Math.round(yearsToRetire * 12)
  const yearsInRetirement = lifeExpectancy - retireAge
  const monthsInRetirement = Math.round(yearsInRetirement * 12)

  const preMonthly = preReturnPercent / 100 / 12
  const postMonthly = postReturnPercent / 100 / 12
  const inflationMonthly = inflationPercent / 100 / 12
  // 退休后的「实际收益率」= 名义收益扣掉通胀
  const realMonthly = (1 + postMonthly) / (1 + inflationMonthly) - 1

  const savingsGrowth = currentSavings * Math.pow(1 + preMonthly, monthsToRetire)
  const contributionsGrowth = futureValueOfAnnuity(monthlySaving, preMonthly, monthsToRetire)
  const projectedAssets = savingsGrowth + contributionsGrowth

  const monthlyExpenseAtRetire = monthlyExpense * Math.pow(1 + inflationMonthly, monthsToRetire)
  const requiredAssets = requiredNest(monthlyExpenseAtRetire, monthsInRetirement, realMonthly)

  const gap = requiredAssets - projectedAssets
  const fundedRatio = requiredAssets > 0 ? projectedAssets / requiredAssets : 1

  // 缺口反推所需月存：缺口 = 月存 × 年金终值系数
  const unitAnnuity = futureValueOfAnnuity(1, preMonthly, monthsToRetire)
  const requiredMonthlySaving = gap > 0 && unitAnnuity > 0 ? gap / unitAnnuity : monthlySaving

  // 模拟退休后资产耗尽年龄
  const yearly: { age: number; assets: number }[] = []
  let assets = projectedAssets
  let depletionAge: number | null = null
  const expense = monthlyExpenseAtRetire
  yearly.push({ age: retireAge, assets: round(assets) })
  for (let month = 1; month <= monthsInRetirement; month += 1) {
    assets = assets * (1 + postMonthly) - expense * Math.pow(1 + inflationMonthly, month - 1)
    // 只有明显提前（退休期结束前 6 个月以上）耗尽才算真缺口，刚好在第 85 岁用完不算
    if (assets <= 0 && depletionAge === null && month <= monthsInRetirement - 6) {
      depletionAge = round(retireAge + month / 12, 1)
    }
    if (assets < 0) assets = 0
    if (month % 12 === 0) yearly.push({ age: retireAge + month / 12, assets: round(Math.max(0, assets)) })
  }

  const warnings: string[] = []
  if (gap > 0) warnings.push('按当前月存，退休时缺口约 ' + (gap / 10000).toFixed(1) + ' 万元，需要把月存提到 ' + Math.round(requiredMonthlySaving).toLocaleString() + ' 元')
  if (depletionAge !== null) warnings.push('资产预计在 ' + depletionAge + ' 岁耗尽，早于预期寿命 ' + lifeExpectancy + ' 岁')
  if (preReturnPercent - inflationPercent < 1) warnings.push('退休前实际收益率不足 1%，长期看跑不过通胀，储蓄会被稀释')
  if (monthlyExpense * 12 > currentSavings * 0.1 + monthlySaving * 12) warnings.push('退休后支出相对当前储蓄偏高，建议核对养老金额度与替代率')
  if (yearsInRetirement > 35) warnings.push('退休期长达 ' + yearsInRetirement + ' 年，长寿风险是最大变量，建议按 90–95 岁做压力测试')

  const verdict =
    gap <= 0
      ? '按当前计划，退休时资产覆盖需求，覆盖率 ' + Math.round(fundedRatio * 100) + '%'
      : '存在 ' + (gap / 10000).toFixed(1) + ' 万元缺口，当前覆盖 ' + Math.round(fundedRatio * 100) + '%'

  return {
    yearsToRetire,
    yearsInRetirement,
    projectedAssets: round(projectedAssets),
    savingsGrowth: round(savingsGrowth),
    contributionsGrowth: round(contributionsGrowth),
    monthlyExpenseAtRetire: round(monthlyExpenseAtRetire),
    requiredAssets: round(requiredAssets),
    gap: round(gap),
    requiredMonthlySaving: round(requiredMonthlySaving, 0),
    depletionAge,
    fundedRatio: round(fundedRatio * 100, 1),
    yearly,
    verdict,
    warnings: [...new Set(warnings)],
  }
}
