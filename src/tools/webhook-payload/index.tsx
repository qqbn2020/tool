import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = [
  { key: 'platform', label: '平台', def: 'slack', options: [{"value":"slack","label":"Slack"},{"value":"dingtalk","label":"钉钉"},{"value":"wecom","label":"企业微信"},{"value":"github","label":"GitHub"}] },
]

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const msg = text.trim() || '测试消息'
      const payloads = {
        slack: { text: msg, blocks: [{ type: 'section', text: { type: 'mrkdwn', text: msg } }] },
        dingtalk: { msgtype: 'text', text: { content: msg } },
        wecom: { msgtype: 'text', text: { content: msg } },
        github: { text: msg, username: 'webhook-bot' },
      }
      return JSON.stringify(payloads[v.platform] || payloads.slack, null, 2)
    }

export default function Tool() {
  return <TextTool description='生成常见平台的 Webhook 请求体示例。' fields={fields} transform={transform} />
}
