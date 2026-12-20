import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Input, Segmented } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './complex.module.css'

type Op = 'add' | 'sub' | 'mul' | 'div'

interface Complex {
  re: number
  im: number
}

const round = (value: number): string => {
  if (!Number.isFinite(value)) return '—'
  return String(Number(value.toFixed(8)))
}

function format(value: Complex): string {
  const re = round(value.re)
  const im = Number(value.im.toFixed(8))
  if (Math.abs(im) < 1e-12) return re
  const sign = im >= 0 ? '+' : '−'
  return `${re} ${sign} ${round(Math.abs(im))}i`
}

const SAMPLES: [string, string, string, string][] = [
  ['3', '4', '1', '-2'],
  ['1', '1', '1', '-1'],
  ['0', '2', '0', '3'],
]

export default function ComplexTool() {
  const [a, setA] = useState('3')
  const [b, setB] = useState('4')
  const [c, setC] = useState('1')
  const [d, setD] = useState('-2')
  const [op, setOp] = useState<Op>('mul')
  const toast = useToast()

  const { result, rows, error } = useMemo(() => {
    const numbers = [a, b, c, d].map((value) => Number(value))
    if (numbers.some((value) => !Number.isFinite(value))) {
      return { result: '', rows: [] as [string, string][], error: '实部与虚部都需要是数字' }
    }
    const [ar, ai, br, bi] = numbers
    const z1: Complex = { re: ar, im: ai }
    const z2: Complex = { re: br, im: bi }
    let z: Complex
    if (op === 'add') z = { re: z1.re + z2.re, im: z1.im + z2.im }
    else if (op === 'sub') z = { re: z1.re - z2.re, im: z1.im - z2.im }
    else if (op === 'mul') z = { re: z1.re * z2.re - z1.im * z2.im, im: z1.re * z2.im + z1.im * z2.re }
    else {
      const denominator = z2.re * z2.re + z2.im * z2.im
      if (denominator === 0) return { result: '', rows: [], error: '除数不能为 0' }
      z = {
        re: (z1.re * z2.re + z1.im * z2.im) / denominator,
        im: (z1.im * z2.re - z1.re * z2.im) / denominator,
      }
    }

    const modulus = Math.hypot(z.re, z.im)
    const argument = Math.atan2(z.im, z.re)
    const list: [string, string][] = [
      ['z1', format(z1)],
      ['z2', format(z2)],
      ['结果 z', format(z)],
      ['实部 / 虚部', `${round(z.re)} / ${round(z.im)}`],
      ['模 |z|', round(modulus)],
      ['辐角 arg z（弧度）', round(argument)],
      ['辐角（角度）', `${round((argument * 180) / Math.PI)}°`],
      ['共轭', format({ re: z.re, im: -z.im })],
      ['三角形式', `${round(modulus)} × (cos ${round((argument * 180) / Math.PI)}° + i sin ${round((argument * 180) / Math.PI)}°)`],
      ['z1 的模', round(Math.hypot(z1.re, z1.im))],
      ['z2 的模', round(Math.hypot(z2.re, z2.im))],
    ]
    return { result: format(z), rows: list, error: '' }
  }, [a, b, c, d, op])

  return (
    <ToolLayout title="复数计算器" description="两个复数做加减乘除，输出模、辐角、共轭与三角形式，结果精确到 8 位小数">
      <Panel
        title="输入"
        action={
          <Segmented
            value={op}
            onChange={setOp}
            options={[
              { value: 'add', label: 'z1 + z2' },
              { value: 'sub', label: 'z1 − z2' },
              { value: 'mul', label: 'z1 × z2' },
              { value: 'div', label: 'z1 ÷ z2' },
            ]}
          />
        }
      >
        <div className={styles.blocks}>
          <div className={styles.block}>
            <span className={styles.blockTitle}>复数 z1</span>
            <div className={styles.pair}>
              <Input value={a} onChange={setA} placeholder="实部" ariaLabel="z1 实部" />
              <span className={styles.plus}>+</span>
              <Input value={b} onChange={setB} placeholder="虚部" ariaLabel="z1 虚部" />
              <span className={styles.plus}>i</span>
            </div>
          </div>
          <div className={styles.block}>
            <span className={styles.blockTitle}>复数 z2</span>
            <div className={styles.pair}>
              <Input value={c} onChange={setC} placeholder="实部" ariaLabel="z2 实部" />
              <span className={styles.plus}>+</span>
              <Input value={d} onChange={setD} placeholder="虚部" ariaLabel="z2 虚部" />
              <span className={styles.plus}>i</span>
            </div>
          </div>
        </div>
        <div className={styles.tips}>
          {SAMPLES.map(([a1, b1, c1, d1]) => (
            <button
              key={`${a1}${b1}${c1}${d1}`}
              type="button"
              className="chip"
              onClick={() => {
                setA(a1)
                setB(b1)
                setC(c1)
                setD(d1)
              }}
            >
              ({a1} {Number(b1) >= 0 ? '+' : '−'} {Math.abs(Number(b1))}i) 与 ({c1} {Number(d1) >= 0 ? '+' : '−'} {Math.abs(Number(d1))}i)
            </button>
          ))}
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button
            disabled={!result}
            onClick={async () => {
              if (await copyText(result)) toast('已复制结果', 'success')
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
          <>
            <div className={styles.result}>{result}</div>
            <div className={styles.rows}>
              {rows.map(([label, value]) => (
                <div key={label} className={styles.row}>
                  <span className={styles.label}>{label}</span>
                  <span className={styles.value}>{value}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
