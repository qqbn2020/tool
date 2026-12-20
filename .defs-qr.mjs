// 第十三批：二维码生成类（分类10）
const C = '#f43f5e'

export const tools = [
  { id: 'qr-text', name: '二维码生成器（文本/链接）', category: '图片', icon: 'grip', color: C,
    description: '把任意文本或网址生成二维码图片。', keywords: ['二维码', 'QR', '生成', '链接'], kind: 'qr',
    fields: [{ key: 'text', label: '文本或网址', def: 'https://github.com/qqbn2020/qqbn2020.github.io', placeholder: '输入要编码的内容' }],
    build: (v) => v.text || '' },

  { id: 'qr-wifi', name: 'WiFi 二维码', category: '图片', icon: 'key', color: C,
    description: '生成 WiFi 连接二维码，扫码即可连上网络。', keywords: ['WiFi', '二维码', '网络'], kind: 'qr',
    fields: [
      { key: 'ssid', label: 'WiFi 名称（SSID）', def: '' },
      { key: 'pwd', label: '密码', def: '' },
      { key: 'enc', label: '加密方式', def: 'WPA' },
    ],
    notes: '格式：WIFI:T:加密方式;S:名称;P:密码;; 注意特殊字符需转义。',
    build: (v) => 'WIFI:T:' + (v.enc || 'WPA') + ';S:' + v.ssid + ';P:' + v.pwd + ';;' },

  { id: 'qr-vcard', name: '名片二维码（vCard）', category: '图片', icon: 'file', color: C,
    description: '生成电子名片二维码，扫码可添加联系人。', keywords: ['名片', 'vCard', '二维码', '联系人'], kind: 'qr',
    fields: [
      { key: 'name', label: '姓名', def: '' },
      { key: 'org', label: '公司', def: '' },
      { key: 'tel', label: '电话', def: '' },
      { key: 'email', label: '邮箱', def: '' },
    ],
    build: (v) => 'BEGIN:VCARD\nVERSION:3.0\nFN:' + v.name + '\nORG:' + v.org + '\nTEL:' + v.tel + '\nEMAIL:' + v.email + '\nEND:VCARD' },

  { id: 'qr-sms', name: '短信二维码', category: '图片', icon: 'file', color: C,
    description: '生成短信二维码，扫码预填号码与内容。', keywords: ['短信', '二维码', 'SMS'], kind: 'qr',
    fields: [
      { key: 'tel', label: '手机号', def: '' },
      { key: 'body', label: '短信内容', def: '' },
    ],
    build: (v) => 'SMSTO:' + v.tel + ':' + v.body },

  { id: 'qr-tel', name: '电话二维码', category: '图片', icon: 'file', color: C,
    description: '生成一键拨号二维码。', keywords: ['电话', '二维码', '拨号'], kind: 'qr',
    fields: [{ key: 'tel', label: '电话号码', def: '' }],
    build: (v) => 'tel:' + v.tel },

  { id: 'qr-email', name: '邮件二维码', category: '图片', icon: 'file', color: C,
    description: '生成邮件二维码，扫码预填收件人与主题。', keywords: ['邮件', '二维码', 'Email'], kind: 'qr',
    fields: [
      { key: 'to', label: '收件邮箱', def: '' },
      { key: 'subject', label: '主题', def: '' },
      { key: 'body', label: '正文', def: '' },
    ],
    build: (v) => 'mailto:' + v.to + '?subject=' + encodeURIComponent(v.subject) + '&body=' + encodeURIComponent(v.body) },

  { id: 'qr-geo', name: '地理位置二维码', category: '图片', icon: 'grip', color: C,
    description: '生成地理位置二维码，扫码打开地图定位。', keywords: ['地理位置', '二维码', '地图'], kind: 'qr',
    fields: [
      { key: 'lat', label: '纬度', def: '39.9042' },
      { key: 'lng', label: '经度', def: '116.4074' },
    ],
    build: (v) => 'geo:' + v.lat + ',' + v.lng },

  { id: 'qr-event', name: '日历事件二维码', category: '图片', icon: 'calendar', color: C,
    description: '生成日历事件二维码（iCalendar 格式）。', keywords: ['日历', '事件', '二维码'], kind: 'qr',
    fields: [
      { key: 'title', label: '事件标题', def: '' },
      { key: 'start', label: '开始时间（如 20260101T090000Z）', def: '' },
      { key: 'end', label: '结束时间', def: '' },
      { key: 'loc', label: '地点', def: '' },
    ],
    build: (v) => 'BEGIN:VEVENT\nSUMMARY:' + v.title + '\nDTSTART:' + v.start + '\nDTEND:' + v.end + '\nLOCATION:' + v.loc + '\nEND:VEVENT' },

  { id: 'qr-json', name: 'JSON 数据二维码', category: '图片', icon: 'braces', color: C,
    description: '把一段 JSON 数据编码成二维码。', keywords: ['JSON', '二维码', '数据'], kind: 'qr',
    fields: [{ key: 'json', label: 'JSON 内容', def: '{"key":"value"}' }],
    build: (v) => v.json || '' },
]
