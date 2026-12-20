import QrTool, { type QrToolProps } from '../../shared/runtime/QrTool'

const fields: QrToolProps['fields'] = [
  { key: 'title', label: '事件标题', def: '' },
  { key: 'start', label: '开始时间（如 20260101T090000Z）', def: '' },
  { key: 'end', label: '结束时间', def: '' },
  { key: 'loc', label: '地点', def: '' },
]

const build: QrToolProps['build'] = (v: Record<string, string>) => 'BEGIN:VEVENT\nSUMMARY:' + v.title + '\nDTSTART:' + v.start + '\nDTEND:' + v.end + '\nLOCATION:' + v.loc + '\nEND:VEVENT'

export default function Tool() {
  return <QrTool description='生成日历事件二维码（iCalendar 格式）。' fields={fields} build={build} />
}
