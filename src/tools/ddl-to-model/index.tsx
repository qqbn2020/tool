import { useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { ddlToModels } from './ddl'

const SAMPLE = `CREATE TABLE \`users\` (
  \`id\` bigint unsigned NOT NULL AUTO_INCREMENT,
  \`name\` varchar(64) NOT NULL COMMENT '昵称',
  \`email\` varchar(128) NOT NULL,
  \`is_admin\` tinyint(1) NOT NULL DEFAULT 0,
  \`balance\` decimal(10,2) NOT NULL DEFAULT 0.00,
  \`level\` enum('bronze','silver','gold') NOT NULL DEFAULT 'bronze',
  \`meta\` json DEFAULT NULL,
  \`last_login_at\` datetime DEFAULT NULL,
  \`created_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_email\` (\`email\`),
  KEY \`idx_level\` (\`level\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

CREATE TABLE \`orders\` (
  \`id\` bigint unsigned NOT NULL AUTO_INCREMENT,
  \`user_id\` bigint unsigned NOT NULL,
  \`order_no\` char(20) NOT NULL,
  \`amount\` decimal(12,2) NOT NULL,
  \`status\` varchar(20) NOT NULL DEFAULT 'pending',
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`uk_order_no\` (\`order_no\`),
  KEY \`idx_user\` (\`user_id\`)
) ENGINE=InnoDB COMMENT='订单表';`

export default function DdlToModelTool() {
  const [input, setInput] = useState(SAMPLE)
  const [target, setTarget] = useState('prisma')
  const [namespace, setNamespace] = useState('App\\Models')
  const [camelCase, setCamelCase] = useState('off')
  const [code, setCode] = useState('')
  const [warnings, setWarnings] = useState<string[]>([])
  const [summary, setSummary] = useState('')
  const [error, setError] = useState('')
  const toast = useToast()

  const generate = () => {
    setError('')
    try {
      const result = ddlToModels(input, {
        target: target as 'eloquent' | 'prisma' | 'typeorm',
        namespace: namespace.trim(),
        camel: camelCase === 'on',
      })
      setCode(result.code)
      setWarnings(result.warnings)
      setSummary(result.tables.map((table) => `${table.name}（${table.columns.length} 列）`).join(' · '))
      toast(`已生成 ${result.tables.length} 个模型`, 'success')
    } catch (err) {
      setCode('')
      setWarnings([])
      setSummary('')
      setError(err instanceof Error ? err.message : '生成失败')
    }
  }

  const suffix = target === 'eloquent' ? 'php' : target === 'prisma' ? 'prisma' : 'entity.ts'

  return (
    <ToolLayout title="建表 SQL 转 ORM 模型" description="把 CREATE TABLE 一次性变成 Eloquent 模型 / Prisma model / TypeORM 实体，类型、默认值、注释、索引都带上">
      <Panel title="建表语句">
        <TextBox value={input} onChange={setInput} rows={14} placeholder="粘贴一条或多条 CREATE TABLE" />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="目标 ORM">
            <Select
              value={target}
              onChange={setTarget}
              options={[
                { value: 'prisma', label: 'Prisma model' },
                { value: 'eloquent', label: 'Laravel Eloquent' },
                { value: 'typeorm', label: 'TypeORM 实体' },
              ]}
            />
          </Field>
          <Field label="字段命名">
            <Select
              value={camelCase}
              onChange={setCamelCase}
              options={[
                { value: 'off', label: '保持数据库列名' },
                { value: 'on', label: '转成驼峰属性' },
              ]}
            />
          </Field>
          {target === 'eloquent' && (
            <Field label="命名空间">
              <Input value={namespace} onChange={setNamespace} placeholder="App\Models" />
            </Field>
          )}
        </div>
        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <Button onClick={generate}>生成模型</Button>
          <Button variant="ghost" onClick={() => setInput(SAMPLE)}>填入示例</Button>
        </div>
        {error && <div style={{ marginTop: 10, fontSize: 12, color: 'var(--danger)' }}>{error}</div>}
        {summary && <div className="faint" style={{ marginTop: 10, fontSize: 12 }}>解析到：{summary}</div>}
        {warnings.length > 0 && (
          <ul className="faint" style={{ marginTop: 8, paddingLeft: 18, fontSize: 12, lineHeight: 1.8 }}>
            {warnings.map((item) => <li key={item}>{item}</li>)}
          </ul>
        )}
      </Panel>

      <Panel
        title="生成的模型"
        action={
          <div className="row">
            <Button
              variant="ghost"
              disabled={!code}
              onClick={async () => {
                const ok = await copyText(code)
                toast(ok ? '已复制' : '复制失败', ok ? 'success' : 'error')
              }}
            >
              复制
            </Button>
            <Button
              variant="ghost"
              disabled={!code}
              onClick={() => {
                downloadBlob(new Blob([code], { type: 'text/plain;charset=utf-8' }), `models.${suffix}`)
                toast('已导出文件', 'success')
              }}
            >
              下载 .{suffix}
            </Button>
          </div>
        }
      >
        <ResultBox value={code} rows={22} placeholder="点「生成模型」后显示" />
      </Panel>

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>按 MySQL 常见 DDL 解析：列类型、<span className="mono">NOT NULL</span>、<span className="mono">AUTO_INCREMENT</span>、<span className="mono">DEFAULT</span>、<span className="mono">COMMENT</span>、表级主键、唯一键、普通索引。</li>
          <li>Eloquent 会生成 <span className="mono">$table / $primaryKey / $fillable / $casts</span>，没有 created_at 与 updated_at 时自动关闭 <span className="mono">$timestamps</span>。</li>
          <li>Prisma 会把 varchar 长度、decimal 精度、注释（<span className="mono">///</span>）、复合主键、唯一索引、普通索引都映射出来；枚举列暂按 String 处理。</li>
          <li>TypeORM 生成 <span className="mono">@Entity / @Column / @PrimaryGeneratedColumn</span>，枚举列会生成 <span className="mono">type: 'enum'</span> 与候选值。</li>
          <li>外键约束、触发器、分区、CHECK 约束不生成；表名到类名按「去复数 + 首字母大写」粗略推测，生成后请核对。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
