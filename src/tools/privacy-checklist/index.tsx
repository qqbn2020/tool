import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `发布前隐私自查:\n\n□ 图片中是否含门牌号、快递单、车牌？\n□ 背景是否暴露住址、公司位置？\n□ 截图是否含手机号、邮箱、订单号？\n□ 是否泄露他人肖像未获授权？\n□ 文档元数据是否含作者、位置信息？\n□ 聊天记录是否含第三方隐私？\n□ 是否有可反推身份的独特信息组合？\n□ 定位信息是否已关闭？\n\n逐项确认后再发布。`

export default function Tool() {
  return <TextTool description='发布内容前的隐私风险自查项。' fields={fields} transform={transform} />
}
