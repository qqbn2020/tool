import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = path.resolve('src/tools')
const defsPath = process.argv[2]
if (!defsPath) { console.error('usage: node scripts/gen-tools.mjs <defs.mjs>'); process.exit(1) }
const url = pathToFileURL(path.resolve(defsPath)).href
const { tools } = await import(url)

const LIB_FNS = ['r', 'f2', 'pct', 'clamp', 'pmt', 'convert', 'roundTo', 'gcd', 'lcm', 'factorial', 'comb', 'perm', 'quadratic', 'normalCDF', 'linreg', 'parseNums']
// 转义为 TS 单引号字符串字面量：先处理反斜杠，再处理单引号
const sq = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\t/g, '\\t')

const orderStart = Math.max(0, ...fs.readdirSync(ROOT)
  .filter((d) => fs.existsSync(path.join(ROOT, d, 'meta.ts')))
  .map((d) => {
    const s = fs.readFileSync(path.join(ROOT, d, 'meta.ts'), 'utf8')
    const m = s.match(/order:\s*(\d+)/)
    return m ? Number(m[1]) : 0
  })) + 1

let n = 0
for (const t of tools) {
  const dir = path.join(ROOT, t.id)
  if (fs.existsSync(path.join(dir, 'meta.ts'))) { console.log(`skip existing ${t.id}`); continue }
  fs.mkdirSync(dir, { recursive: true })
  const meta = `import type { ToolMeta } from '../../shared/types'

export const meta: ToolMeta = {
  id: '${t.id}',
  name: '${t.name}',
  category: '${t.category}',
  description: '${sq(t.description)}',
  keywords: ${JSON.stringify(t.keywords)},
  icon: '${t.icon || 'calculator'}',
  color: '${t.color || '#6366f1'}',
  order: ${orderStart + n},
}
`
  fs.writeFileSync(path.join(dir, 'meta.ts'), meta, 'utf8')

  if (t.kind === 'calc') {
    const fields = t.fields.map((f) => {
      const parts = [`key: '${f.key}'`, `label: '${sq(f.label)}'`, `def: '${sq(f.def)}'`]
      if (f.unit) parts.push(`unit: '${sq(f.unit)}'`)
      if (f.options) parts.push(`options: ${JSON.stringify(f.options)}`)
      return `  { ${parts.join(', ')} }`
    }).join(',\n')
    let computeSrc = t.compute.toString()
    // 空数组字面量在 noImplicitAny:false 下推断为 never[]，统一标注为 any[] 便于 push
    computeSrc = computeSrc.replace(/=\s*\[\]/g, '= [] as any[]')
    // 去掉签名，仅分析函数体，避免把参数声明本身算作“使用”
    const brace = computeSrc.indexOf('{')
    let body = brace >= 0 ? computeSrc.slice(brace + 1) : computeSrc
    // 去掉字符串字面量（含模板串），避免标签文字里的 raw/v 触发误判
    body = body.replace(/`[^`]*`/g, "''").replace(/'[^']*'/g, "''").replace(/"[^"]*"/g, '""')
    // 负向后顾排除属性访问（v.raw 中的 raw 不算使用 raw 参数）
    const usesV = /(?<![\w.])v\b/.test(body)
    const usesRaw = /(?<![\w.])raw\b/.test(body)
    // import 全部 lib 函数（noUnusedLocals 已关闭，多导入无害，避免漏导入）
    const importLine = `import { ${LIB_FNS.join(', ')} } from '../../shared/runtime/lib'\n`
    // 未使用的参数加下划线前缀，规避 noUnusedParameters
    const params = usesV
      ? (usesRaw ? '(v, raw)' : '(v)')
      : (usesRaw ? '(_v, raw)' : '()')
    computeSrc = computeSrc.replace(/^\s*\([^)]*\)\s*=>/, `${params} =>`)
    const index = `import CalcTool, { type CalcToolProps } from '../../shared/runtime/CalcTool'
${importLine}
const fields: CalcToolProps['fields'] = [
${fields},
]

const compute: CalcToolProps['compute'] = ${computeSrc}

export default function Tool() {
  return <CalcTool description='${sq(t.description)}' fields={fields} compute={compute}${t.notes ? ` notes='${sq(t.notes)}'` : ''}${t.rows ? ` rows={${t.rows}}` : ''} />
}
`
    fs.writeFileSync(path.join(dir, 'index.tsx'), index, 'utf8')
  } else if (t.kind === 'text') {
    const fieldArr = (t.fields || []).map((f) => {
      const parts = [`key: '${f.key}'`, `label: '${sq(f.label)}'`, `def: '${sq(f.def)}'`]
      if (f.options) parts.push(`options: ${JSON.stringify(f.options)}`)
      return `  { ${parts.join(', ')} }`
    })
    const fields = fieldArr.length ? '[\n' + fieldArr.join(',\n') + ',\n]' : '[]'
    let transformSrc = t.transform.toString()
    transformSrc = transformSrc.replace(/=\s*\[\]/g, '= [] as any[]')
    transformSrc = transformSrc.replace(/(\b\w+) = \{\}/g, '$1: Record<string, any> = {}')
    // 统一签名：noUnusedParameters 已关闭，未用参数不报错，避免签名猜测
    transformSrc = transformSrc.replace(/^\s*\([^)]*\)\s*=>/, '(text: string, v: Record<string, string>) =>')
    const helpers = t.helpers ? String(t.helpers) + '\n\n' : ''
    const index = `import TextTool, { type TextToolProps } from '../../shared/runtime/TextTool'
import { r, f2, pct, clamp, parseNums } from '../../shared/runtime/lib'

${helpers}const fields: TextToolProps['fields'] = ${fields}

const transform: TextToolProps['transform'] = ${transformSrc}

export default function Tool() {
  return <TextTool description='${sq(t.description)}'${t.placeholder ? ` placeholder='${sq(t.placeholder)}'` : ''} fields={fields} transform={transform}${t.notes ? ` notes='${sq(t.notes)}'` : ''}${t.rows ? ` rows={${t.rows}}` : ''} />
}
`
    fs.writeFileSync(path.join(dir, 'index.tsx'), index, 'utf8')
  } else if (t.kind === 'image') {
    const controlArr = (t.controls || []).map((c) => {
      const parts = [`key: '${c.key}'`, `label: '${sq(c.label)}'`, `type: '${c.type}'`, `def: '${sq(String(c.def))}'`]
      if (c.min !== undefined) parts.push(`min: ${c.min}`)
      if (c.max !== undefined) parts.push(`max: ${c.max}`)
      if (c.step !== undefined) parts.push(`step: ${c.step}`)
      if (c.options) parts.push(`options: ${JSON.stringify(c.options)}`)
      return `  { ${parts.join(', ')} }`
    })
    const controls = controlArr.length ? '[\n' + controlArr.join(',\n') + ',\n]' : '[]'
    let processSrc = t.process.toString()
    processSrc = processSrc.replace(/=\s*\[\]/g, '= [] as any[]')
    // Canvas getContext 在 TS 下返回可空类型，生成的源码统一加非空断言
    processSrc = processSrc.replace(/\.getContext\('2d'\)/g, ".getContext('2d')!")
    // Object.values/keys/entries 在空对象推断为 unknown，统一标注为 any[]
    processSrc = processSrc.replace(/Object\.values\((\w+)\)/g, '(Object.values($1) as any[])')
    processSrc = processSrc.replace(/Object\.entries\((\w+)\)/g, '(Object.entries($1) as any[])')
    // 统一 process 签名为带类型的完整签名
    processSrc = processSrc.replace(/^\s*\([^)]*\)\s*=>/, '(ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string>) =>')
    const index = `import ImageFxTool, { type ImageFxToolProps } from '../../shared/runtime/ImageFxTool'
import { clamp, mapPixels, luma, hexToRgb, convolve, histogram } from '../../shared/runtime/imageLib'

const controls: ImageFxToolProps['controls'] = ${controls}

const process: ImageFxToolProps['process'] = ${processSrc}

export default function Tool() {
  return <ImageFxTool description='${sq(t.description)}' controls={controls} process={process}${t.ext ? ` ext='${t.ext}'` : ''}${t.accept ? ` accept='${sq(t.accept)}'` : ''}${t.notes ? ` notes='${sq(t.notes)}'` : ''} />
}
`
    fs.writeFileSync(path.join(dir, 'index.tsx'), index, 'utf8')
  } else if (t.kind === 'audio') {
    const controlArr = (t.controls || []).map((c) => {
      const parts = [`key: '${c.key}'`, `label: '${sq(c.label)}'`, `type: '${c.type}'`, `def: '${sq(String(c.def))}'`]
      if (c.min !== undefined) parts.push(`min: ${c.min}`)
      if (c.max !== undefined) parts.push(`max: ${c.max}`)
      if (c.step !== undefined) parts.push(`step: ${c.step}`)
      if (c.options) parts.push(`options: ${JSON.stringify(c.options)}`)
      return `  { ${parts.join(', ')} }`
    })
    const controls = controlArr.length ? '[\n' + controlArr.join(',\n') + ',\n]' : '[]'
    let processSrc = t.process.toString()
    processSrc = processSrc.replace(/=\s*\[\]/g, '= [] as any[]')
    processSrc = processSrc.replace(/Object\.values\((\w+)\)/g, '(Object.values($1) as any[])')
    processSrc = processSrc.replace(/^\s*(async\s*)?\([^)]*\)\s*=>/, '$1(buffer: AudioBuffer, ctx: AudioContext, v: Record<string, string>) =>')
    const index = `import AudioFxTool, { type AudioFxToolProps } from '../../shared/runtime/AudioFxTool'
import { cloneBuffer, changeSpeed, reverseBuffer, gainBuffer, fadeBuffer, normalizeBuffer, concatBuffers, sliceBuffer, rms, detectBpm } from '../../shared/runtime/audioLib'

${t.helpers ? String(t.helpers) + '\n\n' : ''}const controls: AudioFxToolProps['controls'] = ${controls}

const process: AudioFxToolProps['process'] = ${processSrc}

export default function Tool() {
  return <AudioFxTool description='${sq(t.description)}' controls={controls} process={process}${t.notes ? ` notes='${sq(t.notes)}'` : ''} />
}
`
    fs.writeFileSync(path.join(dir, 'index.tsx'), index, 'utf8')
  } else if (t.kind === 'video') {
    const controlArr = (t.controls || []).map((c) => {
      const parts = [`key: '${c.key}'`, `label: '${sq(c.label)}'`, `type: '${c.type}'`, `def: '${sq(String(c.def))}'`]
      if (c.min !== undefined) parts.push(`min: ${c.min}`)
      if (c.max !== undefined) parts.push(`max: ${c.max}`)
      if (c.step !== undefined) parts.push(`step: ${c.step}`)
      if (c.options) parts.push(`options: ${JSON.stringify(c.options)}`)
      return `  { ${parts.join(', ')} }`
    })
    const controls = controlArr.length ? '[\n' + controlArr.join(',\n') + ',\n]' : '[]'
    let argsSrc = t.args.toString()
    argsSrc = argsSrc.replace(/=\s*\[\]/g, '= [] as any[]')
    // 参数名沿用 defs 中的 i/o/v，通过上下文类型推断获得类型，不改写签名
    const index = `import VideoFxTool, { type VideoFxToolProps } from '../../shared/runtime/VideoFxTool'

const controls: VideoFxToolProps['controls'] = ${controls}

const args: VideoFxToolProps['args'] = ${argsSrc}

export default function Tool() {
  return <VideoFxTool description='${sq(t.description)}' controls={controls} args={args}${t.inputExt ? ` inputExt='${t.inputExt}'` : ''}${t.outExt ? ` outExt='${t.outExt}'` : ''}${t.outMime ? ` outMime='${sq(t.outMime)}'` : ''}${t.notes ? ` notes='${sq(t.notes)}'` : ''} />
}
`
    fs.writeFileSync(path.join(dir, 'index.tsx'), index, 'utf8')
  } else if (t.kind === 'qr') {
    const fieldArr = (t.fields || []).map((f) => {
      const parts = [`key: '${f.key}'`, `label: '${sq(f.label)}'`, `def: '${sq(String(f.def))}'`]
      if (f.placeholder) parts.push(`placeholder: '${sq(f.placeholder)}'`)
      return `  { ${parts.join(', ')} }`
    })
    const fields = fieldArr.length ? '[\n' + fieldArr.join(',\n') + ',\n]' : '[]'
    let buildSrc = t.build.toString()
    buildSrc = buildSrc.replace(/^\s*\([^)]*\)\s*=>/, '(v: Record<string, string>) =>')
    const index = `import QrTool, { type QrToolProps } from '../../shared/runtime/QrTool'

const fields: QrToolProps['fields'] = ${fields}

const build: QrToolProps['build'] = ${buildSrc}

export default function Tool() {
  return <QrTool description='${sq(t.description)}' fields={fields} build={build}${t.notes ? ` notes='${sq(t.notes)}'` : ''} />
}
`
    fs.writeFileSync(path.join(dir, 'index.tsx'), index, 'utf8')
  } else if (t.kind === 'svgg') {
    const controlArr = (t.controls || []).map((c) => {
      const parts = [`key: '${c.key}'`, `label: '${sq(c.label)}'`, `type: '${c.type}'`, `def: '${sq(String(c.def))}'`]
      if (c.min !== undefined) parts.push(`min: ${c.min}`)
      if (c.max !== undefined) parts.push(`max: ${c.max}`)
      if (c.step !== undefined) parts.push(`step: ${c.step}`)
      if (c.options) parts.push(`options: ${JSON.stringify(c.options)}`)
      return `  { ${parts.join(', ')} }`
    })
    const controls = controlArr.length ? '[\n' + controlArr.join(',\n') + ',\n]' : '[]'
    let buildSrc = t.build.toString()
    buildSrc = buildSrc.replace(/=\s*\[\]/g, '= [] as any[]')
    buildSrc = buildSrc.replace(/^\s*\([^)]*\)\s*=>/, '(v: Record<string, string>) =>')
    const index = `import SvgGenTool, { type SvgGenToolProps } from '../../shared/runtime/SvgGenTool'

const controls: SvgGenToolProps['controls'] = ${controls}

const build: SvgGenToolProps['build'] = ${buildSrc}

export default function Tool() {
  return <SvgGenTool description='${sq(t.description)}' controls={controls} build={build}${t.notes ? ` notes='${sq(t.notes)}'` : ''}${t.rows ? ` rows={${t.rows}}` : ''} />
}
`
    fs.writeFileSync(path.join(dir, 'index.tsx'), index, 'utf8')
  } else if (t.kind === 'custom') {
    fs.writeFileSync(path.join(dir, 'index.tsx'), t.source, 'utf8')
  }
  n++
}
console.log(`generated ${n} tools (order ${orderStart}..${orderStart + n - 1})`)
