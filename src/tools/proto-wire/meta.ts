import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'proto-wire',
  name: 'Protobuf 二进制解码',
  category: '开发',
  description: '粘贴 protobuf 的 hex / base64 字节，在没有 .proto 的情况下按 wire format 逐字段拆解，识别嵌套消息与字符串',
  keywords: ['protobuf', 'wire format', 'varint', 'hex', '解码', 'grpc'],
  icon: 'terminal',
  color: '#22c55e',
  order: 1113,
}
