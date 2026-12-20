import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `木材: #C19A6B #8B5A2B #654321\n金属: #C0C0C0 #808080 #A9A9A9 #FFD700\n纸张: #FFFDD0 #F5F5DC #FAF0E6\n石材: #808080 #696969 #D3D3D3\n布料: #F0F8FF #FFB6C1 #98FB98\n皮革: #8B4513 #A0522D #D2691E\n陶瓷: #FFFFFF #F0F0F0 #E0FFFF\n塑料: #FF69B4 #00CED1 #FFD700`

export default function Tool() {
  return <TextTool description='常见材质的参考配色表。' fields={fields} transform={transform} />
}
