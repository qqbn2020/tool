import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Field, ResultBox, Select } from '../../shared/components/Controls'

interface Pair {
  id: string
  name: string
  use: string
  latin: string
  cjk: string
  sample: string
}

const PAIRS: Pair[] = [
  {
    id: 'system',
    name: '系统默认（零加载）',
    use: '工具站、后台、追求首屏速度的产品页',
    latin: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto",
    cjk: "'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC'",
    sample: '速度快、永远可用，代价是不同平台字形细节不一致。',
  },
  {
    id: 'inter',
    name: 'Inter + 思源黑体',
    use: '技术产品、文档站、SaaS 控制台',
    latin: "Inter, 'Segoe UI', Roboto, 'Helvetica Neue'",
    cjk: "'Noto Sans SC', 'Source Han Sans SC', 'PingFang SC', 'Microsoft YaHei'",
    sample: '数字与符号干净，正文密度高也不糊，适合信息密集的界面。',
  },
  {
    id: 'source-serif',
    name: '思源宋体 + Charter（长文阅读）',
    use: '博客正文、专栏、知识库文章',
    latin: "Charter, 'Iowan Old Style', Georgia, serif",
    cjk: "'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', 'SimSun'",
    sample: '衬线字在长文中辨识度高，屏幕阅读时需要调大字号与行高。',
  },
  {
    id: 'playfair',
    name: 'Playfair Display + 思源宋体（标题）',
    use: '品牌首页大标题、杂志风格专题',
    latin: "'Playfair Display', 'Times New Roman', serif",
    cjk: "'Noto Serif SC', 'Songti SC', serif",
    sample: '标题用高对比衬线，正文务必换回无衬线，否则整页会很压。',
  },
  {
    id: 'geist',
    name: 'Geist + 苹方（现代极简）',
    use: '开发者工具、新产品落地页',
    latin: "Geist, 'SF Pro Text', Inter, system-ui",
    cjk: "'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei'",
    sample: 'x-height 偏高的无衬线，小字号也清晰，配等宽字体做代码演示很协调。',
  },
  {
    id: 'mono',
    name: '代码字体栈（等宽）',
    use: '代码块、日志、表格数字对齐',
    latin: "'JetBrains Mono', 'Cascadia Code', 'SF Mono', Menlo, Consolas",
    cjk: "'Sarasa Mono SC', 'Noto Sans Mono CJK SC'",
    sample: 'const total = items.length * 24; // 数字对齐、0 与 O 可区分',
  },
]

export default function FontPairTool() {
  const [id, setId] = useState('system')
  const pair = PAIRS.find((item) => item.id === id) ?? PAIRS[0]

  const stack = useMemo(() => {
    return `/* ${pair.name} */\nfont-family:\n  ${pair.latin},\n  ${pair.cjk},\n  sans-serif;`
  }, [pair])

  const css = useMemo(
    () => `:root {
  --font-sans:
    ${pair.latin},
    ${pair.cjk},
    sans-serif;
  --font-scale: 1.125; /* 正文 16px → 标题 18/20/23/26px */
}

body {
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.7;
  /* 中文正文建议 1.7–1.9，英文 1.5–1.6 */
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
}

h1, h2, h3 {
  line-height: 1.3;
  letter-spacing: -0.01em; /* 中文大标题可设 0，英文负字距更紧凑 */
}`,
    [pair],
  )

  return (
    <ToolLayout
      title="中英文字体配对"
      description="中英混排的关键是「西文字体在前、中文字体在后」，这里给出现成组合与配套的字号行高建议"
    >
      <Panel title="选择方案">
        <Field label="配对" hint="直接看下面的真实渲染效果再决定">
          <Select
            value={pair.id}
            onChange={setId}
            grow
            options={PAIRS.map((item) => ({ value: item.id, label: item.name }))}
          />
        </Field>
        <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>适用：{pair.use}</div>
      </Panel>

      <Panel title="渲染预览">
        <div
          style={{
            fontFamily: `${pair.latin}, ${pair.cjk}, sans-serif`,
            padding: '18px 20px',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface-2)',
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.3, marginBottom: 10 }}>
            中文标题 ToolHub 2026
          </div>
          <div style={{ fontSize: 15, lineHeight: 1.8, marginBottom: 10 }}>
            {pair.sample}
          </div>
          <div style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text-muted)' }}>
            混排细节：中英文之间留 1/4 空格、数字与单位之间留细空格，标点用全角（中文语境）。
          </div>
        </div>
      </Panel>

      <Panel title="font-family 栈">
        <ResultBox value={stack} rows={6} />
      </Panel>

      <Panel title="配套 CSS">
        <ResultBox value={css} rows={18} />
      </Panel>

      <Panel title="中英混排要点">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>顺序永远是「西文优先、中文兜底」：浏览器逐字回退，排在前面的字体没有该字形才往后找。</li>
          <li>中文正文行高 1.7–1.9，西文 1.5–1.6；混排时按中文本的要求取大值。</li>
          <li>中文不需要斜体，强调用加粗或改颜色；`font-style: italic` 会让中文变成机械倾斜。</li>
          <li>自托管字体务必 `font-display: swap` 并只切子集，否则中文全字库动辄几 MB。</li>
          <li>中文不宜用负字距，`letter-spacing` 只在大标题上给 0.02em 左右的正值反而更透气。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
