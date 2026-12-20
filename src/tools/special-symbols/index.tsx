import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `数学: ∑ ∏ √ ∞ ≈ ≠ ≤ ≥ ± × ÷ ° ′ ″\n箭头: ← → ↑ ↓ ↔ ⇒ ⇔ ⟶ ⟵\n货币: ¥ $ € £ ₩ ₽ ¢\n法律: © ® ™ § ¶ † ‡\n图形: ★ ☆ ● ○ ◆ ◇ ■ □ ▲ △ ♥ ♠ ♣ ♦\n希腊: α β γ δ θ λ μ π σ φ ω\n中文: 〇 々 〆 ues‵ ﹏ ︶`

export default function Tool() {
  return <TextTool description='展示常用特殊符号供复制。' fields={fields} transform={transform} />
}
