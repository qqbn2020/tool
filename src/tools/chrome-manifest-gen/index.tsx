import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { copyText } from '../../shared/lib/clipboard'
import { useToast } from '../../shared/components/Toast'

const PERMISSIONS: Array<[string, string]> = [
  ['storage', '本地存储'],
  ['activeTab', '点击时临时访问当前标签页'],
  ['tabs', '读取标签页标题与 URL'],
  ['scripting', '注入脚本（MV3 替代 tabs.executeScript）'],
  ['contextMenus', '右键菜单'],
  ['notifications', '系统通知'],
  ['alarms', '定时任务'],
  ['bookmarks', '书签读写'],
  ['downloads', '下载管理'],
  ['history', '历史记录'],
  ['cookies', 'Cookie 读写'],
  ['webRequest', '拦截网络请求'],
  ['declarativeNetRequest', '声明式请求拦截（MV3 推荐）'],
  ['clipboardWrite', '写入剪贴板'],
  ['identity', '账号授权登录'],
]

export default function ChromeManifestGenTool() {
  const [name, setName] = useState('我的扩展')
  const [version, setVersion] = useState('1.0.0')
  const [description, setDescription] = useState('一个本地运行的浏览器扩展')
  const [hosts, setHosts] = useState('<all_urls>')
  const [permissions, setPermissions] = useState<string[]>(['storage'])
  const [background, setBackground] = useState<'service_worker' | 'none'>('service_worker')
  const [action, setAction] = useState(true)
  const [contentScript, setContentScript] = useState(true)
  const [match, setMatch] = useState('https://*/*')
  const toast = useToast()

  const toggle = (key: string) => {
    setPermissions(prev => (prev.includes(key) ? prev.filter(item => item !== key) : [...prev, key]))
  }

  const manifest = useMemo(() => {
    const hostList = hosts
      .split(/[\s,]+/)
      .map(item => item.trim())
      .filter(Boolean)
    const manifestObject: Record<string, unknown> = {
      manifest_version: 3,
      name: name.trim() || '我的扩展',
      version: version.trim() || '1.0.0',
      description: description.trim(),
    }
    if (permissions.length > 0) manifestObject.permissions = permissions
    if (hostList.length > 0) manifestObject.host_permissions = hostList
    if (background === 'service_worker') manifestObject.background = { service_worker: 'background.js' }
    if (action) manifestObject.action = { default_popup: 'popup.html', default_title: name.trim() || '我的扩展' }
    if (contentScript) {
      manifestObject.content_scripts = [
        {
          matches: match.split(/[\s,]+/).filter(Boolean),
          js: ['content.js'],
          css: ['content.css'],
          run_at: 'document_idle',
        },
      ]
    }
    manifestObject.icons = { '16': 'icons/16.png', '48': 'icons/48.png', '128': 'icons/128.png' }
    return JSON.stringify(manifestObject, null, 2)
  }, [name, version, description, hosts, permissions, background, action, contentScript, match])

  return (
    <ToolLayout description="勾选需要的权限与结构，生成可直接放进扩展目录的 Manifest V3 文件，复制后另存为 manifest.json 即可。">
      <Panel title="基本信息">
        <div className="grid2">
          <Field label="扩展名称">
            <Input value={name} onChange={setName} placeholder="我的扩展" />
          </Field>
          <Field label="版本号">
            <Input value={version} onChange={setVersion} placeholder="1.0.0" />
          </Field>
        </div>
        <Field label="描述">
          <Input value={description} onChange={setDescription} placeholder="一句话说明扩展用途" />
        </Field>
        <Field label="主机权限" hint="决定能访问哪些站点，多个用逗号或空格分隔；<all_urls> 表示全部站点">
          <TextBox value={hosts} onChange={setHosts} rows={2} />
        </Field>
      </Panel>

      <Panel title="权限">
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          {PERMISSIONS.map(([key, label]) => (
            <label key={key} className={permissions.includes(key) ? 'chip chip-ok' : 'chip'} style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={permissions.includes(key)}
                onChange={() => toggle(key)}
                style={{ marginRight: 6 }}
              />
              <span className="mono">{key}</span>
              <span className="faint" style={{ marginLeft: 6 }}>{label}</span>
            </label>
          ))}
        </div>
      </Panel>

      <Panel title="结构">
        <Field label="后台脚本">
          <Segmented
            value={background}
            onChange={value => setBackground(value as 'service_worker' | 'none')}
            options={[
              { value: 'service_worker', label: 'Service Worker' },
              { value: 'none', label: '不需要' },
            ]}
          />
        </Field>
        <div className="row" style={{ gap: 16, marginTop: 12 }}>
          <label className="chip" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={action} onChange={event => setAction(event.target.checked)} style={{ marginRight: 6 }} />
            工具栏弹窗 popup.html
          </label>
          <label className="chip" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={contentScript}
              onChange={event => setContentScript(event.target.checked)}
              style={{ marginRight: 6 }}
            />
            内容脚本 content.js
          </label>
        </div>
        {contentScript && (
          <Field label="内容脚本匹配规则" hint="如 https://*/* 或 *://*.example.com/*">
            <Input value={match} onChange={setMatch} placeholder="https://*/*" />
          </Field>
        )}
      </Panel>

      <Panel
        title="manifest.json"
        action={
          <Button
            onClick={() => {
              void copyText(manifest)
              toast('已复制 manifest.json', 'success')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={manifest} rows={18} />
      </Panel>
    </ToolLayout>
  )
}
