import{a as e,i as t,o as n,t as r}from"./index-BCnN38sH.js";import{n as i,t as a}from"./Panel-BgqiNNLD.js";import{a as o,c as s,t as c}from"./Controls-bwlptMVe.js";import{t as l}from"./clipboard-CKY9DLfy.js";var u=n(e(),1),d=t(),f=e=>{if(e.nodeType===Node.TEXT_NODE)return(e.textContent??``).replace(/\s+/g,` `);if(!(e instanceof HTMLElement))return``;let t=e.tagName.toLowerCase(),n=[...e.childNodes].map(f).join(``);switch(t){case`strong`:case`b`:return n.trim()?`**${n.trim()}**`:``;case`em`:case`i`:return n.trim()?`*${n.trim()}*`:``;case`del`:case`s`:return n.trim()?`~~${n.trim()}~~`:``;case`code`:return n.trim()?`\`${n.trim()}\``:``;case`a`:{let t=e.getAttribute(`href`)??``;return n.trim()?`[${n.trim()}](${t})`:t}case`img`:{let t=e.getAttribute(`src`)??``;return`![${e.getAttribute(`alt`)??``}](${t})`}case`br`:return`  
`;default:return n}},p=e=>{let t=[...e.querySelectorAll(`tr`)].map(e=>[...e.querySelectorAll(`th,td`)].map(e=>f(e).trim()||` `));if(t.length===0)return``;let n=Math.max(...t.map(e=>e.length)),r=t.map(e=>[...e,...Array(Math.max(0,n-e.length)).fill(` `)]),i=[`| ${r[0].join(` | `)} |`,`| ${Array(n).fill(`---`).join(` | `)} |`];for(let e of r.slice(1))i.push(`| ${e.join(` | `)} |`);return i.join(`
`)},m=(e,t=0)=>{if(e.nodeType===Node.TEXT_NODE)return(e.textContent??``).replace(/\s+/g,` `).trim();if(!(e instanceof HTMLElement))return``;let n=e.tagName.toLowerCase(),r=[...e.childNodes];if(/^h[1-6]$/.test(n))return`${`#`.repeat(Number(n[1]))} ${f(e).trim()}

`;if(n===`p`)return`${f(e).trim()}

`;if(n===`hr`)return`---

`;if(n===`br`)return`  
`;if(n===`pre`){let t=(e.textContent??``).replace(/\n+$/,``);return`\`\`\`${e.querySelector(`code`)?.className.replace(/^language-/,``)??``}
${t}
\`\`\`

`}return n===`blockquote`?`${r.map(e=>m(e,t)).join(``).trim().split(`
`).map(e=>e?`> ${e}`:`>`).join(`
`)}

`:n===`ul`||n===`ol`?`${[...e.children].filter(e=>e.tagName.toLowerCase()===`li`).map((e,r)=>{let i=[...e.childNodes].map(e=>e instanceof HTMLElement&&[`ul`,`ol`].includes(e.tagName.toLowerCase())?``:f(e)).join(``).replace(/\s+/g,` `).trim(),a=n===`ol`?`${r+1}.`:`-`,o=[...e.children].filter(e=>[`ul`,`ol`].includes(e.tagName.toLowerCase())).map(e=>m(e,t+1)).join(``).trim(),s=`${`  `.repeat(t)}${a} ${i}`;return o?`${s}
${o}`:s}).join(`
`)}

`:n===`table`?`${p(e)}

`:n===`div`||n===`section`||n===`article`||n===`body`||n===`main`||n===`figure`?`${r.map(e=>m(e,t)).join(``).trim()}

`:f(e)},h=e=>[...new DOMParser().parseFromString(e,`text/html`).body.childNodes].map(e=>m(e)).join(``).replace(/\n{3,}/g,`

`).trim(),g=`<h2>工具箱说明</h2>
<p>这是一个<strong>纯前端</strong>的工具站，所有计算在<em>本地</em>完成。</p>
<ul>
  <li>不联网、不上传</li>
  <li>支持 <code>Markdown</code> 排版</li>
</ul>
<blockquote><p>数据不出本机。</p></blockquote>
<pre><code class="language-js">const a = 1;
console.log(a);</code></pre>
<table>
  <tr><th>工具</th><th>数量</th></tr>
  <tr><td>编码</td><td>11</td></tr>
</table>
<p>详见 <a href="https://example.com">示例链接</a>。</p>`;function _(){let[e,t]=u.useState(g),n=r(),f=u.useMemo(()=>{try{return{text:h(e),error:``}}catch(e){return{text:``,error:e instanceof Error?e.message:`转换失败`}}},[e]);return d.jsxs(i,{title:`HTML 转 Markdown`,description:`粘一段 HTML 源码，转成干净的 Markdown；标题、列表、表格、代码块都能对应上`,children:[d.jsx(a,{title:`HTML 源码`,action:d.jsx(c,{variant:`ghost`,onClick:()=>l(f.text).then(e=>n(e?`已复制 Markdown`:`复制失败`,e?`success`:`error`)),children:`复制 Markdown`}),children:d.jsx(s,{value:e,onChange:t,rows:10,placeholder:`<h1>标题</h1>`})}),d.jsxs(a,{title:`Markdown`,children:[f.error?d.jsx(`p`,{className:`faint`,style:{margin:0},children:f.error}):d.jsx(o,{value:f.text,rows:14}),d.jsx(`p`,{className:`faint`,style:{marginTop:10},children:`用浏览器自带的 DOMParser 解析，不引入解析库；内联样式、script、注释会被丢弃，表格统一转成管道表。`})]})]})}export{_ as default};