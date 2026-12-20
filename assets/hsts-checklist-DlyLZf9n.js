import{t as e}from"./TextTool-tTyv5Dbd.js";import{i as t}from"./index-CbXG_JFM.js";var n=t(),r=[],i=(e,t)=>`应配置的安全响应头:

Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
X-Content-Type-Options: nosniff
X-Frame-Options: DENY (或 SAMEORIGIN)
Referrer-Policy: strict-origin-when-cross-origin
Content-Security-Policy: default-src 'self'
Permissions-Policy: geolocation=(), microphone=()
X-XSS-Protection: 0 (现代浏览器已废弃)

HSTS 要求全站 HTTPS，preload 需提交浏览器预加载列表。`;function a(){return n.jsx(e,{description:`列出网站应配置的安全响应头。`,fields:r,transform:i})}export{a as default};