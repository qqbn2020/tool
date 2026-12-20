import{a as e,i as t,o as n}from"./index-DQT476uB.js";import{n as r,t as i}from"./Panel-DtCLliBc.js";import{a,c as o,n as s,r as c,s as l}from"./Controls-CiMrGCSx.js";var u=n(e(),1),d=t();function f(){let[e,t]=u.useState(`https://example.com/
https://example.com/about
https://example.com/blog`),[n,f]=u.useState(`weekly`),[p,m]=u.useState(`0.8`),[h,g]=u.useState(()=>new Date().toISOString().slice(0,10)),_=u.useMemo(()=>{let t=e.split(/\s+/).map(e=>e.trim()).filter(Boolean),r=t.filter(e=>!/^https?:\/\/[^\s]+$/i.test(e)),i=t.filter(e=>/^https?:\/\/[^\s]+$/i.test(e)),a=i[0]?new URL(i[0]).origin:`https://example.com`;return{list:t,valid:i,invalid:r,sitemap:`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${i.map(e=>`  <url>
    <loc>${e.replace(/&/g,`&amp;`)}</loc>
    <lastmod>${h}</lastmod>
    <changefreq>${n}</changefreq>
    <priority>${p}</priority>
  </url>`).join(`
`)}
</urlset>`,robots:`User-agent: *
Allow: /
Disallow: /admin/
Disallow: /*?*

Sitemap: ${a}/sitemap.xml`,origin:a}},[n,h,p,e]);return d.jsxs(r,{title:`sitemap 与 robots 生成`,description:`sitemap 单文件上限 5 万个 URL / 50MB；超过就得切分片并在 sitemap index 里引用`,children:[d.jsxs(i,{title:`页面`,children:[d.jsx(s,{label:`URL 列表`,hint:`每行一个，必须带 https:// 或 http://`,children:d.jsx(o,{value:e,onChange:t,rows:7})}),d.jsxs(`div`,{className:`row`,style:{gap:12,flexWrap:`wrap`,alignItems:`flex-end`,marginTop:12},children:[d.jsx(s,{label:`lastmod`,inline:!0,hint:`YYYY-MM-DD`,children:d.jsx(c,{value:h,onChange:g,ariaLabel:`lastmod`,style:{width:150}})}),d.jsx(s,{label:`changefreq`,inline:!0,children:d.jsx(l,{value:n,onChange:e=>f(e),options:[{value:`always`,label:`always`},{value:`hourly`,label:`hourly`},{value:`daily`,label:`daily`},{value:`weekly`,label:`weekly`},{value:`monthly`,label:`monthly`},{value:`yearly`,label:`yearly`},{value:`never`,label:`never`}],ariaLabel:`changefreq`})}),d.jsx(s,{label:`priority`,inline:!0,hint:`0.0–1.0`,children:d.jsx(c,{value:p,onChange:m,ariaLabel:`priority`,style:{width:100}})}),d.jsxs(`div`,{className:`chip mono`,children:[_.valid.length,` 条有效`]}),_.invalid.length>0&&d.jsxs(`div`,{className:`chip`,style:{color:`var(--danger)`},children:[_.invalid.length,` 条格式不对`]})]})]}),d.jsx(i,{title:`sitemap.xml`,children:d.jsx(a,{value:_.sitemap,rows:16})}),d.jsx(i,{title:`robots.txt`,children:d.jsx(a,{value:_.robots,rows:8})}),d.jsx(i,{title:`提交与注意事项`,children:d.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,fontSize:13,lineHeight:1.9},children:[d.jsxs(`li`,{children:[`Google 用 Search Console 提交 `,d.jsx(`span`,{className:`mono`,children:`/sitemap.xml`}),`；百度用「普通收录 - sitemap」，国内还需 ICP 备案页可访问。`]}),d.jsxs(`li`,{children:[`robots 里的 `,d.jsx(`span`,{className:`mono`,children:`Disallow: /*?*`}),` 会屏蔽所有带参数的 URL，若列表页靠参数分页（?page=2）请改成只屏蔽特定参数。`]}),d.jsx(`li`,{children:`robots.txt 不是安全措施：它只能请求爬虫不要抓，敏感目录必须靠鉴权。`}),d.jsx(`li`,{children:`出现 404 的死链别放进 sitemap，否则会拉低整站抓取信任度；上站前先批量探活。`})]})})]})}export{f as default};