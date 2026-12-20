import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

type Kind = 'sans' | 'serif' | 'mono' | 'number' | 'custom'

const STACKS: Record<Exclude<Kind, 'custom'>, { label: string; stack: string[]; note: string }> = {
  sans: {
    label: '无衬线（中文优先）',
    stack: [
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      '"PingFang SC"',
      '"Hiragino Sans GB"',
      '"Microsoft YaHei"',
      '"Helvetica Neue"',
      'Helvetica',
      'Arial',
      'sans-serif',
    ],
    note: 'macOS 用苹方、Windows 落到微软雅黑，安卓回退 Roboto/思源，末尾必须留通用族。',
  },
  serif: {
    label: '衬线（阅读向）',
    stack: ['Georgia', '"Times New Roman"', '"Songti SC"', '"SimSun"', 'serif'],
    note: '中文衬线可选宋体，长文阅读更稳；拉丁文用 Georgia 观感更温和。',
  },
  mono: {
    label: '等宽（代码）',
    stack: ['"JetBrains Mono"', '"SF Mono"', 'Menlo', 'Consolas', '"Cascadia Code"', '"Courier New"', 'monospace'],
    note: '带连字的字体（如 Fira Code）在表格数字对齐时会略挤，纯代码区更合适。',
  },
  number: {
    label: '数字专用（表格金额）',
    stack: ['"DIN Alternate"', 'Inter', '"Helvetica Neue"', 'Arial', 'sans-serif'],
    note: '配 font-variant-numeric: tabular-nums 让数字等宽，纵向对齐不会跳。',
  },
}

export default function FontStackTool() {
  const [kind, setKind] = useState<Kind>('sans')
  const [custom, setCustom] = useState('"Inter", "PingFang SC", sans-serif')
  const [fontSize, setFontSize] = useState('15')
  const toast = useToast()

  const list = useMemo(() => (kind === 'custom' ? custom.split(',').map((item) => item.trim()).filter(Boolean) : STACKS[kind].stack), [kind, custom])
  const family = list.join(', ')
  const css = `body {
  font-family: ${family};
  font-size: ${Number(fontSize) || 15}px;
  line-height: 1.7;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}`

  const tabular = `.num {
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum";
}`

  return (
    <ToolLayout title="字体栈生成" description="别只写 font-family: sans-serif；一套靠谱的栈要覆盖 mac、Windows、安卓与降级">
      <Panel
        title="场景"
        action={
          <Segmented
            value={kind}
            onChange={(value) => setKind(value as Kind)}
            options={[
              { value: 'sans', label: '无衬线' },
              { value: 'serif', label: '衬线' },
              { value: 'mono', label: '等宽' },
              { value: 'number', label: '数字' },
              { value: 'custom', label: '自定义' },
            ]}
          />
        }
      >
        {kind === 'custom' ? (
          <Field label="自定义 font-family" hint="逗号分隔，含空格的字体名用双引号包住">
            <Input value={custom} onChange={setCustom} ariaLabel="自定义字体栈" />
          </Field>
        ) : (
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.8, color: 'var(--text-muted)' }}>{STACKS[kind].note}</p>
        )}
        <div className="row" style={{ gap: 12, marginTop: 12, alignItems: 'flex-end' }}>
          <Field label="预览字号（px）" inline>
            <Input value={fontSize} onChange={setFontSize} type="number" min={12} max={40} ariaLabel="字号" style={{ width: 100 }} />
          </Field>
        </div>
      </Panel>

      <Panel title="预览">
        <div style={{ padding: '18px 20px', background: 'var(--surface-2)', borderRadius: 'var(--radius-md)', fontFamily: family, fontSize: `${Number(fontSize) || 15}px`, lineHeight: 1.7 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>ToolHub 字体预览 · The quick brown fox</div>
          <div>中文排版看行距与字重：0123456789 元，¥1,234,567.89，订单号 ABC-2026-0001。</div>
          <div style={{ marginTop: 6 }}>
            ABCDEFG abcdefg — 中英混排 mixed 排版 2026 年 12 月 20 日
          </div>
        </div>
      </Panel>

      <Panel
        title="CSS"
        action={<Button variant="ghost" onClick={() => copyText(css).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>复制</Button>}
      >
        <ResultBox value={css} rows={10} />
      </Panel>

      <Panel title="数字等宽（表格 / 金额必加）">
        <ResultBox value={tabular} rows={5} />
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            <tr>
              <td style={{ width: 150 }}>栈里共</td>
              <td className="mono">{list.length} 个字体</td>
            </tr>
            <tr>
              <td>通用族兜底</td>
              <td className="mono">{/(^|,\s*)(sans-serif|serif|monospace)\s*$/i.test(family) ? '已包含 ✓' : '缺少（不同系统可能落到默认字体）'}</td>
            </tr>
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          字体名含空格必须加引号（<code className="mono">"PingFang SC"</code>），否则声明会被整条丢弃。
          想用自定义字体就 <code className="mono">@font-face</code> + <code className="mono">font-display: swap</code>，
          并把中文字体子集化，全量中文字体动辄 5–10MB。
        </p>
      </Panel>
    </ToolLayout>
  )
}
