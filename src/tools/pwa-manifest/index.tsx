import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const ICON_SIZES = [48, 72, 96, 144, 192, 256, 384, 512]

export default function PwaManifestTool() {
  const toast = useToast()
  const [name, setName] = useState('ToolHub 工具箱')
  const [shortName, setShortName] = useState('ToolHub')
  const [description, setDescription] = useState('纯前端离线工具箱')
  const [startUrl, setStartUrl] = useState('/')
  const [scope, setScope] = useState('/')
  const [display, setDisplay] = useState('standalone')
  const [orientation, setOrientation] = useState('any')
  const [themeColor, setThemeColor] = useState('#2563eb')
  const [bgColor, setBgColor] = useState('#ffffff')
  const [lang, setLang] = useState('zh-CN')
  const [iconDir, setIconDir] = useState('/icons')
  const [sizes, setSizes] = useState('192,512')
  const [maskable, setMaskable] = useState('yes')
  const [categories, setCategories] = useState('utilities, productivity')
  const [idField, setIdField] = useState('/')

  const selectedSizes = useMemo(
    () =>
      sizes
        .split(',')
        .map(item => Number(item.trim()))
        .filter(value => ICON_SIZES.includes(value))
        .sort((a, b) => a - b),
    [sizes],
  )

  const manifest = useMemo(() => {
    const icons = selectedSizes.flatMap(size => {
      const list: Record<string, unknown>[] = [
        { src: `${iconDir}/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png', purpose: 'any' },
      ]
      if (maskable === 'yes' && size === 192) {
        list.push({ src: `${iconDir}/icon-maskable-192.png`, sizes: '192x192', type: 'image/png', purpose: 'maskable' })
      }
      if (maskable === 'yes' && size === 512) {
        list.push({ src: `${iconDir}/icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' })
      }
      return list
    })
    const data: Record<string, unknown> = {
      id: idField.trim() || undefined,
      name: name.trim(),
      short_name: shortName.trim(),
      description: description.trim(),
      start_url: startUrl.trim(),
      scope: scope.trim(),
      display,
      orientation,
      background_color: bgColor.trim(),
      theme_color: themeColor.trim(),
      lang,
      dir: 'ltr',
      categories: categories.split(',').map(item => item.trim()).filter(Boolean),
      icons,
    }
    Object.keys(data).forEach(key => {
      if (data[key] === undefined || data[key] === '') delete data[key]
    })
    return JSON.stringify(data, null, 2)
  }, [name, shortName, description, startUrl, scope, display, orientation, bgColor, themeColor, lang, categories, iconDir, selectedSizes, maskable, idField])

  const html = useMemo(
    () => `<link rel="manifest" href="/manifest.webmanifest" />
<meta name="theme-color" content="${themeColor}" />
<link rel="apple-touch-icon" href="${iconDir}/icon-192.png" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="default" />`,
    [themeColor, iconDir],
  )

  const checks = useMemo(() => {
    const list: { ok: boolean; text: string }[] = []
    list.push({ ok: name.trim().length > 0 && name.trim().length <= 45, text: '`name` 建议 1–45 字符（安装弹窗会截断更长的名字）' })
    list.push({ ok: shortName.trim().length > 0 && shortName.trim().length <= 12, text: '`short_name` 建议 ≤ 12 字符（桌面图标下方显示）' })
    list.push({ ok: selectedSizes.includes(192), text: '必须提供 192×192 图标，否则不满足安装条件' })
    list.push({ ok: selectedSizes.includes(512), text: '必须提供 512×512 图标，用于启动画面与商店' })
    list.push({ ok: maskable === 'yes', text: '建议至少一张 `purpose: maskable` 图标，避免安卓裁剪变形' })
    list.push({ ok: display === 'standalone' || display === 'fullscreen' || display === 'minimal-ui', text: '`display` 为 standalone / fullscreen / minimal-ui 才像原生 App' })
    list.push({ ok: startUrl.trim().length > 0, text: '`start_url` 不能为空，应在 `scope` 范围内' })
    list.push({ ok: /^#[0-9a-f]{3,8}$/i.test(themeColor.trim()), text: '`theme_color` 用十六进制色值，会染状态栏' })
    list.push({ ok: idField.trim().length > 0, text: '`id` 固定应用身份，改域名或路径后仍能识别为同一应用' })
    return list
  }, [name, shortName, selectedSizes, maskable, display, startUrl, themeColor, idField])

  const passCount = checks.filter(item => item.ok).length

  return (
    <ToolLayout
      title="PWA Manifest 生成"
      description="填好名称、图标和颜色，生成可安装 Web 应用的 manifest.json 与页面注入片段"
    >
      <Panel title="应用信息">
        <div className="grid2">
          <Field label="应用全名" hint="安装弹窗与启动画面显示">
            <Input value={name} onChange={setName} placeholder="ToolHub 工具箱" />
          </Field>
          <Field label="短名" hint="桌面图标下方，建议 ≤ 12 字符">
            <Input value={shortName} onChange={setShortName} placeholder="ToolHub" />
          </Field>
        </div>
        <Field label="描述">
          <Input value={description} onChange={setDescription} placeholder="一句话介绍这个应用" />
        </Field>
        <div className="grid2">
          <Field label="start_url">
            <Input value={startUrl} onChange={setStartUrl} placeholder="/" />
          </Field>
          <Field label="scope" hint="决定哪些页面属于这个应用">
            <Input value={scope} onChange={setScope} placeholder="/" />
          </Field>
        </div>
        <div className="grid2">
          <Field label="应用 id" hint="稳定的身份标识，发布后别改">
            <Input value={idField} onChange={setIdField} placeholder="/" />
          </Field>
          <Field label="语言">
            <Input value={lang} onChange={setLang} placeholder="zh-CN" />
          </Field>
        </div>
        <Field label="分类" hint="英文逗号分隔，供应用商店归类">
          <Input value={categories} onChange={setCategories} placeholder="utilities, productivity" />
        </Field>
      </Panel>

      <Panel title="外观">
        <div className="grid2">
          <Field label="显示模式">
            <Select
              value={display}
              onChange={setDisplay}
              options={[
                { value: 'standalone', label: 'standalone（无地址栏，推荐）' },
                { value: 'fullscreen', label: 'fullscreen（全屏）' },
                { value: 'minimal-ui', label: 'minimal-ui（保留少量控件）' },
                { value: 'browser', label: 'browser（普通标签页）' },
              ]}
            />
          </Field>
          <Field label="屏幕方向">
            <Select
              value={orientation}
              onChange={setOrientation}
              options={[
                { value: 'any', label: 'any（跟随设备）' },
                { value: 'portrait', label: 'portrait（竖屏）' },
                { value: 'landscape', label: 'landscape（横屏）' },
              ]}
            />
          </Field>
        </div>
        <div className="grid2">
          <Field label="主题色" hint="安卓状态栏、任务栏染色">
            <Input value={themeColor} onChange={setThemeColor} placeholder="#2563eb" />
          </Field>
          <Field label="背景色" hint="启动画面底色，建议与首屏一致">
            <Input value={bgColor} onChange={setBgColor} placeholder="#ffffff" />
          </Field>
        </div>
      </Panel>

      <Panel title="图标">
        <div className="grid2">
          <Field label="图标目录">
            <Input value={iconDir} onChange={setIconDir} placeholder="/icons" />
          </Field>
          <Field label="maskable 图标">
            <Select
              value={maskable}
              onChange={setMaskable}
              options={[
                { value: 'yes', label: '生成 192 / 512 的 maskable' },
                { value: 'no', label: '不生成' },
              ]}
            />
          </Field>
        </div>
        <Field label="尺寸列表" hint="逗号分隔，可填 48/72/96/144/192/256/384/512">
          <Input value={sizes} onChange={setSizes} placeholder="192,512" />
        </Field>
        <div className="faint" style={{ fontSize: 12 }}>
          已选中：{selectedSizes.length ? selectedSizes.map(size => `${size}×${size}`).join('、') : '（无有效尺寸）'}
        </div>
      </Panel>

      <Panel title="manifest.json" action={<span className="chip">{selectedSizes.length} 个尺寸</span>}>
        <ResultBox value={manifest} rows={22} />
        <div className="row" style={{ marginTop: 8 }}>
          <Button
            onClick={async () => {
              const ok = await copyText(manifest)
              toast(ok ? '已复制 manifest.json' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制 manifest
          </Button>
          <Button
            variant="ghost"
            onClick={async () => {
              const ok = await copyText(html)
              toast(ok ? '已复制 head 片段' : '复制失败', ok ? 'success' : 'error')
            }}
          >
            复制 head 片段
          </Button>
        </div>
      </Panel>

      <Panel title="head 注入片段">
        <ResultBox value={html} rows={7} />
      </Panel>

      <Panel title="安装条件检查" action={<span className={`chip ${passCount === checks.length ? 'chip-ok' : ''}`}>{passCount} / {checks.length} 通过</span>}>
        <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          {checks.map(item => (
            <li key={item.text} style={{ color: item.ok ? 'var(--text-muted)' : 'var(--danger)' }}>
              {item.ok ? '✓ ' : '✗ '}
              {item.text}
            </li>
          ))}
        </ul>
      </Panel>
    </ToolLayout>
  )
}
