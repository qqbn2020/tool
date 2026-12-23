import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, TextBox } from '../../shared/components/Controls'
import { lintCrontab } from './lint'

const SAMPLE = `# 备份与清理
MAILTO=""
PATH=/usr/local/bin:/usr/bin:/bin

# 每天 3 点全量备份
0 3 * * * /usr/bin/bash /opt/scripts/backup.sh
# 同一时间点又有一个清理任务，和备份抢 IO
0 3 * * * /usr/bin/php /var/www/app/artisan clean:logs
*/5 * * * * cd /var/www/app && php artisan schedule:run >> /dev/null 2>&1
*/5 * * * * cd /var/www/app && php artisan schedule:run >> /dev/null 2>&1
0 0 1 1 * /usr/bin/python3 /opt/scripts/report.py
61 25 * * * /usr/bin/touch /tmp/bad
@daily /opt/scripts/sync.sh > /var/log/sync.log 2>&1
@weekly`

export default function CrontabLintTool() {
  const [input, setInput] = useState(SAMPLE)

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: lintCrontab(input) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [input])

  const maxHourly = result.ok ? Math.max(...result.data.hourly, 1) : 1

  return (
    <ToolLayout title="crontab 文件体检" description="整份 crontab 逐行查错：字段越界、宏写错、重复任务、同一分钟撞车、每小时任务密度">
      <Panel
        title="crontab 内容"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setInput(SAMPLE)}>填入示例</Button>
            <Button variant="ghost" onClick={() => setInput('')}>清空</Button>
          </div>
        }
      >
        <TextBox value={input} onChange={setInput} rows={14} mono placeholder={'0 3 * * * /path/to/script.sh\n*/5 * * * * php artisan schedule:run'} />
      </Panel>

      {result.ok ? (
        <>
          <Panel title="总览">
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              <span className="chip chip-ok">任务 {result.data.tasks}</span>
              <span className="chip" style={{ color: result.data.invalid ? 'var(--danger)' : undefined }}>非法行 {result.data.invalid}</span>
              <span className="chip chip-warn">重复组 {result.data.duplicates.length}</span>
              <span className="chip chip-warn">同刻撞车 {result.data.collisions.length}</span>
            </div>
            {result.data.warnings.length > 0 && (
              <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="逐行结果">
            <div style={{ overflowX: 'auto', maxHeight: 420, overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr className="faint">
                    <th style={{ textAlign: 'right', padding: '6px 8px' }}>行</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>类型</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>时间表达式</th>
                    <th style={{ textAlign: 'left', padding: '6px 8px' }}>命令 / 说明</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.lines.map((item) => (
                    <tr key={item.line} style={{ borderTop: '1px solid var(--line)' }}>
                      <td className="mono faint" style={{ padding: '6px 8px', textAlign: 'right' }}>{item.line}</td>
                      <td style={{ padding: '6px 8px', color: item.kind === '非法' ? 'var(--danger)' : undefined, whiteSpace: 'nowrap' }}>
                        {item.kind}
                      </td>
                      <td className="mono" style={{ padding: '6px 8px', whiteSpace: 'nowrap' }}>{item.schedule || '—'}</td>
                      <td style={{ padding: '6px 8px', wordBreak: 'break-all' }}>
                        {item.command ? <span className="mono" style={{ fontSize: 12 }}>{item.command}</span> : <span className="faint">—</span>}
                        {item.problem && <div style={{ color: 'var(--danger)', fontSize: 12, marginTop: 2 }}>{item.problem}</div>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          {result.data.duplicates.length > 0 && (
            <Panel title="重复任务">
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.duplicates.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Panel>
          )}

          {result.data.collisions.length > 0 && (
            <Panel title="同一时间点撞车">
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.9 }}>
                {result.data.collisions.map((collision, index) => (
                  <li key={collision.minute + index}>
                    <span className="mono">{collision.minute}</span>
                    <ul style={{ margin: '2px 0 8px', paddingLeft: 18 }} className="faint">
                      {collision.commands.map((command) => (
                        <li key={command} className="mono" style={{ fontSize: 12 }}>{command}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel title="每小时任务密度">
            <div className="row" style={{ alignItems: 'flex-end', gap: 4, height: 120 }}>
              {result.data.hourly.map((count, hour) => (
                <div key={hour} style={{ flex: 1, textAlign: 'center' }}>
                  <div
                    style={{
                      height: Math.max(2, (count / maxHourly) * 88),
                      background: count >= 20 ? 'var(--danger)' : '#0ea5e9',
                      borderRadius: 3,
                      opacity: count ? 0.85 : 0.15,
                    }}
                    title={hour + ' 点：约 ' + count + ' 条/分钟'}
                  />
                  <div className="faint" style={{ fontSize: 10 }}>{hour}</div>
                </div>
              ))}
            </div>
            <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>纵条高度 ≈ 该小时每分钟触发的任务数（按分字段条目数估算）</div>
          </Panel>
        </>
      ) : (
        <Panel title="解析失败">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>支持 5 段标准写法、<span className="mono">@daily / @hourly / @weekly / @monthly / @yearly</span> 等宏，以及 <span className="mono">NAME=value</span> 环境变量行与注释。</li>
          <li>字段校验覆盖范围越界、步长非法（<span className="mono">*/0</span>）、范围倒置（<span className="mono">10-5</span>）、月份/星期英文缩写。</li>
          <li>「撞车」只按「分 + 时」字面相同判断，不看日/月/周是否真有交集，属于保守提示，需要你自己确认是否真的同时触发。</li>
          <li>小时密度按分字段的条目数估算，不展开秒级任务，也不考虑 <span className="mono">sleep</span> 或单次执行时长。</li>
          <li>识别 <span className="mono">/etc/cron.d</span> 风格（第 6 段是用户）靠文件名线索，纯文本粘贴时可能识别不到。</li>
          <li>只做静态体检，不执行、不安装、不改动任何 crontab。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
