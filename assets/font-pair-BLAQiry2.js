import{a as e,i as t,o as n}from"./index-CuufarIo.js";import{n as r,t as i}from"./Panel-Deg1PEj6.js";import{a,n as o,s}from"./Controls-DpVmCZjC.js";var c=n(e(),1),l=t(),u=[{id:`system`,name:`系统默认（零加载）`,use:`工具站、后台、追求首屏速度的产品页`,latin:`-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto`,cjk:`'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC'`,sample:`速度快、永远可用，代价是不同平台字形细节不一致。`},{id:`inter`,name:`Inter + 思源黑体`,use:`技术产品、文档站、SaaS 控制台`,latin:`Inter, 'Segoe UI', Roboto, 'Helvetica Neue'`,cjk:`'Noto Sans SC', 'Source Han Sans SC', 'PingFang SC', 'Microsoft YaHei'`,sample:`数字与符号干净，正文密度高也不糊，适合信息密集的界面。`},{id:`source-serif`,name:`思源宋体 + Charter（长文阅读）`,use:`博客正文、专栏、知识库文章`,latin:`Charter, 'Iowan Old Style', Georgia, serif`,cjk:`'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', 'SimSun'`,sample:`衬线字在长文中辨识度高，屏幕阅读时需要调大字号与行高。`},{id:`playfair`,name:`Playfair Display + 思源宋体（标题）`,use:`品牌首页大标题、杂志风格专题`,latin:`'Playfair Display', 'Times New Roman', serif`,cjk:`'Noto Serif SC', 'Songti SC', serif`,sample:`标题用高对比衬线，正文务必换回无衬线，否则整页会很压。`},{id:`geist`,name:`Geist + 苹方（现代极简）`,use:`开发者工具、新产品落地页`,latin:`Geist, 'SF Pro Text', Inter, system-ui`,cjk:`'PingFang SC', 'Noto Sans SC', 'Microsoft YaHei'`,sample:`x-height 偏高的无衬线，小字号也清晰，配等宽字体做代码演示很协调。`},{id:`mono`,name:`代码字体栈（等宽）`,use:`代码块、日志、表格数字对齐`,latin:`'JetBrains Mono', 'Cascadia Code', 'SF Mono', Menlo, Consolas`,cjk:`'Sarasa Mono SC', 'Noto Sans Mono CJK SC'`,sample:`const total = items.length * 24; // 数字对齐、0 与 O 可区分`}];function d(){let[e,t]=c.useState(`system`),n=u.find(t=>t.id===e)??u[0],d=c.useMemo(()=>`/* ${n.name} */
font-family:
  ${n.latin},
  ${n.cjk},
  sans-serif;`,[n]),f=c.useMemo(()=>`:root {
  --font-sans:
    ${n.latin},
    ${n.cjk},
    sans-serif;
  --font-scale: 1.125; /* 正文 16px → 标题 18/20/23/26px */
}

body {
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.7;
  /* 中文正文建议 1.7–1.9，英文 1.5–1.6 */
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
}

h1, h2, h3 {
  line-height: 1.3;
  letter-spacing: -0.01em; /* 中文大标题可设 0，英文负字距更紧凑 */
}`,[n]);return l.jsxs(r,{title:`中英文字体配对`,description:`中英混排的关键是「西文字体在前、中文字体在后」，这里给出现成组合与配套的字号行高建议`,children:[l.jsxs(i,{title:`选择方案`,children:[l.jsx(o,{label:`配对`,hint:`直接看下面的真实渲染效果再决定`,children:l.jsx(s,{value:n.id,onChange:t,grow:!0,options:u.map(e=>({value:e.id,label:e.name}))})}),l.jsxs(`div`,{className:`faint`,style:{fontSize:12,marginTop:6},children:[`适用：`,n.use]})]}),l.jsx(i,{title:`渲染预览`,children:l.jsxs(`div`,{style:{fontFamily:`${n.latin}, ${n.cjk}, sans-serif`,padding:`18px 20px`,border:`1px solid var(--border)`,borderRadius:`var(--radius-md)`,background:`var(--surface-2)`},children:[l.jsx(`div`,{style:{fontSize:24,fontWeight:700,lineHeight:1.3,marginBottom:10},children:`中文标题 ToolHub 2026`}),l.jsx(`div`,{style:{fontSize:15,lineHeight:1.8,marginBottom:10},children:n.sample}),l.jsx(`div`,{style:{fontSize:13,lineHeight:1.7,color:`var(--text-muted)`},children:`混排细节：中英文之间留 1/4 空格、数字与单位之间留细空格，标点用全角（中文语境）。`})]})}),l.jsx(i,{title:`font-family 栈`,children:l.jsx(a,{value:d,rows:6})}),l.jsx(i,{title:`配套 CSS`,children:l.jsx(a,{value:f,rows:18})}),l.jsx(i,{title:`中英混排要点`,children:l.jsxs(`ul`,{className:`faint`,style:{margin:0,paddingLeft:18,lineHeight:1.9,fontSize:13},children:[l.jsx(`li`,{children:`顺序永远是「西文优先、中文兜底」：浏览器逐字回退，排在前面的字体没有该字形才往后找。`}),l.jsx(`li`,{children:`中文正文行高 1.7–1.9，西文 1.5–1.6；混排时按中文本的要求取大值。`}),l.jsx(`li`,{children:"中文不需要斜体，强调用加粗或改颜色；`font-style: italic` 会让中文变成机械倾斜。"}),l.jsx(`li`,{children:"自托管字体务必 `font-display: swap` 并只切子集，否则中文全字库动辄几 MB。"}),l.jsx(`li`,{children:"中文不宜用负字距，`letter-spacing` 只在大标题上给 0.02em 左右的正值反而更透气。"})]})})]})}export{d as default};