import{a as e,i as t,o as n,t as r}from"./index-BY1Lsnx7.js";import{n as i,t as a}from"./Panel-Blk4NNCs.js";import{a as o,c as s,t as c}from"./Controls-DIc7ruY4.js";import{t as l}from"./clipboard-CKY9DLfy.js";var u=n(e(),1),d={split:`_split_1oza5_1`,preview:`_preview_1oza5_8`,note:`_note_1oza5_117`},f=t(),p={h1:`font-size:22px;font-weight:700;line-height:1.5;margin:32px 0 16px;color:#1a1a1a;`,h2:`font-size:19px;font-weight:700;line-height:1.5;margin:28px 0 14px;color:#1a1a1a;`,h3:`font-size:17px;font-weight:700;line-height:1.5;margin:24px 0 12px;color:#1a1a1a;`,h4:`font-size:16px;font-weight:700;line-height:1.5;margin:20px 0 10px;color:#1a1a1a;`,p:`font-size:15px;line-height:1.9;margin:0 0 16px;color:#3f3f3f;letter-spacing:0.3px;`,blockquote:`margin:0 0 16px;padding:12px 16px;border-left:3px solid #4f46e5;background:#f6f7fb;color:#555;font-size:14px;line-height:1.85;`,code:`padding:2px 5px;border-radius:4px;background:#f2f3f5;color:#d6336c;font-size:13px;font-family:Menlo,Consolas,monospace;`,pre:`margin:0 0 16px;padding:14px 16px;border-radius:8px;background:#f6f7fb;font-size:13px;line-height:1.7;white-space:pre-wrap;word-break:break-all;color:#333;font-family:Menlo,Consolas,monospace;`,ul:`margin:0 0 16px;padding-left:22px;font-size:15px;line-height:1.9;color:#3f3f3f;`,ol:`margin:0 0 16px;padding-left:22px;font-size:15px;line-height:1.9;color:#3f3f3f;`,li:`margin:0 0 6px;`,a:`color:#4f46e5;text-decoration:none;border-bottom:1px solid #c7d2fe;`,strong:`font-weight:700;color:#1a1a1a;`,hr:`border:none;border-top:1px solid #eaecef;margin:26px 0;`,img:`max-width:100%;border-radius:8px;display:block;margin:0 auto 16px;`,del:`color:#9aa0a6;`};function m(e){return e.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`)}function h(e,t){let n=(e,n)=>t?`<${e} style="${p[e]??``}">${n}</${e}>`:`<${e}>${n}</${e}>`,r=m(e);return r=r.replace(/`([^`]+)`/g,(e,t)=>n(`code`,t)),r=r.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g,(e,n,r)=>t?`<img src="${r}" alt="${n}" style="${p.img}" />`:`<img src="${r}" alt="${n}" />`),r=r.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(e,n,r)=>t?`<a href="${r}" style="${p.a}" target="_blank" rel="noreferrer">${n}</a>`:`<a href="${r}" target="_blank" rel="noreferrer">${n}</a>`),r=r.replace(/\*\*([^*]+)\*\*/g,(e,t)=>n(`strong`,t)),r=r.replace(/(^|[^*])\*([^*\n]+)\*/g,(e,t,r)=>`${t}${n(`em`,r)}`),r=r.replace(/~~([^~]+)~~/g,(e,t)=>n(`del`,t))}function g(e){let t=e.split(/\r?\n/),n=[],r=0;for(;r<t.length;){let e=t[r].trim();if(!e){r++;continue}if(e.startsWith("```")){r++;let e=[];for(;r<t.length&&!t[r].trim().startsWith("```");)e.push(t[r]),r++;r++,n.push({type:`code`,code:e.join(`
`)});continue}let i=/^(#{1,6})\s+(.*)$/.exec(e);if(i){n.push({type:`heading`,level:i[1].length,text:i[2]}),r++;continue}if(/^(---+|\*\*\*+|___+)$/.test(e)){n.push({type:`hr`}),r++;continue}if(e.startsWith(`>`)){let e=[];for(;r<t.length&&t[r].trim().startsWith(`>`);)e.push(t[r].trim().replace(/^>\s?/,``)),r++;n.push({type:`quote`,text:e.join(` `)});continue}if(/^([-*+])\s+/.test(e)||/^\d+\.\s+/.test(e)){let i=/^\d+\.\s+/.test(e),a=[];for(;r<t.length;){let e=t[r].trim(),n=i?/^\d+\.\s+(.*)$/.exec(e):/^[-*+]\s+(.*)$/.exec(e);if(!n)break;a.push(n[1]),r++}n.push({type:`list`,ordered:i,items:a});continue}let a=[];for(;r<t.length;){let e=t[r].trim();if(!e||/^(#{1,6}\s|>|```|[-*+]\s|\d+\.\s|---+$)/.test(e))break;a.push(e),r++}n.push({type:`paragraph`,text:a.join(` `)})}return n}function _(e,t){let n=(e,n)=>t?`<${e} style="${p[e]??``}">${n}</${e}>`:`<${e}>${n}</${e}>`;return e.map(e=>{switch(e.type){case`heading`:{let r=`h${Math.min(e.level,4)}`;return n(r,h(e.text,t))}case`paragraph`:return n(`p`,h(e.text,t));case`code`:return n(`pre`,t?e.code:m(e.code));case`quote`:return n(`blockquote`,h(e.text,t));case`list`:{let r=e.ordered?`ol`:`ul`,i=e.items.map(e=>n(`li`,h(e,t))).join(``);return n(r,i)}case`hr`:return t?`<hr style="${p.hr}" />`:`<hr />`;default:return``}}).join(`
`)}var v=`# 一部被低估的续集

先说结论：**它比第一部更狠**，也更好看。

## 为什么值得看

- 开场十分钟就把悬念拉满
- 主角的动机不再是"复仇"两个字
- 反派的动机甚至比主角更成立

> 真正的好剧本，是让每个人都不觉得自己是坏人。

## 一个细节

第三幕那场雨戏，镜头只给了 47 秒，但埋了三处伏笔：

\`\`\`
1. 雨伞颜色变了
2. 手表停了
3. 台词少了一句"等我"
\`\`\`

参考：[豆瓣条目](https://movie.douban.com)

---

结尾没有彩蛋，但字幕结束后有一段 8mm 胶片。`;async function y(e,t){try{if(navigator.clipboard&&`write`in navigator.clipboard&&typeof ClipboardItem<`u`)return await navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([e],{type:`text/html`}),"text/plain":new Blob([t],{type:`text/plain`})})]),!0}catch{}return l(e)}function b(){let[e,t]=u.useState(v),n=r(),{preview:p,wechat:m}=u.useMemo(()=>{let t=g(e);return{preview:_(t,!1),wechat:_(t,!0)}},[e]);return f.jsxs(i,{title:`Markdown 排版预览`,description:`左边写 Markdown，右边实时预览；复制到公众号时会带上内联样式，粘进微信编辑器不掉格式`,children:[f.jsxs(a,{title:`Markdown 源文`,action:f.jsxs(`div`,{className:`row`,children:[f.jsx(c,{variant:`ghost`,onClick:()=>t(v),children:`填入示例`}),f.jsx(c,{variant:`ghost`,onClick:()=>t(``),children:`清空`})]}),children:[f.jsxs(`div`,{className:d.split,children:[f.jsx(s,{value:e,onChange:t,rows:20,placeholder:`# 标题

正文内容…`}),f.jsx(`div`,{className:d.preview,dangerouslySetInnerHTML:{__html:p}})]}),f.jsx(`p`,{className:d.note,children:`支持标题、加粗、斜体、删除线、行内代码、代码块、引用、有序/无序列表、链接、图片、分割线。`})]}),f.jsx(a,{title:`公众号 HTML`,action:f.jsxs(`div`,{className:`row`,children:[f.jsx(c,{onClick:async()=>{let t=await y(m,e);n(t?`已复制富文本，粘贴到公众号即可`:`复制失败，请手动复制源码`,t?`success`:`error`)},children:`复制到公众号`}),f.jsx(c,{variant:`ghost`,onClick:async()=>{await l(m)?n(`已复制 HTML 源码`,`success`):n(`复制失败`,`error`)},children:`复制源码`})]}),children:f.jsx(o,{value:m,rows:10,placeholder:`带内联样式的 HTML 会显示在这里…`})})]})}export{b as default};