import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { CITIES, PROVINCES } from './data'

export default function RegionLookupTool() {
  const [query, setQuery] = useState('')
  const toast = useToast()

  const normalized = query.trim().toUpperCase()

  const cityHits = useMemo(() => {
    if (!normalized) return []
    return CITIES.filter((c) =>
      c.city.includes(normalized) ||
      c.areaCode.startsWith(normalized) ||
      c.areaCode.includes(normalized) ||
      c.plate === normalized ||
      c.plate.startsWith(normalized) ||
      c.province.includes(normalized),
    )
  }, [normalized])

  const provinceHits = useMemo(() => {
    if (!normalized) return []
    return PROVINCES.filter((p) => p.short === normalized.slice(0, 1) || p.name.includes(normalized) || p.plates.includes(normalized))
  }, [normalized])

  const summary = [
    ...cityHits.map((c) => `${c.city}\t${c.province}\t区号 ${c.areaCode}\t车牌 ${c.plate}`),
    ...provinceHits.map((p) => `${p.name}\t车牌简称 ${p.short}\t${p.plates}`),
  ].join('\n')

  return (
    <ToolLayout description="查城市电话区号与车牌归属省份：输入城市名、区号（如 0755）或车牌前缀（如 粤B）都能查">
      <Panel title="查什么">
        <Field label="城市 / 区号 / 车牌前缀">
          <Input value={query} onChange={setQuery} placeholder="例如：深圳、0755、粤B、湖北" />
        </Field>
        <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          {['北京', '0755', '粤B', '江苏', '0991'].map((s) => (
            <Button key={s} variant="ghost" onClick={() => setQuery(s)}>{s}</Button>
          ))}
          {summary && (
            <Button variant="ghost" onClick={() => { void navigator.clipboard.writeText(summary); toast('已复制', 'success') }}>复制结果</Button>
          )}
        </div>
      </Panel>

      <Panel title="匹配结果" action={<span className="chip">{cityHits.length + provinceHits.length} 条</span>}>
        {!normalized && <p className="faint" style={{ margin: 0 }}>输入城市名、区号或车牌首字母开始查询</p>}
        {normalized && cityHits.length === 0 && provinceHits.length === 0 && (
          <p className="faint" style={{ margin: 0, color: 'var(--danger)' }}>没有匹配记录，当前只收录常用城市与省级车牌简称</p>
        )}
        {cityHits.length > 0 && (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead><tr><th>城市</th><th>省份</th><th>区号</th><th>车牌前缀</th></tr></thead>
              <tbody>
                {cityHits.map((c) => (
                  <tr key={c.city}>
                    <td>{c.city}</td>
                    <td className="faint">{c.province}</td>
                    <td className="mono">{c.areaCode}</td>
                    <td className="mono">{c.plate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {provinceHits.length > 0 && (
          <div style={{ marginTop: cityHits.length ? 12 : 0 }}>
            <ResultBox value={provinceHits.map((p) => `${p.name}（简称 ${p.short}）：${p.plates}`).join('\n')} rows={Math.min(provinceHits.length + 1, 6)} />
          </div>
        )}
      </Panel>

      <Panel title="说明">
        <p className="faint" style={{ margin: 0, lineHeight: 1.8 }}>
          区号数据收录直辖市、省会与主要地级市，未覆盖所有区县；车牌按省级简称与发牌机关字母整理，
          新能源车牌、军警车牌不在此列。完整的行政区划请以工信部与公安部公布信息为准。
        </p>
      </Panel>
    </ToolLayout>
  )
}
