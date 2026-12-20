import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => `DEBUG  — 调试信息，开发期详细输出\nINFO   — 常规信息，程序正常运行记录\nWARN   — 警告，可能出现问题但不影响运行\nERROR  — 错误，某功能失败需关注\nFATAL  — 致命错误，程序可能崩溃\nTRACE  — 最细粒度追踪，比 DEBUG 更详细\n\n级别从低到高: TRACE < DEBUG < INFO < WARN < ERROR < FATAL\n生产环境通常设为 INFO 或 WARN。`

export default function Tool() {
  return <TextTool description='说明常见日志级别的含义与使用场景。' fields={fields} transform={transform} />
}
