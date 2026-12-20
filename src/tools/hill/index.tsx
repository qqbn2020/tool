import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const mod = (value: number, base = 26): number => ((value % base) + base) % base

const modInverse = (value: number): number => {
  const target = mod(value)
  for (let candidate = 1; candidate < 26; candidate++) {
    if ((target * candidate) % 26 === 1) return candidate
  }
  return -1
}

const det = (matrix: number[]): number => {
  if (matrix.length === 4) return matrix[0] * matrix[3] - matrix[1] * matrix[2]
  const [a, b, c, d, e, f, g, h, i] = matrix
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)
}

const inverseMatrix = (matrix: number[]): number[] | null => {
  const determinantValue = det(matrix)
  const inv = modInverse(determinantValue)
  if (inv < 0) return null
  if (matrix.length === 4) {
    return [matrix[3], -matrix[1], -matrix[2], matrix[0]].map((value) => mod(mod(value) * inv))
  }
  const [a, b, c, d, e, f, g, h, i] = matrix
  const cofactors = [
    e * i - f * h,
    -(d * i - f * g),
    d * h - e * g,
    -(b * i - c * h),
    a * i - c * g,
    -(a * h - b * g),
    b * f - c * e,
    -(a * f - c * d),
    a * e - b * d,
  ]
  const adjugate = [cofactors[0], cofactors[3], cofactors[6], cofactors[1], cofactors[4], cofactors[7], cofactors[2], cofactors[5], cofactors[8]]
  return adjugate.map((value) => mod(mod(value) * inv))
}

const letters = (text: string): string => text.toUpperCase().replace(/[^A-Z]/g, '')

const transform = (text: string, matrix: number[]): string => {
  const size = matrix.length === 4 ? 2 : 3
  let plain = letters(text)
  while (plain.length % size !== 0) plain += 'X'
  let out = ''
  for (let index = 0; index < plain.length; index += size) {
    const block = [...plain.slice(index, index + size)].map((char) => char.charCodeAt(0) - 65)
    for (let row = 0; row < size; row++) {
      let sum = 0
      for (let col = 0; col < size; col++) sum += matrix[row * size + col] * block[col]
      out += String.fromCharCode(mod(sum) + 65)
    }
  }
  return out
}

const SAMPLE_MATRIX = '3 3 2 5'
const SAMPLE_TEXT = 'ACT'

interface HillOut {
  error: string
  result: string
  inv: number[]
  d: number
  key: string
}

export default function HillTool() {
  const [size, setSize] = useState<'2' | '3'>('2')
  const [matrixText, setMatrixText] = useState(SAMPLE_MATRIX)
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>('encrypt')
  const [text, setText] = useState(SAMPLE_TEXT)
  const toast = useToast()

  const out: HillOut = useMemo(() => {
    const sizeNumber = Number(size)
    const values = matrixText
      .split(/[\s,;]+/)
      .filter(Boolean)
      .map(Number)
    const empty: HillOut = { error: '', result: '', inv: [], d: 0, key: '' }
    if (values.length !== sizeNumber * sizeNumber) {
      return { ...empty, error: `需要 ${sizeNumber * sizeNumber} 个数字，当前 ${values.length} 个` }
    }
    if (values.some((value) => !Number.isInteger(value))) return { ...empty, error: '矩阵元素必须是整数' }
    const normalized = values.map((value) => mod(value))
    const determinant = mod(det(normalized))
    const inverse = inverseMatrix(normalized)
    const rows: string[] = []
    for (let row = 0; row < sizeNumber; row++) {
      rows.push(normalized.slice(row * sizeNumber, row * sizeNumber + sizeNumber).join(' '))
    }
    const key = rows.join(' / ')
    if (!inverse) {
      return { ...empty, d: determinant, key, error: `行列式 mod 26 = ${determinant}，与 26 不互质，该密钥不可逆（不能用）` }
    }
    const matrix = mode === 'encrypt' ? normalized : inverse
    return { error: '', result: transform(text, matrix), inv: inverse, d: determinant, key }
  }, [size, matrixText, mode, text])

  return (
    <ToolLayout title="Hill 密码" description="把字母当向量、密钥当矩阵做模 26 乘法；密钥可逆才解得回来，工具会先帮你验">
      <Panel
        title="密钥矩阵"
        action={
          <Segmented
            value={size}
            onChange={(value) => {
              const next = value as '2' | '3'
              setSize(next)
              setMatrixText(next === '2' ? '3 3 2 5' : '6 24 1 13 16 10 20 17 15')
            }}
            options={[
              { value: '2', label: '2×2' },
              { value: '3', label: '3×3' },
            ]}
          />
        }
      >
        <Field label="矩阵元素（按行依次填）" hint={size === '2' ? '经典密钥 3 3 / 2 5 对应 a=1,b=2,c=3…' : '经典密钥 6 24 1 / 13 16 10 / 20 17 15'}>
          <Input value={matrixText} onChange={setMatrixText} placeholder="3 3 2 5" ariaLabel="矩阵元素" />
        </Field>
        <p className="mono faint" style={{ marginTop: 10 }}>
          det mod 26 = {out.d}　密钥：{out.key || '—'}
          {out.inv.length > 0 && `　逆矩阵：${out.inv.join(' ')}`}
        </p>
      </Panel>

      <Panel
        title="文本"
        action={
          <Segmented
            value={mode}
            onChange={(value) => setMode(value as 'encrypt' | 'decrypt')}
            options={[
              { value: 'encrypt', label: '加密' },
              { value: 'decrypt', label: '解密' },
            ]}
          />
        }
      >
        <TextBox value={text} onChange={setText} rows={4} placeholder="ACT" />
        <div className="row" style={{ marginTop: 12 }}>
          <Button
            variant="ghost"
            onClick={() => copyText(out.result).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制结果
          </Button>
        </div>
      </Panel>

      <Panel title="结果">
        {out.error ? (
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>{out.error}</p>
        ) : (
          <>
            <ResultBox value={out.result} rows={3} />
            <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
              非字母字符会被丢弃、统一转大写，末尾不足一组用 X 补齐（所以解出来可能多一个尾巴 X）。
              加密只保留字母，标点和空格都会丢失，实际用的时候要另外记录原文格式。
            </p>
          </>
        )}
      </Panel>
    </ToolLayout>
  )
}
