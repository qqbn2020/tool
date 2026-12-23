/**
 * CREATE TABLE → Eloquent / Prisma / TypeORM 模型
 * 支持 MySQL 常见列定义、NOT NULL、AUTO_INCREMENT、DEFAULT、COMMENT、
 * 主键（列内或表级）、唯一键、普通索引；非 MySQL 方言的关键字会尽量兼容，认不出就提示。
 */

export type ModelTarget = 'eloquent' | 'prisma' | 'typeorm'

export interface ColumnDef {
  name: string
  rawType: string
  baseType: string
  length?: string
  nullable: boolean
  autoIncrement: boolean
  primary: boolean
  unique: boolean
  default?: string
  comment?: string
  enumValues?: string[]
}

export interface TableDef {
  name: string
  columns: ColumnDef[]
  primaryKey: string[]
  uniques: string[][]
  indexes: Array<{ name?: string; columns: string[] }>
  comment?: string
}

export interface DdlResult {
  code: string
  warnings: string[]
  tables: TableDef[]
}

const splitStatements = (sql: string): string[] => {
  const parts: string[] = []
  let buffer = ''
  let quote: string | null = null
  for (let index = 0; index < sql.length; index += 1) {
    const char = sql[index]
    if (quote) {
      buffer += char
      if (char === quote && sql[index - 1] !== '\\') quote = null
      continue
    }
    if (char === "'" || char === '"' || char === '`') {
      quote = char
      buffer += char
      continue
    }
    if (char === ';') {
      if (buffer.trim()) parts.push(buffer.trim())
      buffer = ''
      continue
    }
    buffer += char
  }
  if (buffer.trim()) parts.push(buffer.trim())
  return parts
}

const splitTopLevel = (text: string): string[] => {
  const parts: string[] = []
  let depth = 0
  let quote: string | null = null
  let buffer = ''
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    if (quote) {
      buffer += char
      if (char === quote && text[index - 1] !== '\\') quote = null
      continue
    }
    if (char === "'" || char === '"' || char === '`') {
      quote = char
      buffer += char
      continue
    }
    if (char === '(') depth += 1
    if (char === ')') depth -= 1
    if (char === ',' && depth === 0) {
      parts.push(buffer.trim())
      buffer = ''
      continue
    }
    buffer += char
  }
  if (buffer.trim()) parts.push(buffer.trim())
  return parts
}

const cleanName = (text: string) => text.trim().replace(/[`"[\]]/g, '')

const normalizeBaseType = (raw: string): string => {
  const match = raw.toLowerCase().match(/^([a-z]+)/)
  return match ? match[1] : raw.toLowerCase()
}

const parseColumn = (definition: string): ColumnDef | null => {
  const def = definition.trim()
  if (!def) return null
  if (/^(primary\s+key|unique(\s+key|\s+index)?|key|index|constraint|foreign\s+key|fulltext|spatial)\b/i.test(def)) return null
  const nameMatch = def.match(/^([`"\w]+)\s+([\s\S]+)$/)
  if (!nameMatch) return null
  const name = cleanName(nameMatch[1])
  const rest = nameMatch[2].trim()

  const typeMatch = rest.match(/^(double\s+precision|character\s+varying|timestamp(?:\(\d+\))?\s+with(?:out)?\s+time\s+zone|[A-Za-z]+)(\([^)]*\))?((?:\s+(?:unsigned|zerofill|character\s+set\s+\w+|collate\s+\w+))*)/i)
  if (!typeMatch) return null
  const typeName = typeMatch[1].toLowerCase()
  const length = typeMatch[2] ? typeMatch[2].slice(1, -1).trim() : undefined
  const baseType = normalizeBaseType(typeName)

  const attributes = rest.slice(typeMatch[0].length)
  const enumValues =
    baseType === 'enum' && length
      ? splitTopLevel(length).map((item) => item.trim().replace(/^'|'$/g, ''))
      : undefined

  const defaultMatch = attributes.match(/default\s+('(?:[^'\\]|\\.)*'|[\w.()+-]+)/i)
  const commentMatch = attributes.match(/comment\s+'((?:[^'\\]|\\.)*)'/i)

  return {
    name,
    rawType: `${typeName}${length ? `(${length})` : ''}`,
    baseType,
    length,
    nullable: !/not\s+null/i.test(attributes),
    autoIncrement: /auto_increment/i.test(attributes),
    primary: /primary\s+key/i.test(attributes),
    unique: /\bunique\b/i.test(attributes),
    default: defaultMatch ? defaultMatch[1] : undefined,
    comment: commentMatch ? commentMatch[1].replace(/\\'/g, "'") : undefined,
    enumValues,
  }
}

export function parseDdl(input: string, warnings: string[]): TableDef[] {
  const sql = input.replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ')
  const statements = splitStatements(sql).filter((statement) => /create\s+table/i.test(statement))
  if (!statements.length) throw new Error('没有找到 CREATE TABLE 语句')

  return statements.map((statement) => {
    const head = statement.match(/create\s+table\s+(?:if\s+not\s+exists\s+)?([`"\w.]+)\s*\(([\s\S]*)\)\s*([\s\S]*)$/i)
    if (!head) throw new Error('CREATE TABLE 结构解析失败，请检查括号是否配对')
    const name = cleanName(head[1]).split('.').pop() ?? cleanName(head[1])
    const body = head[2]
    const tail = head[3] ?? ''

    const columns: ColumnDef[] = []
    const primaryKey: string[] = []
    const uniques: string[][] = []
    const indexes: Array<{ name?: string; columns: string[] }> = []

    splitTopLevel(body).forEach((item) => {
      const trimmed = item.trim()
      if (!trimmed) return
      const pkMatch = trimmed.match(/^(?:constraint\s+[`"\w]+\s+)?primary\s+key\s*\(([^)]*)\)/i)
      if (pkMatch) {
        primaryKey.push(...splitTopLevel(pkMatch[1]).map(cleanName))
        return
      }
      const uniqueMatch = trimmed.match(/^(?:constraint\s+[`"\w]+\s+)?unique(?:\s+(?:key|index))?\s*(?:[`"\w]+\s*)?\(([^)]*)\)/i)
      if (uniqueMatch) {
        uniques.push(splitTopLevel(uniqueMatch[1]).map(cleanName))
        return
      }
      const indexMatch = trimmed.match(/^(?:key|index)\s*(?:[`"\w]+\s*)?\(([^)]*)\)/i)
      if (indexMatch) {
        const indexName = trimmed.match(/^(?:key|index)\s+([`"\w]+)/i)
        indexes.push({ name: indexName ? cleanName(indexName[1]) : undefined, columns: splitTopLevel(indexMatch[1]).map(cleanName) })
        return
      }
      if (/^constraint\b/i.test(trimmed) && /foreign\s+key/i.test(trimmed)) {
        warnings.push(`表 ${name} 的外键约束已忽略（模型层通常不声明外键）`)
        return
      }
      const column = parseColumn(trimmed)
      if (!column) {
        warnings.push(`表 ${name} 里有一行无法识别，已跳过：${trimmed.slice(0, 60)}`)
        return
      }
      columns.push(column)
    })

    if (!primaryKey.length) columns.filter((column) => column.primary).forEach((column) => primaryKey.push(column.name))
    columns.filter((column) => column.unique).forEach((column) => uniques.push([column.name]))
    if (!columns.length) warnings.push(`表 ${name} 没有解析到任何列`)

    const commentMatch = tail.match(/comment\s*=?\s*'((?:[^'\\]|\\.)*)'/i)
    if (/engine\s*=/i.test(tail)) {
      const engine = tail.match(/engine\s*=\s*(\w+)/i)
      if (engine && !/innodb/i.test(engine[1])) warnings.push(`表 ${name} 使用 ${engine[1]} 引擎，默认按 InnoDB 处理`)
    }

    return { name, columns, primaryKey, uniques, indexes, comment: commentMatch ? commentMatch[1] : undefined }
  })
}

const studly = (text: string): string =>
  text
    .split(/[_\-\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')

const singular = (name: string): string => {
  if (name.endsWith('ies')) return `${name.slice(0, -3)}y`
  if (name.endsWith('ses')) return name.slice(0, -2)
  if (name.endsWith('s') && !name.endsWith('ss')) return name.slice(0, -1)
  return name
}

const camel = (text: string): string => {
  const parts = text.split(/[_\-\s]+/).filter(Boolean)
  if (!parts.length) return text
  return parts[0] + parts.slice(1).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join('')
}

const PRISMA_TYPES: Record<string, string> = {
  int: 'Int',
  integer: 'Int',
  tinyint: 'Int',
  smallint: 'Int',
  mediumint: 'Int',
  bigint: 'BigInt',
  decimal: 'Decimal',
  numeric: 'Decimal',
  float: 'Float',
  double: 'Float',
  real: 'Float',
  boolean: 'Boolean',
  bool: 'Boolean',
  varchar: 'String',
  char: 'String',
  text: 'String',
  tinytext: 'String',
  mediumtext: 'String',
  longtext: 'String',
  json: 'Json',
  jsonb: 'Json',
  date: 'DateTime',
  datetime: 'DateTime',
  timestamp: 'DateTime',
  time: 'String',
  blob: 'Bytes',
  binary: 'Bytes',
  varbinary: 'Bytes',
  uuid: 'String',
  enum: 'String',
}

const TS_TYPES: Record<string, string> = {
  int: 'number',
  integer: 'number',
  tinyint: 'number',
  smallint: 'number',
  mediumint: 'number',
  bigint: 'string',
  decimal: 'string',
  numeric: 'string',
  float: 'number',
  double: 'number',
  real: 'number',
  boolean: 'boolean',
  bool: 'boolean',
  varchar: 'string',
  char: 'string',
  text: 'string',
  tinytext: 'string',
  mediumtext: 'string',
  longtext: 'string',
  json: 'Record<string, unknown>',
  jsonb: 'Record<string, unknown>',
  date: 'Date',
  datetime: 'Date',
  timestamp: 'Date',
  time: 'string',
  blob: 'Buffer',
  binary: 'Buffer',
  varbinary: 'Buffer',
  uuid: 'string',
  enum: 'string',
}

const phpCast = (column: ColumnDef): string | null => {
  const type = column.baseType
  if (['int', 'integer', 'tinyint', 'smallint', 'mediumint', 'bigint'].includes(type)) {
    if (type === 'tinyint' && column.length === '1') return 'boolean'
    return 'integer'
  }
  if (['float', 'double', 'real'].includes(type)) return 'float'
  if (['decimal', 'numeric'].includes(type)) {
    const scale = column.length?.split(',')[1]?.trim()
    return scale ? `decimal:${scale}` : 'decimal'
  }
  if (['boolean', 'bool'].includes(type)) return 'boolean'
  if (['json', 'jsonb'].includes(type)) return 'array'
  if (['date', 'datetime', 'timestamp'].includes(type)) return 'datetime'
  return null
}

const emitEloquent = (table: TableDef, options: { namespace: string; camel: boolean }, warnings: string[]): string => {
  const className = studly(singular(table.name))
  const pk = table.primaryKey[0] ?? 'id'
  const hasTimestamps = table.columns.some((column) => column.name === 'created_at') && table.columns.some((column) => column.name === 'updated_at')
  const fillable = table.columns
    .filter((column) => column.name !== pk && !column.autoIncrement && !(hasTimestamps && ['created_at', 'updated_at'].includes(column.name)))
    .map((column) => (options.camel ? camel(column.name) : column.name))
  if (table.primaryKey.length > 1) {
    warnings.push(`${table.name} 是复合主键（${table.primaryKey.join(' + ')}），Eloquent 不支持复合主键，请自行改成关联表或自定义主键`)
  }
  const casts = table.columns
    .map((column) => ({ column, cast: phpCast(column) }))
    .filter((item): item is { column: ColumnDef; cast: string } => Boolean(item.cast))

  const lines: string[] = []
  lines.push('<?php')
  lines.push('')
  if (options.namespace) {
    lines.push(`namespace ${options.namespace};`)
    lines.push('')
  }
  lines.push('use Illuminate\\Database\\Eloquent\\Model;')
  lines.push('')
  if (table.comment) lines.push(`/**\n * ${table.comment}\n */`)
  lines.push(`class ${className} extends Model`)
  lines.push('{')
  lines.push(`    protected $table = '${table.name}';`)
  if (pk !== 'id') lines.push(`    protected $primaryKey = '${pk}';`)
  if (table.columns.some((column) => column.name === pk && !column.autoIncrement)) {
    lines.push('')
    lines.push('    public $incrementing = false;')
    if (['varchar', 'char', 'uuid', 'string'].includes(table.columns.find((column) => column.name === pk)?.baseType ?? '')) {
      lines.push("    protected $keyType = 'string';")
    }
  }
  if (!hasTimestamps) {
    lines.push('')
    lines.push('    public $timestamps = false;')
  }
  if (fillable.length) {
    lines.push('')
    lines.push('    protected $fillable = [')
    fillable.forEach((name) => lines.push(`        '${name}',`))
    lines.push('    ];')
  }
  if (casts.length) {
    lines.push('')
    lines.push('    protected $casts = [')
    casts.forEach((item) => lines.push(`        '${options.camel ? camel(item.column.name) : item.column.name}' => '${item.cast}',`))
    lines.push('    ];')
  }
  lines.push('}')
  if (options.camel) warnings.push(`${table.name}：已生成驼峰属性名，请在模型里补 getAttribute / setAttribute 映射，或关掉驼峰选项`)
  return lines.join('\n')
}

const prismaAttribute = (column: ColumnDef): string[] => {
  const attrs: string[] = []
  if (column.default !== undefined) {
    const raw = column.default.trim()
    // DEFAULT NULL 与「可空」重复，Prisma 里不需要额外声明
    if (/^null$/i.test(raw)) return attrs
    if (/^current_timestamp(\(\d*\))?$/i.test(raw)) attrs.push('@default(now())')
    else if (/^now\(\)$/i.test(raw)) attrs.push('@default(now())')
    else if (/^(true|false)$/i.test(raw)) attrs.push(`@default(${raw.toLowerCase()})`)
    else if (/^-?\d+(\.\d+)?$/.test(raw)) attrs.push(`@default(${raw})`)
    else if (/^'(?:[^'\\]|\\.)*'$/.test(raw)) attrs.push(`@default(${JSON.stringify(raw.slice(1, -1).replace(/\\'/g, "'"))})`)
    else attrs.push(`@default(dbgenerated(${JSON.stringify(raw)}))`)
  }
  return attrs
}

const emitPrisma = (table: TableDef, options: { camel: boolean }, warnings: string[]): string => {
  const modelName = studly(singular(table.name))
  const width = Math.max(...table.columns.map((column) => (options.camel ? camel(column.name) : column.name).length), 2)
  const typeWidth = Math.max(...table.columns.map((column) => (PRISMA_TYPES[column.baseType] ?? 'String').length), 4)
  const body = table.columns.map((column) => {
    const fieldName = options.camel ? camel(column.name) : column.name
    const type = PRISMA_TYPES[column.baseType]
    if (!type) warnings.push(`表 ${table.name} 的列 ${column.name} 类型 ${column.rawType} 没有 Prisma 映射，已按 String 处理`)
    const typeName = type ?? 'String'
    const isPk = table.primaryKey.length === 1 && table.primaryKey[0] === column.name
    const attrs: string[] = []
    if (column.autoIncrement && isPk) attrs.push('@id', '@default(autoincrement())')
    else if (isPk) attrs.push('@id')
    if (table.uniques.some((unique) => unique.length === 1 && unique[0] === column.name)) attrs.push('@unique')
    if (column.autoIncrement && !isPk) attrs.push('@default(autoincrement())')
    attrs.push(...prismaAttribute(column))
    if (column.baseType === 'varchar' && column.length) attrs.push(`@db.VarChar(${column.length})`)
    if (column.baseType === 'char' && column.length) attrs.push(`@db.Char(${column.length})`)
    if (['text', 'longtext', 'mediumtext'].includes(column.baseType)) attrs.push('@db.Text')
    if (['decimal', 'numeric'].includes(column.baseType)) {
      const [precision, scale] = (column.length ?? '').split(',').map((item) => item.trim())
      if (precision) attrs.push(`@db.Decimal(${precision}${scale ? `, ${scale}` : ''})`)
    }
    if (column.baseType === 'date') attrs.push('@db.Date')
    if (column.baseType === 'datetime' && !/precision/i.test(column.rawType)) attrs.push('@db.DateTime(0)')
    const fields = [fieldName.padEnd(width), `${(column.nullable && !isPk ? `${typeName}?` : typeName).padEnd(typeWidth + 1)}`, attrs.join(' ')].filter(Boolean)
    // Prisma 的文档注释必须独占一行写在字段上方
    const commentLine = column.comment ? `  /// ${column.comment}\n` : ''
    return `${commentLine}  ${fields.join(' ').trimEnd()}`
  })
  if (table.primaryKey.length > 1) {
    body.push(`\n  @@id([${table.primaryKey.map((name) => (options.camel ? camel(name) : name)).join(', ')}])`)
  }
  table.uniques
    .filter((unique) => unique.length > 1)
    .forEach((unique) => body.push(`  @@unique([${unique.map((name) => (options.camel ? camel(name) : name)).join(', ')}])`))
  table.indexes.forEach((index) => {
    body.push(`  @@index([${index.columns.map((name) => (options.camel ? camel(name) : name)).join(', ')}]${index.name ? `, map: "${index.name}"` : ''})`)
  })
  if (options.camel) body.push(`\n  @@map("${table.name}")`)
  else if (modelName.toLowerCase() === table.name.toLowerCase() && modelName !== table.name) body.push(`\n  @@map("${table.name}")`)
  return `model ${modelName} {\n${body.join('\n')}\n}`
}

const emitTypeorm = (table: TableDef, options: { camel: boolean }, warnings: string[]): { imports: string[]; code: string } => {
  const className = studly(singular(table.name))
  const imports = new Set<string>(['Entity', 'Column'])
  const isComposite = table.primaryKey.length > 1

  const fields = table.columns.map((column) => {
    const propName = options.camel ? camel(column.name) : column.name
    const tsType = TS_TYPES[column.baseType]
    if (!tsType) warnings.push(`表 ${table.name} 的列 ${column.name} 类型 ${column.rawType} 没有 TS 映射，已按 string 处理`)
    const isPk = table.primaryKey.includes(column.name)
    const opts: string[] = [`type: '${column.baseType === 'integer' ? 'int' : column.baseType}'`]
    if (column.length && ['varchar', 'char', 'decimal', 'numeric', 'binary', 'varbinary'].includes(column.baseType)) {
      const [first, second] = column.length.split(',').map((item) => item.trim())
      if (['decimal', 'numeric'].includes(column.baseType)) {
        opts.push(`precision: ${first}`)
        if (second) opts.push(`scale: ${second}`)
      } else opts.push(`length: ${first}`)
    }
    if (column.nullable) opts.push('nullable: true')
    if (column.unique && !isPk) opts.push('unique: true')
    if (column.default !== undefined) {
      const raw = column.default.trim()
      if (/^null$/i.test(raw)) {
        /* 已由 nullable 覆盖 */
      } else if (/^current_timestamp(\(\d*\))?$/i.test(raw)) opts.push('default: () => "CURRENT_TIMESTAMP"')
      else if (/^-?\d+(\.\d+)?$/.test(raw)) opts.push(`default: ${raw}`)
      else if (/^(true|false)$/i.test(raw)) opts.push(`default: ${raw.toLowerCase()}`)
      else opts.push(`default: ${JSON.stringify(raw.replace(/^'|'$/g, ''))}`)
    }
    if (column.comment) opts.push(`comment: ${JSON.stringify(column.comment)}`)
    if (column.baseType === 'enum' && column.enumValues?.length) {
      opts.length = 0
      opts.push(`type: 'enum'`, `enum: [${column.enumValues.map((value) => JSON.stringify(value)).join(', ')}]`)
      if (column.nullable) opts.push('nullable: true')
      if (column.default !== undefined) opts.push(`default: ${JSON.stringify(column.default.replace(/^'|'$/g, ''))}`)
    }

    let decorator: string
    if (isPk && !isComposite && column.autoIncrement) {
      imports.add('PrimaryGeneratedColumn')
      decorator = '  @PrimaryGeneratedColumn()'
    } else if (isPk) {
      // 复合主键的每一列都要标成主键列
      imports.add('PrimaryColumn')
      decorator = `  @PrimaryColumn({ ${opts.join(', ')} })`
    } else {
      decorator = `  @Column({ ${opts.join(', ')} })`
    }
    const nullableProp = column.nullable && !isPk ? '?' : ''
    const tsFinal = isPk && column.autoIncrement && ['number', 'string'].includes(tsType ?? '') ? 'number' : tsType ?? 'string'
    return `${decorator}\n  ${propName}${nullableProp}: ${tsFinal}`
  })

  const lines: string[] = []
  if (table.comment) lines.push(`/** ${table.comment} */`)
  lines.push(`@Entity('${table.name}')`)
  lines.push(`export class ${className} {`)
  lines.push(fields.join('\n\n'))
  lines.push('}')
  if (options.camel) {
    warnings.push(`${table.name}：TypeORM 默认按属性名映射列，驼峰属性需要给每个 @Column 加 name: '原列名'`)
  }
  return { imports: [...imports], code: lines.join('\n') }
}

export function ddlToModels(input: string, options: { target: ModelTarget; namespace: string; camel: boolean }): DdlResult {
  const warnings: string[] = []
  const tables = parseDdl(input, warnings)
  if (options.target === 'typeorm') {
    const blocks = tables.map((table) => emitTypeorm(table, options, warnings))
    const imports = [...new Set(blocks.flatMap((block) => block.imports))].sort()
    const code = [`import { ${imports.join(', ')} } from 'typeorm'`, '', blocks.map((block) => block.code).join('\n\n')].join('\n')
    return { code: `${code}\n`, warnings: [...new Set(warnings)], tables }
  }
  const blocks = tables.map((table) => (options.target === 'eloquent' ? emitEloquent(table, options, warnings) : emitPrisma(table, options, warnings)))
  return { code: `${blocks.join('\n\n')}\n`, warnings: [...new Set(warnings)], tables }
}
