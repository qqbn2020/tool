import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const params = text.trim() || 'a=1&b=2&ts=1234567890'
      const sorted = params.split('&').sort().join('&')
      return `原始参数: ${params}\n\n1. 按 key 字典序排序:\n   ${sorted}\n\n2. 拼接密钥(假设 secret=abc):\n   ${sorted}&key=abc\n\n3. 计算 HMAC-SHA256 后转十六进制即为签名\n\n注意: 不同平台规则不同，请以官方文档为准。`
    }

export default function Tool() {
  return <TextTool description='演示常见 API 签名的拼接规则。' fields={fields} transform={transform} />
}
