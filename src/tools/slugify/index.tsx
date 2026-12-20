import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const CJK = /[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af]/

const build = (text: string, cjk: 'keep' | 'drop', lower: boolean, limit: number): string => {
  let value = text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  if (lower) value = value.toLowerCase()
  value = value
    .replace(/['’"]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
  if (cjk === 'drop') value = value.replace(/[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af-]/g, '-')
  value = value.replace(/-+/g, '-').replace(/^-|-$/g, '')
  if (limit > 0 && value.length > limit) {
    value = value.slice(0, limit).replace(/-[^-]*$/, '')
  }
  return value
}

export default function SlugifyTool() {
  const [raw, setRaw] = useState('Vue 3 + TypeScript 实战：Café 与 «引号» 处理')
  const [cjk, setCjk] = useState<'keep' | 'drop'>('drop')
  const [lower, setLower] = useState<'on' | 'off'>('on')
  const [limit, setLimit] = useState('60')
  const toast = useToast()

  const out = useMemo(() => {
    const max = Math.max(0, Number(limit) || 0)
    const slug = build(raw, cjk, lower === 'on', max)
    const asciiOnly = build(raw, 'drop', lower === 'on', max)
    return {
      slug,
      asciiOnly,
      unchanged: slug === asciiOnly,
      length: slug.length,
      path: `/posts/${slug || 'untitled'}/`,
    }
  }, [raw, cjk, lower, limit])

  return (
    <ToolLayout title="URL 别名生成" description="中文标题想进 URL，要么保留汉字、要么只留 ASCII——两种结果都给">
      <Panel
        title="输入"
        action={
          <Segmented
            value={cjk}
            onChange={(value) => setCjk(value as 'keep' | 'drop')}
            options={[
              { value: 'keep', label: '保留中文' },
              { value: 'drop', label: '移除中文' },
            ]}
          />
        }
      >
        <Field label="标题或文本" hint="支持多行，每行各出一个别名">
          <TextBox value={raw} onChange={setRaw} rows={4} placeholder="文章标题" />
        </Field>
        <div className="row" style={{ marginTop: 12, gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <Segmented
            value={lower}
            onChange={(value) => setLower(value as 'on' | 'off')}
            options={[
              { value: 'on', label: '全小写' },
              { value: 'off', label: '保留大小写' },
            ]}
          />
          <Field label="最大长度" inline hint="0 表示不限，超长按词边界截断">
            <Input value={limit} onChange={setLimit} type="number" min={0} ariaLabel="最大长度" />
          </Field>
        </div>
      </Panel>

      <Panel
        title="结果"
        action={
          <Button variant="ghost" onClick={() => copyText(out.slug).then((ok) => toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error'))}>
            复制
          </Button>
        }
      >
        <ResultBox value={out.slug || '（空，原文没有可用的字母或数字）'} rows={2} />
        <table className="data-table" style={{ marginTop: 12 }}>
          <tbody>
            <tr>
              <td style={{ width: 190 }}>纯 ASCII 版本</td>
              <td className="mono" style={{ wordBreak: 'break-all' }}>{out.asciiOnly || '（空）'}</td>
            </tr>
            <tr>
              <td>长度</td>
              <td className="mono">{out.length} 字符</td>
            </tr>
            <tr>
              <td>示例路径</td>
              <td className="mono" style={{ wordBreak: 'break-all' }}>{out.path}</td>
            </tr>
          </tbody>
        </table>
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          去重音走 `NFKD` 分解 + 去组合符号（Café → cafe），标点统一转连字符再合并多余连字符。
          中文有两种策略：保留汉字（浏览器显示正常，但复制分享时会被百分号编码成一长串）
          或移除中文只留英文与数字（可读但信息量少）。要拼音得引字库，本站不引。
          {!out.unchanged && CJK.test(raw) ? ' 当前两种结果不同，可按场景取用。' : ''}
        </p>
      </Panel>
    </ToolLayout>
  )
}
