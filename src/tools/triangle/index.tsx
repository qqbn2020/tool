import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input, Segmented } from '../../shared/components/Controls'
import styles from './triangle.module.css'

type Mode = 'sss' | 'sas' | 'asa'

const DEG = 180 / Math.PI
const RAD = Math.PI / 180

const round = (value: number, digits = 6): string =>
  Number.isFinite(value) ? String(Number(value.toFixed(digits))) : '—'

interface Solved {
  a: number
  b: number
  c: number
  A: number
  B: number
  C: number
}

function finish(sides: { a: number; b: number; c: number }, angles: { A: number; B: number; C: number }): Solved | string {
  if ([sides.a, sides.b, sides.c].some((v) => !(v > 0))) return '边长必须都大于 0'
  if ([angles.A, angles.B, angles.C].some((v) => !Number.isFinite(v))) return '角度计算失败，请检查输入'
  if (Math.abs(angles.A + angles.B + angles.C - 180) > 1e-6) return '三个内角之和不为 180°'
  return { ...sides, ...angles }
}

function solve(mode: Mode, v1: string, v2: string, v3: string): Solved | string {
  const n1 = Number(v1)
  const n2 = Number(v2)
  const n3 = Number(v3)
  if ([n1, n2, n3].some((v) => !Number.isFinite(v))) return '请填写三个数字'

  if (mode === 'sss') {
    const [a, b, c] = [n1, n2, n3]
    if (a + b <= c || a + c <= b || b + c <= a) return '三边不满足三角形不等式'
    const A = Math.acos((b * b + c * c - a * a) / (2 * b * c)) * DEG
    const B = Math.acos((a * a + c * c - b * b) / (2 * a * c)) * DEG
    const C = 180 - A - B
    return finish({ a, b, c }, { A, B, C })
  }

  if (mode === 'sas') {
    // v1 = b，v2 = c，v3 = 夹角 A（度）
    const b = n1
    const c = n2
    const A = n3
    if (!(A > 0 && A < 180)) return '夹角需在 0°–180° 之间'
    const a = Math.sqrt(b * b + c * c - 2 * b * c * Math.cos(A * RAD))
    const B = Math.asin((b * Math.sin(A * RAD)) / a) * DEG
    const C = 180 - A - B
    return finish({ a, b, c }, { A, B, C })
  }

  // asa：v1 = 角 A，v2 = 角 B，v3 = 夹边 c
  const A = n1
  const B = n2
  const c = n3
  if (!(A > 0 && B > 0 && A + B < 180)) return '两角需各自大于 0° 且和小于 180°'
  const C = 180 - A - B
  const a = (c * Math.sin(A * RAD)) / Math.sin(C * RAD)
  const b = (c * Math.sin(B * RAD)) / Math.sin(C * RAD)
  return finish({ a, b, c }, { A, B, C })
}

const LABELS: Record<Mode, [string, string, string]> = {
  sss: ['边 a', '边 b', '边 c'],
  sas: ['边 b', '边 c', '夹角 A（°）'],
  asa: ['角 A（°）', '角 B（°）', '夹边 c'],
}

export default function TriangleTool() {
  const [mode, setMode] = useState<Mode>('sss')
  const [values, setValues] = useState<Record<Mode, [string, string, string]>>({
    sss: ['3', '4', '5'],
    sas: ['5', '6', '60'],
    asa: ['45', '60', '6'],
  })

  const current = values[mode]
  const { rows, error } = useMemo(() => {
    const solved = solve(mode, current[0], current[1], current[2])
    if (typeof solved === 'string') return { rows: [] as [string, string][], error: solved }
    const { a, b, c, A, B, C } = solved
    const perimeter = a + b + c
    const s = perimeter / 2
    const area = Math.sqrt(s * (s - a) * (s - b) * (s - c))
    const R = (a * b * c) / (4 * area)
    const r = area / s
    const kind =
      Math.abs(A - 90) < 1e-6 || Math.abs(B - 90) < 1e-6 || Math.abs(C - 90) < 1e-6
        ? '直角三角形'
        : Math.max(A, B, C) > 90
          ? '钝角三角形'
          : '锐角三角形'
    return {
      error: '',
      rows: [
        ['边 a', round(a)],
        ['边 b', round(b)],
        ['边 c', round(c)],
        ['角 A', `${round(A, 4)}°`],
        ['角 B', `${round(B, 4)}°`],
        ['角 C', `${round(C, 4)}°`],
        ['内角和', `${round(A + B + C, 4)}°`],
        ['面积', round(area)],
        ['周长', round(perimeter)],
        ['外接圆半径 R', round(R)],
        ['内切圆半径 r', round(r)],
        ['形状', kind],
      ] as [string, string][],
    }
  }, [mode, current])

  return (
    <ToolLayout title="三角形求解器" description="SSS / SAS / ASA 三种已知条件，补齐全部边角与面积、内外接圆半径">
      <Panel
        title="已知条件"
        action={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'sss', label: '三边 SSS' },
              { value: 'sas', label: '两边夹角 SAS' },
              { value: 'asa', label: '两角一边 ASA' },
            ]}
          />
        }
      >
        <div className={styles.fields}>
          {LABELS[mode].map((label, index) => (
            <Field key={label} label={label}>
              <Input
                value={current[index]}
                onChange={(next) =>
                  setValues((prev) => {
                    const cloned: [string, string, string] = [...prev[mode]] as [string, string, string]
                    cloned[index] = next
                    return { ...prev, [mode]: cloned }
                  })
                }
                type="number"
                ariaLabel={label}
              />
            </Field>
          ))}
        </div>
        <p className={styles.hint}>
          {mode === 'sss' && '三角由余弦定理反推，三边任意排列均可。'}
          {mode === 'sas' && '已知两边 b、c 及其夹角 A，先求第三边 a，再求其余角。'}
          {mode === 'asa' && '已知角 A、角 B 与其夹边 c，第三边由正弦定理求解。'}
        </p>
      </Panel>

      <Panel title="求解结果">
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
