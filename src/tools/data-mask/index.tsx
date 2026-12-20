import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => text
      .replace(/(\d{3})\d{4}(\d{4})/g, '$1****$2')
      .replace(/([\w.+-]+)@([\w-]+)\./g, (_, a) => a.slice(0, 2) + '***@') 
      .replace(/(\d{6})\d{8}(\d{4})/g, '$1********$2')

export default function Tool() {
  return <TextTool description='把手机号、邮箱、身份证等敏感信息打码。' fields={fields} transform={transform} />
}
