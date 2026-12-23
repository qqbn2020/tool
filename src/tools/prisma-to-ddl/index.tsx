import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Button, Field, Input, ResultBox, Select, TextBox } from '../../shared/components/Controls'
import { useToast } from '../../shared/components/Toast'
import { copyText } from '../../shared/lib/clipboard'
import { downloadBlob } from '../../shared/lib/file-crypto'
import { prismaToDdl, type SqlDialect } from './prisma'

const SAMPLE = `generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

enum Role {
  USER
  ADMIN
}

model User {
  id        Int      @id @default(autoincrement())
  email     String   @unique @db.VarChar(128)
  name      String?  @db.VarChar(64)
  role      Role     @default(USER)
  balance   Decimal  @default(0) @db.Decimal(10, 2)
  meta      Json?
  posts     Post[]
  createdAt DateTime @default(now()) @map("created_at")

  @@map("users")
}

model Post {
  id       Int     @id @default(autoincrement())
  title    String  @db.VarChar(200)
  body     String?
  authorId Int     @map("author_id")
  author   User    @relation(fields: [authorId], references: [id], onDelete: Cascade)
  tags     String[]

  @@index([authorId])
  @@unique([title, authorId])
}`

export default function PrismaToDdlTool() {
  const [source, setSource] = useState(SAMPLE)
  const [dialect, setDialect] = useState<SqlDialect>('mysql')
  const [stringLength, setStringLength] = useState('191')
  const [dropTable, setDropTable] = useState(true)
  const toast = useToast()

  const result = useMemo(() => {
    try {
      const length = Number(stringLength)
      return {
        ok: true as const,
        ...prismaToDdl(source, {
          dialect,
          stringLength: Number.isFinite(length) && length >= 1 && length <= 65535 ? Math.floor(length) : 191,
          dropTable,
        }),
      }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : '解析失败' }
    }
  }, [source, dialect, stringLength, dropTable])

  const copy = async () => {
    if (!result.ok) return
    const ok = await copyText(result.code)
    toast(ok ? '已复制 SQL' : '复制失败', ok ? 'success' : 'error')
  }

  const download = () => {
    if (!result.ok) return
    downloadBlob(new Blob([result.code], { type: 'text/plain;charset=utf-8' }), `schema.${dialect === 'mysql' ? 'mysql' : 'pg'}.sql`)
  }

  return (
    <ToolLayout title="Prisma Schema 转建表 SQL" description="把 schema.prisma 转成可执行的 CREATE TABLE，支持 MySQL 与 PostgreSQL 两种方言">
      <Panel
        title="schema.prisma"
        action={
          <Button variant="ghost" onClick={() => setSource(SAMPLE)}>
            填入示例
          </Button>
        }
      >
        <TextBox value={source} onChange={setSource} rows={16} placeholder="model User { id Int @id }" />
        <div className="grid2" style={{ marginTop: 12 }}>
          <Field label="SQL 方言">
            <Select
              value={dialect}
              onChange={(value) => setDialect(value as SqlDialect)}
              options={[
                { value: 'mysql', label: 'MySQL / MariaDB' },
                { value: 'postgres', label: 'PostgreSQL' },
              ]}
            />
          </Field>
          <Field label="String 默认长度" hint="Prisma 在 MySQL 下默认 VARCHAR(191)；PostgreSQL 用 TEXT 不看这个值">
            <Input value={stringLength} onChange={setStringLength} placeholder="191" ariaLabel="字符串长度" />
          </Field>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <Select
            value={dropTable ? 'yes' : 'no'}
            onChange={(value) => setDropTable(value === 'yes')}
            options={[
              { value: 'yes', label: '带 DROP TABLE IF EXISTS' },
              { value: 'no', label: '只输出 CREATE TABLE' },
            ]}
            ariaLabel="是否 DROP"
            grow={false}
          />
        </div>
      </Panel>

      {result.ok ? (
        <Panel
          title="建表 SQL"
          action={
            <div className="row">
              <Button variant="ghost" onClick={() => void copy()}>
                复制
              </Button>
              <Button variant="ghost" onClick={download}>
                下载 .sql
              </Button>
            </div>
          }
        >
          <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <span className="chip">{result.stats.tables} 张表</span>
            <span className="chip">{result.stats.columns} 列</span>
            <span className="chip">{result.stats.enums} 个 enum</span>
            <span className="chip">{result.stats.indexes} 个索引</span>
            <span className="chip">{result.stats.foreignKeys} 个外键</span>
          </div>
          <ResultBox value={result.code} rows={22} />
          {result.warnings.length > 0 && (
            <ul className="faint" style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.8 }}>
              {result.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}
        </Panel>
      ) : (
        <Panel title="解析出错">
          <div style={{ color: 'var(--danger)', fontSize: 13 }}>{result.error}</div>
        </Panel>
      )}

      <Panel title="说明与边界">
        <ul className="faint" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9, fontSize: 13 }}>
          <li>解析 model / enum / view；datasource、generator、type（复合类型）会被跳过或提示。</li>
          <li>列名与表名会按 <span className="mono">@map</span> / <span className="mono">@@map</span> 还原；没有 map 就直接用字段名。</li>
          <li>MySQL 的枚举写成内联 <span className="mono">ENUM(...)</span>；PostgreSQL 会先输出 <span className="mono">CREATE TYPE ... AS ENUM</span>。</li>
          <li>自增：MySQL 用 <span className="mono">AUTO_INCREMENT</span>，PostgreSQL 用 <span className="mono">SERIAL / BIGSERIAL</span>。</li>
          <li>关系字段：只有带 <span className="mono">@relation(fields:, references:)</span> 的一侧生成外键，另一侧虚拟字段会被跳过；<span className="mono">onDelete/onUpdate</span> 支持 Cascade / SetNull / Restrict / NoAction。</li>
          <li>数组字段（<span className="mono">String[]</span>）在两种数据库里都没有标量数组列，统一按 JSON 生成并提示。</li>
          <li><span className="mono">cuid() / uuid() / nanoid()</span> 这类默认值由 Prisma Client 在应用层生成，SQL 无等价物，会省略并提示。</li>
          <li>不生成 <span className="mono">_prisma_migrations</span>，也不处理 <span className="mono">@ignore</span>、多 schema（PostgreSQL schema）与分区表。</li>
        </ul>
      </Panel>
    </ToolLayout>
  )
}
