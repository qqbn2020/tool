import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'

const fields: TextToolProps['fields'] = []

const transform: TextToolProps['transform'] = (text: string, v: Record<string, string>) => {
      const dms2dec = (d, m, s) => d + m / 60 + s / 3600
      return text.split(/\r?\n/).filter((x) => x.trim()).map((line) => {
        const m = line.match(/(\d+)[°d]\s*(\d+)[′']?\s*([\d.]+)[″"]?\s*([NSEW])?/i)
        if (m) { const dec = dms2dec(Number(m[1]), Number(m[2]), Number(m[3])); return `${line} → ${dec.toFixed(6)}°${m[4] || ''}` }
        const dec = Number(line.trim())
        if (Number.isFinite(dec)) {
          const d = Math.floor(Math.abs(dec)), mi = Math.floor((Math.abs(dec) - d) * 60), s = ((Math.abs(dec) - d) * 60 - mi) * 60
          return `${dec} → ${d}°${mi}′${s.toFixed(2)}″`
        }
        return line + ' → 无法解析'
      }).join('\n')
    }

export default function Tool() {
  return <TextTool description='度分秒与十进制经纬度互转。' fields={fields} transform={transform} />
}
