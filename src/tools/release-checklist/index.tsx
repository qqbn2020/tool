import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `发布前自查清单:\n\n□ 元数据: 是否含 GPS、作者、设备信息？\n□ 背景: 是否暴露住址、办公环境？\n□ 文字: 是否含敏感信息、内部代号？\n□ 人物: 是否获得肖像使用授权？\n□ 文件: 是否误带隐藏图层或批注？\n□ 链接: 是否含追踪参数？\n□ 水印: 是否需要加水印留痕？\n\n逐项确认。`

export default function Tool() {
  return <TextTool description='发布图片/文档前的安全自查项。' fields={fields} transform={transform} />
}
