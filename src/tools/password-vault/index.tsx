import { useEffect, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'

const STORE_KEY = 'toolhub.vault.v1'
const ITER = 150_000

interface Entry { id: string; title: string; username: string; password: string; url: string; note: string }
interface Container { v: 1; salt: string; iv: string; data: string }

const b64 = (bytes: ArrayBuffer | Uint8Array) => {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  let s = ''
  for (const b of arr) s += String.fromCharCode(b)
  return btoa(s)
}
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function deriveKey(pass: string, salt: Uint8Array) {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations: ITER, hash: 'SHA-256' },
    raw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

async function encrypt(entries: Entry[], pass: string): Promise<Container> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(pass, salt)
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as unknown as BufferSource },
    key,
    new TextEncoder().encode(JSON.stringify(entries)),
  )
  return { v: 1, salt: b64(salt), iv: b64(iv), data: b64(data) }
}

async function decrypt(c: Container, pass: string): Promise<Entry[]> {
  const key = await deriveKey(pass, unb64(c.salt))
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unb64(c.iv) as unknown as BufferSource },
    key,
    unb64(c.data) as unknown as BufferSource,
  )
  return JSON.parse(new TextDecoder().decode(plain)) as Entry[]
}

const readStore = (): Container | null => {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    return raw ? (JSON.parse(raw) as Container) : null
  } catch { return null }
}

export default function PasswordVaultTool() {
  const [exists, setExists] = useState(false)
  const [pass, setPass] = useState('')
  const [unlocked, setUnlocked] = useState(false)
  const [entries, setEntries] = useState<Entry[]>([])
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ title: '', username: '', password: '', url: '', note: '' })
  const [reveal, setReveal] = useState<Record<string, boolean>>({})
  const [importText, setImportText] = useState('')
  const toast = useToast()

  useEffect(() => { setExists(!!readStore()) }, [])

  const persist = async (list: Entry[], secret: string) => {
    const box = await encrypt(list, secret)
    localStorage.setItem(STORE_KEY, JSON.stringify(box))
    setEntries(list)
  }

  const createVault = async () => {
    if (pass.length < 8) { toast('口令至少 8 位', 'error'); return }
    setStatus('正在创建…')
    try {
      await persist([], pass)
      setUnlocked(true)
      setExists(true)
      setStatus('')
      toast('密码本已创建，口令只保存在你脑中', 'success')
    } catch { setStatus(''); toast('创建失败', 'error') }
  }

  const unlock = async () => {
    const box = readStore()
    if (!box) return
    setStatus('正在解密…')
    try {
      const list = await decrypt(box, pass)
      setEntries(list)
      setUnlocked(true)
      setStatus('')
    } catch {
      setStatus('')
      toast('口令不对，或数据已损坏', 'error')
    }
  }

  const add = async () => {
    if (!form.title.trim() || !form.password.trim()) { toast('名称和密码不能为空', 'error'); return }
    const item: Entry = { id: crypto.randomUUID(), ...form, title: form.title.trim() }
    const list = [...entries, item]
    await persist(list, pass)
    setForm({ title: '', username: '', password: '', url: '', note: '' })
    toast('已保存并重新加密', 'success')
  }

  const remove = async (id: string) => {
    const list = entries.filter((e) => e.id !== id)
    await persist(list, pass)
    toast('已删除', 'success')
  }

  const copy = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text)
    toast(`${label}已复制`, 'success')
  }

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'password-vault-plain.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('已导出明文 JSON，用完请及时删除', 'success')
  }

  const importJson = async () => {
    try {
      const parsed = JSON.parse(importText) as Entry[]
      if (!Array.isArray(parsed)) throw new Error('格式应为数组')
      const list = [...entries, ...parsed.map((e) => ({ ...e, id: e.id || crypto.randomUUID() }))]
      await persist(list, pass)
      setImportText('')
      toast(`已导入 ${parsed.length} 条`, 'success')
    } catch (err) {
      toast('导入失败：' + (err instanceof Error ? err.message : String(err)), 'error')
    }
  }

  const filtered = search.trim()
    ? entries.filter((e) => [e.title, e.username, e.note, e.url].join(' ').toLowerCase().includes(search.toLowerCase()))
    : entries

  const changed = () => { setExists(!!readStore()); setUnlocked(false); setEntries([]); setPass('') }

  return (
    <ToolLayout description="密码清单加密保存在当前浏览器本地，口令不写入磁盘。同一浏览器可反复解锁，换设备需先导出再导入">
      {!unlocked ? (
        <Panel title={exists ? '解锁密码本' : '创建密码本'}>
          <Field label="主口令" hint={exists ? '输入当初创建的口令' : '建议 12 位以上，忘记后无法恢复'}>
            <Input value={pass} onChange={setPass} type="password" placeholder="至少 8 位" />
          </Field>
          <div className="row" style={{ gap: 8, marginTop: 12 }}>
            {exists
              ? <Button onClick={() => void unlock()} disabled={!pass || status !== ''}>解锁</Button>
              : <Button onClick={() => void createVault()} disabled={!pass || status !== ''}>创建</Button>}
            <Button variant="danger" disabled={!exists} onClick={() => { localStorage.removeItem(STORE_KEY); changed(); toast('已清空本地密码本', 'success') }}>清空本地数据</Button>
            {status && <span className="chip">{status}</span>}
          </div>
          <p className="faint" style={{ marginTop: 12, lineHeight: 1.8 }}>
            数据用 PBKDF2-SHA256（15 万次）派生密钥 + AES-256-GCM 加密后存进 localStorage。
            清理浏览器数据、换浏览器或换设备都会读不到，请自行导出备份。
          </p>
        </Panel>
      ) : (
        <>
          <Panel title="新增条目">
            <div className="grid2">
              <Field label="名称（必填）"><Input value={form.title} onChange={(v) => setForm({ ...form, title: v })} placeholder="如 GitHub" /></Field>
              <Field label="账号"><Input value={form.username} onChange={(v) => setForm({ ...form, username: v })} placeholder="可选" /></Field>
              <Field label="密码（必填）"><Input value={form.password} onChange={(v) => setForm({ ...form, password: v })} type="password" /></Field>
              <Field label="网址"><Input value={form.url} onChange={(v) => setForm({ ...form, url: v })} placeholder="可选" /></Field>
            </div>
            <div style={{ marginTop: 12 }}>
              <Field label="备注"><TextBox value={form.note} onChange={(v) => setForm({ ...form, note: v })} rows={2} /></Field>
            </div>
            <div className="row" style={{ gap: 8, marginTop: 12 }}>
              <Button onClick={() => void add()}>保存条目</Button>
              <Button variant="ghost" onClick={() => setUnlocked(false)}>锁定</Button>
            </div>
          </Panel>

          <Panel title="我的条目" action={<span className="chip">{entries.length} 条</span>}>
            <Field label="搜索"><Input value={search} onChange={setSearch} placeholder="名称 / 账号 / 备注" /></Field>
            {filtered.length === 0 && <p className="faint" style={{ marginTop: 12 }}>还没有匹配的条目</p>}
            {filtered.map((e) => (
              <div key={e.id} style={{ marginTop: 12, padding: 12, border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: 'var(--surface-2)' }}>
                <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{e.title}</strong>
                  <Button variant="danger" onClick={() => void remove(e.id)}>删除</Button>
                </div>
                {e.username && (
                  <div className="row" style={{ gap: 8, marginTop: 6, alignItems: 'center' }}>
                    <span className="faint" style={{ minWidth: 40 }}>账号</span>
                    <span className="mono">{e.username}</span>
                    <Button variant="ghost" onClick={() => void copy(e.username, '账号')}>复制</Button>
                  </div>
                )}
                <div className="row" style={{ gap: 8, marginTop: 6, alignItems: 'center' }}>
                  <span className="faint" style={{ minWidth: 40 }}>密码</span>
                  <span className="mono">{reveal[e.id] ? e.password : '••••••••'}</span>
                  <Button variant="ghost" onClick={() => setReveal({ ...reveal, [e.id]: !reveal[e.id] })}>{reveal[e.id] ? '隐藏' : '显示'}</Button>
                  <Button variant="ghost" onClick={() => void copy(e.password, '密码')}>复制</Button>
                </div>
                {e.url && <div className="faint" style={{ marginTop: 6, wordBreak: 'break-all' }}>{e.url}</div>}
                {e.note && <div className="faint" style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}>{e.note}</div>}
              </div>
            ))}
          </Panel>

          <Panel title="导出 / 导入" action={<Button variant="ghost" disabled={!entries.length} onClick={exportJson}>导出明文 JSON</Button>}>
            <Field label="粘贴 JSON 导入">
              <TextBox value={importText} onChange={setImportText} rows={4} mono placeholder='[{"title":"GitHub","username":"a","password":"b"}]' />
            </Field>
            <div className="row" style={{ gap: 8, marginTop: 12 }}>
              <Button variant="ghost" onClick={() => void importJson()} disabled={!importText.trim()}>导入</Button>
            </div>
            {entries.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <ResultBox value={JSON.stringify(entries.slice(0, 3), null, 2)} rows={6} />
              </div>
            )}
          </Panel>
        </>
      )}
    </ToolLayout>
  )
}
