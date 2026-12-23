import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: 'proto-to-ts',
  name: 'Protobuf 转 TypeScript',
  category: '开发',
  description: '.proto 转 TypeScript 接口：支持 message、嵌套 message、enum、oneof、map、repeated、optional，跨文件类型会明确标注',
  keywords: ['protobuf', 'proto', 'TypeScript', '接口', '代码生成', 'gRPC', 'oneof'],
  icon: 'cube',
  color: '#8b5cf6',
  order: 1099,
}
