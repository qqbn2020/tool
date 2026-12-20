import{a as e,i as t,o as n,t as r}from"./index-CbXG_JFM.js";import{n as i,t as a}from"./Panel-BjYxnMol.js";import{a as o,c as s,n as c,o as l,t as u}from"./Controls-CrYw3FbF.js";import{t as d}from"./clipboard-CKY9DLfy.js";var f=n(e(),1),p=t(),m=e=>e.replace(/&nbsp;/g,` `).replace(/&amp;/g,`&`).replace(/&lt;/g,`<`).replace(/&gt;/g,`>`).replace(/&quot;/g,`"`).replace(/&#39;/g,`'`),h=e=>e.replace(/<[^>]+>/g,``),g=/^\d{1,2}:\d{2}(:\d{2})?([,.]\d{1,3})?\s*-->/;function _(){let[e,t]=f.useState(`1
00:00:01,000 --> 00:00:04,000
<i>Hello there, welcome back.</i>

2
00:00:04,200 --> 00:00:07,500
今天我们来聊聊
断行合并的问题。

3
00:00:08,000 --> 00:00:11,000
{\\an8}This line has positioning tags.`),[n,_]=f.useState(`line`),[v,y]=f.useState(!1),b=r(),x=f.useMemo(()=>{let t=e.replace(/\r\n?/g,`
`).split(`
`),r=[],i=0,a=0,o=0,s=0;for(let e of t){let t=e.trim();if(!t){r.push(``);continue}if(g.test(t)){i++,s++,r.push(``);continue}if(/^\d+$/.test(t)){v?r.push(t):a++,v&&s++;continue}let n=t,c=n;n=h(n),n=n.replace(/\{[^}]*\}/g,``),(n=m(n))!==c&&o++,n.trim()&&r.push(n.trim())}let c=[];for(let e of r)if(e===``)c.length&&c[c.length-1]!==``&&c.push(``);else if(n===`line`&&c.length&&c[c.length-1]!==``){let t=c[c.length-1],n=/[\u4e00-\u9fa5]$/.test(t)||/^[\u4e00-\u9fa5]/.test(e);c[c.length-1]=n?t+e:`${t} ${e}`}else c.push(e);for(;c.length&&c[c.length-1]===``;)c.pop();let l=n===`paragraph`?c.join(`
`):c.filter(Boolean).join(`
`),u=l.split(`
`).filter(Boolean),d=l.replace(/[\u4e00-\u9fa5]/g,``).split(/\s+/).filter(Boolean).length,f=l.replace(/\s/g,``).length;return{text:l,removedTime:i,removedIndex:a,removedTags:o,cues:s,paragraphs:u.length,words:d,chars:f}},[e,n,v]);return p.jsxs(i,{title:`字幕文本清洗`,description:`去掉 SRT / VTT 的时间码、序号与样式标签，把断行合并成可读台词。`,children:[p.jsxs(a,{title:`合并方式`,children:[p.jsx(l,{value:n,onChange:e=>_(e),options:[{value:`line`,label:`每个字幕一行`},{value:`paragraph`,label:`整段合并`}]}),p.jsx(`div`,{className:`row`,style:{gap:8,marginTop:10},children:p.jsx(u,{variant:v?`primary`:`ghost`,onClick:()=>y(e=>!e),children:v?`保留序号：开`:`保留序号：关`})})]}),p.jsx(a,{title:`字幕原文`,children:p.jsx(c,{label:`粘贴 SRT / VTT / ASS 导出的纯文本`,hint:`支持时间码、<i> 等标签、{\\an8} 定位块与 HTML 实体`,children:p.jsx(s,{value:e,onChange:t,rows:12})})}),p.jsx(a,{title:`统计`,children:p.jsxs(`div`,{className:`row`,style:{gap:10,flexWrap:`wrap`},children:[p.jsxs(`span`,{className:`chip mono`,children:[`识别字幕 `,x.cues,` 条`]}),p.jsxs(`span`,{className:`chip mono`,children:[`删时间码 `,x.removedTime]}),p.jsxs(`span`,{className:`chip mono`,children:[`删序号 `,x.removedIndex]}),p.jsxs(`span`,{className:`chip mono`,children:[`清标签 `,x.removedTags]}),p.jsxs(`span`,{className:`chip chip-ok mono`,children:[x.chars,` 字 / `,x.words,` 词`]})]})}),p.jsx(a,{title:`清洗结果`,action:p.jsx(u,{onClick:()=>{d(x.text),b(`已复制`,`success`)},children:`复制`}),children:p.jsx(o,{value:x.text,rows:14})}),p.jsx(a,{title:`说明`,children:p.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9},children:[p.jsx(`li`,{children:`时间码判断标准是形如 00:00:01,000 → 00:00:04,000 的行，兼容逗号与小数点毫秒。`}),p.jsx(`li`,{children:`标签清理包括 HTML 标签与 ASS 的花括号样式块，HTML 实体会被还原成字符。`}),p.jsx(`li`,{children:`「每个字幕一行」会合并同一时间码内的多行台词；「整段合并」则全部粘成一段。`})]})})]})}export{_ as default};