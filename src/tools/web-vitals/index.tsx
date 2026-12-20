import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `Core Web Vitals:\n\nLCP (最大内容绘制) — 加载性能\n  良好 ≤ 2.5s，需改进 2.5-4s，差 > 4s\n\nINP (交互到下次绘制) — 交互响应\n  良好 ≤ 200ms，需改进 200-500ms，差 > 500ms\n\nCLS (累积布局偏移) — 视觉稳定性\n  良好 ≤ 0.1，需改进 0.1-0.25，差 > 0.25\n\n其他: TTFB ≤ 800ms, FCP ≤ 1.8s 为佳。`

export default function Tool() {
  return <TextTool description='解释 Core Web Vitals 指标含义。' fields={fields} transform={transform} />
}
