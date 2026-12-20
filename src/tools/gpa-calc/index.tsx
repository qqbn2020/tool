import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { ResultBox, Segmented, Field, TextBox } from '../../shared/components/Controls'

type Scale = 'gpa4' | 'gpa5' | 'score'

/** 百分制 → 4.0 制绩点的常用换算（北京大学 4.0 制的简化版，仅作参考） */
const to4 = (score: number): number => {
  if (score >= 90) return 4.0
  if (score >= 85) return 3.7
  if (score >= 82) return 3.3
  if (score >= 78) return 3.0
  if (score >= 75) return 2.7
  if (score >= 72) return 2.3
  if (score >= 68) return 2.0
  if (score >= 64) return 1.5
  if (score >= 60) return 1.0
  return 0
}

export default function GpaCalcTool() {
  const [scale, setScale] = useState<Scale>('gpa4')
  const [rows, setRows] = useState('高等数学, 5, 88\n大学英语, 4, 91\n数据结构, 4, 85\n体育, 1, 76')

  const out = useMemo(() => {
    const parsed: { name: string; credit: number; value: number; point: number }[] = []
    const bad: string[] = []
    rows
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line) => {
        const parts = line.split(/[,，\t]+/).map((item) => item.trim())
        if (parts.length < 3) {
          bad.push(line)
          return
        }
        const credit = Number(parts[1])
        const value = Number(parts[2])
        if (!Number.isFinite(credit) || !Number.isFinite(value) || credit <= 0) {
          bad.push(line)
          return
        }
        const point = scale === 'gpa4' ? (value > 5 ? to4(value) : value) : scale === 'gpa5' ? (value > 5 ? Math.min(5, value / 20) : value) : value
        parsed.push({ name: parts[0], credit, value, point })
      })
    const creditSum = parsed.reduce((acc, row) => acc + row.credit, 0)
    const weighted = parsed.reduce((acc, row) => acc + row.credit * row.point, 0)
    const gpa = creditSum > 0 ? weighted / creditSum : 0
    const plain = parsed.length > 0 ? parsed.reduce((acc, row) => acc + row.value, 0) / parsed.length : 0
    const scoreSum = parsed.reduce((acc, row) => acc + row.credit * row.value, 0)
    const weightedScore = creditSum > 0 ? scoreSum / creditSum : 0
    return {
      parsed,
      bad,
      gpa,
      creditSum,
      plain,
      weightedScore,
      text:
        parsed.length === 0
          ? ''
          : `加权 GPA：${gpa.toFixed(3)}（${scale === 'gpa4' ? '4.0 制' : scale === 'gpa5' ? '5.0 制' : '百分制'}）
总学分：${creditSum}
加权平均分：${weightedScore.toFixed(2)}
算术平均分：${plain.toFixed(2)}

明细：
${parsed.map((row) => `  ${row.name}｜${row.credit} 学分｜${row.value} → ${row.point.toFixed(2)}`).join('\n')}`,
    }
  }, [rows, scale])

  return (
    <ToolLayout title="GPA / 加权平均分" description="每行一课：课程名, 学分, 成绩；成绩填百分制会自动换算绩点，算加权而不是简单平均">
      <Panel title="成绩单">
        <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
          <Segmented
            value={scale}
            onChange={(value) => setScale(value as Scale)}
            options={[
              { value: 'gpa4', label: '4.0 制' },
              { value: 'gpa5', label: '5.0 制' },
              { value: 'score', label: '百分制' },
            ]}
          />
          <div className="chip mono">共 {out.parsed.length} 门 · {out.creditSum} 学分</div>
          {out.bad.length > 0 && <div className="chip" style={{ color: 'var(--danger)' }}>{out.bad.length} 行格式不对</div>}
        </div>
        <Field label="课程（课程名, 学分, 成绩）" hint="支持逗号 / 制表符分隔，可从 Excel 直接粘贴两列以上">
          <TextBox value={rows} onChange={setRows} rows={8} />
        </Field>
      </Panel>

      <Panel title="结果">
        <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
          <div className="chip chip-ok mono" style={{ fontSize: 15 }}>GPA {out.gpa.toFixed(3)}</div>
          <div className="chip mono">加权均分 {out.weightedScore.toFixed(2)}</div>
          <div className="chip mono">算术均分 {out.plain.toFixed(2)}</div>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>课程</th>
              <th style={{ width: 100 }}>学分</th>
              <th style={{ width: 100 }}>成绩</th>
              <th style={{ width: 110 }}>绩点</th>
            </tr>
          </thead>
          <tbody>
            {out.parsed.map((row) => (
              <tr key={`${row.name}-${row.credit}-${row.value}`}>
                <td>{row.name}</td>
                <td className="mono">{row.credit}</td>
                <td className="mono">{row.value}</td>
                <td className="mono">{row.point.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="纯文本">
        <ResultBox value={out.text || '—'} rows={12} />
      </Panel>

      <Panel title="百分制 → 4.0 绩点（参考区间）">
        <table className="data-table">
          <tbody>
            {[
              ['90–100', '4.0'],
              ['85–89', '3.7'],
              ['82–84', '3.3'],
              ['78–81', '3.0'],
              ['75–77', '2.7'],
              ['72–74', '2.3'],
              ['68–71', '2.0'],
              ['64–67', '1.5'],
              ['60–63', '1.0'],
              ['< 60', '0'],
            ].map(([score, point]) => (
              <tr key={score}>
                <td className="mono" style={{ width: 200 }}>{score}</td>
                <td className="mono">{point}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="faint" style={{ margin: '10px 0 0', fontSize: 13 }}>
          各校换算规则差异很大（有的是 85 分即 4.0，有的按 60+ 分段线性），申请留学请以目标学校 / 学信网成绩单上的官方算法为准。
        </p>
      </Panel>
    </ToolLayout>
  )
}
