import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'

export default function RegressionTool() {
  const [pairsText, setPairsText] = useState('1, 2.1\n2, 4.3\n3, 5.8\n4, 8.2\n5, 10.1')
  const [predictX, setPredictX] = useState('6')

  const result = useMemo(() => {
    const pairs = pairsText
      .split('\n')
      .map(line => line.split(/[\s,;，]+/).filter(Boolean).map(Number))
      .filter(list => list.length >= 2 && Number.isFinite(list[0]) && Number.isFinite(list[1]))
      .map(list => ({ x: list[0], y: list[1] }))
    if (pairs.length < 2) return null
    const n = pairs.length
    const sumX = pairs.reduce((sum, item) => sum + item.x, 0)
    const sumY = pairs.reduce((sum, item) => sum + item.y, 0)
    const meanX = sumX / n
    const meanY = sumY / n
    let sxx = 0
    let sxy = 0
    let syy = 0
    for (const item of pairs) {
      sxx += (item.x - meanX) ** 2
      sxy += (item.x - meanX) * (item.y - meanY)
      syy += (item.y - meanY) ** 2
    }
    if (sxx === 0) return null
    const slope = sxy / sxx
    const intercept = meanY - slope * meanX
    const r2 = syy === 0 ? 1 : (sxy * sxy) / (sxx * syy)
    const sse = pairs.reduce((sum, item) => sum + (item.y - (slope * item.x + intercept)) ** 2, 0)
    const se = n > 2 ? Math.sqrt(sse / (n - 2)) : 0
    const sigmaAxis = Math.sqrt(sxx)
    const seSlope = n > 2 && sigmaAxis > 0 ? se / sigmaAxis : 0
    const seIntercept = n > 2 ? se * Math.sqrt(1 / n + (meanX * meanX) / sxx) : 0
    const px = Number(predictX)
    const prediction = Number.isFinite(px) ? slope * px + intercept : null
    const residuals = pairs.map(item => ({ ...item, fit: slope * item.x + intercept, residual: item.y - (slope * item.x + intercept) }))
    return { n, meanX, meanY, slope, intercept, r2, se, seSlope, seIntercept, prediction, px, residuals, sse }
  }, [pairsText, predictX])

  const report = useMemo(() => {
    if (!result) return '至少需要两组数据，且 x 不能全部相同'
    return [
      `样本数 n = ${result.n}`,
      `回归方程：y = ${result.slope.toFixed(4)}x ${result.intercept >= 0 ? '+' : '−'} ${Math.abs(result.intercept).toFixed(4)}`,
      `斜率标准误：${result.seSlope.toFixed(4)}`,
      `截距标准误：${result.seIntercept.toFixed(4)}`,
      `R² = ${result.r2.toFixed(4)}，相关系数 r = ${(Math.sign(result.slope) * Math.sqrt(result.r2)).toFixed(4)}`,
      `残差标准误：${result.se.toFixed(4)}`,
      `x 均值 ${result.meanX.toFixed(3)}，y 均值 ${result.meanY.toFixed(3)}`,
      result.prediction === null ? '' : `预测：x = ${result.px} 时 y ≈ ${result.prediction.toFixed(4)}`,
    ]
      .filter(Boolean)
      .join('\n')
  }, [result])

  return (
    <ToolLayout
      title="一元线性回归"
      description="最小二乘法拟合 y = ax + b，给出 R²、标准误与残差，顺带按 x 做预测"
    >
      <Panel title="数据">
        <Field label="数据点" hint="每行「x, y」，逗号或空格分隔">
          <TextBox value={pairsText} onChange={setPairsText} rows={8} />
        </Field>
        <Field label="预测点 x">
          <Input value={predictX} onChange={setPredictX} type="number" step={0.5} />
        </Field>
      </Panel>

      {result ? (
        <>
          <Panel title="拟合结果" action={<span className="chip">R² = {result.r2.toFixed(4)}</span>}>
            <div className="mono" style={{ fontSize: 18, padding: '4px 0 12px' }}>
              y = {result.slope.toFixed(4)}x {result.intercept >= 0 ? '+ ' : '− '}
              {Math.abs(result.intercept).toFixed(4)}
            </div>
            <table className="data-table">
              <tbody>
                <tr>
                  <th>斜率 a</th>
                  <td className="mono">{result.slope.toFixed(4)}</td>
                  <th>斜率标准误</th>
                  <td className="mono">{result.seSlope.toFixed(4)}</td>
                </tr>
                <tr>
                  <th>截距 b</th>
                  <td className="mono">{result.intercept.toFixed(4)}</td>
                  <th>截距标准误</th>
                  <td className="mono">{result.seIntercept.toFixed(4)}</td>
                </tr>
                <tr>
                  <th>R²</th>
                  <td className="mono">{result.r2.toFixed(4)}</td>
                  <th>残差标准误</th>
                  <td className="mono">{result.se.toFixed(4)}</td>
                </tr>
                <tr>
                  <th>预测</th>
                  <td className="mono" colSpan={3}>
                    {result.prediction === null ? '—' : `x = ${result.px} → y ≈ ${result.prediction.toFixed(4)}`}
                  </td>
                </tr>
              </tbody>
            </table>
          </Panel>

          <Panel title="残差">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>x</th>
                  <th>y</th>
                  <th>拟合值</th>
                  <th>残差</th>
                </tr>
              </thead>
              <tbody>
                {result.residuals.map((row, index) => (
                  <tr key={index}>
                    <td className="faint">{index + 1}</td>
                    <td className="mono">{row.x}</td>
                    <td className="mono">{row.y}</td>
                    <td className="mono">{row.fit.toFixed(4)}</td>
                    <td className="mono" style={{ color: Math.abs(row.residual) > result.se * 2 ? 'var(--warning)' : undefined }}>
                      {row.residual.toFixed(4)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
              残差超过 2 倍标准误的点已标黄，值得核对是否是录入错误或异常值。
            </div>
          </Panel>

          <Panel title="完整结果">
            <ResultBox value={report} rows={9} />
          </Panel>
        </>
      ) : (
        <Panel title="数据不足">
          <div style={{ color: 'var(--danger)', fontSize: 14 }}>至少需要两组数据，且 x 不能全部相同</div>
        </Panel>
      )}

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>最小二乘解：a = Sxy / Sxx，b = ȳ − a·x̄，与常见统计软件结果一致。</li>
          <li>R² 越接近 1 拟合越好，但它只衡量线性程度；曲线关系也可能出现高 R² 的局部假象，务必看残差图。</li>
          <li>残差应随机分布在 0 附近，若呈现 U 形或喇叭形，说明线性模型不合适或方差不齐。</li>
          <li>外推预测（x 超出样本范围）风险很大，尤其在有物理上限的场景。</li>
          <li>样本很小时标准误不稳定，做显著性判断请用 t 检验。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
