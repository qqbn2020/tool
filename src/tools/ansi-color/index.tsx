import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const BASIC = [
  ['黑', 30],
  ['红', 31],
  ['绿', 32],
  ['黄', 33],
  ['蓝', 34],
  ['洋红', 35],
  ['青', 36],
  ['白', 37],
  ['亮黑', 90],
  ['亮红', 91],
  ['亮绿', 92],
  ['亮黄', 93],
  ['亮蓝', 94],
  ['亮洋红', 95],
  ['亮青', 96],
  ['亮白', 97],
] as const

const NAMES: Record<string, string> = {
  '\u001b[0m': 'ESC[0m 重置',
  '\u001b[1m': 'ESC[1m 加粗',
  '\u001b[2m': 'ESC[2m 变暗',
  '\u001b[3m': 'ESC[3m 斜体',
  '\u001b[4m': 'ESC[4m 下划线',
  '\u001b[7m': 'ESC[7m 反显',
  '\u001b[9m': 'ESC[9m 删除线',
}

function xtermColor(index: number): string {
  if (index < 16) return '#000000'
  if (index < 232) {
    const n = index - 16
    const steps = [0, 95, 135, 175, 215, 255]
    const r = steps[Math.floor(n / 36) % 6]
    const g = steps[Math.floor(n / 6) % 6]
    const b = steps[n % 6]
    return `rgb(${r},${g},${b})`
  }
  const level = 8 + (index - 232) * 10
  return `rgb(${level},${level},${level})`
}

export default function AnsiColorTool() {
  const toast = useToast()
  const [text, setText] = useState('Build succeeded')
  const [fg, setFg] = useState('32')
  const [bg, setBg] = useState('default')
  const [bold, setBold] = useState('off')
  const [underline, setUnderline] = useState('off')
  const [mode, setMode] = useState<'basic' | '256'>('basic')
  const [index256, setIndex256] = useState('196')

  const codes = useMemo(() => {
    const list: string[] = []
    if (bold === 'on') list.push('1')
    if (underline === 'on') list.push('4')
    if (mode === '256') {
      list.push(`38;5;${Number(index256) || 0}`)
      if (bg !== 'default') list.push(`48;5;${Number(index256) || 0}`)
    } else {
      if (fg !== 'default') list.push(fg)
      if (bg !== 'default') list.push(String(Number(bg) + 10))
    }
    return list
  }, [fg, bg, bold, underline, mode, index256])

  const sequence = useMemo(() => (codes.length ? `\u001b[${codes.join(';')}m` : ''), [codes])
  const styled = `${sequence}${text}\u001b[0m`

  const escaped = useMemo(
    () =>
      styled
        .replace(/\u001b/g, '\\033')
        .replace(/\n/g, '\\n'),
    [styled]
  )

  const preview = useMemo(() => {
    const style: Record<string, string | number> = {}
    if (mode === '256') {
      style.color = xtermColor(Number(index256) || 0)
      if (bg !== 'default') style.background = xtermColor(Number(index256) || 0)
    } else {
      if (fg !== 'default') style.color = xtermColor(Number(fg) - 30)
      if (bg !== 'default') style.background = xtermColor(Number(bg) - 30)
    }
    if (bold === 'on') style.fontWeight = 700
    if (underline === 'on') style.textDecoration = 'underline'
    return style
  }, [fg, bg, bold, underline, mode, index256])

  const snippets = useMemo(
    () => [
      ['成功 / 通过', '\u001b[32m✔ 通过\u001b[0m'],
      ['警告', '\u001b[33m⚠ 警告\u001b[0m'],
      ['失败', '\u001b[31m✘ 失败\u001b[0m'],
      ['标题反显', '\u001b[7m 构建结果 \u001b[0m'],
      ['加粗强调', '\u001b[1m重要\u001b[0m'],
      ['链接蓝', '\u001b[34mhttps://example.com\u001b[0m'],
    ],
    []
  )

  return (
    <ToolLayout
      title="ANSI 终端配色"
      description="拼出 ESC[...m 序列并立刻看到效果，脚本里输出彩色日志不必再手查码表"
    >
      <Panel title="文本">
        <Field label="要着色的内容">
          <Input value={text} onChange={setText} placeholder="Build succeeded" />
        </Field>
      </Panel>

      <Panel title="样式">
        <Field label="模式">
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'basic', label: '16 色' },
              { value: '256', label: '256 色' },
            ]}
          />
        </Field>
        {mode === 'basic' ? (
          <div className="grid2">
            <Field label="前景色">
              <Select
                value={fg}
                onChange={setFg}
                options={[{ value: 'default', label: '默认' }, ...BASIC.map(([label, code]) => ({ value: String(code), label }))]}
              />
            </Field>
            <Field label="背景色">
              <Select
                value={bg}
                onChange={setBg}
                options={[
                  { value: 'default', label: '默认' },
                  ...BASIC.filter(([, code]) => code < 90).map(([label, code]) => ({ value: String(code), label })),
                ]}
              />
            </Field>
          </div>
        ) : (
          <div className="grid2">
            <Field label="颜色索引 0–255" hint="16–231 为 6×6×6 色立方，232–255 为灰阶">
              <Input value={index256} onChange={setIndex256} type="number" min={0} max={255} />
            </Field>
            <Field label="同时用作背景">
              <Segmented
                value={bg === 'default' ? 'off' : 'on'}
                onChange={value => setBg(value === 'on' ? 'fg' : 'default')}
                options={[
                  { value: 'off', label: '否' },
                  { value: 'on', label: '是' },
                ]}
              />
            </Field>
          </div>
        )}
        <div className="grid2">
          <Field label="加粗">
            <Segmented
              value={bold}
              onChange={setBold}
              options={[
                { value: 'off', label: '关闭' },
                { value: 'on', label: '开启' },
              ]}
            />
          </Field>
          <Field label="下划线">
            <Segmented
              value={underline}
              onChange={setUnderline}
              options={[
                { value: 'off', label: '关闭' },
                { value: 'on', label: '开启' },
              ]}
            />
          </Field>
        </div>
      </Panel>

      <Panel title="预览">
        <div
          style={{
            background: '#0b0e14',
            borderRadius: 'var(--radius-md)',
            padding: '18px 20px',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: 15,
            ...preview,
          }}
        >
          {text || '（输入文本）'}
        </div>
      </Panel>

      <Panel title="转义序列">
        <Field label="原始序列">
          <ResultBox value={sequence || '（未设置任何样式）'} rows={2} />
        </Field>
        <Field label="可直接粘进脚本的写法（printf / echo -e）">
          <ResultBox value={escaped} rows={3} />
        </Field>
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(escaped)
              toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制转义写法
          </Button>
        </div>
      </Panel>

      <Panel title="常用片段">
        <table className="data-table">
          <thead>
            <tr>
              <th>用途</th>
              <th>预览</th>
              <th>代码</th>
            </tr>
          </thead>
          <tbody>
            {snippets.map(([label, code]) => (
              <tr key={label}>
                <td>{label}</td>
                <td className="mono" style={{ fontSize: 13 }}>
                  {code}
                </td>
                <td className="mono faint" style={{ fontSize: 12 }}>
                  {code.replace(/\u001b/g, '\\033')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="256 色速查">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(16, minmax(0, 1fr))', gap: 3 }}>
          {Array.from({ length: 256 }, (_, index) => (
            <div
              key={index}
              title={`${index}`}
              onClick={() => {
                setMode('256')
                setIndex256(String(index))
              }}
              style={{
                height: 18,
                background: index < 16 ? '#000' : xtermColor(index),
                border: String(index) === index256 && mode === '256' ? '2px solid var(--accent)' : '1px solid transparent',
                borderRadius: 2,
                cursor: 'pointer',
              }}
            />
          ))}
        </div>
        <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
          点任意色块即切换到 256 色模式并填入该索引；0–15 为标准色（受终端主题影响，此处显示为黑）。
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          {Object.entries(NAMES).map(([code, label]) => (
            <li key={code}>
              {label}
              {code === '\u001b[0m' ? '：清空所有样式，每段着色结尾都要带上，否则会污染后面的输出' : ''}
            </li>
          ))}
          <li>前景色码 30–37 对应背景色 40–47，亮色系前景 90–97 对应背景 100–107。</li>
          <li>脚本里建议 `printf '%s\n' $'\033[32mOK\033[0m'`，比 `echo -e` 更不容易把反斜杠吃掉。</li>
          <li>检测到非 TTY（管道、重定向到文件）时最好关掉颜色，否则日志里会混入乱码。</li>
          <li>`NO_COLOR` 环境变量是目前通用的关闭约定，尊重它比尊重 `TERM` 更省事。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
