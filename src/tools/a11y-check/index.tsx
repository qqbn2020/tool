import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

interface Issue {
  level: 'error' | 'warn' | 'info'
  rule: string
  target: string
  message: string
}

interface Report {
  issues: Issue[]
  stats: { images: number; links: number; inputs: number; headings: number; landmarks: number }
}

const SAMPLE = `<div class="card">
  <img src="/banner.png">
  <h3>产品介绍</h3>
  <h2>为什么选我们</h2>
  <a href="/more">了解更多</a>
  <a href="/doc"><img src="/doc.png" alt="文档"></a>
  <form>
    <input type="text" placeholder="请输入手机号">
    <button>提交</button>
  </form>
  <div onclick="go()">点我跳转</div>
  <table>
    <tr><td>名称</td><td>价格</td></tr>
  </table>
  <span tabindex="3">快捷键区</span>
</div>`

const describe = (el: Element): string => {
  const tag = el.tagName.toLowerCase()
  const id = el.getAttribute('id')
  const cls = el.getAttribute('class')
  const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 24)
  let out = `<${tag}`
  if (id) out += `#${id}`
  if (cls) out += `.${cls.split(/\s+/)[0]}`
  out += '>'
  if (text) out += ` “${text}”`
  return out
}

const analyse = (source: string): Report => {
  const doc = new DOMParser().parseFromString(`<!doctype html><html lang="zh-CN"><body>${source}</body></html>`, 'text/html')
  const body = doc.body
  const issues: Issue[] = []

  const images = Array.from(body.querySelectorAll('img'))
  const links = Array.from(body.querySelectorAll('a'))
  const inputs = Array.from(body.querySelectorAll('input, select, textarea'))
  const headings = Array.from(body.querySelectorAll('h1, h2, h3, h4, h5, h6'))
  const landmarks = Array.from(body.querySelectorAll('nav, main, header, footer, aside, section[aria-label]'))

  for (const img of images) {
    if (!img.hasAttribute('alt')) {
      issues.push({ level: 'error', rule: 'image-alt', target: describe(img), message: '图片缺少 alt，装饰图请写 alt=""' })
    } else if ((img.getAttribute('alt') ?? '').trim() === '' && !img.hasAttribute('role')) {
      issues.push({ level: 'info', rule: 'image-alt-empty', target: describe(img), message: 'alt 为空，确认它纯属装饰' })
    }
  }

  for (const link of links) {
    const text = (link.textContent ?? '').trim()
    const hasImgAlt = Array.from(link.querySelectorAll('img')).some((img) => (img.getAttribute('alt') ?? '').trim() !== '')
    const aria = link.getAttribute('aria-label')
    if (!text && !hasImgAlt && !aria) {
      issues.push({ level: 'error', rule: 'link-name', target: describe(link), message: '链接没有可读文本（图标链接需要 aria-label）' })
    } else if (/^(点击这里|了解更多|详情|这里|更多|read more|click here|more)$/i.test(text)) {
      issues.push({ level: 'warn', rule: 'link-text', target: describe(link), message: '链接文本过于笼统，屏幕阅读器按列表朗读时无法分辨' })
    }
    if (link.getAttribute('href') === '#') {
      issues.push({ level: 'info', rule: 'link-href', target: describe(link), message: 'href="#" 会跳到页首，改用 button 或 data 属性' })
    }
  }

  for (const input of inputs) {
    const type = (input.getAttribute('type') ?? 'text').toLowerCase()
    if (['hidden', 'submit', 'button', 'reset', 'image'].includes(type)) continue
    const id = input.getAttribute('id')
    const wrapped = input.closest('label') !== null
    const labelled = (id && body.querySelector(`label[for="${id}"]`) !== null) || input.hasAttribute('aria-label') || input.hasAttribute('aria-labelledby')
    if (!wrapped && !labelled) {
      issues.push({ level: 'error', rule: 'form-label', target: describe(input), message: '表单控件没有关联 label（placeholder 不能代替标签）' })
    }
  }

  let previous = 0
  for (const heading of headings) {
    const level = Number(heading.tagName.slice(1))
    if (previous && level > previous + 1) {
      issues.push({ level: 'warn', rule: 'heading-order', target: describe(heading), message: `标题从 h${previous} 跳到 h${level}，破坏了文档大纲` })
    }
    previous = level
  }
  if (headings.length === 0) {
    issues.push({ level: 'warn', rule: 'heading-present', target: '文档', message: '片段里没有任何标题，结构靠样式而非语义' })
  } else if (Number(headings[0].tagName.slice(1)) > 1) {
    issues.push({ level: 'warn', rule: 'heading-first', target: describe(headings[0]), message: `首个标题是 h${headings[0].tagName.slice(1)}，页面主标题应为 h1` })
  }

  for (const el of Array.from(body.querySelectorAll('[tabindex]'))) {
    const value = Number(el.getAttribute('tabindex'))
    if (value > 0) {
      issues.push({ level: 'warn', rule: 'tabindex-positive', target: describe(el), message: 'tabindex 大于 0 会打乱自然的 Tab 顺序，用 0 或 -1' })
    }
  }

  for (const el of Array.from(body.querySelectorAll('[onclick]'))) {
    const tag = el.tagName.toLowerCase()
    if (!['a', 'button', 'input'].includes(tag)) {
      issues.push({ level: 'error', rule: 'click-not-focusable', target: describe(el), message: '可点击的 div/span 无法键盘聚焦，改用 button 或补 role + tabindex + 键盘事件' })
    }
  }

  const tables = Array.from(body.querySelectorAll('table'))
  for (const table of tables) {
    if (!table.querySelector('th')) {
      issues.push({ level: 'warn', rule: 'table-th', target: describe(table), message: '数据表没有 th 表头，屏幕阅读器无法关联单元格含义' })
    }
    if (!table.querySelector('caption') && !table.hasAttribute('aria-label')) {
      issues.push({ level: 'info', rule: 'table-caption', target: describe(table), message: '表格缺少 caption 或 aria-label 说明' })
    }
  }

  if (/<div[^>]*>\s*<div[^>]*>\s*<div/i.test(source) && landmarks.length === 0) {
    issues.push({ level: 'info', rule: 'landmark', target: '整体结构', message: '多层 div 套壳但没有 nav/main/header，建议用语义地标' })
  }

  const order = { error: 0, warn: 1, info: 2 }
  issues.sort((a, b) => order[a.level] - order[b.level])
  return { issues, stats: { images: images.length, links: links.length, inputs: inputs.length, headings: headings.length, landmarks: landmarks.length } }
}

export default function A11yCheckTool() {
  const [raw, setRaw] = useState(SAMPLE)
  const [filter, setFilter] = useState<'all' | 'error'>('all')
  const toast = useToast()

  const report = useMemo(() => analyse(raw), [raw])
  const shown = filter === 'error' ? report.issues.filter((issue) => issue.level === 'error') : report.issues
  const errors = report.issues.filter((issue) => issue.level === 'error').length
  const warns = report.issues.filter((issue) => issue.level === 'warn').length

  const label = { error: '错误', warn: '警告', info: '提示' }
  const color = { error: 'var(--danger)', warn: 'var(--warning)', info: 'var(--text-muted)' }

  return (
    <ToolLayout title="HTML 无障碍检查" description="提交前的自查：alt、label、标题层级、键盘可达这些最容易漏">
      <Panel
        title="HTML 片段"
        action={
          <Segmented
            value={filter}
            onChange={(value) => setFilter(value as 'all' | 'error')}
            options={[
              { value: 'all', label: `全部 ${report.issues.length}` },
              { value: 'error', label: `仅错误 ${errors}` },
            ]}
          />
        }
      >
        <Field label="粘贴要检查的 HTML" hint="整页或片段都可以，只做静态规则检查，不渲染样式">
          <TextBox value={raw} onChange={setRaw} rows={11} placeholder="<img src=…>" />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 8 }}>
          <Button variant="ghost" onClick={() => setRaw(SAMPLE)}>填入示例</Button>
          <Button variant="ghost" onClick={() => setRaw('')}>清空</Button>
        </div>
      </Panel>

      <Panel
        title="检查报告"
        action={
          <Button
            variant="ghost"
            disabled={report.issues.length === 0}
            onClick={() =>
              copyText(
                report.issues
                  .map((issue) => `[${label[issue.level]}] ${issue.rule} · ${issue.target} — ${issue.message}`)
                  .join('\n'),
              ).then((ok) => toast(ok ? '已复制报告' : '复制失败', ok ? 'success' : 'error'))
            }
          >
            复制报告
          </Button>
        }
      >
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 120 }}>错误 / 警告</td>
              <td>
                <span style={{ color: 'var(--danger)' }}>{errors}</span> / <span style={{ color: 'var(--warning)' }}>{warns}</span>
              </td>
            </tr>
            <tr>
              <td>元素统计</td>
              <td className="mono" style={{ fontSize: 12.5 }}>
                图片 {report.stats.images} · 链接 {report.stats.links} · 表单 {report.stats.inputs} · 标题 {report.stats.headings} · 地标 {report.stats.landmarks}
              </td>
            </tr>
          </tbody>
        </table>

        {shown.length === 0 ? (
          <p className="faint" style={{ marginTop: 12 }}>没有匹配的问题</p>
        ) : (
          <div className="stack" style={{ gap: 8, marginTop: 12 }}>
            {shown.map((issue, index) => (
              <div key={`${issue.rule}-${index}`} className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
                <span className="chip" style={{ color: color[issue.level], borderColor: color[issue.level], flexShrink: 0 }}>
                  {label[issue.level]}
                </span>
                <div style={{ minWidth: 0 }}>
                  <div className="mono" style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    {issue.rule} · {issue.target}
                  </div>
                  <div style={{ fontSize: 13.5, lineHeight: 1.7 }}>{issue.message}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="覆盖范围">
        <ResultBox
          rows={4}
          value={`已检查：图片 alt、链接可读文本、表单 label、标题跳级、tabindex 正数、可点击非按钮元素、表格 th/caption、语义地标。
未检查（需渲染或对比度计算）：颜色对比度、焦点可见性、动画偏好、ARIA 使用是否正确、屏幕阅读器实测。
结论只做提示，真实合规请用 axe / Lighthouse 跑一遍渲染后的页面。`}
        />
      </Panel>
    </ToolLayout>
  )
}
