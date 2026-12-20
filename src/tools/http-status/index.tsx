import { useMemo, useState } from 'react'
import ToolLayout from '../../shared/components/ToolLayout'
import Panel from '../../shared/components/Panel'
import { Input, Segmented } from '../../shared/components/Controls'
import styles from './http-status.module.css'

interface StatusItem {
  code: number
  name: string
  desc: string
}

const DATA: StatusItem[] = [
  { code: 100, name: 'Continue', desc: '已收到请求头，客户端应继续发送请求体' },
  { code: 101, name: 'Switching Protocols', desc: '服务器同意切换协议，常见于 WebSocket 升级' },
  { code: 102, name: 'Processing', desc: '服务器已收到并正在处理请求，尚未有结果' },
  { code: 103, name: 'Early Hints', desc: '提前返回部分响应头，让浏览器预加载资源' },
  { code: 200, name: 'OK', desc: '请求成功，响应体带结果' },
  { code: 201, name: 'Created', desc: '资源创建成功，通常在 Location 头返回新地址' },
  { code: 202, name: 'Accepted', desc: '请求已接受但尚未处理完成，适合异步任务' },
  { code: 203, name: 'Non-Authoritative Information', desc: '返回的是经过转换的实体信息' },
  { code: 204, name: 'No Content', desc: '成功但无响应体，常用于删除或 PUT 更新' },
  { code: 205, name: 'Reset Content', desc: '要求客户端重置表单视图' },
  { code: 206, name: 'Partial Content', desc: '范围请求成功，用于断点续传与视频拖动' },
  { code: 207, name: 'Multi-Status', desc: 'WebDAV 多状态响应，响应体含各子请求结果' },
  { code: 208, name: 'Already Reported', desc: 'WebDAV 资源已在本次响应中报告过' },
  { code: 226, name: 'IM Used', desc: '服务器已完成实例操纵，返回增量结果' },
  { code: 300, name: 'Multiple Choices', desc: '存在多个可选资源，需要客户端选择' },
  { code: 301, name: 'Moved Permanently', desc: '永久重定向，搜索引擎会更新索引；注意 HTTPS 迁移' },
  { code: 302, name: 'Found', desc: '临时重定向，后续请求仍用原地址' },
  { code: 303, name: 'See Other', desc: '用 GET 去访问另一个地址，常见于表单提交后跳转' },
  { code: 304, name: 'Not Modified', desc: '协商缓存命中，客户端可继续用本地缓存' },
  { code: 307, name: 'Temporary Redirect', desc: '临时重定向且保持原请求方法与请求体' },
  { code: 308, name: 'Permanent Redirect', desc: '永久重定向且保持原请求方法' },
  { code: 400, name: 'Bad Request', desc: '请求语法或参数有误，服务器无法解析' },
  { code: 401, name: 'Unauthorized', desc: '未认证或凭证失效，需登录或刷新 token' },
  { code: 402, name: 'Payment Required', desc: '保留状态码，部分付费接口用于表示余额不足' },
  { code: 403, name: 'Forbidden', desc: '已认证但无权限访问该资源' },
  { code: 404, name: 'Not Found', desc: '资源不存在，也可能是路由未匹配' },
  { code: 405, name: 'Method Not Allowed', desc: '该路径不支持此请求方法，响应头会给出 Allow' },
  { code: 406, name: 'Not Acceptable', desc: '无法按 Accept 头返回可接受的格式' },
  { code: 407, name: 'Proxy Authentication Required', desc: '需要先通过代理认证' },
  { code: 408, name: 'Request Timeout', desc: '客户端在服务器等待时间内未完成请求' },
  { code: 409, name: 'Conflict', desc: '请求与资源当前状态冲突，如重复创建、版本冲突' },
  { code: 410, name: 'Gone', desc: '资源已被永久删除且不再可用' },
  { code: 411, name: 'Length Required', desc: '缺少 Content-Length 头' },
  { code: 412, name: 'Precondition Failed', desc: 'If-Match 等前置条件不满足' },
  { code: 413, name: 'Payload Too Large', desc: '请求体超过服务器限制，需调大上传上限' },
  { code: 414, name: 'URI Too Long', desc: '请求地址过长' },
  { code: 415, name: 'Unsupported Media Type', desc: '请求体类型不被支持，检查 Content-Type' },
  { code: 416, name: 'Range Not Satisfiable', desc: '请求的范围无法满足' },
  { code: 417, name: 'Expectation Failed', desc: 'Expect 头无法被满足' },
  { code: 418, name: "I'm a teapot", desc: '愚人节彩蛋状态码，常被用来做彩蛋页面' },
  { code: 421, name: 'Misdirected Request', desc: '请求被发送到了无法响应的服务器' },
  { code: 422, name: 'Unprocessable Content', desc: '语义校验失败，Laravel 表单验证失败的默认码' },
  { code: 423, name: 'Locked', desc: '资源被锁定，WebDAV 常用' },
  { code: 424, name: 'Failed Dependency', desc: '因前一个请求失败导致当前请求失败' },
  { code: 425, name: 'Too Early', desc: '重放攻击风险，服务器拒绝过早的请求' },
  { code: 426, name: 'Upgrade Required', desc: '需要升级协议，如强制 HTTPS 或 HTTP/2' },
  { code: 428, name: 'Precondition Required', desc: '要求请求带上条件头以避免并发覆盖' },
  { code: 429, name: 'Too Many Requests', desc: '触发限流，响应头通常带 Retry-After' },
  { code: 431, name: 'Request Header Fields Too Large', desc: '请求头过大，常见于超大 Cookie' },
  { code: 451, name: 'Unavailable For Legal Reasons', desc: '因法律原因不可用' },
  { code: 500, name: 'Internal Server Error', desc: '服务器内部错误，需查看日志定位异常' },
  { code: 501, name: 'Not Implemented', desc: '服务器不支持该请求方法' },
  { code: 502, name: 'Bad Gateway', desc: '网关从上游收到无效响应，常见于 PHP-FPM 挂掉' },
  { code: 503, name: 'Service Unavailable', desc: '服务暂时不可用，可能在维护或过载' },
  { code: 504, name: 'Gateway Timeout', desc: '网关等待上游超时，检查后端慢查询与超时设置' },
  { code: 505, name: 'HTTP Version Not Supported', desc: '不支持的 HTTP 版本' },
  { code: 506, name: 'Variant Also Negotiates', desc: '内容协商配置错误' },
  { code: 507, name: 'Insufficient Storage', desc: '存储空间不足，WebDAV 常用' },
  { code: 508, name: 'Loop Detected', desc: '检测到无限循环' },
  { code: 510, name: 'Not Extended', desc: '需要进一步扩展请求' },
  { code: 511, name: 'Network Authentication Required', desc: '需要网络认证，常见于公共 WiFi 登录门户' },
]

const GROUPS = [
  { key: '1', label: '1xx 信息', color: '#0891b2' },
  { key: '2', label: '2xx 成功', color: '#10b981' },
  { key: '3', label: '3xx 重定向', color: '#f59e0b' },
  { key: '4', label: '4xx 客户端错误', color: '#f97316' },
  { key: '5', label: '5xx 服务端错误', color: '#ef4444' },
]

export default function HttpStatusTool() {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState('all')

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return DATA.filter((item) => {
      if (group !== 'all' && String(item.code)[0] !== group) return false
      if (!keyword) return true
      return (
        String(item.code).includes(keyword) ||
        item.name.toLowerCase().includes(keyword) ||
        item.desc.toLowerCase().includes(keyword)
      )
    })
  }, [query, group])

  const grouped = useMemo(
    () =>
      GROUPS.map((item) => ({
        ...item,
        items: filtered.filter((status) => String(status.code)[0] === item.key),
      })).filter((item) => item.items.length > 0),
    [filtered],
  )

  return (
    <ToolLayout
      title="HTTP 状态码速查"
      description="63 个常见状态码的含义与排查提示，支持按数字、英文名或中文说明搜索"
    >
      <Panel
        title="筛选"
        action={
          <Segmented
            value={group}
            onChange={setGroup}
            options={[
              { value: 'all', label: '全部' },
              { value: '2', label: '2xx' },
              { value: '3', label: '3xx' },
              { value: '4', label: '4xx' },
              { value: '5', label: '5xx' },
            ]}
          />
        }
      >
        <Input value={query} onChange={setQuery} placeholder="搜索 404、timeout、权限…" ariaLabel="搜索状态码" />
        <div className={styles.count}>共 {filtered.length} 条结果</div>
      </Panel>

      {grouped.map((section) => (
        <Panel key={section.key} title={section.label}>
          <div className={styles.list}>
            {section.items.map((item) => (
              <div key={item.code} className={styles.item}>
                <span className={styles.code} style={{ color: section.color, borderColor: `${section.color}55` }}>
                  {item.code}
                </span>
                <div className={styles.body}>
                  <div className={styles.name}>{item.name}</div>
                  <div className={styles.desc}>{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      ))}

      {grouped.length === 0 && (
        <Panel title="结果">
          <div className="faint">没有匹配的状态码，换个关键词试试</div>
        </Panel>
      )}
    </ToolLayout>
  )
}
