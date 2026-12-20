import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, ResultBox, Select } from '../../shared/components/Controls'

const GRADES = [
  { name: '低血压', sbp: '<90', dbp: '<60', tone: 'warn', note: '偏低，若伴头晕乏力应就医' },
  { name: '正常血压', sbp: '<120', dbp: '<80', tone: 'ok', note: '理想范围，保持现有生活方式' },
  { name: '正常高值', sbp: '120–139', dbp: '80–89', tone: 'ok', note: '还没到高血压，但需要开始控制' },
  { name: '1 级高血压', sbp: '140–159', dbp: '90–99', tone: 'danger', note: '轻度，先改善生活方式并复测' },
  { name: '2 级高血压', sbp: '160–179', dbp: '100–109', tone: 'danger', note: '中度，通常需要药物干预' },
  { name: '3 级高血压', sbp: '≥180', dbp: '≥110', tone: 'danger', note: '重度，尽快就医' },
]

function gradeOf(sbp: number, dbp: number) {
  if (sbp >= 180 || dbp >= 110) return 5
  if (sbp >= 160 || dbp >= 100) return 4
  if (sbp >= 140 || dbp >= 90) return 3
  if (sbp >= 120 || dbp >= 80) return 2
  if (sbp < 90 || dbp < 60) return 0
  return 1
}

export default function BloodPressureTool() {
  const [sbp, setSbp] = useState('128')
  const [dbp, setDbp] = useState('82')
  const [pulse, setPulse] = useState('72')
  const [position, setPosition] = useState('seated')

  const parsed = useMemo(() => {
    const s = Number(sbp)
    const d = Number(dbp)
    const p = Number(pulse)
    const valid = Number.isFinite(s) && Number.isFinite(d) && s > 40 && s < 300 && d > 20 && d < 200 && s > d
    return { s, d, p, valid }
  }, [sbp, dbp, pulse])

  const analysis = useMemo(() => {
    if (!parsed.valid) return null
    const { s, d, p } = parsed
    const index = gradeOf(s, d)
    const grade = GRADES[index]
    const map = d + (s - d) / 3
    const pulsePressure = s - d
    const isolatedSystolic = s >= 140 && d < 90
    const notes: string[] = []
    if (isolatedSystolic) notes.push('属于单纯收缩期高血压：高压升高但低压正常，老年人常见，同样需要治疗。')
    if (index >= 4) notes.push('达到 2 级及以上，若同时有头痛、胸闷、视物模糊，请立即就医，不要等复测。')
    if (index === 3) notes.push('首次发现建议不同日复测 3 次，排除白大衣效应后再判断。')
    if (pulsePressure >= 60) notes.push(`脉压 ${pulsePressure} mmHg 偏大（正常 30–50），提示大动脉弹性下降。`)
    if (pulsePressure <= 20) notes.push(`脉压 ${pulsePressure} mmHg 偏小，需留意心输出量或测量误差。`)
    if (p >= 100) notes.push(`静息心率 ${p} 次/分偏快，可能与紧张、咖啡因或甲状腺有关。`)
    if (p > 0 && p < 50) notes.push(`静息心率 ${p} 次/分偏慢，运动员常见，否则建议查心电图。`)
    if (position === 'standing') notes.push('站立位测量值通常比坐位略低，判断分级建议以坐位为准。')
    if (index <= 1) notes.push('继续保持：少盐（每日 < 5g）、规律有氧、控制体重、戒烟限酒。')
    if (index === 2) notes.push('还没到高血压，但属于正常高值：建议限盐、减重、每周 150 分钟中等强度运动，并每半年复测一次。')
    return { index, grade, map, pulsePressure, isolatedSystolic, notes }
  }, [parsed, position])

  const report = useMemo(() => {
    if (!analysis) return ''
    return [
      `血压：${parsed.s}/${parsed.d} mmHg（${analysis.grade.name}）`,
      `平均动脉压：${analysis.map.toFixed(1)} mmHg`,
      `脉压：${analysis.pulsePressure} mmHg`,
      parsed.p > 0 ? `心率：${parsed.p} 次/分` : '',
      '',
      ...analysis.notes,
      '',
      '参考：中国高血压防治指南分级标准，仅供自测参考，诊断以医生为准。',
    ]
      .filter(Boolean)
      .join('\n')
  }, [analysis, parsed])

  return (
    <ToolLayout
      title="血压分级判读"
      description="输入高压低压，按中国指南分级并解释平均动脉压、脉压这些数字意味着什么"
    >
      <Panel title="测量值">
        <div className="grid2">
          <Field label="收缩压 / 高压 (mmHg)">
            <Input value={sbp} onChange={setSbp} type="number" min={40} max={300} />
          </Field>
          <Field label="舒张压 / 低压 (mmHg)">
            <Input value={dbp} onChange={setDbp} type="number" min={20} max={200} />
          </Field>
        </div>
        <div className="grid2">
          <Field label="心率 (次/分)" hint="可选，用于判断心率是否异常">
            <Input value={pulse} onChange={setPulse} type="number" min={0} max={220} />
          </Field>
          <Field label="测量体位">
            <Select
              value={position}
              onChange={setPosition}
              options={[
                { value: 'seated', label: '坐位（标准）' },
                { value: 'supine', label: '卧位' },
                { value: 'standing', label: '站立位' },
              ]}
            />
          </Field>
        </div>
        {!parsed.valid && <div style={{ color: 'var(--danger)', fontSize: 13 }}>请输入合理数值，且高压应大于低压。</div>}
      </Panel>

      {analysis && (
        <>
          <Panel title="判读结果">
            <div
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: analysis.index === 1 ? 'var(--success)' : analysis.index === 2 ? 'var(--text)' : 'var(--danger)',
                marginBottom: 10,
              }}
            >
              {analysis.grade.name}
            </div>
            <table className="data-table">
              <tbody>
                <tr>
                  <th>血压</th>
                  <td>{parsed.s} / {parsed.d} mmHg</td>
                  <th>平均动脉压</th>
                  <td>{analysis.map.toFixed(1)} mmHg</td>
                </tr>
                <tr>
                  <th>脉压</th>
                  <td>{analysis.pulsePressure} mmHg</td>
                  <th>心率</th>
                  <td>{parsed.p > 0 ? `${parsed.p} 次/分` : '未填'}</td>
                </tr>
                <tr>
                  <th>单纯收缩期</th>
                  <td colSpan={3}>{analysis.isolatedSystolic ? '是（高压 ≥ 140 且低压 < 90）' : '否'}</td>
                </tr>
              </tbody>
            </table>
            {analysis.notes.length > 0 && (
              <ul style={{ margin: '10px 0 0', paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
                {analysis.notes.map(note => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="分级对照">
            <table className="data-table">
              <thead>
                <tr>
                  <th>分级</th>
                  <th>收缩压</th>
                  <th>舒张压</th>
                  <th>说明</th>
                </tr>
              </thead>
              <tbody>
                {GRADES.map((grade, index) => (
                  <tr key={grade.name} style={index === analysis.index ? { background: 'color-mix(in srgb, var(--accent) 12%, transparent)' } : undefined}>
                    <td>{grade.name}</td>
                    <td>{grade.sbp}</td>
                    <td>{grade.dbp}</td>
                    <td className="faint">{grade.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="faint" style={{ fontSize: 12, marginTop: 8 }}>
              分级以收缩压与舒张压中较高的那一档为准；两者落在不同档时取高档。
            </div>
          </Panel>

          <Panel title="文本报告">
            <ResultBox value={report} rows={9} />
          </Panel>
        </>
      )}

      <Panel title="测量建议">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>测前静坐 5 分钟，不说话不玩手机，双脚平放，手臂与心脏同高。</li>
          <li>每次连测 2–3 遍，间隔 1 分钟取平均，早晚各一次更能反映真实水平。</li>
          <li>诊室血压 ≥140/90 才算高血压，家庭自测标准是 ≥135/85。</li>
          <li>本工具只做数值分级，不能替代诊断；有症状或数值异常请及时就医。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
