import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const FORMS = ['NFC', 'NFD', 'NFKC', 'NFKD'] as const
type Form = (typeof FORMS)[number]

const codepoints = (text: string): string =>
  Array.from(text)
    .map((char) => `U+${(char.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`)
    .join(' ')

const describe = (form: Form): string =>
  form === 'NFC'
    ? '组合优先：é 合成为一个码点，最常用，适合存储与比较'
    : form === 'NFD'
      ? '分解：é 拆成 e + 组合重音，适合做逐字处理与搜索'
      : form === 'NFKC'
        ? '兼容组合：全角转半角、① 转 1、ﬁ 转 fi，适合检索与排序'
        : '兼容分解：NFD 再叠兼容映射，最激进'

export default function UnicodeNormalizeTool() {
  const [raw, setRaw] = useState('Café · ① ² ３ ﬁ ＡＢＣ · 👨‍👩‍👧 e\u0301')
  const toast = useToast()

  const results = useMemo(() => {
    if (!raw) return { rows: [] as Array<{ form: Form; text: string; points: string; same: boolean }>, error: '' }
    try {
      const nfc = raw.normalize('NFC')
      return {
        rows: FORMS.map((form) => {
          const text = raw.normalize(form)
          return { form, text, points: codepoints(text), same: text === nfc }
        }),
        error: '',
      }
    } catch (err) {
      return { rows: [], error: err instanceof Error ? err.message : '归一化失败' }
    }
  }, [raw])

  const pairs = useMemo(() => {
    const list: Array<{ from: string; to: string; form: Form }> = []
    if (!raw) return list
    for (const form of FORMS) {
      const normalized = raw.normalize(form)
      const before = Array.from(raw)
      const after = Array.from(normalized)
      if (before.length !== after.length) {
        list.push({ from: `${before.length} 码点`, to: `${after.length} 码点`, form })
      }
    }
    return list
  }, [raw])

  return (
    <ToolLayout title="Unicode 归一化" description="两个字符串长得一样却不相等，八成是一个 NFC 一个 NFD——这里一眼看出差别">
      <Panel title="输入">
        <Field label="文本" hint="粘贴看起来一样但比较失败的字符串，或含全角 / 合字 / 组合重音的文本">
          <TextBox value={raw} onChange={setRaw} rows={5} />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 8, flexWrap: 'wrap' }}>
          <Button variant="ghost" onClick={() => setRaw('e\u0301')}>e + 组合重音</Button>
          <Button variant="ghost" onClick={() => setRaw('ＡＢＣ１２３')}>全角字母数字</Button>
          <Button variant="ghost" onClick={() => setRaw('①②③ ﬁ ½')}>兼容字符</Button>
          <Button variant="ghost" onClick={() => setRaw('한글')}>韩文</Button>
        </div>
      </Panel>

      <Panel title="四种形式">
        {results.error ? (
          <p style={{ margin: 0, color: 'var(--danger)' }}>{results.error}</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 70 }}>形式</th>
                <th style={{ width: 200 }}>结果</th>
                <th style={{ width: 230 }}>码点</th>
                <th>说明</th>
              </tr>
            </thead>
            <tbody>
              {results.rows.map((row) => (
                <tr key={row.form}>
                  <td className="mono">{row.form}</td>
                  <td style={{ wordBreak: 'break-all' }}>{row.text || '（空）'}</td>
                  <td className="mono" style={{ fontSize: 11.5, wordBreak: 'break-all' }}>{row.points}</td>
                  <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{describe(row.form)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Panel
        title="原文对比"
        action={
          <Button
            variant="ghost"
            disabled={!raw}
            onClick={() => copyText(raw.normalize('NFC')).then((ok) => toast(ok ? '已复制 NFC 结果' : '复制失败', ok ? 'success' : 'error'))}
          >
            复制 NFC 结果
          </Button>
        }
      >
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 130 }}>原文字符数</td>
              <td className="mono">{Array.from(raw).length} 码点 / {raw.length} UTF-16 码元</td>
            </tr>
            <tr>
              <td>原文码点</td>
              <td className="mono" style={{ fontSize: 12, wordBreak: 'break-all' }}>{codepoints(raw) || '—'}</td>
            </tr>
            <tr>
              <td>NFC 码点</td>
              <td className="mono" style={{ fontSize: 12, wordBreak: 'break-all' }}>{codepoints(raw.normalize('NFC')) || '—'}</td>
            </tr>
            <tr>
              <td>码点数变化</td>
              <td className="mono">{pairs.length ? pairs.map((item) => `${item.form}: ${item.from} → ${item.to}`).join('；') : '四种形式码点数一致'}</td>
            </tr>
          </tbody>
        </table>
        <ResultBox
          rows={3}
          value={`比较前统一归一化：a.normalize('NFC') === b.normalize('NFC')
存储用 NFC，做搜索 / 去重时再加一次 NFKC 把全角、合字、上标拉平。
注意：NFKC 会改变语义（①② → 12、½ → 1⁄2），展示原文不要用它。`}
        />
      </Panel>
    </ToolLayout>
  )
}
