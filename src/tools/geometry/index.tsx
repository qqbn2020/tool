import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './geometry.module.css'

type ShapeKey = 'rect' | 'circle' | 'triangle' | 'trapezoid' | 'sector' | 'cuboid' | 'cylinder' | 'cone' | 'sphere'

interface ShapeDef {
  key: ShapeKey
  name: string
  fields: { key: string; label: string; unit: string }[]
  compute: (values: number[]) => [string, string][]
}

const round = (value: number): string => {
  if (!Number.isFinite(value)) return '—'
  return String(Number(value.toFixed(6)))
}

const SHAPES: ShapeDef[] = [
  {
    key: 'rect',
    name: '矩形',
    fields: [
      { key: 'w', label: '宽', unit: 'cm' },
      { key: 'h', label: '高', unit: 'cm' },
    ],
    compute: ([w, h]) => [
      ['面积', `${round(w * h)} 平方单位`],
      ['周长', `${round(2 * (w + h))} 单位`],
      ['对角线', `${round(Math.hypot(w, h))} 单位`],
    ],
  },
  {
    key: 'circle',
    name: '圆',
    fields: [{ key: 'r', label: '半径 r', unit: 'cm' }],
    compute: ([r]) => [
      ['面积 πr²', `${round(Math.PI * r * r)} 平方单位`],
      ['周长 2πr', `${round(2 * Math.PI * r)} 单位`],
      ['直径', `${round(2 * r)} 单位`],
    ],
  },
  {
    key: 'triangle',
    name: '三角形（三边）',
    fields: [
      { key: 'a', label: '边 a', unit: 'cm' },
      { key: 'b', label: '边 b', unit: 'cm' },
      { key: 'c', label: '边 c', unit: 'cm' },
    ],
    compute: ([a, b, c]) => {
      if (a + b <= c || a + c <= b || b + c <= a) return [['提示', '三边不满足三角形不等式，无法构成三角形']]
      const p = (a + b + c) / 2
      const area = Math.sqrt(p * (p - a) * (p - b) * (p - c))
      const height = (2 * area) / a
      return [
        ['面积（海伦公式）', `${round(area)} 平方单位`],
        ['周长', `${round(a + b + c)} 单位`],
        ['a 边上的高', `${round(height)} 单位`],
        ['外接圆半径', `${round((a * b * c) / (4 * area))} 单位`],
        ['内切圆半径', `${round(area / p)} 单位`],
      ]
    },
  },
  {
    key: 'trapezoid',
    name: '梯形',
    fields: [
      { key: 'a', label: '上底 a', unit: 'cm' },
      { key: 'b', label: '下底 b', unit: 'cm' },
      { key: 'h', label: '高 h', unit: 'cm' },
    ],
    compute: ([a, b, h]) => [
      ['面积 (a+b)h/2', `${round(((a + b) * h) / 2)} 平方单位`],
      ['中位线', `${round((a + b) / 2)} 单位`],
      ['上下底之差', `${round(Math.abs(b - a))} 单位`],
    ],
  },
  {
    key: 'sector',
    name: '扇形',
    fields: [
      { key: 'r', label: '半径 r', unit: 'cm' },
      { key: 'deg', label: '圆心角', unit: '°' },
    ],
    compute: ([r, deg]) => [
      ['弧长', `${round((Math.PI * r * deg) / 180)} 单位`],
      ['面积', `${round((Math.PI * r * r * deg) / 360)} 平方单位`],
      ['完整圆面积', `${round(Math.PI * r * r)} 平方单位`],
    ],
  },
  {
    key: 'cuboid',
    name: '长方体',
    fields: [
      { key: 'a', label: '长', unit: 'cm' },
      { key: 'b', label: '宽', unit: 'cm' },
      { key: 'h', label: '高', unit: 'cm' },
    ],
    compute: ([a, b, h]) => [
      ['体积', `${round(a * b * h)} 立方单位`],
      ['表面积', `${round(2 * (a * b + a * h + b * h))} 平方单位`],
      ['体对角线', `${round(Math.hypot(a, b, h))} 单位`],
    ],
  },
  {
    key: 'cylinder',
    name: '圆柱',
    fields: [
      { key: 'r', label: '底面半径 r', unit: 'cm' },
      { key: 'h', label: '高 h', unit: 'cm' },
    ],
    compute: ([r, h]) => [
      ['体积 πr²h', `${round(Math.PI * r * r * h)} 立方单位`],
      ['侧面积 2πrh', `${round(2 * Math.PI * r * h)} 平方单位`],
      ['表面积', `${round(2 * Math.PI * r * (r + h))} 平方单位`],
      ['底面积', `${round(Math.PI * r * r)} 平方单位`],
    ],
  },
  {
    key: 'cone',
    name: '圆锥',
    fields: [
      { key: 'r', label: '底面半径 r', unit: 'cm' },
      { key: 'h', label: '高 h', unit: 'cm' },
    ],
    compute: ([r, h]) => {
      const slant = Math.hypot(r, h)
      return [
        ['母线 l', `${round(slant)} 单位`],
        ['体积 πr²h/3', `${round((Math.PI * r * r * h) / 3)} 立方单位`],
        ['侧面积 πrl', `${round(Math.PI * r * slant)} 平方单位`],
        ['表面积', `${round(Math.PI * r * (r + slant))} 平方单位`],
      ]
    },
  },
  {
    key: 'sphere',
    name: '球',
    fields: [{ key: 'r', label: '半径 r', unit: 'cm' }],
    compute: ([r]) => [
      ['体积 4πr³/3', `${round((4 / 3) * Math.PI * r ** 3)} 立方单位`],
      ['表面积 4πr²', `${round(4 * Math.PI * r * r)} 平方单位`],
      ['大圆周长', `${round(2 * Math.PI * r)} 单位`],
      ['大圆面积', `${round(Math.PI * r * r)} 平方单位`],
    ],
  },
]

export default function GeometryTool() {
  const [shapeKey, setShapeKey] = useState<ShapeKey>('circle')
  const [values, setValues] = useState<Record<string, string>>({ r: '5', w: '6', h: '4', a: '3', b: '4', c: '5', deg: '60' })
  const toast = useToast()

  const shape = SHAPES.find((item) => item.key === shapeKey) as ShapeDef

  const { rows, error } = useMemo(() => {
    const numbers: number[] = []
    for (const field of shape.fields) {
      const value = Number(values[field.key])
      if (!Number.isFinite(value) || value <= 0) {
        return { rows: [] as [string, string][], error: `「${field.label}」需要是大于 0 的数字` }
      }
      numbers.push(value)
    }
    return { rows: shape.compute(numbers), error: '' }
  }, [shape, values])

  const plain = rows.map(([label, value]) => `${label}：${value}`).join('\n')

  return (
    <ToolLayout title="几何计算器" description="选图形、填尺寸，面积体积一次算完，公式一并给出方便核对">
      <Panel title="图形">
        <Segmented
          value={shapeKey}
          onChange={(next) => setShapeKey(next)}
          options={SHAPES.map((item) => ({ value: item.key, label: item.name }))}
        />
        <div className={styles.fields}>
          {shape.fields.map((field) => (
            <Field key={field.key} label={`${field.label}（${field.unit}）`}>
              <Input
                value={values[field.key] ?? ''}
                onChange={(next) => setValues((prev) => ({ ...prev, [field.key]: next }))}
                type="number"
                ariaLabel={field.label}
              />
            </Field>
          ))}
        </div>
      </Panel>

      <Panel
        title="计算结果"
        action={
          <Button
            disabled={!plain}
            onClick={async () => {
              if (await copyText(plain)) toast('已复制结果', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        {error ? (
          <div className={styles.error}>{error}</div>
        ) : (
          <div className={styles.rows}>
            {rows.map(([label, value]) => (
              <div key={label} className={styles.row}>
                <span className={styles.label}>{label}</span>
                <span className={styles.value}>{value}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
