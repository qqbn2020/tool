/**
 * Prisma schema → CREATE TABLE
 * 只解析 model / enum / type 定义；datasource、generator 会被跳过。
 */

export type SqlDialect = 'mysql' | 'postgres'

export interface PrismaOptions {
  dialect: SqlDialect
  /** 字符串默认长度（Prisma String 在 MySQL 下是 VARCHAR(191)） */
  stringLength: number
  /** 是否输出 DROP TABLE IF EXISTS */
  dropTable: boolean
}

export interface PrismaResult {
  code: string
  warnings: string[]
  stats: { tables: number; enums: number; columns: number; indexes: number; foreignKeys: number }
}

interface PrismaField {
  name: string
  type: string
  optional: boolean
  list: boolean
  isId: boolean
  unique: boolean
  map: string
  dbType: string
  default: string
  relation: string
}

interface PrismaModel {
  name: string
  dbName: string
  fields: PrismaField[]
  blockAttrs: string[]
}

interface PrismaEnum {
  name: string
  values: string[]
}

const SCALARS = new Set(['String', 'Int', 'BigInt', 'Float', 'Decimal', 'Boolean', 'DateTime', 'Json', 'Bytes'])

const quote = (name: string, dialect: SqlDialect) => (dialect === 'mysql' ? `\`${name}\`` : `"${name}"`)

/** 从 @attr(...) 里取出括号内的内容，支持嵌套括号 */
function readParen(text: string, start: number): { body: string; end: number } {
  let depth = 0
  let i = start
  let body = ''
  while (i < text.length) {
    const ch = text[i]
    if (ch === '(') {
      depth += 1
      if (depth === 1) {
        i += 1
        continue
      }
    } else if (ch === ')') {
      depth -= 1
      if (depth === 0) return { body, end: i + 1 }
    }
    if (depth >= 1) body += ch
    i += 1
  }
  return { body, end: i }
}

function parseAttrs(text: string): Map<string, string | true> {
  const attrs = new Map<string, string | true>()
  let i = 0
  while (i < text.length) {
    if (text[i] !== '@') {
      i += 1
      continue
    }
    let j = i + 1
    let name = '@'
    while (j < text.length && /[A-Za-z0-9_.]/.test(text[j])) {
      name += text[j]
      j += 1
    }
    if (name === '@') {
      i = j
      continue
    }
    if (text[j] === '(') {
      const { body, end } = readParen(text, j)
      attrs.set(name, body)
      i = end
    } else {
      attrs.set(name, true)
      i = j
    }
  }
  return attrs
}

function parseModelBlock(name: string, body: string, warnings: string[]): PrismaModel {
  const model: PrismaModel = { name, dbName: name, fields: [], blockAttrs: [] }
  const lines = body.split('\n')
  for (const rawLine of lines) {
    const line = rawLine.replace(/\/\/.*$/, '').trim()
    if (!line) continue
    if (line.startsWith('@@')) {
      model.blockAttrs.push(line)
      const mapMatch = line.match(/^@@map\(\s*"([^"]+)"\s*\)/)
      if (mapMatch) model.dbName = mapMatch[1]
      continue
    }
    const fieldMatch = line.match(/^([A-Za-z_]\w*)\s+([A-Za-z_][\w.]*)(\[\])?(\?)?\s*(.*)$/)
    if (!fieldMatch) {
      warnings.push(`model ${name}：无法解析的行「${line.slice(0, 40)}」，已跳过`)
      continue
    }
    const attrs = parseAttrs(fieldMatch[5] ?? '')
    const mapAttr = attrs.get('@map')
    const dbKey = [...attrs.keys()].find((key) => key.startsWith('@db.'))
    const dbAttr = dbKey ? dbKey.slice(4) + (typeof attrs.get(dbKey) === 'string' ? `(${attrs.get(dbKey)})` : '') : undefined
    const defaultAttr = attrs.get('@default')
    const relationAttr = attrs.get('@relation')
    model.fields.push({
      name: fieldMatch[1],
      type: fieldMatch[2],
      optional: Boolean(fieldMatch[4]),
      list: Boolean(fieldMatch[3]),
      isId: attrs.has('@id'),
      unique: attrs.has('@unique') || attrs.has('@id'),
      map: typeof mapAttr === 'string' ? mapAttr.replace(/^"|"$/g, '') : fieldMatch[1],
      dbType: dbAttr ?? '',
      default: typeof defaultAttr === 'string' ? defaultAttr : '',
      relation: typeof relationAttr === 'string' ? relationAttr : '',
    })
  }
  return model
}

export function parsePrisma(input: string, warnings: string[]): { models: PrismaModel[]; enums: PrismaEnum[] } {
  const models: PrismaModel[] = []
  const enums: PrismaEnum[] = []
  const text = input.replace(/\r\n?/g, '\n')
  const blockRe = /(^|\n)\s*(model|enum|type|view|datasource|generator)\s+([A-Za-z_]\w*)\s*\{/g
  let match: RegExpExecArray | null
  let lastIndex = 0
  while ((match = blockRe.exec(text))) {
    if (match.index < lastIndex) continue
    const keyword = match[2]
    const name = match[3]
    // 找到配对的 }
    let depth = 0
    let i = blockRe.lastIndex - 1
    let body = ''
    while (i < text.length) {
      const ch = text[i]
      if (ch === '{') {
        depth += 1
        if (depth === 1) {
          i += 1
          continue
        }
      } else if (ch === '}') {
        depth -= 1
        if (depth === 0) {
          i += 1
          break
        }
      }
      if (depth >= 1) body += ch
      i += 1
    }
    lastIndex = i
    blockRe.lastIndex = i
    if (keyword === 'model' || keyword === 'view') {
      models.push(parseModelBlock(name, body, warnings))
    } else if (keyword === 'enum' && name) {
      const values = body
        .split('\n')
        .map((line) => line.replace(/\/\/.*$/, '').trim())
        .filter((line) => line && !line.startsWith('@@'))
        .map((line) => line.split(/\s+/)[0])
      enums.push({ name, values })
    } else if (keyword === 'type') {
      warnings.push(`type ${name} 是 Prisma 的复合类型，数据库无对应结构，已跳过`)
    }
  }
  if (!models.length) throw new Error('没有解析到 model，请粘贴完整的 schema.prisma 内容（model X { … }）')
  return { models, enums }
}

const MYSQL_INT: Record<string, string> = {
  Int: 'INT',
  BigInt: 'BIGINT',
}

function columnType(field: PrismaField, options: PrismaOptions, enums: Set<string>, warnings: string[]): string {
  const dialect = options.dialect
  const db = field.dbType
  if (field.list) {
    warnings.push(`字段 ${field.name} 是 ${field.type}[] 数组，MySQL/PostgreSQL 都存不了标量数组，已按 JSON 处理`)
    return dialect === 'mysql' ? 'JSON' : 'JSONB'
  }
  if (db) {
    // @db.VarChar(64) / @db.Decimal(10, 2) / @db.Text
    const match = db.match(/^([A-Za-z]+)(?:\(([^)]*)\))?$/)
    if (match) {
      const base = match[1].toUpperCase()
      const args = match[2]
      return args ? `${base}(${args})` : base
    }
    return db.toUpperCase()
  }
  if (enums.has(field.type)) return dialect === 'mysql' ? 'ENUM' : field.type.toUpperCase()
  switch (field.type) {
    case 'String':
      return dialect === 'mysql' ? `VARCHAR(${options.stringLength})` : 'TEXT'
    case 'Int':
      return dialect === 'mysql' ? MYSQL_INT.Int : 'INTEGER'
    case 'BigInt':
      return dialect === 'mysql' ? MYSQL_INT.BigInt : 'BIGINT'
    case 'Float':
      return dialect === 'mysql' ? 'DOUBLE' : 'DOUBLE PRECISION'
    case 'Decimal':
      return dialect === 'mysql' ? 'DECIMAL(65, 30)' : 'DECIMAL(65, 30)'
    case 'Boolean':
      return dialect === 'mysql' ? 'TINYINT(1)' : 'BOOLEAN'
    case 'DateTime':
      return dialect === 'mysql' ? 'DATETIME(3)' : 'TIMESTAMP(3)'
    case 'Json':
      return dialect === 'mysql' ? 'JSON' : 'JSONB'
    case 'Bytes':
      return dialect === 'mysql' ? 'LONGBLOB' : 'BYTEA'
    default:
      warnings.push(`字段 ${field.name} 的类型 ${field.type} 不认识，已按 TEXT 处理`)
      return dialect === 'mysql' ? 'TEXT' : 'TEXT'
  }
}

function defaultValue(field: PrismaField, dialect: SqlDialect, enums: Set<string>, warnings: string[]): string | null {
  const raw = field.default.trim()
  if (!raw) return null
  if (raw === 'now()') return dialect === 'mysql' ? 'CURRENT_TIMESTAMP(3)' : 'CURRENT_TIMESTAMP'
  if (/^dbgenerated\(/i.test(raw)) {
    const inner = raw.replace(/^dbgenerated\(\s*"?/i, '').replace(/"?\s*\)$/, '')
    return inner
  }
  if (raw === 'true') return dialect === 'mysql' ? '1' : 'TRUE'
  if (raw === 'false') return dialect === 'mysql' ? '0' : 'FALSE'
  if (/^-?\d+(\.\d+)?$/.test(raw)) return raw
  if (/^".*"$/.test(raw)) return `'${raw.slice(1, -1).replace(/'/g, "''")}'`
  if (/^\[/.test(raw)) {
    warnings.push(`字段 ${field.name} 的默认值是数组 ${raw}，已忽略默认值`)
    return null
  }
  if (/^[A-Za-z_]\w*(\.\w+)?$/ .test(raw) && enums.has(field.type)) return `'${raw}'`
  if (/^(cuid|uuid|nanoid|ulid)\(\)$/.test(raw)) {
    warnings.push(`字段 ${field.name} 的默认值 ${raw} 由 Prisma Client 在应用层生成，SQL 里没有等价物，已省略（需要的话在应用层补）`)
    return null
  }
  if (/^auto\(\)$/.test(raw)) return null
  warnings.push(`字段 ${field.name} 的默认值「${raw}」无法翻译，已省略`)
  return null
}

export function prismaToDdl(input: string, options: PrismaOptions): PrismaResult {
  const warnings: string[] = []
  const { models, enums } = parsePrisma(input, warnings)
  const enumSet = new Set(enums.map((item) => item.name))
  const enumValues = new Map(enums.map((item) => [item.name, item.values]))
  const stats = { tables: models.length, enums: enums.length, columns: 0, indexes: 0, foreignKeys: 0 }
  const blocks: string[] = []

  if (options.dialect === 'postgres' && enums.length) {
    blocks.push(
      enums
        .map((item) => `CREATE TYPE ${quote(item.name.toLowerCase(), 'postgres')} AS ENUM (${item.values.map((value) => `'${value}'`).join(', ')});`)
        .join('\n'),
    )
  }

  for (const model of models) {
    const table = quote(model.dbName, options.dialect)
    const columns: string[] = []
    const constraints: string[] = []
    const pkFields = model.fields.filter((field) => field.isId)
    let blockPk: string[] = []
    const blockUniques: string[][] = []
    const blockIndexes: string[][] = []

    for (const attr of model.blockAttrs) {
      const pkMatch = attr.match(/^@@id\(\s*\[([^\]]*)\]/)
      if (pkMatch) {
        blockPk = pkMatch[1].split(',').map((item) => item.trim().split('(')[0].trim()).filter(Boolean)
        continue
      }
      const uniqueMatch = attr.match(/^@@unique\(\s*\[([^\]]*)\]/)
      if (uniqueMatch) {
        blockUniques.push(uniqueMatch[1].split(',').map((item) => item.trim().split('(')[0].trim()).filter(Boolean))
        continue
      }
      const indexMatch = attr.match(/^@@index\(\s*\[([^\]]*)\]/)
      if (indexMatch) {
        blockIndexes.push(indexMatch[1].split(',').map((item) => item.trim().split('(')[0].trim()).filter(Boolean))
        continue
      }
      if (/^@@(map|schema|ignore)/.test(attr)) continue
      warnings.push(`model ${model.name}：暂不支持的表级属性 ${attr.slice(0, 30)}`)
    }

    const fieldByName = new Map(model.fields.map((field) => [field.name, field]))

    /** 关系字段上的 @relation(fields:, references:) 生成外键约束 */
    const emitForeignKey = (field: PrismaField) => {
      if (!field.relation || !/fields\s*:/.test(field.relation)) return
      const fkFields = field.relation.match(/fields\s*:\s*\[([^\]]*)\]/)?.[1]
      const refs = field.relation.match(/references\s*:\s*\[([^\]]*)\]/)?.[1]
      if (!fkFields || !refs) return
      const onDelete = field.relation.match(/onDelete\s*:\s*([A-Za-z]+)/)?.[1]
      const onUpdate = field.relation.match(/onUpdate\s*:\s*([A-Za-z]+)/)?.[1]
      const target = models.find((item) => item.name === field.type)
      if (!target) {
        warnings.push(`${model.name}.${field.name} 指向的 model ${field.type} 不在文件里，已跳过外键`)
        return
      }
      const localCols = fkFields.split(',').map((item) => item.trim()).filter(Boolean)
      const refCols = refs.split(',').map((item) => item.trim()).filter(Boolean)
      const localMapped = localCols.map((name) => fieldByName.get(name)?.map ?? name)
      const refMapped = refCols.map((name) => target.fields.find((item) => item.name === name)?.map ?? name)
      const action = (value?: string) =>
        value === 'Cascade'
          ? 'CASCADE'
          : value === 'SetNull'
            ? 'SET NULL'
            : value === 'Restrict'
              ? 'RESTRICT'
              : value === 'NoAction'
                ? 'NO ACTION'
                : value === 'SetDefault'
                  ? 'SET DEFAULT'
                  : null
      const clauses = [
        `FOREIGN KEY (${localMapped.map((name) => quote(name, options.dialect)).join(', ')})`,
        `REFERENCES ${quote(target.dbName, options.dialect)} (${refMapped.map((name) => quote(name, options.dialect)).join(', ')})`,
      ]
      const del = action(onDelete)
      const upd = action(onUpdate)
      if (del) clauses.push(`ON DELETE ${del}`)
      if (upd) clauses.push(`ON UPDATE ${upd}`)
      constraints.push(clauses.join(' '))
      stats.foreignKeys += 1
    }

    for (const field of model.fields) {
      // 纯关系字段（虚拟，不落库），但要处理外键
      if (!SCALARS.has(field.type) && !enumSet.has(field.type)) {
        if (field.relation) emitForeignKey(field)
        else warnings.push(`字段 ${model.name}.${field.name} 是 ${field.type} 关联字段，数据库里没有对应列，已跳过`)
        continue
      }
      stats.columns += 1
      const isAuto = /^autoincrement\(\)$/.test(field.default)
      let type = columnType(field, options, enumSet, warnings)
      const pieces = [quote(field.map, options.dialect)]
      if (isAuto && options.dialect === 'postgres') {
        type = field.type === 'BigInt' ? 'BIGSERIAL' : 'SERIAL'
      }
      pieces.push(type)
      if (enumSet.has(field.type) && options.dialect === 'mysql') {
        const values = enumValues.get(field.type) ?? []
        pieces[1] = `ENUM(${values.map((value) => `'${value}'`).join(', ')})`
      }
      if (isAuto && options.dialect === 'mysql') {
        // AUTO_INCREMENT 必须跟在类型后面
        pieces.push('NOT NULL AUTO_INCREMENT')
      } else if (!field.optional) {
        pieces.push('NOT NULL')
      }
      if (!isAuto) {
        const def = defaultValue(field, options.dialect, enumSet, warnings)
        if (def !== null) pieces.push(`DEFAULT ${def}`)
      }
      if (field.unique && !field.isId && pkFields.length <= 1 && !blockPk.length) {
        const constraintName = `${model.dbName}_${field.map}_key`
        constraints.push(
          options.dialect === 'mysql'
            ? `UNIQUE KEY ${quote(constraintName, 'mysql')} (${quote(field.map, 'mysql')})`
            : `CONSTRAINT ${quote(constraintName, 'postgres')} UNIQUE (${quote(field.map, 'postgres')})`,
        )
      }
      columns.push(`  ${pieces.join(' ')}`)
      // 关系字段上的外键（与列同名的 scalar 字段在上面的分支已经处理）
      emitForeignKey(field)
    }

    const columnMap = (name: string) => fieldByName.get(name)?.map ?? name
    if (pkFields.length === 1 && !blockPk.length) {
      constraints.unshift(`PRIMARY KEY (${quote(pkFields[0].map, options.dialect)})`)
    } else if (pkFields.length > 1 || blockPk.length) {
      const names = blockPk.length ? blockPk : pkFields.map((field) => field.name)
      constraints.unshift(`PRIMARY KEY (${names.map((name) => quote(columnMap(name), options.dialect)).join(', ')})`)
    }
    blockUniques.forEach((cols) => {
      stats.indexes += 1
      const constraintName = `${model.dbName}_${cols.map(columnMap).join('_')}_key`
      const colList = cols.map((name) => quote(columnMap(name), options.dialect)).join(', ')
      constraints.push(
        options.dialect === 'mysql'
          ? `UNIQUE KEY ${quote(constraintName, 'mysql')} (${colList})`
          : `CONSTRAINT ${quote(constraintName, 'postgres')} UNIQUE (${colList})`,
      )
    })
    const extraIndexes: string[] = []
    blockIndexes.forEach((cols) => {
      stats.indexes += 1
      const indexName = `${model.dbName}_${cols.map(columnMap).join('_')}_idx`
      const colList = cols.map((name) => quote(columnMap(name), options.dialect)).join(', ')
      if (options.dialect === 'mysql') {
        constraints.push(`KEY ${quote(indexName, options.dialect)} (${colList})`)
      } else {
        extraIndexes.push(`CREATE INDEX ${quote(indexName, 'postgres')} ON ${table} (${colList});`)
      }
    })

    const suffix =
      options.dialect === 'mysql' ? '\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;' : '\n);'
    const head = options.dropTable ? `DROP TABLE IF EXISTS ${table};\n` : ''
    if (!columns.length) throw new Error(`model ${model.name} 里没有解析出任何列，请检查字段定义（每行形如 id Int @id）`)
    blocks.push(`${head}CREATE TABLE ${table} (\n${[...columns, ...constraints.map((item) => `  ${item}`)].join(',\n')}${suffix}`)
    if (extraIndexes.length) blocks.push(extraIndexes.join('\n'))
  }

  return { code: `${blocks.join('\n\n')}\n`, warnings: [...new Set(warnings)], stats }
}
