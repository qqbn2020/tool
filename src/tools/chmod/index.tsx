import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, Input } from '../../shared/components/Controls'

const BITS = [
  { offset: 4, letter: 'r', label: '读' },
  { offset: 2, letter: 'w', label: '写' },
  { offset: 1, letter: 'x', label: '执行' },
]

const GROUPS = ['属主 (u)', '同组 (g)', '其他 (o)']

const parseMode = (raw: string): number => {
  const text = raw.trim().toLowerCase().replace(/^0+/, '')
  if (/^[0-7]{3,4}$/.test(text)) return Number.parseInt(text, 8)
  if (/^[r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-]$/.test(text)) {
    const chars = [...text]
    let value = 0
    for (let group = 0; group < 3; group++) {
      const part = chars.slice(group * 3, group * 3 + 3)
      let digit = 0
      if (part[0] === 'r') digit |= 4
      if (part[1] === 'w') digit |= 2
      if (part[2] === 'x' || part[2] === 's' || part[2] === 't') digit |= 1
      value = value * 8 + digit
    }
    const special = [chars[2], chars[5], chars[8]]
    if (special[0] === 's' || special[0] === 'S') value |= 0o4000
    if (special[1] === 's' || special[1] === 'S') value |= 0o2000
    if (special[2] === 't' || special[2] === 'T') value |= 0o1000
    return value
  }
  throw new Error('支持 755、0755、rwxr-xr-x 三种写法')
}

const toSymbolic = (mode: number): string => {
  let out = ''
  for (let group = 0; group < 3; group++) {
    const digit = Math.floor(mode / 8 ** (2 - group)) % 8
    out += digit & 4 ? 'r' : '-'
    out += digit & 2 ? 'w' : '-'
    out += digit & 1 ? 'x' : '-'
  }
  const chars = [...out]
  if (mode & 0o4000) chars[2] = chars[2] === 'x' ? 's' : 'S'
  if (mode & 0o2000) chars[5] = chars[5] === 'x' ? 's' : 'S'
  if (mode & 0o1000) chars[8] = chars[8] === 'x' ? 't' : 'T'
  return chars.join('')
}

interface ChmodOut {
  error: string
  octal: string
  symbolic: string
  rows: { group: string; digit: number; rights: string }[]
  special: string[]
}

export default function ChmodTool() {
  const [raw, setRaw] = useState('755')

  const out: ChmodOut = useMemo(() => {
    const empty: ChmodOut = { error: '', octal: '', symbolic: '', rows: [], special: [] }
    try {
      const mode = parseMode(raw)
      const octal = mode.toString(8).padStart(3, '0')
      const rows = GROUPS.map((group, index) => {
        const digit = Math.floor(mode / 8 ** (2 - index)) % 8
        return {
          group,
          digit,
          rights: BITS.filter((bit) => digit & bit.offset)
            .map((bit) => bit.label)
            .join(' / ') || '无权限',
        }
      })
      const special = [
        mode & 0o4000 ? 'setuid（执行时以文件属主身份运行）' : '',
        mode & 0o2000 ? 'setgid（目录内新建文件继承组）' : '',
        mode & 0o1000 ? 'sticky（只有属主能删自己的文件，/tmp 就是这个）' : '',
      ].filter(Boolean)
      return { error: '', octal, symbolic: toSymbolic(mode), rows, special }
    } catch (err) {
      return { ...empty, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [raw])

  return (
    <ToolLayout title="chmod 权限计算" description="755 到底是哪些人能写？反过来给 rw-r----- 算八进制也不会再算错">
      <Panel title="输入">
        <Field label="权限" hint="八进制 755 / 0755，或符号 rwxr-xr-x">
          <Input value={raw} onChange={setRaw} placeholder="755" ariaLabel="权限输入" />
        </Field>
      </Panel>

      {out.error ? (
        <Panel title="无法解析">
          <p className="faint" style={{ margin: 0 }}>{out.error}</p>
        </Panel>
      ) : (
        <>
          <Panel title="结果">
            <div className="row" style={{ gap: 28, flexWrap: 'wrap', alignItems: 'baseline', marginBottom: 12 }}>
              <div>
                <p className="faint" style={{ margin: 0 }}>八进制</p>
                <p className="mono" style={{ margin: '4px 0 0', fontSize: 22 }}>{out.octal}</p>
              </div>
              <div>
                <p className="faint" style={{ margin: 0 }}>符号</p>
                <p className="mono" style={{ margin: '4px 0 0', fontSize: 22 }}>{out.symbolic}</p>
              </div>
              <div>
                <p className="faint" style={{ margin: 0 }}>命令</p>
                <p className="mono" style={{ margin: '4px 0 0' }}>chmod {out.octal} file</p>
              </div>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 140 }}>对象</th>
                  <th style={{ width: 90 }}>数值</th>
                  <th>权限</th>
                </tr>
              </thead>
              <tbody>
                {out.rows.map((row) => (
                  <tr key={row.group}>
                    <td>{row.group}</td>
                    <td className="mono">{row.digit}</td>
                    <td>{row.rights}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {out.special.length > 0 && (
              <p className="faint" style={{ marginTop: 10 }}>特殊位：{out.special.join('；')}</p>
            )}
          </Panel>

          <Panel title="常用取值">
            <table className="data-table">
              <tbody>
                <tr>
                  <td className="mono" style={{ width: 90 }}>644</td>
                  <td>普通文件的标准权限：属主可读写，其他人只读</td>
                </tr>
                <tr>
                  <td className="mono">755</td>
                  <td>可执行文件与目录：属主可改，其他人可进可执行</td>
                </tr>
                <tr>
                  <td className="mono">600</td>
                  <td>私钥、.env：只有属主能读写，别用 644</td>
                </tr>
                <tr>
                  <td className="mono">700</td>
                  <td>个人目录、SSH 的 ~/.ssh</td>
                </tr>
                <tr>
                  <td className="mono">775</td>
                  <td>团队共享目录（配合同组）</td>
                </tr>
                <tr>
                  <td className="mono">777</td>
                  <td>任何人可写，线上几乎总是错的；需要共享写就上 1777 + sticky</td>
                </tr>
              </tbody>
            </table>
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
