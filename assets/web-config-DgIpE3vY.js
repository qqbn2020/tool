import{a as e,i as t,o as n,t as r}from"./index-DQT476uB.js";import{n as i,t as a}from"./Panel-DtCLliBc.js";import{a as o,n as s,r as c,t as l}from"./Controls-CiMrGCSx.js";import{t as u}from"./clipboard-CKY9DLfy.js";var d=n(e(),1),f=t(),p=[{key:`https`,text:`强制 HTTPS`},{key:`spa`,text:`SPA 前端路由回退`},{key:`gzip`,text:`静态压缩`},{key:`cache`,text:`静态资源缓存`},{key:`hide`,text:`隐藏敏感文件`},{key:`noDirectory`,text:`禁止目录浏览`}];function m(){let[e,t]=d.useState(`example.com`),[n,m]=d.useState(`MyApp`),[h,g]=d.useState({https:!0,spa:!0,gzip:!0,cache:!0,hide:!0,noDirectory:!0}),_=r(),v=d.useMemo(()=>{let t=[];h.https&&t.push(`        <!-- 强制 HTTPS -->
        <rule name="Force HTTPS" stopProcessing="true">
          <match url="(.*)" />
          <conditions>
            <add input="{HTTPS}" pattern="^OFF$" />
          </conditions>
          <action type="Redirect" url="https://${e}/{R:1}" redirectType="Permanent" />
        </rule>`),h.hide&&t.push(`        <!-- 隐藏敏感文件 -->
        <rule name="Block Sensitive" stopProcessing="true">
          <match url="(^|/)(\\.env|\\.git|\\.htaccess|composer\\.(json|lock)|package-lock\\.json)$" />
          <action type="CustomResponse" statusCode="404" statusDescription="Not Found" statusReason="Not Found" />
        </rule>`),h.spa&&t.push(`        <!-- SPA 前端路由回退：非文件、非目录一律交给 index.html -->
        <rule name="SPA Fallback" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>`);let r=[];return r.push(`  <system.webServer>
    <rewrite>
      <rules>
${t.join(`
`)||`        <!-- 未勾选任何重写规则 -->`}
      </rules>
    </rewrite>`),h.noDirectory&&r.push(`    <directoryBrowse enabled="false" />`),h.gzip&&r.push(`    <httpCompression directory="%SystemDrive%\\inetpub\\temp\\IIS Temporary Compressed Files">
      <scheme name="gzip" dll="%Windir%\\system32\\inetsrv\\gzip.dll" dynamicCompressionLevel="4" />
      <staticTypes>
        <add mimeType="text/*" enabled="true" />
        <add mimeType="application/javascript" enabled="true" />
        <add mimeType="application/json" enabled="true" />
        <add mimeType="image/svg+xml" enabled="true" />
      </staticTypes>
    </httpCompression>`),h.cache&&r.push(`    <staticContent>
      <!-- IIS 不认 "immutable"，这里只设置长短缓存，文件名带 hash 才安全 -->
      <clientCache cacheControlMode="UseMaxAge" cacheControlMaxAge="30.00:00:00" />
      <remove fileExtension=".json" />
      <mimeMap fileExtension=".json" mimeType="application/json" />
      <remove fileExtension=".woff2" />
      <mimeMap fileExtension=".woff2" mimeType="font/woff2" />
    </staticContent>`),r.push(`    <httpProtocol>
      <customHeaders>
        <add name="X-Content-Type-Options" value="nosniff" />
        <add name="Referrer-Policy" value="strict-origin-when-cross-origin" />
        <remove name="X-Powered-By" />
      </customHeaders>
    </httpProtocol>
  </system.webServer>`),`<?xml version="1.0" encoding="utf-8"?>
<!-- 由 ToolHub 生成 · ${n} · web.config -->
<configuration>
${r.join(`
`)}
</configuration>`},[e,h,n]),y=e=>g(t=>({...t,[e]:!t[e]}));return f.jsxs(i,{title:`web.config 生成`,description:`IIS 上的等价物：URL 重写模块负责跳转与回退，静态压缩与缓存靠 system.webServer 配置`,children:[f.jsxs(a,{title:`站点`,children:[f.jsxs(`div`,{className:`row`,style:{gap:12,flexWrap:`wrap`,alignItems:`flex-end`},children:[f.jsx(s,{label:`域名`,inline:!0,hint:`强制 HTTPS 时拼重定向地址`,children:f.jsx(c,{value:e,onChange:t,ariaLabel:`域名`,style:{width:200}})}),f.jsx(s,{label:`站点名（注释用）`,inline:!0,children:f.jsx(c,{value:n,onChange:m,ariaLabel:`站点名`,style:{width:160}})})]}),f.jsx(`div`,{className:`row`,style:{gap:8,flexWrap:`wrap`,marginTop:14},children:p.map(e=>f.jsxs(l,{variant:h[e.key]?`primary`:`ghost`,onClick:()=>y(e.key),children:[h[e.key]?`✓ `:``,e.text]},e.key))})]}),f.jsxs(a,{title:`web.config`,action:f.jsx(l,{variant:`ghost`,onClick:async()=>{let e=await u(v);_(e?`已复制 web.config`:`复制失败`,e?`success`:`error`)},children:`复制`}),children:[f.jsx(o,{value:v,rows:26}),f.jsxs(`ul`,{className:`faint`,style:{margin:`10px 0 0`,paddingLeft:18,fontSize:13,lineHeight:1.8},children:[f.jsxs(`li`,{children:[`URL 重写需要装 `,f.jsx(`span`,{className:`mono`,children:`URL Rewrite Module 2`}),`，否则 `,f.jsx(`span`,{className:`mono`,children:`<rewrite>`}),` 会直接报 500.50。`]}),f.jsxs(`li`,{children:[f.jsx(`span`,{className:`mono`,children:`httpCompression`}),` 里的 `,f.jsx(`span`,{className:`mono`,children:`directory`}),` 路径在部分主机上需换成主机商指定目录，改不动就删掉该节点用主机面板的压缩开关。`]}),f.jsxs(`li`,{children:[`IIS 默认不允许 `,f.jsx(`span`,{className:`mono`,children:`clientCache`}),` 之外的按扩展名缓存，需要更细粒度时上 `,f.jsx(`span`,{className:`mono`,children:`outboundRules`}),`。`]}),f.jsx(`li`,{children:`Linux / Nginx 站点请用「htaccess 配置生成」，两套语法不通用。`})]})]})]})}export{m as default};