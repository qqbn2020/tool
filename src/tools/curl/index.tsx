import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, ResultBox, Segmented, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import styles from './curl.module.css'

type Target = 'fetch' | 'axios' | 'php' | 'python'

interface ParsedRequest {
  method: string
  url: string
  headers: Record<string, string>
  body: string
  form: Record<string, string>
  user: string
}

const VALUE_FLAGS = new Set([
  '-X', '--request', '-H', '--header', '-d', '--data', '--data-raw', '--data-binary', '--data-ascii',
  '--data-urlencode', '-u', '--user', '-F', '--form', '-b', '--cookie', '-A', '--user-agent',
  '-e', '--referer', '--url', '-o', '--output', '-T', '--upload-file',
])

const SAMPLE = `curl 'https://api.example.com/v1/orders?page=1' \\
  -H 'accept: application/json' \\
  -H 'content-type: application/json' \\
  -H 'authorization: Bearer eyJhbGciOiJIUzI1NiJ9.demo.token' \\
  --data-raw '{"status":"paid","limit":20}'`

function tokenize(command: string): string[] {
  const text = command.replace(/\\\r?\n/g, ' ').trim()
  const tokens: string[] = []
  let current = ''
  let quote: string | null = null

  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if (quote) {
      if (char === quote) quote = null
      else if (char === '\\' && index + 1 < text.length) {
        index++
        current += text[index]
      } else current += char
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
      continue
    }
    if (/\s/.test(char)) {
      if (current) {
        tokens.push(current)
        current = ''
      }
      continue
    }
    current += char
  }
  if (current) tokens.push(current)
  return tokens
}

function parseCurl(command: string): ParsedRequest {
  const tokens = tokenize(command.replace(/^\s*curl\s+/i, ''))
  const headers: Record<string, string> = {}
  const form: Record<string, string> = {}
  const dataParts: string[] = []
  let method = ''
  let url = ''
  let user = ''
  let getMode = false

  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index]
    if (!token.startsWith('-')) {
      if (!url) url = token
      continue
    }
    if (!VALUE_FLAGS.has(token)) {
      if (token === '-I' || token === '--head') method = method || 'HEAD'
      if (token === '-G' || token === '--get') getMode = true
      continue
    }
    const value = tokens[++index] ?? ''
    switch (token) {
      case '-X':
      case '--request':
        method = value.toUpperCase()
        break
      case '-H':
      case '--header': {
        const colon = value.indexOf(':')
        if (colon > 0) headers[value.slice(0, colon).trim()] = value.slice(colon + 1).trim()
        break
      }
      case '-d':
      case '--data':
      case '--data-raw':
      case '--data-binary':
      case '--data-ascii':
      case '--data-urlencode':
        dataParts.push(value)
        break
      case '-u':
      case '--user':
        user = value
        break
      case '-F':
      case '--form': {
        const equal = value.indexOf('=')
        if (equal > 0) form[value.slice(0, equal).trim()] = value.slice(equal + 1).trim()
        break
      }
      case '-b':
      case '--cookie':
        headers['cookie'] = value
        break
      case '-A':
      case '--user-agent':
        headers['user-agent'] = value
        break
      case '-e':
      case '--referer':
        headers['referer'] = value
        break
      case '--url':
        url = value
        break
      default:
        break
    }
  }

  const body = dataParts.join('&')
  const derivedMethod = method || (body || Object.keys(form).length > 0 ? 'POST' : 'GET')

  if (user) {
    const encoded = typeof btoa === 'function' ? btoa(user) : ''
    headers.authorization = `Basic ${encoded}`
  }

  return {
    method: getMode && derivedMethod === 'POST' ? 'GET' : derivedMethod,
    url,
    headers,
    body: getMode ? '' : body,
    form,
    user,
  }
}

const jsString = (value: string): string => JSON.stringify(value)
const phpString = (value: string): string => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
const pyString = (value: string): string => JSON.stringify(value)

function bodyIsJson(body: string): boolean {
  if (!body.trim().startsWith('{') && !body.trim().startsWith('[')) return false
  try {
    JSON.parse(body)
    return true
  } catch {
    return false
  }
}

function toFetch(request: ParsedRequest): string {
  const headerLines = Object.entries(request.headers)
    .map(([key, value]) => `    ${jsString(key)}: ${jsString(value)},`)
    .join('\n')

  const bodyJson = request.body && bodyIsJson(request.body) ? JSON.stringify(JSON.parse(request.body), null, 2) : ''
  const bodyCode = request.body
    ? bodyJson
      ? `  body: JSON.stringify(${bodyJson.replace(/\n/g, '\n  ')}),`
      : `  body: ${jsString(request.body)},`
    : ''

  return `const res = await fetch(${jsString(request.url)}, {
  method: ${jsString(request.method)},
${headerLines ? `  headers: {\n${headerLines}\n  },\n` : ''}${bodyCode}
});

if (!res.ok) throw new Error('HTTP ' + res.status);
const data = await res.json();
console.log(data);`
}

function toAxios(request: ParsedRequest): string {
  const headerLines = Object.entries(request.headers)
    .map(([key, value]) => `    ${jsString(key)}: ${jsString(value)},`)
    .join('\n')

  const payload = request.body
    ? bodyIsJson(request.body)
      ? `  data: ${JSON.stringify(JSON.parse(request.body), null, 2).replace(/\n/g, '\n  ')},\n`
      : `  data: ${jsString(request.body)},\n`
    : ''

  return `import axios from 'axios';

const { data } = await axios.request({
  url: ${jsString(request.url)},
  method: ${jsString(request.method.toLowerCase())},
${headerLines ? `  headers: {\n${headerLines}\n  },\n` : ''}${payload}});

console.log(data);`
}

function toPhp(request: ParsedRequest): string {
  const headers = Object.entries(request.headers).map(([key, value]) => `    ${phpString(`${key}: ${value}`)},`).join('\n')
  const fields = request.body ? `    CURLOPT_POSTFIELDS => ${phpString(request.body)},` : ''

  return `<?php

$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL => ${phpString(request.url)},
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_CUSTOMREQUEST => ${phpString(request.method)},
${headers ? `    CURLOPT_HTTPHEADER => [\n${headers}\n    ],\n` : ''}${fields ? `${fields}\n` : ''}]);

$response = curl_exec($ch);
if ($response === false) {
    throw new RuntimeException(curl_error($ch));
}
curl_close($ch);

echo $response;`
}

function toPython(request: ParsedRequest): string {
  const headers = Object.entries(request.headers).map(([key, value]) => `    ${pyString(key)}: ${pyString(value)},`).join('\n')
  const hasJson = request.body && bodyIsJson(request.body)
  const bodyLine = request.body ? (hasJson ? ', json=payload' : `, data=${pyString(request.body)}`) : ''

  return `import requests

headers = {
${headers}
}
${hasJson ? `payload = ${JSON.stringify(JSON.parse(request.body), null, 2).replace(/\n/g, '\n')}\n` : ''}
resp = requests.${request.method.toLowerCase()}(${pyString(request.url)}, headers=headers${bodyLine}, timeout=15)
resp.raise_for_status()
print(resp.text)`
}

function generate(command: string, target: Target): { output: string; error: string } {
  if (!command.trim()) return { output: '', error: '' }
  const request = parseCurl(command)
  if (!request.url) return { output: '', error: '没解析到 URL，请检查 curl 命令' }
  if (Object.keys(request.form).length > 0) {
    return { output: '', error: '暂不支持 multipart 表单（-F），请改用 --data 传 JSON 或表单字符串' }
  }
  switch (target) {
    case 'axios':
      return { output: toAxios(request), error: '' }
    case 'php':
      return { output: toPhp(request), error: '' }
    case 'python':
      return { output: toPython(request), error: '' }
    default:
      return { output: toFetch(request), error: '' }
  }
}

export default function CurlTool() {
  const [command, setCommand] = useState(SAMPLE)
  const [target, setTarget] = useState<Target>('fetch')
  const toast = useToast()

  const result = useMemo(() => generate(command, target), [command, target])

  return (
    <ToolLayout
      title="curl 转代码"
      description="从浏览器 Network 面板复制为 cURL，粘贴到这里直接生成各语言可运行的请求代码"
    >
      <Panel
        title="curl 命令"
        action={
          <div className="row">
            <Button variant="ghost" onClick={() => setCommand(SAMPLE)}>
              填入示例
            </Button>
            <Button variant="ghost" onClick={() => setCommand('')}>
              清空
            </Button>
          </div>
        }
      >
        <TextBox value={command} onChange={setCommand} rows={9} placeholder="curl 'https://api.example.com' -H 'accept: application/json'" />
        <div className={styles.options}>
          <Segmented
            value={target}
            onChange={setTarget}
            options={[
              { value: 'fetch', label: 'fetch' },
              { value: 'axios', label: 'axios' },
              { value: 'php', label: 'PHP cURL' },
              { value: 'python', label: 'Python' },
            ]}
          />
        </div>
        {result.error && <div className={styles.error}>✗ {result.error}</div>}
      </Panel>

      <Panel
        title="生成的代码"
        action={
          <Button
            disabled={!result.output}
            onClick={async () => {
              if (await copyText(result.output)) toast('已复制代码', 'success')
              else toast('复制失败', 'error')
            }}
          >
            复制
          </Button>
        }
      >
        <ResultBox value={result.output} rows={16} placeholder="生成的请求代码会显示在这里…" />
      </Panel>
    </ToolLayout>
  )
}
