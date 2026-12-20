import { useEffect, useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'

interface ZoneRow {
  winter: string
  summer: string
  region: string
  iana: string
  standard: number
  ambiguous: boolean
  note: string
}

const ZONES: ZoneRow[] = [
  { winter: 'UTC', summer: 'UTC', region: '协调世界时', iana: 'UTC', standard: 0, ambiguous: false, note: '全球时间基准，不实行夏令时' },
  { winter: 'GMT', summer: 'BST', region: '英国（伦敦）', iana: 'Europe/London', standard: 0, ambiguous: false, note: '夏令时 3 月底至 10 月底为 BST（UTC+1）' },
  { winter: 'WET', summer: 'WEST', region: '葡萄牙 / 西欧', iana: 'Europe/Lisbon', standard: 0, ambiguous: false, note: '与英国同步切换夏令时' },
  { winter: 'CET', summer: 'CEST', region: '中欧（巴黎 / 柏林 / 罗马）', iana: 'Europe/Paris', standard: 60, ambiguous: false, note: '欧盟多数国家共用' },
  { winter: 'EET', summer: 'EEST', region: '东欧（雅典 / 赫尔辛基）', iana: 'Europe/Athens', standard: 120, ambiguous: false, note: '比中欧早 1 小时' },
  { winter: 'MSK', summer: 'MSK', region: '莫斯科', iana: 'Europe/Moscow', standard: 180, ambiguous: false, note: '俄罗斯 2014 年起永久夏令时（不再回拨）' },
  { winter: 'IST', summer: 'IST', region: '印度', iana: 'Asia/Kolkata', standard: 330, ambiguous: true, note: '半时区 UTC+5:30；IST 也可能是以色列或爱尔兰' },
  { winter: 'PKT', summer: 'PKT', region: '巴基斯坦', iana: 'Asia/Karachi', standard: 300, ambiguous: false, note: '' },
  { winter: 'ICT', summer: 'ICT', region: '泰国 / 越南', iana: 'Asia/Bangkok', standard: 420, ambiguous: false, note: '中南半岛时间' },
  { winter: 'WIB', summer: 'WIB', region: '印尼西部（雅加达）', iana: 'Asia/Jakarta', standard: 420, ambiguous: false, note: '印尼分 WIB / WITA / WIT 三区' },
  { winter: 'SGT', summer: 'SGT', region: '新加坡', iana: 'Asia/Singapore', standard: 480, ambiguous: false, note: '与北京时间同偏移' },
  { winter: 'HKT', summer: 'HKT', region: '香港', iana: 'Asia/Hong_Kong', standard: 480, ambiguous: false, note: '' },
  { winter: 'CST', summer: 'CST', region: '中国标准时间', iana: 'Asia/Shanghai', standard: 480, ambiguous: true, note: 'CST 也常指美国中部时间（UTC-6），务必看清上下文' },
  { winter: 'JST', summer: 'JST', region: '日本', iana: 'Asia/Tokyo', standard: 540, ambiguous: false, note: '日本不实行夏令时' },
  { winter: 'KST', summer: 'KST', region: '韩国', iana: 'Asia/Seoul', standard: 540, ambiguous: false, note: '' },
  { winter: 'ACST', summer: 'ACDT', region: '澳洲中部（阿德莱德）', iana: 'Australia/Adelaide', standard: 570, ambiguous: false, note: '半时区，且南半球夏令时与北半球相反' },
  { winter: 'AEST', summer: 'AEDT', region: '澳洲东部（悉尼）', iana: 'Australia/Sydney', standard: 600, ambiguous: false, note: '10 月至次年 4 月为夏令时' },
  { winter: 'NZST', summer: 'NZDT', region: '新西兰', iana: 'Pacific/Auckland', standard: 720, ambiguous: false, note: '全球最早进入新一天的主要时区之一' },
  { winter: 'AST', summer: 'AST', region: '阿拉伯标准时间', iana: 'Asia/Riyadh', standard: 180, ambiguous: true, note: 'AST 也可能是大西洋标准时间（UTC-4）' },
  { winter: 'GST', summer: 'GST', region: '海湾标准时间（迪拜）', iana: 'Asia/Dubai', standard: 240, ambiguous: false, note: '' },
  { winter: 'EST', summer: 'EDT', region: '北美东部（纽约）', iana: 'America/New_York', standard: -300, ambiguous: false, note: '夏令时 3 月第二个周日至 11 月第一个周日' },
  { winter: 'CST', summer: 'CDT', region: '北美中部（芝加哥）', iana: 'America/Chicago', standard: -360, ambiguous: true, note: '与中国标准时间同名，写字时建议带 UTC 偏移' },
  { winter: 'MST', summer: 'MDT', region: '北美山地（丹佛）', iana: 'America/Denver', standard: -420, ambiguous: false, note: '亚利桑那州大部分地区不切换夏令时' },
  { winter: 'PST', summer: 'PDT', region: '北美太平洋（洛杉矶）', iana: 'America/Los_Angeles', standard: -480, ambiguous: false, note: '硅谷、西雅图同区' },
  { winter: 'AKST', summer: 'AKDT', region: '阿拉斯加', iana: 'America/Anchorage', standard: -540, ambiguous: false, note: '' },
  { winter: 'HST', summer: 'HST', region: '夏威夷', iana: 'Pacific/Honolulu', standard: -600, ambiguous: false, note: '夏威夷不实行夏令时' },
  { winter: 'BRT', summer: 'BRT', region: '巴西（圣保罗）', iana: 'America/Sao_Paulo', standard: -180, ambiguous: false, note: '巴西 2019 年起取消夏令时' },
  { winter: 'ART', summer: 'ART', region: '阿根廷（布宜诺斯艾利斯）', iana: 'America/Argentina/Buenos_Aires', standard: -180, ambiguous: false, note: '' },
]

const timeFormatters = new Map<string, Intl.DateTimeFormat>()

function timeFormatter(iana: string): Intl.DateTimeFormat {
  const cached = timeFormatters.get(iana)
  if (cached) return cached
  const created = new Intl.DateTimeFormat('zh-CN', {
    timeZone: iana,
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  timeFormatters.set(iana, created)
  return created
}

const partFormatters = new Map<string, Intl.DateTimeFormat>()

function partFormatter(iana: string): Intl.DateTimeFormat {
  const cached = partFormatters.get(iana)
  if (cached) return cached
  const created = new Intl.DateTimeFormat('en-US', {
    timeZone: iana,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  partFormatters.set(iana, created)
  return created
}

/** 用格式化后的当地时间反推 UTC 偏移（分钟），避免依赖已废弃的 getTimezoneOffset 技巧 */
function offsetMinutes(iana: string, at: Date): number {
  const parts = partFormatter(iana).formatToParts(at)
  const pick = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? '0')
  const local = Date.UTC(
    pick('year'),
    pick('month') - 1,
    pick('day'),
    pick('hour') % 24,
    pick('minute'),
    pick('second'),
  )
  const base = Math.floor(at.getTime() / 1000) * 1000
  return Math.round((local - base) / 60000)
}

function offsetLabel(minutes: number): string {
  const sign = minutes < 0 ? '-' : '+'
  const abs = Math.abs(minutes)
  const hour = String(Math.floor(abs / 60)).padStart(2, '0')
  const minute = String(abs % 60).padStart(2, '0')
  return `UTC${sign}${hour}:${minute}`
}

export default function TimezoneAbbrTool() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const rows = useMemo(() => {
    return ZONES.map((zone) => {
      const offset = offsetMinutes(zone.iana, now)
      const dst = offset !== zone.standard
      return {
        ...zone,
        offset,
        dst,
        abbr: dst ? zone.summer : zone.winter,
        time: timeFormatter(zone.iana).format(now),
      }
    })
  }, [now])

  const localOffset = useMemo(() => offsetMinutes('Asia/Shanghai', now), [now])
  const localTime = useMemo(() => timeFormatter('Asia/Shanghai').format(now), [now])
  const dstList = rows.filter((row) => row.dst)

  return (
    <ToolLayout
      title="时区缩写速查"
      description="时区缩写（CST / IST / BST…）本身并不唯一，这里给出 IANA 名称、实时偏移与此刻当地时间"
    >
      <Panel title="此刻对照" action={<span className="chip">{localTime}</span>}>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <span className="chip">参考：北京 {localTime}（{offsetLabel(localOffset)}）</span>
          <span className="chip">正在实行夏令时的时区：{dstList.length} 个</span>
          <span className="chip">有同名歧义的缩写：{rows.filter((row) => row.ambiguous).length} 个</span>
        </div>
      </Panel>

      <Panel title="缩写对照">
        <table className="data-table">
          <thead>
            <tr>
              <th>缩写</th>
              <th>地区</th>
              <th>IANA 名称</th>
              <th>当前偏移</th>
              <th>当地时间</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.iana}>
                <td>
                  <span className="mono">{row.abbr}</span>
                  {row.dst && <span className="chip" style={{ marginLeft: 6 }}>夏令时</span>}
                  {row.ambiguous && <span className="chip" style={{ marginLeft: 6 }}>歧义</span>}
                </td>
                <td>{row.region}</td>
                <td className="mono faint">{row.iana}</td>
                <td className="mono">
                  {offsetLabel(row.offset)}
                  {row.dst && (
                    <span className="faint" style={{ marginLeft: 6, fontSize: 11 }}>
                      （标准 {offsetLabel(row.standard)}）
                    </span>
                  )}
                </td>
                <td className="mono">{row.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel title="缩写恰好的歧义">
        <table className="data-table">
          <thead>
            <tr>
              <th>缩写</th>
              <th>可能的含义</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="mono">CST</td>
              <td>中国标准时间 UTC+8 / 美国中部标准时间 UTC−6 / 古巴标准时间 UTC−5</td>
            </tr>
            <tr>
              <td className="mono">IST</td>
              <td>印度标准时间 UTC+5:30 / 以色列标准时间 UTC+2 / 爱尔兰标准时间 UTC+1</td>
            </tr>
            <tr>
              <td className="mono">AST</td>
              <td>阿拉伯标准时间 UTC+3 / 大西洋标准时间 UTC−4</td>
            </tr>
            <tr>
              <td className="mono">BST</td>
              <td>英国夏令时 UTC+1 / 孟加拉标准时间 UTC+6（少见写法）</td>
            </tr>
            <tr>
              <td className="mono">AMT</td>
              <td>亚马逊时间 UTC−4 / 亚美尼亚时间 UTC+4</td>
            </tr>
          </tbody>
        </table>
        <div className="faint" style={{ fontSize: 12, marginTop: 8, lineHeight: 1.8 }}>
          约会议时间、写接口文档时不要只写缩写，写成「CST (UTC+8)」或直接写 IANA 名称（Asia/Shanghai）才没有歧义。
        </div>
      </Panel>

      <Panel title="说明">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>偏移与当地时间由浏览器内置的 IANA 时区数据库实时计算，夏令时切换会自动体现。</li>
          <li>表中「当前偏移」与「标准偏移」不同即为夏令时生效中，此时缩写通常也会换一个（如 EST → EDT）。</li>
          <li>南半球（澳洲、新西兰、南美）夏令时区间与北半球相反，年中做跨时区排期时最容易踩坑。</li>
          <li>印度、澳洲中部、尼泊尔等是半时区或 45 分钟偏移，不能按整小时推算。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
