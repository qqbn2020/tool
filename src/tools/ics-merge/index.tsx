import { useMemo, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { eventsToCsv, mergeIcs, type IcsMergeOptions } from './ics'

interface Source {
  id: string
  name: string
  text: string
}

const SAMPLE_A = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
UID:meeting-1@demo
DTSTART:20260105T090000Z
DTEND:20260105T100000Z
SUMMARY:周会
LOCATION:3 楼会议室
END:VEVENT
BEGIN:VEVENT
UID:release-1@demo
DTSTART:20260108T140000Z
DTEND:20260108T150000Z
SUMMARY:版本发布
END:VEVENT
END:VCALENDAR`

const SAMPLE_B = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
UID:release-1@demo
DTSTART:20260108T140000Z
DTEND:20260108T150000Z
SUMMARY:版本发布（重复的一份）
END:VEVENT
BEGIN:VEVENT
UID:holiday-1@demo
DTSTART;VALUE=DATE:20260110
SUMMARY:公司年会
END:VEVENT
END:VCALENDAR`

export default function IcsMergeTool() {
  const [sources, setSources] = useState<Source[]>([
    { id: 'a', name: '日历 A', text: SAMPLE_A },
    { id: 'b', name: '日历 B', text: SAMPLE_B },
  ])
  const [dedupe, setDedupe] = useState<IcsMergeOptions['dedupe']>('uid')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [calendarName, setCalendarName] = useState('合并日历')
  const fileRef = useRef<HTMLInputElement | null>(null)
  const toast = useToast()

  const result = useMemo(() => {
    try {
      const filled = sources.filter((source) => source.text.trim())
      if (!filled.length) throw new Error('请至少填一份 ICS 内容')
      return { ok: true as const, ...mergeIcs(filled.map((source) => ({ name: source.name, text: source.text })), { dedupe, from, to, calendarName }) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '合并失败' }
    }
  }, [sources, dedupe, from, to, calendarName])

  const update = (id: string, text: string) => setSources((list) => list.map((source) => (source.id === id ? { ...source, text } : source)))

  const addFiles = async (files: FileList | null | undefined) => {
    if (!files?.length) return
    const added: Source[] = []
    for (const file of Array.from(files).slice(0, 10)) {
      if (file.size > 5 * 1024 * 1024) {
        toast(file.name + ' 超过 5MB，已跳过', 'error')
        continue
      }
      added.push({ id: Math.random().toString(36).slice(2), name: file.name, text: await file.text() })
    }
    if (added.length) setSources((list) => [...list, ...added])
  }

  const copy = async () => {
    if (!result.ok) return
    const ok = await copyText(result.ics)
    toast(ok ? '已复制 ICS' : '复制失败', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="ICS 日历合并去重" description="多份 .ics 合成一份，按 UID 去重、按时间排序，可裁掉某个日期区间并导出表格">
      <Panel
        title="输入日历"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => fileRef.current?.click()}>
              添加 .ics 文件
            </Button>
            <Button
              variant="ghost"
              onClick={() => setSources([{ id: 'a', name: '日历 A', text: SAMPLE_A }, { id: 'b', name: '日历 B', text: SAMPLE_B }])}
            >
              重置示例
            </Button>
          </div>
        }
      >
        <input
          ref={fileRef}
          type="file"
          accept=".ics,text/calendar"
          multiple
          style={{ display: 'none' }}
          onChange={(event) => {
            void addFiles(event.target.files)
            event.target.value = ''
          }}
        />
        <div className="stack">
          {sources.map((source, index) => (
            <div key={source.id} style={{ marginTop: index ? 12 : 0 }}>
              <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                <span className="faint" style={{ fontSize: 12 }}>{source.name}</span>
                <Button variant="ghost" onClick={() => setSources((list) => list.filter((item) => item.id !== source.id))}>
                  移除
                </Button>
              </div>
              <TextBox value={source.text} onChange={(value) => update(source.id, value)} rows={6} placeholder="BEGIN:VCALENDAR…" />
            </div>
          ))}
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <Button variant="ghost" onClick={() => setSources((list) => [...list, { id: Math.random().toString(36).slice(2), name: '粘贴的日历 ' + (list.length + 1), text: '' }])}>
            再加一份
          </Button>
        </div>
      </Panel>

      <Panel title="合并选项">
        <div className="grid2">
          <Field label="去重方式">
            <Select
              value={dedupe}
              onChange={(value) => setDedupe(value as IcsMergeOptions['dedupe'])}
              options={[
                { value: 'uid', label: '按 UID 去重' },
                { value: 'uid-start', label: 'UID + 开始时间才对重复' },
                { value: 'none', label: '不去重' },
              ]}
            />
          </Field>
          <Field label="日历名称" hint="写入 X-WR-CALNAME">
            <Input value={calendarName} onChange={setCalendarName} placeholder="合并日历" ariaLabel="日历名称" />
          </Field>
        </div>
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="起始日期（含）" hint="YYYY-MM-DD，留空不限">
            <Input value={from} onChange={setFrom} placeholder="2026-01-01" ariaLabel="起始日期" />
          </Field>
          <Field label="结束日期（含）">
            <Input value={to} onChange={setTo} placeholder="2026-12-31" ariaLabel="结束日期" />
          </Field>
        </div>
      </Panel>

      {result.ok ? (
        <>
          <Panel
            title="合并结果"
            action={
              <div className="row">
                <Button variant="ghost" onClick={() => void copy()}>复制 ICS</Button>
                <Button variant="ghost" onClick={() => downloadBlob(new Blob([result.ics], { type: 'text/calendar;charset=utf-8' }), 'merged.ics')}>
                  下载 .ics
                </Button>
                <Button variant="ghost" onClick={() => downloadBlob(new Blob([eventsToCsv(result.events)], { type: 'text/csv;charset=utf-8' }), 'events.csv')}>
                  下载 CSV
                </Button>
              </div>
            }
          >
            <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
              <span className="chip">原始 {result.total} 个事件</span>
              <span className="chip">去重 {result.duplicates} 个</span>
              <span className="chip">范围外 {result.filtered} 个</span>
              <span className="chip chip-ok">保留 {result.events.length} 个</span>
            </div>
            <div style={{ overflowX: 'auto', maxHeight: 360, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>开始</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>结束</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>标题</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>地点</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>来源</th>
                  </tr>
                </thead>
                <tbody>
                  {result.events.map((event, index) => (
                    <tr key={event.uid + '-' + index} style={{ borderTop: '1px solid var(--line)' }}>
                      <td className="mono" style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>{event.start || '—'}</td>
                      <td className="mono" style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>{event.end || '—'}</td>
                      <td style={{ padding: '6px 8px' }}>{event.summary}</td>
                      <td className="faint" style={{ padding: '6px 8px' }}>{event.location || '—'}</td>
                      <td className="faint" style={{ padding: '6px 8px' }}>{event.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel title="输出 ICS">
            <ResultBox value={result.ics} rows={12} />
            {result.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
                {result.warnings.slice(0, 15).map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      ) : (
        <Panel title="合并失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>按 RFC 5545 处理折行（CRLF + 空格续行）与转义（\n、\,、\;、\\），只解析 VEVENT 的常用字段。</li>
          <li>只在本地合并，不会上传任何文件；单个文件上限 5MB，一次最多添加 10 个。</li>
          <li>带 TZID 的事件按「字面时间」保留原值输出，不做时区换算；带 Z 的 UTC 时间原样保留。</li>
          <li>去重默认按 UID，同名同 UID 的多个副本只留第一个；想保留重复日程（例如每周同名会议）请选「UID + 开始时间」。</li>
          <li>日期过滤按事件开始时间判断，全天事件的 DTSTART 视为当天 00:00；解析不出时间的事件在过滤时会被排除。</li>
          <li>不展开 RRULE 重复规则（保留原 RRULE 字符串），也不合并 VALARM 提醒、附件与自定义 X- 属性。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
