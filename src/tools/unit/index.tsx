import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented, Select } from '../../shared/components/Controls'
import styles from './unit.module.css'

interface Unit {
  key: string
  label: string
  factor: number
}

interface Group {
  key: string
  label: string
  units: Unit[]
}

const GROUPS: Group[] = [
  {
    key: 'length',
    label: '长度',
    units: [
      { key: 'mm', label: '毫米 mm', factor: 0.001 },
      { key: 'cm', label: '厘米 cm', factor: 0.01 },
      { key: 'm', label: '米 m', factor: 1 },
      { key: 'km', label: '千米 km', factor: 1000 },
      { key: 'in', label: '英寸 in', factor: 0.0254 },
      { key: 'ft', label: '英尺 ft', factor: 0.3048 },
      { key: 'mi', label: '英里 mi', factor: 1609.344 },
      { key: 'li', label: '市里', factor: 500 },
      { key: 'chi', label: '市尺', factor: 1 / 3 },
    ],
  },
  {
    key: 'weight',
    label: '重量',
    units: [
      { key: 'mg', label: '毫克 mg', factor: 0.000001 },
      { key: 'g', label: '克 g', factor: 0.001 },
      { key: 'kg', label: '千克 kg', factor: 1 },
      { key: 't', label: '吨 t', factor: 1000 },
      { key: 'jin', label: '市斤', factor: 0.5 },
      { key: 'liang', label: '市两', factor: 0.05 },
      { key: 'lb', label: '磅 lb', factor: 0.45359237 },
      { key: 'oz', label: '盎司 oz', factor: 0.028349523125 },
    ],
  },
  {
    key: 'area',
    label: '面积',
    units: [
      { key: 'cm2', label: '平方厘米 cm²', factor: 0.0001 },
      { key: 'm2', label: '平方米 m²', factor: 1 },
      { key: 'km2', label: '平方千米 km²', factor: 1_000_000 },
      { key: 'ha', label: '公顷 ha', factor: 10_000 },
      { key: 'mu', label: '亩', factor: 2000 / 3 },
      { key: 'ft2', label: '平方英尺 ft²', factor: 0.09290304 },
    ],
  },
  {
    key: 'data',
    label: '数据存储',
    units: [
      { key: 'B', label: '字节 B', factor: 1 },
      { key: 'KB', label: 'KB（1024）', factor: 1024 },
      { key: 'MB', label: 'MB（1024）', factor: 1024 ** 2 },
      { key: 'GB', label: 'GB（1024）', factor: 1024 ** 3 },
      { key: 'TB', label: 'TB（1024）', factor: 1024 ** 4 },
      { key: 'PB', label: 'PB（1024）', factor: 1024 ** 5 },
    ],
  },
  {
    key: 'time',
    label: '时间',
    units: [
      { key: 'ms', label: '毫秒 ms', factor: 0.001 },
      { key: 's', label: '秒 s', factor: 1 },
      { key: 'min', label: '分钟 min', factor: 60 },
      { key: 'h', label: '小时 h', factor: 3600 },
      { key: 'd', label: '天 d', factor: 86400 },
      { key: 'w', label: '周 w', factor: 604800 },
    ],
  },
  {
    key: 'temp',
    label: '温度',
    units: [
      { key: 'C', label: '摄氏度 ℃', factor: 1 },
      { key: 'F', label: '华氏度 ℉', factor: 1 },
      { key: 'K', label: '开尔文 K', factor: 1 },
    ],
  },
]

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '—'
  if (value === 0) return '0'
  const abs = Math.abs(value)
  if (abs >= 1e12 || abs < 1e-6) return value.toExponential(6).replace(/e([+-])(\d+)/, 'e$1$2')
  return String(Number(value.toPrecision(10)))
}

function temperatureTo(value: number, from: string, to: string): number {
  let celsius = value
  if (from === 'F') celsius = ((value - 32) * 5) / 9
  if (from === 'K') celsius = value - 273.15
  if (to === 'C') return celsius
  if (to === 'F') return (celsius * 9) / 5 + 32
  return celsius + 273.15
}

export default function UnitTool() {
  const [groupKey, setGroupKey] = useState('length')
  const [value, setValue] = useState('1')
  const [fromUnit, setFromUnit] = useState('m')
  const [toUnit, setToUnit] = useState('cm')

  const group = GROUPS.find((item) => item.key === groupKey) ?? GROUPS[0]
  const numeric = Number(value.replace(/,/g, ''))
  const valid = Number.isFinite(numeric)

  const results = useMemo(() => {
    if (!valid) return []
    if (group.key === 'temp') {
      return group.units.map((unit) => ({
        ...unit,
        result: temperatureTo(numeric, fromUnit, unit.key),
      }))
    }
    const source = group.units.find((unit) => unit.key === fromUnit) ?? group.units[0]
    return group.units.map((unit) => ({
      ...unit,
      result: (numeric * source.factor) / unit.factor,
    }))
  }, [group, numeric, fromUnit, valid])

  const target = results.find((item) => item.key === toUnit)

  const pickGroup = (key: string) => {
    const next = GROUPS.find((item) => item.key === key) ?? GROUPS[0]
    setGroupKey(key)
    setFromUnit(next.units[0].key)
    setToUnit(next.units[Math.min(1, next.units.length - 1)].key)
  }

  return (
    <ToolLayout title="单位换算" description="选择分类与单位，实时看到该数值在所有单位下的换算结果">
      <Panel title="换算参数">
        <div className={styles.form}>
          <Field label="分类">
            <Segmented
              value={group.key}
              onChange={pickGroup}
              options={GROUPS.map((item) => ({ value: item.key, label: item.label }))}
            />
          </Field>
          <div className={styles.inputs}>
            <Field label="数值">
              <Input type="text" value={value} onChange={setValue} placeholder="1" ariaLabel="数值" />
            </Field>
            <Field label="从">
              <Select
                value={fromUnit}
                onChange={setFromUnit}
                options={group.units.map((unit) => ({ value: unit.key, label: unit.label }))}
                ariaLabel="源单位"
                grow
              />
            </Field>
            <Field label="到">
              <Select
                value={toUnit}
                onChange={setToUnit}
                options={group.units.map((unit) => ({ value: unit.key, label: unit.label }))}
                ariaLabel="目标单位"
                grow
              />
            </Field>
          </div>
        </div>
      </Panel>

      {target && (
        <div className={styles.result}>
          <span className={styles.resultValue}>{formatNumber(target.result)}</span>
          <span className={styles.resultUnit}>{target.label}</span>
          <span className={styles.resultFrom}>
            = {value || '0'} {group.units.find((unit) => unit.key === fromUnit)?.label}
          </span>
        </div>
      )}

      <Panel title={`全部换算结果（${group.label}）`}>
        <div className={styles.grid}>
          {results.map((item) => (
            <div
              key={item.key}
              className={`${styles.cell} ${item.key === toUnit ? styles.cellActive : ''}`}
            >
              <span className={styles.cellLabel}>{item.label}</span>
              <span className={styles.cellValue}>{formatNumber(item.result)}</span>
            </div>
          ))}
        </div>
        {!valid && <div className={styles.error}>请输入有效数字</div>}
        {group.key === 'data' && (
          <div className={styles.note}>存储换算按 1 KB = 1024 B 计算，与硬盘厂商标称的十进制口径不同。</div>
        )}
      </Panel>
    </ToolLayout>
  )
}
