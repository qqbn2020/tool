import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import FilePicker from '../../shared/components/FilePicker'
import { Button, Field, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { formatFileSize } from '../../shared/lib/file-size'
import { copyText } from '../../shared/lib/clipboard'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { protoToTs } from './proto'

const SAMPLE = `syntax = "proto3";

package acme.user.v1;

import "google/protobuf/timestamp.proto";

enum UserStatus {
  USER_STATUS_UNSPECIFIED = 0;
  USER_STATUS_ACTIVE = 1;
  USER_STATUS_BANNED = 2;
}

message Address {
  string province = 1;
  string city = 2;
  string detail = 3;
}

message User {
  int64 id = 1;
  string user_name = 2;
  string email = 3;
  repeated string tags = 4;
  Address address = 5;
  UserStatus status = 6;
  optional string nickname = 7;
  map<string, string> labels = 8;
  google.protobuf.Timestamp created_at = 9;

  message Preference {
    bool newsletter = 1;
    string locale = 2;
  }

  Preference preference = 10;

  oneof contact {
    string phone = 11;
    string wechat = 12;
  }
}
`

export default function ProtoToTsTool() {
  const [input, setInput] = useState(SAMPLE)
  const [camelCase, setCamelCase] = useState('on')
  const [enumStyle, setEnumStyle] = useState('enum')
  const [int64, setInt64] = useState('number')
  const [code, setCode] = useState('')
  const [warnings, setWarnings] = useState<string[]>([])
  const [stats, setStats] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()

  const generate = () => {
    setError('')
    try {
      if (!input.trim()) throw new Error('请先粘贴 .proto 源码')
      const result = protoToTs(input, {
        camelCase: camelCase === 'on',
        enumStyle: enumStyle as 'enum' | 'union',
        int64AsString: int64 === 'string',
      })
      setCode(result.code)
      setWarnings(result.warnings)
      setStats(`${result.syntax} · message ${result.messages} 个 · enum ${result.enums} 个${result.packageName ? ` · package ${result.packageName}` : ''}`)
      toast('已生成 TypeScript 类型', 'success')
    } catch (err) {
      setCode('')
      setWarnings([])
      setStats('')
      setError(err instanceof Error ? err.message : '生成失败')
    }
  }

  const load = async (files: File[]) => {
    const picked = files[0]
    if (!picked) return
    try {
      setInput(await picked.text())
      setCode('')
      setError('')
      setWarnings([])
      setStats(`已读取 ${picked.name}（${formatFileSize(picked.size)}）`)
    } catch {
      setError('文件读取失败')
    }
  }

  const copy = async () => {
    if (!code) return
    const ok = await copyText(code)
    toast(ok ? '已复制类型代码' : '复制失败，请手动选择', ok ? 'success' : 'error')
  }

  return (
    <ToolLayout title="Protobuf 转 TypeScript" description="把 .proto 定义转成可直接引用的 TS 接口，处理嵌套消息、oneof、map 与 well-known 类型">
      <Panel title=".proto 源码">
        <TextBox value={input} onChange={setInput} rows={14} placeholder="粘贴 .proto 内容" />
        <div style={{ marginTop: 12 }}>
          <FilePicker
            accept=".proto,text/plain"
            iconName="cube"
            label="导入 .proto 文件"
            hint="只读取本地文件，不上传"
            compact
            onFiles={(files) => void load(files)}
          />
        </div>
      </Panel>

      <Panel title="生成选项">
        <div className="grid2">
          <Field label="字段命名">
            <Select
              value={camelCase}
              onChange={setCamelCase}
              options={[
                { value: 'on', label: 'snake_case → camelCase' },
                { value: 'off', label: '保持原样（snake_case）' },
              ]}
            />
          </Field>
          <Field label="枚举风格">
            <Select
              value={enumStyle}
              onChange={setEnumStyle}
              options={[
                { value: 'enum', label: 'export enum（带数值）' },
                { value: 'union', label: '字面量联合类型' },
              ]}
            />
          </Field>
          <Field label="int64 映射">
            <Select
              value={int64}
              onChange={setInt64}
              options={[
                { value: 'number', label: 'number（注意超过 2^53 会失真）' },
                { value: 'string', label: 'string（推荐，配合 int64 精度）' },
              ]}
            />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <Button onClick={generate}>生成 TypeScript</Button>
          <Button variant="ghost" onClick={() => setInput(SAMPLE)}>填入示例</Button>
          <Button variant="ghost" onClick={() => void copy()} disabled={!code}>复制</Button>
          <Button
            variant="ghost"
            onClick={() => {
              if (!code) return
              downloadBlob(new Blob([code], { type: 'text/plain;charset=utf-8' }), 'proto-types.ts')
              toast('已导出 proto-types.ts', 'success')
            }}
            disabled={!code}
          >
            下载 .ts
          </Button>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
        {stats && <div className="faint" style={{ marginTop: 10, fontSize: 12 }}>{stats}</div>}
        {warnings.length > 0 && (
          <ul className="faint" style={{ marginTop: 8, paddingLeft: 18, fontSize: 12, lineHeight: 1.8 }}>
            {warnings.slice(0, 12).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="生成的类型">
        <ResultBox value={code} rows={18} placeholder="点「生成 TypeScript」后显示" />
      </Panel>

      <Panel title="支持范围与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>支持 message、嵌套 message、enum、oneof、map、repeated、optional、reserved、oneof 内字段；service / extend 会被忽略并提示。</li>
          <li>proto3 的 message 字段本身可缺省，因此统一生成 <span className="mono">?: T | undefined</span>；标量字段保持必填（与 proto3 默认值语义一致）。</li>
          <li>嵌套消息会拍平成 <span className="mono">OuterInner</span> 这种名字，注释里标注原始路径。</li>
          <li>只产出类型声明，不生成编解码代码；需要运行时请配合 protobufjs / ts-proto。</li>
          <li>跨文件引用的类型（没在本文件定义）会标注 <span className="mono">unknown</span> 并列出警告，避免生成错误的接口名。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
