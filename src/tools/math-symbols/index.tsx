import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface SymbolItem {
  glyph: string
  name: string
  meaning: string
  latex: string
}

const GROUPS: { group: string; items: SymbolItem[] }[] = [
  {
    group: '常用运算',
    items: [
      { glyph: '×', name: '乘', meaning: '相乘', latex: '\\times' },
      { glyph: '÷', name: '除', meaning: '相除', latex: '\\div' },
      { glyph: '±', name: '正负', meaning: '正或负、加或减', latex: '\\pm' },
      { glyph: '∓', name: '负正', meaning: '减或加', latex: '\\mp' },
      { glyph: '·', name: '点乘', meaning: '点积 / 数量积', latex: '\\cdot' },
      { glyph: '√', name: '根号', meaning: '平方根', latex: '\\sqrt{x}' },
      { glyph: '∛', name: '立方根', meaning: '三次方根', latex: '\\sqrt[3]{x}' },
      { glyph: '^', name: '上标', meaning: '幂运算', latex: 'x^{n}' },
      { glyph: '!', name: '阶乘', meaning: 'n! = 1·2·…·n', latex: 'n!' },
      { glyph: '%', name: '百分号', meaning: '百分之', latex: '\\%' },
      { glyph: '‰', name: '千分号', meaning: '千分之', latex: '\\textperthousand' },
      { glyph: '|x|', name: '绝对值', meaning: '绝对值或模', latex: '|x|' },
    ],
  },
  {
    group: '关系与比较',
    items: [
      { glyph: '=', name: '等于', meaning: '相等', latex: '=' },
      { glyph: '≠', name: '不等于', meaning: '不相等', latex: '\\neq' },
      { glyph: '≈', name: '约等于', meaning: '近似相等', latex: '\\approx' },
      { glyph: '≡', name: '恒等', meaning: '恒等或同余', latex: '\\equiv' },
      { glyph: '<', name: '小于', meaning: '小于', latex: '<' },
      { glyph: '≤', name: '小于等于', meaning: '不大于', latex: '\\leq' },
      { glyph: '>', name: '大于', meaning: '大于', latex: '>' },
      { glyph: '≥', name: '大于等于', meaning: '不小于', latex: '\\geq' },
      { glyph: '≪', name: '远小于', meaning: '远小于', latex: '\\ll' },
      { glyph: '≫', name: '远大于', meaning: '远大于', latex: '\\gg' },
      { glyph: '∝', name: '正比', meaning: '成正比', latex: '\\propto' },
      { glyph: '∼', name: '相似', meaning: '同分布或等价', latex: '\\sim' },
    ],
  },
  {
    group: '集合',
    items: [
      { glyph: '∈', name: '属于', meaning: '元素属于集合', latex: '\\in' },
      { glyph: '∉', name: '不属于', meaning: '元素不属于集合', latex: '\\notin' },
      { glyph: '⊂', name: '真子集', meaning: '真包含于', latex: '\\subset' },
      { glyph: '⊆', name: '子集', meaning: '包含于（可相等）', latex: '\\subseteq' },
      { glyph: '⊃', name: '超集', meaning: '真包含', latex: '\\supset' },
      { glyph: '∪', name: '并集', meaning: 'A 或 B', latex: '\\cup' },
      { glyph: '∩', name: '交集', meaning: 'A 且 B', latex: '\\cap' },
      { glyph: '∅', name: '空集', meaning: '不含任何元素', latex: '\\varnothing' },
      { glyph: '∁', name: '补集', meaning: '全集减去该集合', latex: '\\complement' },
      { glyph: 'ℝ', name: '实数集', meaning: '全体实数', latex: '\\mathbb{R}' },
      { glyph: 'ℤ', name: '整数集', meaning: '全体整数', latex: '\\mathbb{Z}' },
      { glyph: 'ℕ', name: '自然数集', meaning: '全体自然数', latex: '\\mathbb{N}' },
      { glyph: 'ℚ', name: '有理数集', meaning: '全体有理数', latex: '\\mathbb{Q}' },
      { glyph: 'ℂ', name: '复数集', meaning: '全体复数', latex: '\\mathbb{C}' },
    ],
  },
  {
    group: '逻辑',
    items: [
      { glyph: '∀', name: '任意', meaning: '对所有', latex: '\\forall' },
      { glyph: '∃', name: '存在', meaning: '存在至少一个', latex: '\\exists' },
      { glyph: '∄', name: '不存在', meaning: '不存在', latex: '\\nexists' },
      { glyph: '¬', name: '非', meaning: '逻辑取反', latex: '\\neg' },
      { glyph: '∧', name: '且', meaning: '合取', latex: '\\land' },
      { glyph: '∨', name: '或', meaning: '析取', latex: '\\lor' },
      { glyph: '→', name: '蕴含', meaning: '若…则…', latex: '\\to' },
      { glyph: '↔', name: '等价', meaning: '当且仅当', latex: '\\leftrightarrow' },
      { glyph: '∴', name: '所以', meaning: '因此', latex: '\\therefore' },
      { glyph: '∵', name: '因为', meaning: '由于', latex: '\\because' },
      { glyph: '□', name: '证毕', meaning: '证明结束', latex: '\\square' },
    ],
  },
  {
    group: '微积分与分析',
    items: [
      { glyph: '∑', name: '求和', meaning: '求和符号', latex: '\\sum_{i=1}^{n}' },
      { glyph: '∏', name: '连乘', meaning: '连乘符号', latex: '\\prod_{i=1}^{n}' },
      { glyph: '∫', name: '积分', meaning: '不定 / 定积分', latex: '\\int_a^b' },
      { glyph: '∬', name: '二重积分', meaning: '面积分', latex: '\\iint' },
      { glyph: '∮', name: '环路积分', meaning: '闭合曲线积分', latex: '\\oint' },
      { glyph: '∂', name: '偏导', meaning: '偏微分', latex: '\\partial' },
      { glyph: '∇', name: '梯度', meaning: 'nabla 算子', latex: '\\nabla' },
      { glyph: '∞', name: '无穷', meaning: '无穷大', latex: '\\infty' },
      { glyph: 'lim', name: '极限', meaning: '趋近极限', latex: '\\lim_{x \\to 0}' },
      { glyph: 'd/dx', name: '导数', meaning: '对 x 求导', latex: '\\frac{d}{dx}' },
      { glyph: 'Δ', name: '增量', meaning: '变化量 / 判别式', latex: '\\Delta' },
      { glyph: '′', name: '撇号', meaning: '一阶导数', latex: "f'" },
    ],
  },
  {
    group: '几何与向量',
    items: [
      { glyph: '∠', name: '角', meaning: '角度', latex: '\\angle' },
      { glyph: '△', name: '三角形', meaning: '三角形符号', latex: '\\triangle' },
      { glyph: '□', name: '四边形', meaning: '四边形 / 正方形', latex: '\\square' },
      { glyph: '⊥', name: '垂直', meaning: '互相垂直', latex: '\\perp' },
      { glyph: '∥', name: '平行', meaning: '互相平行', latex: '\\parallel' },
      { glyph: '≅', name: '全等', meaning: '全等 / 同构', latex: '\\cong' },
      { glyph: '°', name: '度', meaning: '角度单位', latex: '^{\\circ}' },
      { glyph: 'π', name: '圆周率', meaning: '≈3.14159', latex: '\\pi' },
      { glyph: '·', name: '点积', meaning: '向量内积', latex: '\\mathbf{a}\\cdot\\mathbf{b}' },
      { glyph: '×', name: '叉积', meaning: '向量外积', latex: '\\mathbf{a}\\times\\mathbf{b}' },
      { glyph: '‖a‖', name: '模长', meaning: '向量长度', latex: '\\|\\mathbf{a}\\|' },
      { glyph: '→', name: '向量', meaning: '有向线段', latex: '\\vec{a}' },
    ],
  },
  {
    group: '希腊字母',
    items: [
      { glyph: 'α', name: 'alpha', meaning: '角度、显著性水平', latex: '\\alpha' },
      { glyph: 'β', name: 'beta', meaning: '系数、第二类错误', latex: '\\beta' },
      { glyph: 'γ', name: 'gamma', meaning: '比例、伽马', latex: '\\gamma' },
      { glyph: 'δ', name: 'delta', meaning: '变化量', latex: '\\delta' },
      { glyph: 'ε', name: 'epsilon', meaning: '极小量、误差', latex: '\\varepsilon' },
      { glyph: 'θ', name: 'theta', meaning: '角度', latex: '\\theta' },
      { glyph: 'λ', name: 'lambda', meaning: '特征值、速率', latex: '\\lambda' },
      { glyph: 'μ', name: 'mu', meaning: '均值、微', latex: '\\mu' },
      { glyph: 'ν', name: 'nu', meaning: '自由度、频率', latex: '\\nu' },
      { glyph: 'ξ', name: 'xi', meaning: '随机变量', latex: '\\xi' },
      { glyph: 'π', name: 'pi', meaning: '圆周率', latex: '\\pi' },
      { glyph: 'ρ', name: 'rho', meaning: '相关系数、密度', latex: '\\rho' },
      { glyph: 'σ', name: 'sigma', meaning: '标准差、求和', latex: '\\sigma' },
      { glyph: 'τ', name: 'tau', meaning: '时间常数', latex: '\\tau' },
      { glyph: 'φ', name: 'phi', meaning: '相位、黄金比', latex: '\\varphi' },
      { glyph: 'χ', name: 'chi', meaning: '卡方', latex: '\\chi' },
      { glyph: 'ψ', name: 'psi', meaning: '波函数', latex: '\\psi' },
      { glyph: 'ω', name: 'omega', meaning: '角频率', latex: '\\omega' },
      { glyph: 'Ω', name: 'Omega', meaning: '样本空间、欧姆', latex: '\\Omega' },
      { glyph: 'Σ', name: 'Sigma', meaning: '求和、协方差矩阵', latex: '\\Sigma' },
    ],
  },
]

export default function MathSymbolsTool() {
  const [query, setQuery] = useState('')
  const toast = useToast()

  const groups = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    if (!keyword) return GROUPS
    return GROUPS.map((group) => ({
      group: group.group,
      items: group.items.filter(
        (item) =>
          item.glyph.toLowerCase().includes(keyword) ||
          item.name.toLowerCase().includes(keyword) ||
          item.meaning.includes(keyword) ||
          item.latex.toLowerCase().includes(keyword),
      ),
    })).filter((group) => group.items.length > 0)
  }, [query])

  const total = groups.reduce((acc, group) => acc + group.items.length, 0)

  return (
    <ToolLayout title="数学符号速查" description="按名称、含义或 LaTeX 命令搜索，点符号即复制，写公式不用再翻资料">
      <Panel
        title="搜索"
        action={
          <Button variant="ghost" onClick={() => setQuery('')}>
            清空
          </Button>
        }
      >
        <Field label="输入符号、中文含义或 LaTeX 名" hint="例如 积分、sum、∈、perpendicular">
          <Input value={query} onChange={setQuery} placeholder="积分 / sum / ∮" ariaLabel="搜索符号" />
        </Field>
        <p className="faint" style={{ marginTop: 10 }}>
          共 {total} 个符号；LaTeX 一列可直接粘进公式编辑器或 Markdown 数学块。
        </p>
      </Panel>

      {groups.map((group) => (
        <Panel key={group.group} title={group.group}>
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 68 }}>符号</th>
                <th style={{ width: 130 }}>名称</th>
                <th>含义</th>
                <th style={{ width: 190 }}>LaTeX</th>
              </tr>
            </thead>
            <tbody>
              {group.items.map((item) => (
                <tr
                  key={`${group.group}-${item.glyph}-${item.name}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() =>
                    copyText(item.glyph).then((ok) => toast(ok ? `已复制 ${item.glyph}` : '复制失败', ok ? 'success' : 'error'))
                  }
                  title="点击复制符号"
                >
                  <td className="mono" style={{ fontSize: 18 }}>
                    {item.glyph}
                  </td>
                  <td>{item.name}</td>
                  <td className="faint">{item.meaning}</td>
                  <td className="mono faint" style={{ fontSize: 12.5 }}>
                    {item.latex}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ))}
      {groups.length === 0 && (
        <Panel title="结果">
          <p className="faint">没找到匹配的符号，换个关键词试试。</p>
        </Panel>
      )}
    </ToolLayout>
  )
}
