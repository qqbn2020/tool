import { useEffect, useRef, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { ResultBox } from '../../shared/components/Controls'

interface KeyInfo {
  key: string
  code: string
  keyCode: number
  which: number
  location: string
  repeat: boolean
  ctrl: boolean
  shift: boolean
  alt: boolean
  meta: boolean
  composed: boolean
}

const EMPTY: KeyInfo = {
  key: '—',
  code: '—',
  keyCode: 0,
  which: 0,
  location: '—',
  repeat: false,
  ctrl: false,
  shift: false,
  alt: false,
  meta: false,
  composed: false,
}

const LOCATION: Record<number, string> = {
  0: '标准键位',
  1: '左侧（左 Shift / Ctrl 等）',
  2: '右侧（右 Shift / Ctrl 等）',
  3: '数字小键盘',
}

export default function KeycodeTool() {
  const [info, setInfo] = useState<KeyInfo>(EMPTY)
  const [history, setHistory] = useState<KeyInfo[]>([])
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'F5' || (event.ctrlKey && event.key.toLowerCase() === 'r')) return
      event.preventDefault()
      const next: KeyInfo = {
        key: event.key === ' ' ? 'Space' : event.key,
        code: event.code,
        keyCode: event.keyCode,
        which: event.which,
        location: LOCATION[event.location] ?? String(event.location),
        repeat: event.repeat,
        ctrl: event.ctrlKey,
        shift: event.shiftKey,
        alt: event.altKey,
        meta: event.metaKey,
        composed: event.isComposing,
      }
      setInfo(next)
      setHistory((list) => [next, ...list].slice(0, 12))
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const mods = [info.ctrl && 'Ctrl', info.shift && 'Shift', info.alt && 'Alt', info.meta && 'Meta/Cmd'].filter(Boolean).join(' + ')
  const snippet = info.code === '—' ? '按任意键开始' : `if (e.code === '${info.code}') { /* ${mods ? `${mods} + ` : ''}${info.key} */ }`

  return (
    <ToolLayout title="键盘键码对照" description="keyCode 已废弃但老代码还在用，code 才是物理键位；这里同时给你，避免混用">
      <Panel title="按任意键">
        <div
          ref={boxRef}
          tabIndex={0}
          style={{
            padding: '36px 20px',
            textAlign: 'center',
            border: '1px dashed var(--border-strong)',
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface-2)',
          }}
        >
          <div style={{ fontSize: 40, fontWeight: 700, letterSpacing: 1 }}>{info.key}</div>
          <div className="mono faint" style={{ marginTop: 6, fontSize: 13 }}>{info.code}</div>
        </div>
      </Panel>

      <Panel title="事件字段">
        <table className="data-table">
          <tbody>
            <tr>
              <td style={{ width: 170 }}>event.key</td>
              <td className="mono">{info.key}</td>
            </tr>
            <tr>
              <td>event.code</td>
              <td className="mono">{info.code}（物理键位，不受键盘布局影响）</td>
            </tr>
            <tr>
              <td>keyCode / which</td>
              <td className="mono">{info.keyCode} / {info.which}</td>
            </tr>
            <tr>
              <td>location</td>
              <td className="mono">{info.location}</td>
            </tr>
            <tr>
              <td>修饰键</td>
              <td className="mono">{mods || '无'}</td>
            </tr>
            <tr>
              <td>repeat / isComposing</td>
              <td className="mono">{info.repeat ? '长按重复' : '首次'} / {info.composed ? '正在输入法组合' : '否'}</td>
            </tr>
          </tbody>
        </table>
      </Panel>

      <Panel title="代码片段">
        <ResultBox value={snippet} rows={3} />
        <p className="faint" style={{ marginTop: 10, lineHeight: 1.8 }}>
          判断「按了哪个键」优先用 <code className="mono">event.code</code>（物理位置，WASD 游戏键位可靠）；
          判断「输入了什么」用 <code className="mono">event.key</code>。输入法组合期间（isComposing）应忽略键码判断。
        </p>
      </Panel>

      <Panel title={`最近 ${history.length} 次`}>
        {history.length === 0 ? (
          <p className="faint" style={{ margin: 0 }}>还没有按键记录</p>
        ) : (
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {history.map((item, index) => (
              <span key={`${item.code}-${index}`} className="chip mono" style={{ fontSize: 12 }}>
                {item.key} · {item.code} · {item.keyCode}
              </span>
            ))}
          </div>
        )}
      </Panel>
    </ToolLayout>
  )
}
